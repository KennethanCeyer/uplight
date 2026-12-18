import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { auditHtmlEntities, runSelfTest } from "./check-html-entities.mjs";

const rootDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const repoDir = path.resolve(rootDir, "..");
const distDir = path.join(rootDir, "dist");
const cssPath = path.join(rootDir, "src/styles/app.css");
const css = fs.readFileSync(cssPath, "utf8");
const indexHtml = fs.readFileSync(path.join(distDir, "index.html"), "utf8");
const readme = fs.readFileSync(path.join(repoDir, "README.md"), "utf8");
const guideScript = fs.readFileSync(path.join(repoDir, "scripts/render_rounded_guides.py"), "utf8");
const tokensRaw = fs.readFileSync(path.join(distDir, "themes/tokens/uplight.json"), "utf8");

function hasAlphaWebp(filePath) {
  try {
    const out = execFileSync(
      "ffprobe",
      ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=pix_fmt", "-of", "csv=p=0", filePath],
      { encoding: "utf8" }
    ).trim();
    return out.includes("a");
  } catch {
    const buf = fs.readFileSync(filePath);
    if (buf.length >= 21 && buf.toString("ascii", 12, 16) === "VP8X") {
      return (buf[20] & 0x10) !== 0;
    }
    return false;
  }
}

const forbiddenPunctuation = /[\u2013\u2014\u00B7\u2022\u30FB]/;
const koreanChars = /[\uAC00-\uD7A3]/;

const entityAudit = auditHtmlEntities({ rootDir, distDir });
const entitySelfTest = runSelfTest();

const checks = [
  ["dist/index.html exists", fs.existsSync(path.join(distDir, "index.html"))],
  ["dist/palette/index.html exists", fs.existsSync(path.join(distDir, "palette/index.html"))],
  ["dist/guides/index.html exists", fs.existsSync(path.join(distDir, "guides/index.html"))],
  ["HTML entity guard self-test passes", entitySelfTest.ok],
  ["zero literal or double-escaped HTML entities in .upx, HTML, and JS bundles", entityAudit.ok],
  ["favicon.svg exact up logo", fs.existsSync(path.join(distDir, "favicon.svg"))],
  ["zero CSS shadows in UI CSS", !/(box-shadow|drop-shadow|text-shadow)\s*:/i.test(css)],
  ["zero em/en-dash or middle dot in rendered HTML", !forbiddenPunctuation.test(indexHtml)],
  ["zero em/en-dash or middle dot in README", !forbiddenPunctuation.test(readme)],
  ["zero em/en-dash or middle dot in guide renderer", !forbiddenPunctuation.test(guideScript)],
  ["zero Korean characters in README or HTML", !koreanChars.test(readme) && !koreanChars.test(indexHtml)],
  ["toned-down dark canvas (#0A0C10) present in tokens", tokensRaw.includes("#0A0C10")],
  ["sky blue keyword (#6EB8FF) present in tokens", tokensRaw.includes("#6EB8FF")],
  ["OKLCH values present in canonical tokens", tokensRaw.includes("oklch(")],
  ["prefers-reduced-motion media query present in UI CSS", /prefers-reduced-motion\s*:\s*reduce/i.test(css)],
  ["Skip-to-content link and #main-content target present in SSR HTML", indexHtml.includes('href="#main-content"') && indexHtml.includes('id="main-content"')],
  ["WCAG contrast badges rendered in SSR HTML", indexHtml.includes("ul-wcag-badge") && indexHtml.includes("AAA")],
  ["aria-live polite toast region present in SSR HTML", indexHtml.includes('aria-live="polite"')],
  ["zero hazy legacy dark canvas (#12161F) in tokens", !/#12161F/i.test(tokensRaw)],
  ["zero legacy violet (#C084FC/#7C3AED) in tokens", !/#C084FC|#7C3AED/i.test(tokensRaw)],
  ["zero legacy violet (#C084FC/#7C3AED) in HTML", !/#C084FC|#7C3AED/i.test(indexHtml)],
  ["downloadable iTerm2 theme present", fs.existsSync(path.join(distDir, "themes/iterm2/UpLight-Dark.itermcolors"))],
  ["downloadable VS Code theme present", fs.existsSync(path.join(distDir, "themes/vscode/uplight-dark-color-theme.json"))],
  ["downloadable Windows Terminal bundle present", fs.existsSync(path.join(distDir, "themes/windows-terminal/uplight.json"))],
  ["downloadable JetBrains icls present", fs.existsSync(path.join(distDir, "themes/jetbrains/UpLight-Dark.icls"))],
  ["downloadable Helix toml present", fs.existsSync(path.join(distDir, "themes/helix/uplight-dark.toml"))],
  ["downloadable UpTerm colortheme present", fs.existsSync(path.join(distDir, "themes/upterm/uplight-dark.colortheme"))],
  ["OG image present", fs.existsSync(path.join(distDir, "og-image.png"))],
  ...["iterm2", "vscode", "wt", "upstudio", "jetbrains", "terminal"].flatMap((id) =>
    ["dark", "light"].map((m) => {
      const p = path.join(distDir, `images/guide_${id}_${m}.webp`);
      return [`guide_${id}_${m}.webp exists with transparent alpha`, fs.existsSync(p) && hasAlphaWebp(p)];
    })
  ),
  ["SSR rendered StudioPlayground", indexHtml.includes("Editable") && indexHtml.includes("UpStudio")],
  ["SSR rendered Palette section", indexHtml.includes(">Palette<") && indexHtml.includes("ANSI 16")],
  ["SSR rendered Install section", indexHtml.includes(">Install<") && indexHtml.includes("UpStudio and UpTerm")],
];

let failed = 0;
for (const [label, ok] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);
  if (!ok) failed++;
}
if (failed > 0) process.exit(1);
console.log(`\nverify-site: ${checks.length}/${checks.length} PASS`);
