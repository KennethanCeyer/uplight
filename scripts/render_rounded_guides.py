#!/usr/bin/env python3
"""
Render crisp, transparent-background, subtly rounded (10px), soft drop-shadowed WebP captures
for UpLight documentation and website directly from themes/tokens/uplight.json (SSOT).
Uses real executed UpStudio native captures when available, and frames all targets through
frame_real_capture.py for consistent transparent RGBA + subtle rounding + drop shadow styling.
"""
import ctypes
import json
import math
import subprocess
import tempfile
from pathlib import Path

from frame_real_capture import frame_png_with_transparent_shadow

ROOT = Path(__file__).resolve().parent.parent
DOCS_ASSETS = ROOT / "docs" / "assets"
WEB_IMAGES = ROOT / "website" / "public" / "images"
TOKENS_JSON = ROOT / "themes" / "tokens" / "uplight.json"
DOCS_ASSETS.mkdir(parents=True, exist_ok=True)
WEB_IMAGES.mkdir(parents=True, exist_ok=True)

cairo = ctypes.CDLL("libcairo.so.2")
pango = ctypes.CDLL("libpango-1.0.so.0")
pangocairo = ctypes.CDLL("libpangocairo-1.0.so.0")
gobject = ctypes.CDLL("libgobject-2.0.so.0")

c_void_p = ctypes.c_void_p
c_double = ctypes.c_double
c_int = ctypes.c_int
c_char_p = ctypes.c_char_p

cairo.cairo_image_surface_create.argtypes = [c_int, c_int, c_int]
cairo.cairo_image_surface_create.restype = c_void_p
cairo.cairo_create.argtypes = [c_void_p]
cairo.cairo_create.restype = c_void_p
cairo.cairo_destroy.argtypes = [c_void_p]
cairo.cairo_surface_destroy.argtypes = [c_void_p]
cairo.cairo_surface_write_to_png.argtypes = [c_void_p, c_char_p]
cairo.cairo_surface_write_to_png.restype = c_int
cairo.cairo_set_source_rgba.argtypes = [c_void_p, c_double, c_double, c_double, c_double]
cairo.cairo_rectangle.argtypes = [c_void_p, c_double, c_double, c_double, c_double]
cairo.cairo_arc.argtypes = [c_void_p, c_double, c_double, c_double, c_double, c_double]
cairo.cairo_new_path.argtypes = [c_void_p]
cairo.cairo_close_path.argtypes = [c_void_p]
cairo.cairo_fill.argtypes = [c_void_p]
cairo.cairo_move_to.argtypes = [c_void_p, c_double, c_double]

pangocairo.pango_cairo_create_layout.argtypes = [c_void_p]
pangocairo.pango_cairo_create_layout.restype = c_void_p
pangocairo.pango_cairo_show_layout.argtypes = [c_void_p, c_void_p]
pango.pango_font_description_from_string.argtypes = [c_char_p]
pango.pango_font_description_from_string.restype = c_void_p
pango.pango_font_description_free.argtypes = [c_void_p]
pango.pango_layout_set_font_description.argtypes = [c_void_p, c_void_p]
pango.pango_layout_set_text.argtypes = [c_void_p, c_char_p, c_int]
pango.pango_layout_get_pixel_size.argtypes = [c_void_p, ctypes.POINTER(c_int), ctypes.POINTER(c_int)]
gobject.g_object_unref.argtypes = [c_void_p]


def load_theme_tokens():
    data = json.loads(TOKENS_JSON.read_text("utf-8"))
    by_id = {t["id"]: t for t in data["themes"]}
    return by_id["uplight-dark"], by_id["uplight-light"]


def set_hex(cr, h: str, a: float = 1.0):
    h = h.lstrip("#")
    r, g, b = int(h[0:2], 16) / 255.0, int(h[2:4], 16) / 255.0, int(h[4:6], 16) / 255.0
    cairo.cairo_set_source_rgba(cr, r, g, b, a)


def round_rect(cr, x, y, w, h, r):
    rad = min(r, w * 0.5, h * 0.5)
    cairo.cairo_new_path(cr)
    cairo.cairo_arc(cr, x + w - rad, y + rad, rad, -math.pi * 0.5, 0.0)
    cairo.cairo_arc(cr, x + w - rad, y + h - rad, rad, 0.0, math.pi * 0.5)
    cairo.cairo_arc(cr, x + rad, y + h - rad, rad, math.pi * 0.5, math.pi)
    cairo.cairo_arc(cr, x + rad, y + rad, rad, math.pi, math.pi * 1.5)
    cairo.cairo_close_path(cr)


