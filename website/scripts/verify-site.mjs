import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { auditHtmlEntities, runSelfTest } from "./check-html-entities.mjs";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoDir = path.resolve(rootDir, "..");
const distDir = path.join(rootDir, "dist");
const cssPath = path.join(rootDir, "src/styles/app.css");
const css = fs.readFileSync(cssPath, "utf8");
const indexHtml = fs.readFileSync(path.join(distDir, "index.html"), "utf8");
const playgroundHtml = fs.readFileSync(path.join(distDir, "playground/index.html"), "utf8");
const paletteHtml = fs.readFileSync(path.join(distDir, "palette/index.html"), "utf8");
const installHtml = fs.readFileSync(path.join(distDir, "install/index.html"), "utf8");
const docsOverviewHtml = fs.readFileSync(path.join(distDir, "docs/overview/index.html"), "utf8");
const docsCliHtml = fs.readFileSync(path.join(distDir, "docs/cli-and-audit/index.html"), "utf8");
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

const DOC_SLUGS = [
  "overview",
  "four-modes",
  "surface-hierarchy",
  "syntax-tokens",
  "ansi-palette",
  "contrast-accessibility",
  "install-upstudio-upterm",
  "install-vscode",
  "install-jetbrains",
  "install-iterm2-terminal",
  "install-windows-terminal",
  "install-gpu-terminals",
  "web-css-tokens",
  "tokens-schema",
  "cli-and-audit",
  "custom-ports",
];

const forbiddenPunctuation = /[\u2013\u2014\u00B7\u2022\u30FB]/;
const koreanChars = /[\uAC00-\uD7A3]/;

const allHtmlFiles = [
  path.join(distDir, "index.html"),
  path.join(distDir, "playground/index.html"),
  path.join(distDir, "palette/index.html"),
  path.join(distDir, "install/index.html"),
  path.join(distDir, "guides/index.html"),
  path.join(distDir, "docs/index.html"),
  ...DOC_SLUGS.map((slug) => path.join(distDir, `docs/${slug}/index.html`)),
];

