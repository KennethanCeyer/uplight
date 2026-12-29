import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const samplesMod = await import(pathToFileURL(path.join(rootDir, ".ssr/data/samples.js")).href);
const { LANGUAGE_SAMPLES, tokenizeCodeLine, tokenizeCode, tokenizeCodeFlat } = samplesMod;

const TARGET_BYTES = Number(process.env.BENCH_BYTES || 64 * 1024);
const WARMUP_ROUNDS = Number(process.env.BENCH_WARMUP || 6);
const TIMED_ITERS = Number(process.env.BENCH_ITERS || 30);

function buildNormalizedCorpora(samples, targetBytes) {
  return samples.map((s) => {
    const baseLines = s.code.split("\n");
    const lines = [];
    let bytes = 0;
    while (bytes < targetBytes) {
      for (let i = 0; i < baseLines.length; i++) {
        const line = baseLines[i];
        lines.push(line);
        bytes += Buffer.byteLength(line, "utf8") + 1;
        if (bytes >= targetBytes) break;
      }
    }
    return {
      id: s.id,
      lines,
      fullText: lines.join("\n"),
      bytes
    };
  });
}

function runFairBenchmark() {
  const corpora = buildNormalizedCorpora(LANGUAGE_SAMPLES, TARGET_BYTES);
  const reuseBuf = new Int32Array(262144);

  // Fair global warmup across all languages before timing any single language
  for (let w = 0; w < WARMUP_ROUNDS; w++) {
    for (const c of corpora) {
      for (let i = 0; i < c.lines.length; i++) tokenizeCodeLine(c.lines[i], c.id);
      tokenizeCode(c.fullText, c.id);
      tokenizeCodeFlat(c.fullText, c.id, reuseBuf);
    }
  }

  console.log(
    `UpLight Tokenizer Benchmark (${Math.round(TARGET_BYTES / 1024)} KB normalized corpus/lang, ${TIMED_ITERS} iters, ${corpora.length} languages)`
  );
  console.log("lang         | line MB/s | code MB/s | flat MB/s | tok/KB | objHeapKB | flatKB");
  console.log("-------------|-----------|-----------|-----------|--------|-----------|-------");

  let sumLine = 0;
  let sumCode = 0;
  let sumFlat = 0;
  let sumTokKb = 0;
  let sumObjHeap = 0;
  let sumFlatKb = 0;

  for (const c of corpora) {
    if (typeof global.gc === "function") global.gc();
    const h0 = process.memoryUsage().heapUsed;
    const retained = tokenizeCode(c.fullText, c.id);
    const h1 = process.memoryUsage().heapUsed;
    let tokCount = 0;
    for (let i = 0; i < retained.length; i++) tokCount += retained[i].length;
    const objHeapKb = Math.max(0, (h1 - h0) / 1024);
    retained.length = 0;
    if (typeof global.gc === "function") global.gc();

    const flatRes = tokenizeCodeFlat(c.fullText, c.id, reuseBuf);
    const flatKb = (flatRes.length * 12) / 1024;

    let t0 = performance.now();
    let chk = 0;
    for (let r = 0; r < TIMED_ITERS; r++) {
      for (let i = 0; i < c.lines.length; i++) chk += tokenizeCodeLine(c.lines[i], c.id).length;
    }
    const lineMBs = ((c.bytes * TIMED_ITERS) / (1024 * 1024)) / ((performance.now() - t0) / 1000);

    t0 = performance.now();
    for (let r = 0; r < TIMED_ITERS; r++) chk += tokenizeCode(c.fullText, c.id).length;
    const codeMBs = ((c.bytes * TIMED_ITERS) / (1024 * 1024)) / ((performance.now() - t0) / 1000);

    t0 = performance.now();
    for (let r = 0; r < TIMED_ITERS; r++) chk += tokenizeCodeFlat(c.fullText, c.id, reuseBuf).length;
    const flatMBs = ((c.bytes * TIMED_ITERS) / (1024 * 1024)) / ((performance.now() - t0) / 1000);

    if (chk === 0) throw new Error("unexpected zero checksum");

    const tokPerKb = tokCount / (c.bytes / 1024);
    sumLine += lineMBs;
    sumCode += codeMBs;
    sumFlat += flatMBs;
    sumTokKb += tokPerKb;
    sumObjHeap += objHeapKb;
    sumFlatKb += flatKb;

    console.log(
      `${c.id.padEnd(12)} | ${lineMBs.toFixed(2).padStart(9)} | ${codeMBs.toFixed(2).padStart(9)} | ${flatMBs.toFixed(2).padStart(9)} | ${tokPerKb.toFixed(1).padStart(6)} | ${objHeapKb.toFixed(1).padStart(9)} | ${flatKb.toFixed(1).padStart(6)}`
    );
  }

  const n = corpora.length;
  console.log("-------------|-----------|-----------|-----------|--------|-----------|-------");
  console.log(
    `AVG (${String(n).padStart(2)} lng) | ${(sumLine / n).toFixed(2).padStart(9)} | ${(sumCode / n).toFixed(2).padStart(9)} | ${(sumFlat / n).toFixed(2).padStart(9)} | ${(sumTokKb / n).toFixed(1).padStart(6)} | ${(sumObjHeap / n).toFixed(1).padStart(9)} | ${(sumFlatKb / n).toFixed(1).padStart(6)}`
  );
}

runFairBenchmark();