def fill_rr(cr, x, y, w, h, r, col, a=1.0):
    set_hex(cr, col, a)
    round_rect(cr, x, y, w, h, r)
    cairo.cairo_fill(cr)


def circle(cr, cx, cy, r, col, a=1.0):
    set_hex(cr, col, a)
    cairo.cairo_new_path(cr)
    cairo.cairo_arc(cr, cx, cy, r, 0.0, math.tau)
    cairo.cairo_fill(cr)


def draw_text(cr, lay, font_desc, text, x, y, col):
    set_hex(cr, col, 1.0)
    pango.pango_layout_set_font_description(lay, font_desc)
    b = text.encode("utf-8")
    pango.pango_layout_set_text(lay, b, len(b))
    cairo.cairo_move_to(cr, float(x), float(y))
    pangocairo.pango_cairo_show_layout(cr, lay)
    pw, ph = c_int(0), c_int(0)
    pango.pango_layout_get_pixel_size(lay, ctypes.byref(pw), ctypes.byref(ph))
    return pw.value


def render_raw_app_window(app_id: str, theme: dict, out_png: Path):
    """Render an edge-to-edge 1280x800 app window PNG; framing/rounding/shadow is applied separately."""
    W, H = 1280, 800
    dark = theme["mode"] == "dark"
    ui = theme["ui"]
    syn = theme["syntax"]
    ansi = theme["ansi"]

    surf = cairo.cairo_image_surface_create(0, W, H)
    cr = cairo.cairo_create(surf)
    lay = pangocairo.pango_cairo_create_layout(cr)

    f_ui = pango.pango_font_description_from_string(b"Sans 11")
    f_ui_b = pango.pango_font_description_from_string(b"Sans Bold 11")
    f_mono = pango.pango_font_description_from_string(b"DejaVu Sans Mono 11")
    f_sm = pango.pango_font_description_from_string(b"DejaVu Sans Mono 9.5")

    bg_chrome = ui["bgChrome"]
    bg_canvas = ui["bgCanvas"]
    bg_subtle = ui["bgSubtle"]
    bg_elev = ui["bgElevated"]
    bg_act = ui["bgActive"]
    fg1, fg2, fgm = ui["textPrimary"], ui["textSecondary"], ui["textMuted"]
    kw, ty, fn, st, num, prop, dec, cmt = (
        syn["keyword"], syn["type"], syn["func"], syn["string"],
        syn["number"], syn["property"], syn["decorator"], syn["comment"],
    )

    set_hex(cr, bg_chrome)
    cairo.cairo_rectangle(cr, 0, 0, W, H)
    cairo.cairo_fill(cr)

    # Window titlebar
    if app_id != "wt":
        for i, c in enumerate(("#FF5F56", "#FFBD2E", "#27C93F")):
            circle(cr, 24 + i * 20, 22, 6.0, c, 0.94)
    else:
        # Windows Terminal tab pill
        fill_rr(cr, 14, 7, 250, 32, 7.0, bg_canvas)
        draw_text(cr, lay, f_ui_b, "PowerShell 7 · UpLight", 30, 14, fg1)
        draw_text(cr, lay, f_ui, "+   —   □   ×", W - 120, 14, fg2)

    titles = {
        "iterm2": f"iTerm2  —  UpLight {'Dark' if dark else 'Light'} (.itermcolors)",
        "terminal": f"Terminal  —  zsh  —  UpLight {'Dark' if dark else 'Light'}",
        "vscode": f"Visual Studio Code  —  studio_app.up  —  UpLight {'Dark' if dark else 'Light'}",
        "wt": "",
        "jetbrains": f"IntelliJ IDEA  —  UpLight {'Dark' if dark else 'Light'} (.icls)",
    }
    if titles[app_id]:
        draw_text(cr, lay, f_ui_b, titles[app_id], 96, 13, fg2)

    if app_id in ("iterm2", "terminal", "wt"):
        fill_rr(cr, 12, 44, W - 24, H - 56, 8.0, bg_canvas)
        rows = [
            [(ansi[2], "➜  "), (ansi[4], "repos/uplight "), (ansi[6], "git:(main) "), (fg1, "uplight --audit && up test --coverage")],
            [(ansi[2], "PASS "), (fg1, "uplight-dark   "), (fg2, "40 tokens · Sky Blue signature · WCAG AA+ "), (ansi[3], "(16.2:1)")],
            [(ansi[2], "PASS "), (fg1, "uplight-light  "), (fg2, "40 tokens · Sky Blue signature · WCAG AA+ "), (ansi[3], "(16.4:1)")],
            [(ansi[2], "PASS "), (fg1, "uplight-dusk   "), (fg2, "40 tokens · Sky Blue signature · WCAG AA+ "), (ansi[3], "(15.4:1)")],
            [(ansi[2], "PASS "), (fg1, "uplight-paper  "), (fg2, "40 tokens · Sky Blue signature · WCAG AA+ "), (ansi[3], "(14.8:1)")],
            [(fgm, "")],
            [(ansi[2], "➜  "), (ansi[4], "repos/uplight "), (ansi[6], "git:(main) "), (fg1, "uplight --export themes/")],
            [(ansi[4], "exported "), (num, "36 "), (fg2, "theme files -> UpStudio, UpTerm, VS Code, iTerm2, Windows Terminal, JetBrains")],
            [(fgm, "")],
            [(ansi[2], "➜  "), (ansi[4], "repos/uplight "), (ansi[6], "git:(main) "), (fg1, "head -n 7 src/palette.up")],
            [(cmt, "# UpLight clear pastel color system — Sky Blue signature")],
            [(dec, "@export")],
            [(kw, "class "), (ty, "UpLightTheme "), (fg2, "{")],
            [(fg1, "    synKeyword: "), (ty, "str"), (fg2, " = "), (st, f"\"{kw}\""), (fg2, "  "), (cmt, "# func, class, import")],
            [(fg1, "    synFunc:    "), (ty, "str"), (fg2, " = "), (st, f"\"{fn}\""), (fg2, "  "), (cmt, "# functions & calls")],
            [(fg2, "}")],
        ]
        y = 70
        for row in rows:
            x = 36
            for col, txt in row:
                x += draw_text(cr, lay, f_mono, txt, x, y, col)
            y += 31

        # Paired 2x8 ANSI palette strip
        sy = H - 146
        fill_rr(cr, 32, sy, W - 64, 108, 8.0, bg_subtle)
        draw_text(cr, lay, f_sm, f"UPLIGHT {'DARK' if dark else 'LIGHT'} · 16-COLOR CLEAR PASTEL ANSI PALETTE", 48, sy + 12, fgm)
        sw_w = (W - 96 - 7 * 8) / 8.0
        for col_i in range(8):
            sx = 48 + col_i * (sw_w + 8.0)
            fill_rr(cr, sx, sy + 36, sw_w, 26, 5.0, ansi[col_i])
            fill_rr(cr, sx, sy + 68, sw_w, 26, 5.0, ansi[col_i + 8])
    else:
        fill_rr(cr, 12, 44, 46, H - 80, 8.0, bg_subtle)
        fill_rr(cr, 66, 44, 214, H - 80, 8.0, bg_subtle)
        fill_rr(cr, 288, 44, W - 300, H - 80, 8.0, bg_canvas)

        draw_text(cr, lay, f_sm, "EXPLORER", 82, 58, fgm)
        files = [
            ("studio_app.up", kw, True),
            ("palette.up", kw, False),
            ("exporters.up", fn, False),
            ("uplight.json", num, False),
            ("uplight.css", ty, False),
        ]
        fy = 92
        for fname, dot, sel in files:
            if sel:
                fill_rr(cr, 74, fy - 5, 198, 28, 6.0, bg_act)
            circle(cr, 88, fy + 9, 4.0, dot)
            draw_text(cr, lay, f_ui, fname, 102, fy, fg1 if sel else fg2)
            fy += 34

        # Tabs
        fill_rr(cr, 288, 44, W - 300, 38, 8.0, bg_subtle)
        fill_rr(cr, 296, 50, 156, 26, 6.0, bg_canvas)
        draw_text(cr, lay, f_ui, "studio_app.up", 312, 54, fg1)
        draw_text(cr, lay, f_ui, "palette.up", 472, 54, fgm)

        code_lines = [
            [(cmt, "# UpLight clear pastel sky-blue syntax highlighting")],
            [(kw, "import "), (fg1, "file"), (fg2, ", "), (fg1, "time")],
            [(kw, "import "), (ty, "LspClient "), (kw, "from "), (fg1, "toolchain.lsp_client")],
            [(fgm, "")],
            [(dec, "@export")],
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
        cy = 100
        for idx, row in enumerate(code_lines, 1):
            if idx == 13:
                fill_rr(cr, 298, cy - 3, W - 320, 26, 5.0, bg_elev)
            draw_text(cr, lay, f_sm, f"{idx:>2}", 308, cy + 2, fg1 if idx == 13 else fgm)
            x = 344
            for col, txt in row:
                x += draw_text(cr, lay, f_mono, txt, x, cy, col)
            cy += 29

        draw_text(cr, lay, f_sm, f"git:main   UpLight {'Dark' if dark else 'Light'}   0E 0W   LSP Ready", 18, H - 26, fg2)
        draw_text(cr, lay, f_sm, "Ln 13, Col 24   UTF-8   UP", W - 220, H - 26, fg2)

    cairo.cairo_surface_write_to_png(surf, str(out_png).encode("utf-8"))
    for f in (f_ui, f_ui_b, f_mono, f_sm):
        pango.pango_font_description_free(f)
    gobject.g_object_unref(lay)
    cairo.cairo_destroy(cr)
    cairo.cairo_surface_destroy(surf)


def main():
    dark_theme, light_theme = load_theme_tokens()
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)

        # 1. Real executed UpStudio captures -> subtle 10px rounding + soft drop shadow + transparent RGBA WebP
        up_candidates = [
            (Path("/tmp/upstudio_pastel/ide_editor_dark.png"), Path("/tmp/upstudio_pastel/ide_editor_light.png")),
            (ROOT.parent / "upstudio" / "docs" / "assets" / "ide_editor_dark.webp", ROOT.parent / "upstudio" / "docs" / "assets" / "ide_editor_light.webp"),
        ]
        for up_dark, up_light in up_candidates:
            if up_dark.exists() and up_light.exists():
                for mode, src in (("dark", up_dark), ("light", up_light)):
                    fname = f"guide_upstudio_{mode}.webp"
                    w, h = frame_png_with_transparent_shadow(
                        src,
                        DOCS_ASSETS / fname,
                        mode=mode,
                        radius=10.0,
                        target_inner_w=1280,
                        also_copy_to=WEB_IMAGES / fname,
                    )
                    print(f"framed REAL upstudio {fname} ({w}x{h} RGBA WebP, {(DOCS_ASSETS / fname).stat().st_size // 1024} KB)")
                # OG card (1200x630 solid dark slate backdrop with floating transparent UpStudio window)
                subprocess.run(
                    [
                        "ffmpeg", "-y", "-v", "error",
                        "-f", "lavfi", "-i", "color=c=0x0D1017:s=1200x630",
                        "-i", str(DOCS_ASSETS / "guide_upstudio_dark.webp"),
                        "-filter_complex", "[1:v]scale=1120:-1:flags=lanczos[fg];[0:v][fg]overlay=(W-w)/2:(H-h)/2:format=auto",
                        "-frames:v", "1",
                        str(ROOT / "website" / "public" / "og-image.png"),
                    ],
                    check=True,
                )
                print("saved website/public/og-image.png (1200x630)")
                break

        # 2. Target app previews (SSOT palette -> subtle 10px rounding + soft drop shadow + transparent RGBA WebP)
        for app_id in ("iterm2", "vscode", "wt", "jetbrains", "terminal"):
            for mode, th in (("dark", dark_theme), ("light", light_theme)):
                raw_png = tmp / f"raw_{app_id}_{mode}.png"
                render_raw_app_window(app_id, th, raw_png)
                fname = f"guide_{app_id}_{mode}.webp"
                w, h = frame_png_with_transparent_shadow(
                    raw_png,
                    DOCS_ASSETS / fname,
                    mode=mode,
                    radius=10.0,
                    target_inner_w=1280,
                    also_copy_to=WEB_IMAGES / fname,
                )
                print(f"framed {fname} ({w}x{h} RGBA WebP, {(DOCS_ASSETS / fname).stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
