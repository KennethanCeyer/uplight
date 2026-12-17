#!/usr/bin/env python3
"""
Frame any real application screenshot (PNG or WebP) with:
  - True transparent RGBA background (alpha = 0 outside window & shadow)
  - Subtle, refined window corner rounding (default 10px at 1280px width)
  - Soft, realistic two-layer macOS-style Gaussian drop shadow
  - Crisp 1px hairline rim highlight for dark & light surfaces
Outputs a transparent-background WebP (yuva420p) via Cairo + ffmpeg.

Usage:
  python3 scripts/frame_real_capture.py input.png output.webp [--mode dark|light] [--radius 10] [--width 1280]
"""
import argparse
import ctypes
import ctypes.util
import math
import subprocess
import tempfile
from pathlib import Path


def _load_cairo():
    for candidate in (
        "libcairo.so.2",
        "/opt/homebrew/lib/libcairo.2.dylib",
        "/usr/local/lib/libcairo.2.dylib",
        ctypes.util.find_library("cairo"),
    ):
        if not candidate:
            continue
        try:
            return ctypes.CDLL(candidate)
        except OSError:
            continue
    raise OSError("Could not locate libcairo (install cairo via apt or brew)")


cairo = _load_cairo()

c_void_p = ctypes.c_void_p
c_double = ctypes.c_double
c_int = ctypes.c_int
c_char_p = ctypes.c_char_p

CAIRO_FORMAT_ARGB32 = 0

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
cairo.cairo_set_line_width.argtypes = [c_void_p, c_double]
cairo.cairo_arc.argtypes = [c_void_p, c_double, c_double, c_double, c_double, c_double]
cairo.cairo_new_path.argtypes = [c_void_p]
cairo.cairo_close_path.argtypes = [c_void_p]
cairo.cairo_fill.argtypes = [c_void_p]
cairo.cairo_stroke.argtypes = [c_void_p]
cairo.cairo_paint.argtypes = [c_void_p]
cairo.cairo_clip.argtypes = [c_void_p]
cairo.cairo_save.argtypes = [c_void_p]
cairo.cairo_restore.argtypes = [c_void_p]
cairo.cairo_scale.argtypes = [c_void_p, c_double, c_double]
cairo.cairo_translate.argtypes = [c_void_p, c_double, c_double]


def round_rect_path(cr, x: float, y: float, w: float, h: float, r: float):
    rad = min(r, w * 0.5, h * 0.5)
    cairo.cairo_new_path(cr)
    cairo.cairo_arc(cr, x + w - rad, y + rad, rad, -math.pi * 0.5, 0.0)
    cairo.cairo_arc(cr, x + w - rad, y + h - rad, rad, 0.0, math.pi * 0.5)
    cairo.cairo_arc(cr, x + rad, y + h - rad, rad, math.pi * 0.5, math.pi)
    cairo.cairo_arc(cr, x + rad, y + rad, rad, math.pi, math.pi * 1.5)
    cairo.cairo_close_path(cr)


def _probe_stream_info(src_path: Path) -> tuple[int, int, str]:
    """Return (width, height, color_primaries) via ffprobe."""
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error", "-select_streams", "v:0",
            "-show_entries", "stream=width,height,color_primaries",
            "-of", "csv=p=0",
            str(src_path),
        ],
        text=True,
    ).strip()
    parts = [p.strip() for p in out.split(",")]
    w = int(parts[0])
    h = int(parts[1])
    primaries = parts[2] if len(parts) > 2 else ""
    return w, h, primaries


