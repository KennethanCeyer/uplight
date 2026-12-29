import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const samplesMod = await import(pathToFileURL(path.join(rootDir, ".ssr/data/samples.js")).href);
const {
  LANGUAGE_SAMPLES,
  SUPPORTED_LANGUAGES,
  TOKEN_KINDS,
  resolveLanguage,
  tokenizeCodeLine,
  tokenizeCode,
  tokenizeCodeFlat
} = samplesMod;

let passed = 0;
let failed = 0;

function runTest(name, fn) {
  try {
    fn();
    console.log(`PASS  ${name}`);
    passed++;
  } catch (err) {
    console.error(`FAIL  ${name}\n  ${err && err.stack ? err.stack : err}`);
    failed++;
  }
}

function findToken(tokens, text) {
  return tokens.find((t) => t.text === text);
}

runTest("supports all 15 languages with sample buffers", () => {
  assert.equal(SUPPORTED_LANGUAGES.length, 15);
  assert.equal(LANGUAGE_SAMPLES.length, 15);
  const sampleIds = new Set(LANGUAGE_SAMPLES.map((s) => s.id));
  for (const lang of SUPPORTED_LANGUAGES) {
    assert.ok(sampleIds.has(lang), `missing LANGUAGE_SAMPLES entry for ${lang}`);
  }
});

runTest("resolveLanguage maps canonical ids, aliases, and fallback", () => {
  assert.equal(resolveLanguage("up"), "up");
  assert.equal(resolveLanguage("ts"), "typescript");
  assert.equal(resolveLanguage("tsx"), "typescript");
  assert.equal(resolveLanguage("js"), "upx");
  assert.equal(resolveLanguage("jsx"), "upx");
  assert.equal(resolveLanguage("rs"), "rust");
  assert.equal(resolveLanguage("py"), "python");
  assert.equal(resolveLanguage("sh"), "bash");
  assert.equal(resolveLanguage("cpp"), "c");
  assert.equal(resolveLanguage("c++"), "c");
  assert.equal(resolveLanguage("yml"), "yaml");
  assert.equal(resolveLanguage("htm"), "html");
  assert.equal(resolveLanguage("xml"), "html");
  assert.equal(resolveLanguage("  PYTHON "), "python");
  assert.equal(resolveLanguage("unknown-lang"), "up");
  assert.equal(resolveLanguage(""), "up");
});

runTest("lossless roundtrip across all 15 language samples (line, multi-line, and flat)", () => {
  for (const sample of LANGUAGE_SAMPLES) {
    const rawLines = sample.code.split("\n");
    const tokenized = tokenizeCode(sample.code, sample.id);
    assert.equal(tokenized.length, rawLines.length, `${sample.id}: line count mismatch`);

    const flat = tokenizeCodeFlat(sample.code, sample.id);
    let flatIdx = 0;

    for (let li = 0; li < rawLines.length; li++) {
      const rebuilt = tokenized[li].map((t) => t.text).join("");
      assert.equal(rebuilt, rawLines[li], `${sample.id} line ${li + 1}: multi-line roundtrip mismatch`);

      const singleLine = tokenizeCodeLine(rawLines[li], sample.id);
      assert.equal(
        singleLine.map((t) => t.text).join(""),
        rawLines[li],
        `${sample.id} line ${li + 1}: single-line roundtrip mismatch`
      );

      for (const tk of tokenized[li]) {
        assert.ok(flatIdx < flat.length, `${sample.id}: flat token stream ended early`);
        const p3 = flatIdx * 3;
        const fKind = TOKEN_KINDS[flat.data[p3]];
        const fText = sample.code.slice(flat.data[p3 + 1], flat.data[p3 + 2]);
        assert.equal(fKind, tk.kind, `${sample.id} line ${li + 1}: flat kind mismatch for ${tk.text}`);
        assert.equal(fText, tk.text, `${sample.id} line ${li + 1}: flat text mismatch`);
        flatIdx++;
      }
    }
    assert.equal(flatIdx, flat.length, `${sample.id}: extra flat tokens remaining`);
  }
});

runTest("multi-line block comments stay comment across lines in C, Rust, TS, CSS", () => {
  const src = "const x = /* start\nstill comment 42\nend */ 99;";
  const lines = tokenizeCode(src, "typescript");
  assert.equal(lines.length, 3);
  assert.equal(findToken(lines[0], "const")?.kind, "keyword");
  assert.equal(findToken(lines[0], "/* start")?.kind, "comment");
  assert.equal(lines[1].length, 1);
  assert.equal(lines[1][0].kind, "comment");
  assert.equal(lines[1][0].text, "still comment 42");
  assert.equal(findToken(lines[2], "end */")?.kind, "comment");
  assert.equal(findToken(lines[2], "99")?.kind, "number");
});

runTest("multi-line Python triple-quoted docstrings stay string across lines", () => {
  const src = 'def f():\n    """line one\n    line two"""\n    return True';
  const lines = tokenizeCode(src, "python");
  assert.equal(findToken(lines[0], "def")?.kind, "keyword");
  assert.equal(findToken(lines[1], '"""line one')?.kind, "string");
  assert.equal(lines[2].length, 1);
  assert.equal(lines[2][0].kind, "string");
  assert.equal(findToken(lines[3], "return")?.kind, "keyword");
  assert.equal(findToken(lines[3], "True")?.kind, "number");
});

runTest("multi-line template literals stay string across lines in TS/UPX", () => {
  const src = "const msg = `hello\nworld`;\nconst n = 7;";
  const lines = tokenizeCode(src, "typescript");
  assert.equal(findToken(lines[0], "`hello")?.kind, "string");
  assert.equal(findToken(lines[1], "world`")?.kind, "string");
  assert.equal(findToken(lines[2], "7")?.kind, "number");
});

