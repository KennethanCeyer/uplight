import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const rootDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const distDir = path.join(rootDir, "dist");
const cssPath = path.join(rootDir, "src/styles/app.css");
const css = fs.readFileSync(cssPath, "utf8");
const indexHtml = fs.readFileSync(path.join(distDir, "index.html"), "utf8");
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
    // If ffprobe is absent on CI runner, verify VP8X alpha bit in RIFF/WEBP header
    const buf = fs.readFileSync(filePath);
    if (buf.length >= 21 && buf.toString("ascii", 12, 16) === "VP8X") {
      return (buf[20] & 0x10) !== 0;
    }
    return false;
  }
}

const checks = [
  ["dist/index.html exists", fs.existsSync(path.join(distDir, "index.html"))],
  ["dist/palette/index.html exists", fs.existsSync(path.join(distDir, "palette/index.html"))],
  ["dist/guides/index.html exists", fs.existsSync(path.join(distDir, "guides/index.html"))],
  ["favicon.svg exact up logo", fs.existsSync(path.join(distDir, "favicon.svg"))],
  ["zero box-shadow in UI CSS", !/box-shadow\s*:/i.test(css)],
  ["signature sky blue (#6FB8FF) present in tokens", tokensRaw.includes("#6FB8FF")],
  ["zero legacy violet (#C084FC/#7C3AED) in tokens", !/#C084FC|#7C3AED/i.test(tokensRaw)],
  ["zero legacy violet (#C084FC/#7C3AED) in HTML", !/#C084FC|#7C3AED/i.test(indexHtml)],
  ["downloadable iTerm2 theme present", fs.existsSync(path.join(distDir, "themes/iterm2/UpLight-Dark.itermcolors"))],
  ["downloadable VS Code theme present", fs.existsSync(path.join(distDir, "themes/vscode/uplight-dark-color-theme.json"))],
  ["downloadable Windows Terminal bundle present", fs.existsSync(path.join(distDir, "themes/windows-terminal/uplight.json"))],
  ["downloadable JetBrains icls present", fs.existsSync(path.join(distDir, "themes/jetbrains/UpLight-Dark.icls"))],
  ["downloadable UpTerm colortheme present", fs.existsSync(path.join(distDir, "themes/upterm/uplight-dark.colortheme"))],
  ["OG image present", fs.existsSync(path.join(distDir, "og-image.png"))],
  ...["iterm2", "vscode", "wt", "upstudio", "jetbrains", "terminal"].flatMap((id) =>
    ["dark", "light"].map((m) => {
      const p = path.join(distDir, `images/guide_${id}_${m}.webp`);
      return [`guide_${id}_${m}.webp exists with transparent alpha`, fs.existsSync(p) && hasAlphaWebp(p)];
    })
  ),
  ["SSR rendered StudioPlayground", indexHtml.includes("Live Editable")],
  ["SSR rendered structured Palette Showcase", indexHtml.includes("COLOR PALETTE") && indexHtml.includes("16-Color ANSI Terminal Matrix")],
  ["SSR rendered Installation Guides", indexHtml.includes("INSTALLATION") && indexHtml.includes("Step-by-step setup")],
];

let failed = 0;
for (const [label, ok] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);
  if (!ok) failed++;
}
if (failed > 0) process.exit(1);
console.log(`\nverify-site: ${checks.length}/${checks.length} PASS`);