def frame_png_with_transparent_shadow(
    src_path: Path,
    out_webp: Path,
    mode: str = "dark",
    radius: float = 10.0,
    target_inner_w: int = 1280,
    pad_x: int = 56,
    pad_top: int = 36,
    pad_bottom: int = 76,
    also_copy_to: Path | None = None,
) -> tuple[int, int]:
    """Composite src image with subtle corner rounding + soft drop shadow on transparent RGBA."""
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        sw, sh, primaries = _probe_stream_info(src_path)
        if sw <= 0 or sh <= 0:
            raise RuntimeError(f"Invalid source image: {src_path}")

        iw = target_inner_w
        ih = int(round(sh * (target_inner_w / float(sw))))

        # Normalize Display P3 (macOS Retina captures) to sRGB and downscale with Lanczos
        vf_steps: list[str] = []
        if primaries == "smpte432":
            vf_steps.append("zscale=pin=smpte432:tin=iec61966-2-1:rin=full:p=bt709:t=iec61966-2-1:r=full")
        if sw != iw or sh != ih:
            vf_steps.append(f"scale={iw}:{ih}:flags=lanczos")
        vf_steps.append("format=rgba")

        prep_png = tmp / "src_prepared.png"
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error",
                "-i", str(src_path),
                "-vf", ",".join(vf_steps),
                str(prep_png),
            ],
            check=True,
        )

        src = cairo.cairo_image_surface_create_from_png(str(prep_png).encode("utf-8"))
        sw = cairo.cairo_image_surface_get_width(src)
        sh = cairo.cairo_image_surface_get_height(src)
        if sw <= 0 or sh <= 0:
            cairo.cairo_surface_destroy(src)
            raise RuntimeError(f"Invalid prepared source image: {src_path}")

        # Ensure even dimensions for yuva420p WebP compatibility
        W = iw + pad_x * 2
        H = ih + pad_top + pad_bottom
        if W % 2 != 0:
            W += 1
        if H % 2 != 0:
            H += 1

        # 1. Foreground subtly rounded window on transparent RGBA
        fg_surf = cairo.cairo_image_surface_create(CAIRO_FORMAT_ARGB32, W, H)
        fg_cr = cairo.cairo_create(fg_surf)
        cairo.cairo_save(fg_cr)
        round_rect_path(fg_cr, pad_x, pad_top, iw, ih, radius)
        cairo.cairo_clip(fg_cr)
        cairo.cairo_translate(fg_cr, pad_x, pad_top)
        cairo.cairo_set_source_surface(fg_cr, src, 0.0, 0.0)
        cairo.cairo_paint(fg_cr)
        cairo.cairo_restore(fg_cr)

        # Crisp 1px inner hairline rim (matches macOS Sequoia Aqua window chrome)
        if mode == "dark":
            cairo.cairo_set_source_rgba(fg_cr, 0.93, 0.96, 1.0, 0.11)
        else:
            cairo.cairo_set_source_rgba(fg_cr, 0.09, 0.13, 0.20, 0.11)
        cairo.cairo_set_line_width(fg_cr, 1.0)
        round_rect_path(fg_cr, pad_x + 0.5, pad_top + 0.5, iw - 1.0, ih - 1.0, max(1.0, radius - 0.5))
        cairo.cairo_stroke(fg_cr)

        fg_png = tmp / "fg.png"
        cairo.cairo_surface_write_to_png(fg_surf, str(fg_png).encode("utf-8"))
        cairo.cairo_destroy(fg_cr)
        cairo.cairo_surface_destroy(fg_surf)
        cairo.cairo_surface_destroy(src)

        # 2. Ambient drop shadow silhouette (soft wide halo, shifted down)
        amb_surf = cairo.cairo_image_surface_create(CAIRO_FORMAT_ARGB32, W, H)
        amb_cr = cairo.cairo_create(amb_surf)
        if mode == "dark":
            cairo.cairo_set_source_rgba(amb_cr, 0.01, 0.02, 0.04, 0.44)
        else:
            cairo.cairo_set_source_rgba(amb_cr, 0.06, 0.11, 0.20, 0.17)
        round_rect_path(amb_cr, pad_x + 2, pad_top + 18, iw - 4, ih - 2, radius)
        cairo.cairo_fill(amb_cr)
        amb_png = tmp / "amb.png"
        cairo.cairo_surface_write_to_png(amb_surf, str(amb_png).encode("utf-8"))
        cairo.cairo_destroy(amb_cr)
        cairo.cairo_surface_destroy(amb_surf)

        # 3. Contact shadow silhouette (tighter, subtle grounding)
        con_surf = cairo.cairo_image_surface_create(CAIRO_FORMAT_ARGB32, W, H)
        con_cr = cairo.cairo_create(con_surf)
        if mode == "dark":
            cairo.cairo_set_source_rgba(con_cr, 0.01, 0.02, 0.04, 0.28)
        else:
            cairo.cairo_set_source_rgba(con_cr, 0.06, 0.11, 0.20, 0.10)
        round_rect_path(con_cr, pad_x + 1, pad_top + 5, iw - 2, ih - 1, radius)
        cairo.cairo_fill(con_cr)
        con_png = tmp / "con.png"
        cairo.cairo_surface_write_to_png(con_surf, str(con_png).encode("utf-8"))
        cairo.cairo_destroy(con_cr)
        cairo.cairo_surface_destroy(con_surf)

        # 4. Blur both shadows cleanly and overlay the crisp subtly rounded window on transparent RGBA
        out_webp.parent.mkdir(parents=True, exist_ok=True)
        amb_sigma = 22 if mode == "dark" else 18
        con_sigma = 6 if mode == "dark" else 5
        filter_complex = (
            f"[0:v]format=rgba,gblur=sigma={amb_sigma}:steps=3[amb];"
            f"[1:v]format=rgba,gblur=sigma={con_sigma}:steps=2[con];"
            f"[amb][con]overlay=0:0:format=auto[sh];"
            f"[sh][2:v]overlay=0:0:format=auto,format=yuva420p[out]"
        )
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error",
                "-i", str(amb_png),
                "-i", str(con_png),
                "-i", str(fg_png),
                "-filter_complex", filter_complex,
                "-map", "[out]",
                "-c:v", "libwebp",
                "-quality", "92",
                "-compression_level", "6",
                str(out_webp),
            ],
            check=True,
        )
        if also_copy_to is not None:
            also_copy_to.parent.mkdir(parents=True, exist_ok=True)
            also_copy_to.write_bytes(out_webp.read_bytes())
        return (W, H)


def main():
    ap = argparse.ArgumentParser(description="Frame a real screenshot with subtle rounding, soft drop shadow, and transparent WebP output.")
    ap.add_argument("input", type=Path, help="Input screenshot (PNG or WebP)")
    ap.add_argument("output", type=Path, help="Output transparent WebP path")
    ap.add_argument("--mode", choices=["dark", "light"], default="dark", help="Window surface theme mode")
    ap.add_argument("--radius", type=float, default=10.0, help="Subtle corner radius in pixels (default 10.0)")
    ap.add_argument("--width", type=int, default=1280, help="Inner window width in pixels (default 1280)")
    args = ap.parse_args()

    w, h = frame_png_with_transparent_shadow(
        args.input,
        args.output,
        mode=args.mode,
        radius=args.radius,
        target_inner_w=args.width,
    )
    print(f"framed {args.output} ({w}x{h} RGBA WebP, {args.output.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
