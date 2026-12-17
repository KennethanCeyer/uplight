#!/usr/bin/env python3
"""
Render crisp Retina 2x rounded macOS guide WebP captures for UpLight docs & website
using system Cairo + Pango via ctypes and ffmpeg libwebp (zero external pip dependencies).
"""
import ctypes
import math
import os
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOCS_ASSETS = ROOT / "docs" / "assets"
WEB_IMAGES = ROOT / "website" / "public" / "images"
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
cairo.cairo_image_surface_create_from_png.argtypes = [c_char_p]
cairo.cairo_image_surface_create_from_png.restype = c_void_p
cairo.cairo_image_surface_get_width.argtypes = [c_void_p]
cairo.cairo_image_surface_get_width.restype = c_int
cairo.cairo_image_surface_get_height.argtypes = [c_void_p]
cairo.cairo_image_surface_get_height.restype = c_int
cairo.cairo_create.argtypes = [c_void_p]
cairo.cairo_create.restype = c_void_p
cairo.cairo_destroy.argtypes = [c_void_p]
cairo.cairo_surface_destroy.argtypes = [c_void_p]
cairo.cairo_surface_write_to_png.argtypes = [c_void_p, c_char_p]
cairo.cairo_surface_write_to_png.restype = c_int
cairo.cairo_set_source_rgba.argtypes = [c_void_p, c_double, c_double, c_double, c_double]
cairo.cairo_set_source_surface.argtypes = [c_void_p, c_void_p, c_double, c_double]
cairo.cairo_rectangle.argtypes = [c_void_p, c_double, c_double, c_double, c_double]
cairo.cairo_arc.argtypes = [c_void_p, c_double, c_double, c_double, c_double, c_double]
cairo.cairo_new_path.argtypes = [c_void_p]
cairo.cairo_close_path.argtypes = [c_void_p]
cairo.cairo_fill.argtypes = [c_void_p]
cairo.cairo_paint.argtypes = [c_void_p]
cairo.cairo_clip.argtypes = [c_void_p]
cairo.cairo_save.argtypes = [c_void_p]
cairo.cairo_restore.argtypes = [c_void_p]
cairo.cairo_scale.argtypes = [c_void_p, c_double, c_double]
cairo.cairo_translate.argtypes = [c_void_p, c_double, c_double]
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


def save_png_as_webp(png_path: Path, filename: str):
    out_docs = DOCS_ASSETS / filename
    out_web = WEB_IMAGES / filename
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(png_path), "-c:v", "libwebp", "-quality", "90", "-compression_level", "6", str(out_docs)],
        check=True,
    )
    out_web.write_bytes(out_docs.read_bytes())
    print(f"saved {filename} ({out_docs.stat().st_size // 1024} KB)")


def frame_existing_png(src_png: Path, bg_frame: str, out_name: str, tmp_dir: Path):
    W, H = 1280, 800
    pad = 24
    surf = cairo.cairo_image_surface_create(0, W, H)
    cr = cairo.cairo_create(surf)
    set_hex(cr, bg_frame)
    cairo.cairo_rectangle(cr, 0, 0, W, H)
    cairo.cairo_fill(cr)

    src = cairo.cairo_image_surface_create_from_png(str(src_png).encode("utf-8"))
    sw = cairo.cairo_image_surface_get_width(src)
    sh = cairo.cairo_image_surface_get_height(src)
    iw, ih = W - pad * 2, H - pad * 2

    cairo.cairo_save(cr)
    round_rect(cr, pad, pad, iw, ih, 18.0)
    cairo.cairo_clip(cr)
    cairo.cairo_translate(cr, pad, pad)
    cairo.cairo_scale(cr, iw / float(sw), ih / float(sh))
    cairo.cairo_set_source_surface(cr, src, 0, 0)
    cairo.cairo_paint(cr)
    cairo.cairo_restore(cr)

    out_png = tmp_dir / f"{out_name}.png"
    cairo.cairo_surface_write_to_png(surf, str(out_png).encode("utf-8"))
    cairo.cairo_surface_destroy(src)
    cairo.cairo_destroy(cr)
    cairo.cairo_surface_destroy(surf)
    save_png_as_webp(out_png, out_name)
    return out_png


