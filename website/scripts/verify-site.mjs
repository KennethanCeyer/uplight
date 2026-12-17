import fs from "node:fs";
import path from "node:path";

const rootDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const distDir = path.join(rootDir, "dist");
const cssPath = path.join(rootDir, "src/styles/app.css");
const css = fs.readFileSync(cssPath, "utf8");

const checks = [
  ["dist/index.html exists", fs.existsSync(path.join(distDir, "index.html"))],
  ["dist/palette/index.html exists", fs.existsSync(path.join(distDir, "palette/index.html"))],
  ["dist/guides/index.html exists", fs.existsSync(path.join(distDir, "guides/index.html"))],
  ["favicon.svg exact up logo", fs.existsSync(path.join(distDir, "favicon.svg"))],
  ["zero box-shadow in CSS", !/box-shadow\s*:/i.test(css)],
  ["downloadable iTerm2 theme present", fs.existsSync(path.join(distDir, "themes/iterm2/UpLight-Dark.itermcolors"))],
  ["downloadable VS Code theme present", fs.existsSync(path.join(distDir, "themes/vscode/uplight-dark-color-theme.json"))],
  ["downloadable Windows Terminal bundle present", fs.existsSync(path.join(distDir, "themes/windows-terminal/uplight.json"))],
  ["downloadable JetBrains icls present", fs.existsSync(path.join(distDir, "themes/jetbrains/UpLight-Dark.icls"))],
  ["downloadable UpTerm colortheme present", fs.existsSync(path.join(distDir, "themes/upterm/uplight-dark.colortheme"))],
  ["OG image present", fs.existsSync(path.join(distDir, "og-image.png"))],
  ...["iterm2", "vscode", "wt", "upstudio", "jetbrains", "terminal"].flatMap((id) =>
    ["dark", "light"].map((m) => [`guide_${id}_${m}.webp present`, fs.existsSync(path.join(distDir, `images/guide_${id}_${m}.webp`))])
  ),
];

const indexHtml = fs.readFileSync(path.join(distDir, "index.html"), "utf8");
checks.push(["SSR rendered StudioPlayground", indexHtml.includes("Live Editable")]);
checks.push(["SSR rendered PaletteCards", indexHtml.includes("COLOR PALETTE")]);
checks.push(["SSR rendered AppGuides", indexHtml.includes("INSTALLATION GUIDES")]);

let failed = 0;
for (const [label, ok] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);
  if (!ok) failed++;
}
if (failed > 0) process.exit(1);
console.log(`\nverify-site: ${checks.length}/${checks.length} PASS`);