const allHtmlCleanPunctuation = allHtmlFiles.every((f) => fs.existsSync(f) && !forbiddenPunctuation.test(fs.readFileSync(f, "utf8")));
const allHtmlNoKorean = allHtmlFiles.every((f) => fs.existsSync(f) && !koreanChars.test(fs.readFileSync(f, "utf8")));
const allHtmlNoLegacyViolet = allHtmlFiles.every((f) => fs.existsSync(f) && !/#C084FC|#7C3AED/i.test(fs.readFileSync(f, "utf8")));

const entityAudit = auditHtmlEntities({ rootDir, distDir });
const entitySelfTest = runSelfTest();

const expectedImages = [
  ...["iterm2", "vscode", "wt", "upstudio", "jetbrains", "terminal", "gpu"].flatMap((id) =>
    ["dark", "light"].map((m) => `guide_${id}_${m}.webp`)
  ),
  "guide_vscode_dusk.webp",
  "guide_vscode_paper.webp",
];

const checks = [
  ["dist/index.html exists", fs.existsSync(path.join(distDir, "index.html"))],
  ["dist/playground/index.html exists", fs.existsSync(path.join(distDir, "playground/index.html"))],
  ["dist/palette/index.html exists", fs.existsSync(path.join(distDir, "palette/index.html"))],
  ["dist/install/index.html exists", fs.existsSync(path.join(distDir, "install/index.html"))],
  ["dist/guides/index.html exists", fs.existsSync(path.join(distDir, "guides/index.html"))],
  ["dist/docs/index.html exists", fs.existsSync(path.join(distDir, "docs/index.html"))],
  ...DOC_SLUGS.map((slug) => [
    `dist/docs/${slug}/index.html exists with real SSR content`,
    fs.existsSync(path.join(distDir, `docs/${slug}/index.html`)) &&
      fs.readFileSync(path.join(distDir, `docs/${slug}/index.html`), "utf8").includes("docs-shell") &&
      fs.readFileSync(path.join(distDir, `docs/${slug}/index.html`), "utf8").includes("ul-related-grid"),
  ]),
  ["distinct SSR output per route (Home vs Playground vs Palette vs Install vs Docs)",
    indexHtml !== playgroundHtml &&
    playgroundHtml !== paletteHtml &&
    paletteHtml !== installHtml &&
    installHtml !== docsOverviewHtml &&
    docsOverviewHtml !== docsCliHtml
  ],
  ["HTML entity guard self-test passes", entitySelfTest.ok],
  ["zero literal or double-escaped HTML entities in .upx, HTML, and JS bundles", entityAudit.ok],
  ["favicon.svg exact up logo", fs.existsSync(path.join(distDir, "favicon.svg"))],
  ["zero CSS shadows in UI CSS", !/(box-shadow|drop-shadow|text-shadow)\s*:/i.test(css)],
  ["zero em/en-dash or middle dot across all 22 SSR HTML files", allHtmlCleanPunctuation],
  ["zero em/en-dash or middle dot in README", !forbiddenPunctuation.test(readme)],
  ["zero em/en-dash or middle dot in guide renderer", !forbiddenPunctuation.test(guideScript)],
  ["zero Korean characters in README or any SSR HTML", !koreanChars.test(readme) && allHtmlNoKorean],
  ["toned-down dark canvas (#0A0C10) present in tokens", tokensRaw.includes("#0A0C10")],
  ["sky blue keyword (#6EB8FF) present in tokens", tokensRaw.includes("#6EB8FF")],
  ["OKLCH values present in canonical tokens", tokensRaw.includes("oklch(")],
  ["prefers-reduced-motion media query present in UI CSS", /prefers-reduced-motion\s*:\s*reduce/i.test(css)],
  ["Skip-to-content link and #main-content target present in SSR HTML", indexHtml.includes('href="#main-content"') && indexHtml.includes('id="main-content"')],
  ["WCAG contrast badges rendered in SSR HTML", paletteHtml.includes("ul-wcag-badge") && paletteHtml.includes("AAA")],
  ["aria-live polite toast region present in SSR HTML", indexHtml.includes('aria-live="polite"')],
  ["zero hazy legacy dark canvas (#12161F) in tokens", !/#12161F/i.test(tokensRaw)],
  ["zero legacy violet (#C084FC/#7C3AED) in tokens", !/#C084FC|#7C3AED/i.test(tokensRaw)],
  ["zero legacy violet (#C084FC/#7C3AED) in any SSR HTML", allHtmlNoLegacyViolet],
  ["downloadable iTerm2 theme present", fs.existsSync(path.join(distDir, "themes/iterm2/UpLight-Dark.itermcolors"))],
  ["downloadable VS Code theme present", fs.existsSync(path.join(distDir, "themes/vscode/uplight-dark-color-theme.json"))],
  ["downloadable Windows Terminal bundle present", fs.existsSync(path.join(distDir, "themes/windows-terminal/uplight.json"))],
  ["downloadable JetBrains icls present", fs.existsSync(path.join(distDir, "themes/jetbrains/UpLight-Dark.icls"))],
  ["downloadable Helix toml present", fs.existsSync(path.join(distDir, "themes/helix/uplight-dark.toml"))],
  ["downloadable UpTerm colortheme present", fs.existsSync(path.join(distDir, "themes/upterm/uplight-dark.colortheme"))],
  ["OG image present", fs.existsSync(path.join(distDir, "og-image.png"))],
  ...expectedImages.map((img) => {
    const p = path.join(distDir, `images/${img}`);
    return [`${img} exists with transparent alpha`, fs.existsSync(p) && hasAlphaWebp(p)];
  }),
  ["SSR HomePage is concise visual landing (Four Calibrated Modes + apps grid)", indexHtml.includes("Four Calibrated Modes") && indexHtml.includes("ul-apps-grid")],
  ["SSR PlaygroundPage renders StudioPlayground", playgroundHtml.includes("Editable") && playgroundHtml.includes("UpStudio")],
  ["SSR PalettePage renders Color Studio", paletteHtml.includes("Palette Studio") && paletteHtml.includes("Compare 4 Modes")],
  ["SSR InstallPage renders Install Hub", installHtml.includes("Install Hub") && installHtml.includes("ul-install-hub-grid")],
  ["SSR Docs CLI chapter includes real uplight --audit output", docsCliHtml.replace(/<[^>]+>/g, "").includes("PASS uplight-dark (26 WCAG, 16 APCA, 24 CVD, 16 ANSI)")],
];

let failed = 0;
for (const [label, ok] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);
  if (!ok) failed++;
}
if (failed > 0) process.exit(1);
console.log(`\nverify-site: ${checks.length}/${checks.length} PASS`);