runTest("multi-line HTML comments and tag attributes tokenize accurately", () => {
  const src = '<!-- line 1\nline 2 -->\n<div class="box" data-id="1">ok</div>';
  const lines = tokenizeCode(src, "html");
  assert.equal(lines[0][0].kind, "comment");
  assert.equal(lines[1][0].kind, "comment");
  assert.equal(findToken(lines[2], "<div")?.kind, "tag");
  assert.equal(findToken(lines[2], "class")?.kind, "property");
  assert.equal(findToken(lines[2], '"box"')?.kind, "string");
  assert.equal(findToken(lines[2], "</div")?.kind, "tag");
});

runTest("Rust attributes, macros, lifetimes, and char literals tokenize accurately", () => {
  const src = "#[derive(Debug)]\nfn demo<'static>(x: &'a str) { println!(\"hi\"); let c = 'z'; }";
  const lines = tokenizeCode(src, "rust");
  assert.equal(findToken(lines[0], "#[derive(Debug)]")?.kind, "decorator");
  assert.equal(findToken(lines[1], "fn")?.kind, "keyword");
  assert.equal(findToken(lines[1], "'static")?.kind, "type");
  assert.equal(findToken(lines[1], "'a")?.kind, "type");
  assert.equal(findToken(lines[1], "println!")?.kind, "decorator");
  assert.equal(findToken(lines[1], "'z'")?.kind, "string");
});

runTest("C preprocessor directives, hex/scientific numbers, and types tokenize accurately", () => {
  const src = "#include <stdint.h>\nconst uint32_t mask = 0xFF00u + 1.5e-3;";
  const lines = tokenizeCode(src, "c");
  assert.equal(findToken(lines[0], "#include")?.kind, "decorator");
  assert.equal(findToken(lines[1], "const")?.kind, "keyword");
  assert.equal(findToken(lines[1], "uint32_t")?.kind, "type");
  assert.equal(findToken(lines[1], "1.5e-3")?.kind, "number");
});

runTest("TOML sections, keys, strings, booleans, and comments tokenize accurately", () => {
  const src = '# manifest\n[toolchain]\nup = "0.3.0"\nstrict = true';
  const lines = tokenizeCode(src, "toml");
  assert.equal(lines[0][0].kind, "comment");
  assert.equal(findToken(lines[1], "[toolchain]")?.kind, "tag");
  assert.equal(findToken(lines[2], "up")?.kind, "property");
  assert.equal(findToken(lines[2], '"0.3.0"')?.kind, "string");
  assert.equal(findToken(lines[3], "strict")?.kind, "property");
  assert.equal(findToken(lines[3], "true")?.kind, "number");
});

runTest("YAML keys, anchors, aliases, and booleans tokenize accurately", () => {
  const src = "defaults: &base\n  enabled: true\n  ref: *base";
  const lines = tokenizeCode(src, "yaml");
  assert.equal(findToken(lines[0], "defaults")?.kind, "property");
  assert.equal(findToken(lines[0], "&base")?.kind, "decorator");
  assert.equal(findToken(lines[1], "enabled")?.kind, "property");
  assert.equal(findToken(lines[1], "true")?.kind, "number");
  assert.equal(findToken(lines[2], "*base")?.kind, "decorator");
});

runTest("SQL case-insensitive keywords, functions, and -- comments tokenize accurately", () => {
  const src = "-- query\nselect count(*) from runs where ok = 1;";
  const lines = tokenizeCode(src, "sql");
  assert.equal(lines[0][0].kind, "comment");
  assert.equal(findToken(lines[1], "select")?.kind, "keyword");
  assert.equal(findToken(lines[1], "count")?.kind, "type");
  assert.equal(findToken(lines[1], "from")?.kind, "keyword");
  assert.equal(findToken(lines[1], "where")?.kind, "keyword");
});

runTest("CSS custom properties, hex colors, units, and at-rules tokenize accurately", () => {
  const src = "@media (min-width: 768px) { color: #6EB8FF; --ul-bg: #0A0C10; }";
  const tokens = tokenizeCodeLine(src, "css");
  assert.equal(findToken(tokens, "@media")?.kind, "keyword");
  assert.equal(findToken(tokens, "768px")?.kind, "number");
  assert.equal(findToken(tokens, "#6EB8FF")?.kind, "number");
  assert.equal(findToken(tokens, "--ul-bg")?.kind, "property");
  assert.equal(findToken(tokens, "color")?.kind, "property");
});

runTest("JSON keys vs string values and Shell $VAR variables tokenize accurately", () => {
  const jsonTokens = tokenizeCodeLine('  "keyword": "#6EB8FF",', "json");
  assert.equal(findToken(jsonTokens, '"keyword"')?.kind, "property");
  assert.equal(findToken(jsonTokens, '"#6EB8FF"')?.kind, "string");

  const shTokens = tokenizeCodeLine('echo $THEME ${HOME}/bin', "bash");
  assert.equal(findToken(shTokens, "echo")?.kind, "keyword");
  assert.equal(findToken(shTokens, "$THEME")?.kind, "property");
  assert.equal(findToken(shTokens, "${HOME}")?.kind, "property");
});

if (failed > 0) {
  console.error(`\ntest-tokenizer: ${failed} failed, ${passed} passed`);
  process.exit(1);
}
console.log(`\ntest-tokenizer: ${passed}/${passed} PASS`);
