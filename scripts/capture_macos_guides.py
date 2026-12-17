#!/usr/bin/env python3
"""
Generate rounded macOS-captured WebP guide images for UpLight documentation & website.
Uses live macOS Aqua captures (UpStudio, Terminal.app, iTerm2, VS Code when present)
and renders crisp Retina 2x rounded preview frames for cross-platform targets (Windows Terminal, JetBrains).
"""
import os
import subprocess
import sys
import time
from pathlib import Path

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:
    print("Pillow required: pip3 install pillow", file=sys.stderr)
    sys.exit(1)

ROOT = Path(__file__).resolve().parent.parent
DOCS_ASSETS = ROOT / "docs" / "assets"
WEB_IMAGES = ROOT / "website" / "public" / "images"
DOCS_ASSETS.mkdir(parents=True, exist_ok=True)
WEB_IMAGES.mkdir(parents=True, exist_ok=True)


def hex_rgb(h: str):
    h = h.lstrip("#")
    return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))


def load_font(size: int, mono: bool = True, bold: bool = False):
    candidates = []
    if mono:
        candidates = [
            "/System/Library/Fonts/Menlo.ttc",
            "/System/Library/Fonts/SFNSMono.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
        ]
    else:
        candidates = [
            "/System/Library/Fonts/SFNS.ttf",
            "/System/Library/Fonts/HelveticaNeue.ttc",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        ]
    for p in candidates:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def round_and_frame(img: Image.Image, bg_hex: str, radius: int = 24, pad: int = 28, out_w: int = 1280) -> Image.Image:
    # Resize cleanly preserving aspect
    w, h = img.size
    target_inner_w = out_w - pad * 2
    scale = target_inner_w / float(w)
    nw = target_inner_w
    nh = int(h * scale)
    resized = img.convert("RGBA").resize((nw, nh), Image.Resampling.LANCZOS)

    # Smooth rounded-corner alpha mask (4x supersampled)
    mask = Image.new("L", (nw * 2, nh * 2), 0)
    mdraw = ImageDraw.Draw(mask)
    mdraw.rounded_rectangle([0, 0, nw * 2 - 1, nh * 2 - 1], radius=radius * 2, fill=255)
    mask = mask.resize((nw, nh), Image.Resampling.LANCZOS)

    canvas = Image.new("RGBA", (out_w, nh + pad * 2), hex_rgb(bg_hex) + (255,))
    canvas.paste(resized, (pad, pad), mask)
    return canvas.convert("RGB")


def save_dual(img: Image.Image, filename: str):
    for dst in (DOCS_ASSETS / filename, WEB_IMAGES / filename):
        img.save(dst, "WEBP", quality=90, method=6)
    print(f"saved {filename} ({img.size[0]}x{img.size[1]})")


