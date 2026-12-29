import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ANY_HTML_ENTITY_RE = /&(?:#x[0-9a-fA-F]{1,6}|#[0-9]{1,7}|[A-Za-z][A-Za-z0-9]{1,15});/g;
const DOUBLE_ESCAPED_ENTITY_RE = /&amp;(?:#x[0-9a-fA-F]{1,6}|#[0-9]{1,7}|[A-Za-z][A-Za-z0-9]{1,15});/gi;
const SCRIPT_OR_STYLE_RE = /<(script|style)\b[^>]*>([\s\S]*?)<\/\1>/gi;

// Only these core single-escaped XML/HTML syntax escapes are valid in SSR HTML text/attributes.
const ALLOWED_HTML_CORE_ENTITIES = new Set([
  "&amp;",
  "&lt;",
  "&gt;",
  "&quot;",
  "&#39;",
  "&#x27;",
  "&#x2F;"
]);

function walkFiles(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      walkFiles(full, exts, out);
    } else if (exts.some((ext) => ent.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

function lineAndCol(content, index) {
  let line = 1;
  let lastNl = -1;
  for (let i = 0; i < index; i++) {
    if (content.charCodeAt(i) === 10) {
      line++;
      lastNl = i;
    }
  }
  return { line, col: index - lastNl };
}

function snippetAround(content, index, len) {
  const start = Math.max(0, index - 24);
  const end = Math.min(content.length, index + len + 24);
  return content.slice(start, end).replace(/\s+/g, " ").trim();
}

export function scanContentForEntityIssues(fileLabel, content, kind) {
  const issues = [];

  if (kind === "upx" || kind === "js") {
    ANY_HTML_ENTITY_RE.lastIndex = 0;
    let m;
    while ((m = ANY_HTML_ENTITY_RE.exec(content)) !== null) {
      const { line, col } = lineAndCol(content, m.index);
      issues.push({
        file: fileLabel,
        line,
        col,
        rule: kind === "upx" ? "literal-entity-in-upx" : "literal-entity-in-js-bundle",
        entity: m[0],
        snippet: snippetAround(content, m.index, m[0].length)
      });
    }
    return issues;
  }

  if (kind === "html") {
    // 1. Check for double-escaped entities anywhere in built HTML
    DOUBLE_ESCAPED_ENTITY_RE.lastIndex = 0;
    let dm;
    while ((dm = DOUBLE_ESCAPED_ENTITY_RE.exec(content)) !== null) {
      const { line, col } = lineAndCol(content, dm.index);
      issues.push({
        file: fileLabel,
        line,
        col,
        rule: "double-escaped-entity-in-html",
        entity: dm[0],
        snippet: snippetAround(content, dm.index, dm[0].length)
      });
    }

    // 2. Check for any literal HTML entities inside inline <script> or <style> tags
    SCRIPT_OR_STYLE_RE.lastIndex = 0;
    let sm;
    while ((sm = SCRIPT_OR_STYLE_RE.exec(content)) !== null) {
      const tag = sm[1].toLowerCase();
      const body = sm[2];
      const bodyOffset = sm.index + sm[0].indexOf(body);
      ANY_HTML_ENTITY_RE.lastIndex = 0;
      let em;
      while ((em = ANY_HTML_ENTITY_RE.exec(body)) !== null) {
        const absIdx = bodyOffset + em.index;
        const { line, col } = lineAndCol(content, absIdx);
        issues.push({
          file: fileLabel,
          line,
          col,
          rule: `literal-entity-in-inline-${tag}`,
          entity: em[0],
          snippet: snippetAround(content, absIdx, em[0].length)
        });
      }
    }

    // 3. Disallow non-core named or numeric HTML entities anywhere in HTML
    ANY_HTML_ENTITY_RE.lastIndex = 0;
    let hm;
    while ((hm = ANY_HTML_ENTITY_RE.exec(content)) !== null) {
      const ent = hm[0];
      if (!ALLOWED_HTML_CORE_ENTITIES.has(ent)) {
        const { line, col } = lineAndCol(content, hm.index);
        issues.push({
          file: fileLabel,
          line,
          col,
          rule: "non-core-html-entity-in-html",
          entity: ent,
          snippet: snippetAround(content, hm.index, ent.length)
        });
      }
    }
  }

  return issues;
}

export function auditHtmlEntities({
  rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."),
  srcDir,
  distDir,
  ssrDir
} = {}) {
  const resolvedSrc = srcDir || path.join(rootDir, "src");
  const resolvedDist = distDir || path.join(rootDir, "dist");
  const resolvedSsr = ssrDir || path.join(rootDir, ".ssr");

  const upxFiles = walkFiles(resolvedSrc, [".upx"]).sort();
  const distHtmlFiles = walkFiles(resolvedDist, [".html"]).sort();
  const distJsFiles = walkFiles(resolvedDist, [".js", ".mjs"]).sort();
  const ssrJsFiles = walkFiles(resolvedSsr, [".js", ".mjs"]).sort();

  const issues = [];
  const rel = (p) => path.relative(rootDir, p);

  for (const f of upxFiles) {
    issues.push(...scanContentForEntityIssues(rel(f), fs.readFileSync(f, "utf8"), "upx"));
  }
  for (const f of distHtmlFiles) {
    issues.push(...scanContentForEntityIssues(rel(f), fs.readFileSync(f, "utf8"), "html"));
  }
  for (const f of distJsFiles) {
    issues.push(...scanContentForEntityIssues(rel(f), fs.readFileSync(f, "utf8"), "js"));
  }
  for (const f of ssrJsFiles) {
    issues.push(...scanContentForEntityIssues(rel(f), fs.readFileSync(f, "utf8"), "js"));
  }

  return {
    ok: issues.length === 0,
    scanned: {
      upx: upxFiles.length,
      html: distHtmlFiles.length,
      distJs: distJsFiles.length,
      ssrJs: ssrJsFiles.length
    },
    issues
  };
}

export function runSelfTest() {
  const cases = [
    {
      name: "catches literal &amp; in .upx",
      ok: scanContentForEntityIssues("a.upx", `<p>Foo &amp; Bar</p>`, "upx").some(
        (x) => x.rule === "literal-entity-in-upx"
      )
    },
    {
      name: "catches literal &rarr; in built JS bundle",
      ok: scanContentForEntityIssues("bundle.js", `const s = "a &rarr; b";`, "js").some(
        (x) => x.rule === "literal-entity-in-js-bundle"
      )
    },
    {
      name: "catches double-escaped &amp;lt; in HTML",
      ok: scanContentForEntityIssues("index.html", `<code>&amp;lt;div&amp;gt;</code>`, "html").some(
        (x) => x.rule === "double-escaped-entity-in-html"
      )
    },
    {
      name: "catches double-escaped &amp;amp; in HTML",
      ok: scanContentForEntityIssues("index.html", `<span>a &amp;amp; b</span>`, "html").some(
        (x) => x.rule === "double-escaped-entity-in-html"
      )
    },
    {
      name: "catches non-core &nbsp; / &mdash; in HTML",
      ok: scanContentForEntityIssues("index.html", `<p>Hi&nbsp;&mdash;&copy;</p>`, "html").filter(
        (x) => x.rule === "non-core-html-entity-in-html"
      ).length === 3
    },
    {
      name: "catches literal entity inside inline <script>",
      ok: scanContentForEntityIssues("index.html", `<script>var x = "&quot;";</script>`, "html").some(
        (x) => x.rule === "literal-entity-in-inline-script"
      )
    },
    {
      name: "allows valid single-escaped React SSR core entities in HTML",
      ok:
        scanContentForEntityIssues(
          "index.html",
          `<code>&lt;UpLight /&gt; &quot;uplight&quot; -&gt; &amp;&amp; &#x27;ok&#39;</code>`,
          "html"
        ).length === 0
    },
    {
      name: "allows clean Unicode in .upx and JS",
      ok:
        scanContentForEntityIssues("clean.upx", `<p>UpLight & UpTerm -> ok</p>`, "upx").length === 0 &&
        scanContentForEntityIssues("clean.js", `const s = "a && b";`, "js").length === 0
    }
  ];

  const failed = cases.filter((c) => !c.ok);
  return { ok: failed.length === 0, total: cases.length, failed };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = new Set(process.argv.slice(2));
  if (args.has("--self-test")) {
    const st = runSelfTest();
    if (!st.ok) {
      console.error("[check-html-entities] self-test FAILED:", st.failed);
      process.exit(1);
    }
    console.log(`[check-html-entities] self-test PASS (${st.total}/${st.total})`);
  }

  const res = auditHtmlEntities();
  if (!res.ok) {
    console.error(`[check-html-entities] FAIL: found ${res.issues.length} HTML entity issue(s):`);
    for (const iss of res.issues) {
      console.error(`  ${iss.file}:${iss.line}:${iss.col} [${iss.rule}] ${iss.entity}  ... ${iss.snippet}`);
    }
    process.exit(1);
  }
  console.log(
    `[check-html-entities] PASS: 0 literal/double-escaped HTML entities across ${res.scanned.upx} .upx, ${res.scanned.html} .html, ${res.scanned.distJs} dist .js, ${res.scanned.ssrJs} ssr .js files`
  );
}