def render_app_guide(app_id: str, dark: bool, tmp_dir: Path):
    W, H = 1280, 800
    pad = 24
    surf = cairo.cairo_image_surface_create(0, W, H)
    cr = cairo.cairo_create(surf)
    lay = pangocairo.pango_cairo_create_layout(cr)

    f_ui = pango.pango_font_description_from_string(b"Sans 11")
    f_ui_b = pango.pango_font_description_from_string(b"Sans Bold 11")
    f_mono = pango.pango_font_description_from_string(b"DejaVu Sans Mono 11")
    f_sm = pango.pango_font_description_from_string(b"DejaVu Sans Mono 9.5")

    if dark:
        bg_frame, bg_chrome, bg_canvas, bg_subtle, bg_elev, bg_act = "#090A0D", "#0C0D10", "#111318", "#151820", "#1C202B", "#252B39"
        fg1, fg2, fgm = "#ECEFF4", "#9BA4B5", "#5D677A"
        kw, ty, fn, st, num, prop, cmt = "#C084FC", "#38BDF8", "#60A5FA", "#4ADE80", "#FB923C", "#2DD4BF", "#64748B"
        ansi = ["#1C202B", "#F87171", "#4ADE80", "#FBBF24", "#60A5FA", "#C084FC", "#38BDF8", "#D8DEE9",
                "#4C566A", "#FCA5A5", "#86EFAC", "#FDE047", "#93C5FD", "#D8B4FE", "#7DD3FC", "#F8FAFC"]
    else:
        bg_frame, bg_chrome, bg_canvas, bg_subtle, bg_elev, bg_act = "#E8ECF2", "#F2F4F7", "#FFFFFF", "#F7F8FA", "#ECEFF4", "#E2E6EE"
        fg1, fg2, fgm = "#12161F", "#525C6E", "#8A94A6"
        kw, ty, fn, st, num, prop, cmt = "#7C3AED", "#0369A1", "#1D4ED8", "#15803D", "#C2410C", "#0F766E", "#7A869A"
        ansi = ["#1E2430", "#DC2626", "#15803D", "#B45309", "#1D4ED8", "#7C3AED", "#0369A1", "#E2E8F0",
                "#64748B", "#EF4444", "#16A34A", "#D97706", "#2563EB", "#9333EA", "#0284C7", "#0F172A"]

    # Clean backdrop
    set_hex(cr, bg_frame)
    cairo.cairo_rectangle(cr, 0, 0, W, H)
    cairo.cairo_fill(cr)

    # Rounded macOS / Terminal window frame
    wx, wy, ww, wh = pad, pad, W - pad * 2, H - pad * 2
    fill_rr(cr, wx, wy, ww, wh, 18.0, bg_chrome)

    # Window titlebar
    if app_id != "wt":
        for i, c in enumerate(("#FF5F56", "#FFBD2E", "#27C93F")):
            circle(cr, wx + 24 + i * 20, wy + 22, 6.0, c, 0.94)
    titles = {
        "iterm2": f"iTerm2  -  UpLight {'Dark' if dark else 'Light'} (.itermcolors)",
        "terminal": f"Terminal.app  -  zsh  -  UpLight {'Dark' if dark else 'Light'}",
        "vscode": f"Visual Studio Code  -  studio_app.up  -  UpLight {'Dark' if dark else 'Light'}",
        "wt": f"Microsoft Terminal  -  PowerShell 7  -  UpLight {'Dark' if dark else 'Light'}",
        "jetbrains": f"IntelliJ IDEA  -  UpLight {'Dark' if dark else 'Light'} (.icls)",
    }
    draw_text(cr, lay, f_ui_b, titles[app_id], wx + (96 if app_id != "wt" else 22), wy + 13, fg2)

    if app_id in ("iterm2", "terminal", "wt"):
        fill_rr(cr, wx + 12, wy + 44, ww - 24, wh - 56, 12.0, bg_canvas)
        rows = [
            [(ansi[2], "➜  "), (ansi[6], "repos/uplight "), (ansi[5], "git:(main) "), (fg1, "uplight --audit && up test --coverage")],
            [(ansi[2], "PASS "), (fg1, "uplight-dark   "), (fg2, "40 swatches · 16 ANSI · WCAG AA+ "), (ansi[3], "(16.5:1)")],
            [(ansi[2], "PASS "), (fg1, "uplight-light  "), (fg2, "40 swatches · 16 ANSI · WCAG AA+ "), (ansi[3], "(18.1:1)")],
            [(ansi[2], "PASS "), (fg1, "uplight-dusk   "), (fg2, "40 swatches · 16 ANSI · WCAG AA+ "), (ansi[3], "(15.2:1)")],
            [(ansi[2], "PASS "), (fg1, "uplight-paper  "), (fg2, "40 swatches · 16 ANSI · WCAG AA+ "), (ansi[3], "(16.5:1)")],
            [(fgm, "")],
            [(ansi[2], "➜  "), (ansi[6], "repos/uplight "), (ansi[5], "git:(main) "), (fg1, "uplight --export themes/")],
            [(ansi[4], "exported "), (num, "36 "), (fg2, "theme files -> iTerm2, VS Code, Windows Terminal, JetBrains, UpTerm")],
            [(fgm, "")],
            [(ansi[2], "➜  "), (ansi[6], "repos/uplight "), (ansi[5], "git:(main) "), (fg1, "head -n 6 src/palette.up")],
            [(cmt, "# UpLight standard color theme palette")],
            [(kw, "class "), (ty, "UpLightTheme "), (fg2, "{")],
            [(fg1, "    id: "), (ty, "str"), (fg2, "           "), (cmt, "# uplight-dark / uplight-light")],
            [(fg1, "    synKeyword: "), (ty, "str"), (fg2, "   "), (st, f"\"{kw}\"")],
            [(fg2, "}")],
        ]
        y = wy + 72
        for row in rows:
            x = wx + 36
            for col, txt in row:
                x += draw_text(cr, lay, f_mono, txt, x, y, col)
            y += 32

        # 16-color ANSI swatch strip
        sy = wy + wh - 122
        fill_rr(cr, wx + 32, sy, ww - 64, 86, 10.0, bg_subtle)
        draw_text(cr, lay, f_sm, f"UPLIGHT {'DARK' if dark else 'LIGHT'} · 16-COLOR ANSI PALETTE", wx + 48, sy + 12, fgm)
        sw_w = (ww - 96 - 15 * 6) / 16.0
        for idx, c in enumerate(ansi):
            sx = wx + 48 + idx * (sw_w + 6.0)
            fill_rr(cr, sx, sy + 36, sw_w, 34, 6.0, c)
    else:
        # IDE preview (VS Code / JetBrains)
        fill_rr(cr, wx + 12, wy + 44, 46, wh - 80, 10.0, bg_subtle)
        fill_rr(cr, wx + 66, wy + 44, 214, wh - 80, 10.0, bg_subtle)
        fill_rr(cr, wx + 288, wy + 44, ww - 300, wh - 80, 10.0, bg_canvas)

        draw_text(cr, lay, f_sm, "EXPLORER", wx + 82, wy + 58, fgm)
        files = [("studio_app.up", ansi[4], True), ("palette.up", ansi[4], False), ("exporters.up", ansi[4], False), ("uplight.json", num, False), ("uplight.css", ty, False)]
        fy = wy + 92
        for fname, dot, sel in files:
            if sel:
                fill_rr(cr, wx + 74, fy - 5, 198, 28, 6.0, bg_act)
            circle(cr, wx + 88, fy + 9, 4.0, dot)
            draw_text(cr, lay, f_ui, fname, wx + 102, fy, fg1 if sel else fg2)
            fy += 34

        # Tabs
        fill_rr(cr, wx + 288, wy + 44, ww - 300, 38, 10.0, bg_subtle)
        fill_rr(cr, wx + 296, wy + 50, 156, 26, 6.0, bg_canvas)
        draw_text(cr, lay, f_ui, "studio_app.up", wx + 312, wy + 54, fg1)
        draw_text(cr, lay, f_ui, "palette.up", wx + 472, wy + 54, fgm)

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
        cy = wy + 102
        for idx, row in enumerate(code_lines, 1):
            if idx == 12:
                fill_rr(cr, wx + 298, cy - 3, ww - 320, 26, 5.0, bg_elev)
            draw_text(cr, lay, f_sm, f"{idx:>2}", wx + 308, cy + 2, fg1 if idx == 12 else fgm)
            x = wx + 344
            for col, txt in row:
                x += draw_text(cr, lay, f_mono, txt, x, cy, col)
            cy += 29

        draw_text(cr, lay, f_sm, f"git:main   UpLight {'Dark' if dark else 'Light'}   0E 0W   LSP Ready", wx + 18, wy + wh - 26, fg2)
        draw_text(cr, lay, f_sm, "Ln 12, Col 24   UTF-8   UP", wx + ww - 220, wy + wh - 26, fg2)

    out_png = tmp_dir / f"guide_{app_id}_{'dark' if dark else 'light'}.png"
    cairo.cairo_surface_write_to_png(surf, str(out_png).encode("utf-8"))
    for f in (f_ui, f_ui_b, f_mono, f_sm):
        pango.pango_font_description_free(f)
    gobject.g_object_unref(lay)
    cairo.cairo_destroy(cr)
    cairo.cairo_surface_destroy(surf)
    save_png_as_webp(out_png, f"guide_{app_id}_{'dark' if dark else 'light'}.webp")
    return out_png


def main():
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        # Frame freshly rendered UpStudio HiDPI PNGs with smooth rounded corners
        up_dark = Path("/tmp/upstudio_v3/ide_editor_dark.png")
        up_light = Path("/tmp/upstudio_v3/ide_editor_light.png")
        if up_dark.exists() and up_light.exists():
            p_dark = frame_existing_png(up_dark, "#090A0D", "guide_upstudio_dark.webp", tmp)
            frame_existing_png(up_light, "#E8ECF2", "guide_upstudio_light.webp", tmp)
            subprocess.run(
                ["ffmpeg", "-y", "-v", "error", "-i", str(p_dark), "-vf", "scale=1200:630:force_original_aspect_ratio=increase,crop=1200:630", str(ROOT / "website" / "public" / "og-image.png")],
                check=True,
            )
            print("saved website/public/og-image.png (1200x630)")

        for app_id in ("iterm2", "vscode", "wt", "jetbrains", "terminal"):
            render_app_guide(app_id, True, tmp)
            render_app_guide(app_id, False, tmp)


if __name__ == "__main__":
    main()