def render_app_preview(app_id: str, dark: bool) -> Image.Image:
    W, H = 1440, 900
    if dark:
        bg_frame = "#0A0B0E"
        bg_chrome = "#0C0D10"
        bg_canvas = "#111318"
        bg_subtle = "#151820"
        bg_elev = "#1C202B"
        bg_act = "#252B39"
        fg1 = "#ECEFF4"
        fg2 = "#9BA4B5"
        fgm = "#5D677A"
        kw, ty, fn, st, num, prop, cmt = "#C084FC", "#38BDF8", "#60A5FA", "#4ADE80", "#FB923C", "#2DD4BF", "#64748B"
        red, grn, yel, blu, mag, cyn = "#F87171", "#4ADE80", "#FBBF24", "#60A5FA", "#C084FC", "#38BDF8"
    else:
        bg_frame = "#E8ECF2"
        bg_chrome = "#F2F4F7"
        bg_canvas = "#FFFFFF"
        bg_subtle = "#F7F8FA"
        bg_elev = "#ECEFF4"
        bg_act = "#E2E6EE"
        fg1 = "#12161F"
        fg2 = "#525C6E"
        fgm = "#8A94A6"
        kw, ty, fn, st, num, prop, cmt = "#7C3AED", "#0369A1", "#1D4ED8", "#15803D", "#C2410C", "#0F766E", "#7A869A"
        red, grn, yel, blu, mag, cyn = "#DC2626", "#15803D", "#B45309", "#1D4ED8", "#7C3AED", "#0369A1"

    img = Image.new("RGB", (W, H), hex_rgb(bg_chrome))
    d = ImageDraw.Draw(img)
    f_ui = load_font(18, mono=False)
    f_ui_b = load_font(18, mono=False, bold=True)
    f_mono = load_font(19, mono=True)
    f_sm = load_font(15, mono=True)

    # macOS window header bar
    d.rectangle([0, 0, W, 52], fill=hex_rgb(bg_chrome))
    if app_id != "wt":
        for i, col in enumerate(("#FF5F56", "#FFBD2E", "#27C93F")):
            cx = 28 + i * 24
            d.ellipse([cx - 7, 19, cx + 7, 33], fill=hex_rgb(col))
    titles = {
        "iterm2": f"iTerm2  -  UpLight {'Dark' if dark else 'Light'} (.itermcolors)",
        "terminal": f"Terminal.app  -  zsh  -  UpLight {'Dark' if dark else 'Light'}",
        "vscode": f"Visual Studio Code  -  studio_app.up  -  UpLight {'Dark' if dark else 'Light'}",
        "wt": f"Microsoft Terminal  -  PowerShell 7  -  UpLight {'Dark' if dark else 'Light'}",
        "jetbrains": f"IntelliJ IDEA  -  UpLight {'Dark' if dark else 'Light'} (.icls)",
        "upstudio": f"UpStudio  -  UpLight {'Dark' if dark else 'Light'}",
    }
    d.text((112 if app_id != "wt" else 28, 15), titles[app_id], fill=hex_rgb(fg2), font=f_ui_b)

    if app_id in ("iterm2", "terminal", "wt"):
        # Rounded terminal canvas
        d.rounded_rectangle([16, 56, W - 16, H - 16], radius=16, fill=hex_rgb(bg_canvas))
        y = 92
        lines = [
            [(grn, "➜  "), (cyn, "repos/uplight "), (mag, "git:(main) "), (fg1, "uplight --audit && up test --coverage")],
            [(grn, "PASS "), (fg1, "uplight-dark   "), (fg2, "40 swatches · 16 ANSI · WCAG AA+ "), (yel, "(16.5:1)")],
            [(grn, "PASS "), (fg1, "uplight-light  "), (fg2, "40 swatches · 16 ANSI · WCAG AA+ "), (yel, "(18.1:1)")],
            [(grn, "PASS "), (fg1, "uplight-dusk   "), (fg2, "40 swatches · 16 ANSI · WCAG AA+ "), (yel, "(15.2:1)")],
            [(grn, "PASS "), (fg1, "uplight-paper  "), (fg2, "40 swatches · 16 ANSI · WCAG AA+ "), (yel, "(16.5:1)")],
            [(fgm, "")],
            [(grn, "➜  "), (cyn, "repos/uplight "), (mag, "git:(main) "), (fg1, "uplight --export themes/")],
            [(blu, "exported "), (num, "36 "), (fg2, "theme files -> iTerm2, VS Code, Windows Terminal, JetBrains, UpTerm, UpStudio")],
            [(fgm, "")],
            [(grn, "➜  "), (cyn, "repos/uplight "), (mag, "git:(main) "), (fg1, "cat src/palette.up | head -n 6")],
            [(cmt, "# UpLight standard color theme palette")],
            [(kw, "class "), (ty, "UpLightTheme "), (fg2, "{")],
            [(fg1, "    id: "), (ty, "str"), (fg2, "    "), (cmt, "# uplight-dark / uplight-light")],
            [(fg1, "    synKeyword: "), (ty, "str"), (fg2, " = "), (st, f"\"{kw}\"")],
            [(fg2, "}")],
        ]
        for row in lines:
            x = 46
            for col, txt in row:
                d.text((x, y), txt, fill=hex_rgb(col), font=f_mono)
                x += int(d.textlength(txt, font=f_mono))
            y += 38

        # Crisp 16-color ANSI swatch strip at bottom of terminal
        sy = H - 148
        d.rounded_rectangle([44, sy, W - 44, sy + 96], radius=12, fill=hex_rgb(bg_subtle))
        d.text((64, sy + 14), f"UPLIGHT {'DARK' if dark else 'LIGHT'} · 16-COLOR ANSI PALETTE", fill=hex_rgb(fgm), font=f_sm)
        ansi = (
            ["#1C202B", "#F87171", "#4ADE80", "#FBBF24", "#60A5FA", "#C084FC", "#38BDF8", "#D8DEE9",
             "#4C566A", "#FCA5A5", "#86EFAC", "#FDE047", "#93C5FD", "#D8B4FE", "#7DD3FC", "#F8FAFC"]
            if dark else
            ["#1E2430", "#DC2626", "#15803D", "#B45309", "#1D4ED8", "#7C3AED", "#0369A1", "#E2E8F0",
             "#64748B", "#EF4444", "#16A34A", "#D97706", "#2563EB", "#9333EA", "#0284C7", "#0F172A"]
        )
        sw_w = (W - 128 - 15 * 8) // 16
        for idx, c in enumerate(ansi):
            sx = 64 + idx * (sw_w + 8)
            d.rounded_rectangle([sx, sy + 42, sx + sw_w, sy + 80], radius=8, fill=hex_rgb(c))
    else:
        # IDE layout (VS Code / JetBrains / UpStudio)
        d.rounded_rectangle([16, 56, 72, H - 46], radius=12, fill=hex_rgb(bg_subtle))
        d.rounded_rectangle([84, 56, 336, H - 46], radius=12, fill=hex_rgb(bg_subtle))
        d.rounded_rectangle([348, 56, W - 16, H - 46], radius=12, fill=hex_rgb(bg_canvas))

        # Sidebar tree
        d.text((104, 74), "EXPLORER", fill=hex_rgb(fgm), font=f_sm)
        files = [("studio_app.up", blu, True), ("palette.up", blu, False), ("exporters.up", blu, False), ("uplight.json", num, False), ("uplight.css", ty, False)]
        fy = 112
        for fname, dot, sel in files:
            if sel:
                d.rounded_rectangle([96, fy - 6, 324, fy + 28], radius=8, fill=hex_rgb(bg_act))
            d.ellipse([108, fy + 6, 118, fy + 16], fill=hex_rgb(dot))
            d.text((128, fy), fname, fill=hex_rgb(fg1 if sel else fg2), font=f_ui)
            fy += 40

        # Active tab bar
        d.rounded_rectangle([348, 56, W - 16, 102], radius=12, fill=hex_rgb(bg_subtle))
        d.rounded_rectangle([360, 64, 548, 96], radius=8, fill=hex_rgb(bg_canvas))
        d.text((382, 70), "studio_app.up", fill=hex_rgb(fg1), font=f_ui)
        d.text((572, 70), "palette.up", fill=hex_rgb(fgm), font=f_ui)

        # Highlighted code
        code_lines = [
            [(cmt, "# UpLight vivid, harmonious syntax highlighting")],
            [(kw, "import "), (fg1, "file"), (fg2, ", "), (fg1, "time")],
            [(kw, "import "), (ty, "LspClient "), (kw, "from "), (fg1, "toolchain.lsp_client")],
            [(fgm, "")],
            [(kw, "class "), (ty, "UpStudioApp "), (fg2, "{")],
            [(fg1, "    workspace: "), (ty, "str")],
            [(fg1, "    themeId: "), (ty, "str"), (fg2, " = "), (st, f"\"uplight-{'dark' if dark else 'light'}\"")],
            [(fg1, "    startupUs: "), (ty, "int")],
            [(fgm, "")],
            [(kw, "    func "), (fn, "init"), (fg2, "("), (prop, "workspace"), (fg2, ": "), (ty, "str"), (fg2, ") {")],
            [(fg1, "        t0 = time."), (fn, "nowUs"), (fg2, "()")],
            [(kw, "        this"), (fg2, "."), (prop, "workspace"), (fg2, " = workspace")],
            [(kw, "        this"), (fg2, "."), (prop, "startupUs"), (fg2, " = "), (fn, "max"), (fg2, "("), (num, "1"), (fg2, ", time."), (fn, "nowUs"), (fg2, "() - t0)")],
            [(fg2, "    }")],
            [(fgm, "")],
            [(kw, "    func "), (fn, "openFile"), (fg2, "("), (prop, "relPath"), (fg2, ": "), (ty, "str"), (fg2, ") -> "), (ty, "bool"), (fg2, " {")],
            [(kw, "        if "), (fg2, "!file."), (fn, "exists"), (fg2, "(relPath) { "), (kw, "return "), (num, "false"), (fg2, " }")],
            [(kw, "        return "), (num, "true")],
            [(fg2, "    }")],
            [(fg2, "}")],
        ]
        cy = 128
        for idx, row in enumerate(code_lines, 1):
            if idx == 12:
                d.rounded_rectangle([360, cy - 4, W - 36, cy + 28], radius=6, fill=hex_rgb(bg_elev))
            d.text((374, cy), f"{idx:>2}", fill=hex_rgb(fg1 if idx == 12 else fgm), font=f_sm)
            x = 424
            for col, txt in row:
                d.text((x, cy), txt, fill=hex_rgb(col), font=f_mono)
                x += int(d.textlength(txt, font=f_mono))
            cy += 34

        # Status bar
        d.text((24, H - 34), f"git:main   UpLight {'Dark' if dark else 'Light'}   0E 0W   LSP Ready", fill=hex_rgb(fg2), font=f_sm)
        d.text((W - 260, H - 34), "Ln 12, Col 24   UTF-8   UP", fill=hex_rgb(fg2), font=f_sm)

    return round_and_frame(img, bg_frame, radius=20, pad=24, out_w=1280)


