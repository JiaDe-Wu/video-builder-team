#!/usr/bin/env python3
"""Draw the app icon: a retro TV with a play button on a purple tile.

    python3 scripts/make_icon.py     # writes assets/icon.png (512x512, opaque) and ui/icon.svg (the sidebar glyph)

The store needs an opaque 512x512 PNG; the sidebar takes an image file (it does not know emoji or icon names for a
third-party app), so the SVG has fixed colours: a tile that reads the same on a light and a dark sidebar.
"""
from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
N = 512
TOP, BOTTOM = (139, 92, 246), (49, 46, 129)  # tile gradient, top-left to bottom-right
WHITE, SCREEN, KNOB, PLAY = (255, 255, 255), (30, 27, 75), (196, 181, 253), (240, 171, 252)

BODY = (96, 176, 416, 408, 44)       # x0, y0, x1, y1, radius
SCREEN_BOX = (122, 202, 322, 382, 28)
PLAY_TRI = [(194, 250), (194, 334), (268, 292)]
KNOBS = [(368, 246, 17), (368, 306, 17)]
VENTS = [(350, 348, 386, 354), (350, 364, 386, 370)]
ANTENNA = [((256, 176), (196, 100)), ((256, 176), (316, 100))]
FEET = [(132, 408, 176, 428), (336, 408, 380, 428)]


def tile(scale: int) -> Image.Image:
    size = N * scale
    img = Image.new("RGB", (size, size))
    px = img.load()
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2 * size)
            px[x, y] = tuple(round(a + (b - a) * t) for a, b in zip(TOP, BOTTOM))
    return img


def draw_png(scale: int = 4) -> Image.Image:
    img = tile(scale)
    d = ImageDraw.Draw(img)
    s = scale
    for (x0, y0), (x1, y1) in ANTENNA:
        d.line([(x0 * s, y0 * s), (x1 * s, y1 * s)], fill=WHITE, width=14 * s)
        d.ellipse([(x1 - 11) * s, (y1 - 11) * s, (x1 + 11) * s, (y1 + 11) * s], fill=WHITE)
    for box in FEET:
        d.rounded_rectangle([v * s for v in box], radius=8 * s, fill=WHITE)
    x0, y0, x1, y1, r = BODY
    d.rounded_rectangle([x0 * s, y0 * s, x1 * s, y1 * s], radius=r * s, fill=WHITE)
    x0, y0, x1, y1, r = SCREEN_BOX
    d.rounded_rectangle([x0 * s, y0 * s, x1 * s, y1 * s], radius=r * s, fill=SCREEN)
    d.polygon([(x * s, y * s) for x, y in PLAY_TRI], fill=PLAY)
    for cx, cy, r in KNOBS:
        d.ellipse([(cx - r) * s, (cy - r) * s, (cx + r) * s, (cy + r) * s], fill=KNOB)
    for x0, y0, x1, y1 in VENTS:
        d.rounded_rectangle([x0 * s, y0 * s, x1 * s, y1 * s], radius=3 * s, fill=KNOB)
    return img.resize((N, N), Image.LANCZOS)


def hexc(c: tuple[int, int, int]) -> str:
    return "#%02x%02x%02x" % c


def svg() -> str:
    x0, y0, x1, y1, r = BODY
    sx0, sy0, sx1, sy1, sr = SCREEN_BOX
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {N} {N}">',
             f'<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{hexc(TOP)}"/>'
             f'<stop offset="1" stop-color="{hexc(BOTTOM)}"/></linearGradient></defs>',
             f'<rect width="{N}" height="{N}" rx="112" fill="url(#g)"/>']
    for (ax, ay), (bx, by) in ANTENNA:
        parts.append(f'<line x1="{ax}" y1="{ay}" x2="{bx}" y2="{by}" stroke="#fff" stroke-width="14" stroke-linecap="round"/>')
        parts.append(f'<circle cx="{bx}" cy="{by}" r="11" fill="#fff"/>')
    for fx0, fy0, fx1, fy1 in FEET:
        parts.append(f'<rect x="{fx0}" y="{fy0}" width="{fx1 - fx0}" height="{fy1 - fy0}" rx="8" fill="#fff"/>')
    parts.append(f'<rect x="{x0}" y="{y0}" width="{x1 - x0}" height="{y1 - y0}" rx="{r}" fill="#fff"/>')
    parts.append(f'<rect x="{sx0}" y="{sy0}" width="{sx1 - sx0}" height="{sy1 - sy0}" rx="{sr}" fill="{hexc(SCREEN)}"/>')
    parts.append('<polygon points="' + " ".join(f"{x},{y}" for x, y in PLAY_TRI) + f'" fill="{hexc(PLAY)}"/>')
    for cx, cy, kr in KNOBS:
        parts.append(f'<circle cx="{cx}" cy="{cy}" r="{kr}" fill="{hexc(KNOB)}"/>')
    for vx0, vy0, vx1, vy1 in VENTS:
        parts.append(f'<rect x="{vx0}" y="{vy0}" width="{vx1 - vx0}" height="{vy1 - vy0}" rx="3" fill="{hexc(KNOB)}"/>')
    parts.append("</svg>")
    return "".join(parts) + "\n"


def main() -> None:
    (ROOT / "assets").mkdir(exist_ok=True)
    draw_png().save(ROOT / "assets" / "icon.png", optimize=True)
    (ROOT / "ui" / "icon.svg").write_text(svg(), encoding="utf-8")
    print("wrote assets/icon.png (512x512, opaque) and ui/icon.svg")


if __name__ == "__main__":
    main()