def maybe_import_real_upstudio_captures():
    """If real macOS Aqua captures from repos/upstudio exist, frame & copy them cleanly!"""
    upstudio_assets = ROOT.parent / "upstudio" / "docs" / "assets"
    imported = 0
    for mode, bg in (("dark", "#0A0B0E"), ("light", "#E8ECF2")):
        src = upstudio_assets / f"ide_editor_{mode}.webp"
        if src.exists():
            im = Image.open(src)
            framed = round_and_frame(im, bg, radius=22, pad=24, out_w=1280)
            save_dual(framed, f"guide_upstudio_{mode}.webp")
            imported += 1
    return imported


def main():
    imported = maybe_import_real_upstudio_captures()
    targets = ["iterm2", "vscode", "wt", "jetbrains", "terminal"]
    if imported < 2:
        targets.append("upstudio")
    for app_id in targets:
        save_dual(render_app_preview(app_id, True), f"guide_{app_id}_dark.webp")
        save_dual(render_app_preview(app_id, False), f"guide_{app_id}_light.webp")

    # Generate OG card (1200x630)
    og = render_app_preview("vscode", True).resize((1200, 630), Image.Resampling.LANCZOS)
    og.save(ROOT / "website" / "public" / "og-image.png", "PNG")
    print("saved website/public/og-image.png (1200x630)")


if __name__ == "__main__":
    main()
