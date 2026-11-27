#!/usr/bin/env python3
"""Draw the poster of each style card (the picture the new-film form shows for a style).

    python3 scripts/make_style_posters.py   # writes samples/<sample id>/poster.jpg for the styles in knowledge/styles.json

The posters are illustrations of each style's look, not frames of a film. They are drawn here so the style cards are never an
empty frame; when a real sample film for a style exists, it replaces the poster (knowledge/samples.json).
"""
from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
W, H = 1280, 720
SANS = ["/System/Library/Fonts/HelveticaNeue.ttc", "/System/Library/Fonts/Helvetica.ttc", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"]
SERIF = ["/System/Library/Fonts/Supplemental/Georgia.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"]
MONO = ["/System/Library/Fonts/Menlo.ttc", "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"]


def font(paths: list[str], size: int, index: int = 0) -> ImageFont.FreeTypeFont:
    for p in paths:
        try:
            return ImageFont.truetype(p, size, index=index) if p.endswith(".ttc") else ImageFont.truetype(p, size)
        except OSError:
            continue
    return ImageFont.load_default()


def gradient(top: tuple, bottom: tuple) -> Image.Image:
    img = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(img)
    for y in range(H):
        t = y / (H - 1)
        d.line([(0, y), (W, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(top, bottom)))
    return img


def glow(img: Image.Image, box: tuple, color: tuple, radius: int) -> None:
    layer = Image.new("RGB", img.size, (0, 0, 0))
    ImageDraw.Draw(layer).rounded_rectangle(box, radius=24, fill=color)
    layer = layer.filter(ImageFilter.GaussianBlur(radius))
    img.paste(Image.blend(img, Image.composite(layer, img, layer.convert("L")), 0.0), (0, 0))
    base = img.convert("RGBA")
    over = layer.convert("RGBA")
    over.putalpha(layer.convert("L"))
    img.paste(Image.alpha_composite(base, over).convert("RGB"))


def centered(d: ImageDraw.ImageDraw, y: int, text: str, f: ImageFont.FreeTypeFont, fill: tuple) -> None:
    w = d.textlength(text, font=f)
    d.text(((W - w) / 2, y), text, font=f, fill=fill)


def heartfelt() -> Image.Image:
    img = gradient((24, 17, 12), (43, 29, 20))
    glow(img, (440, 190, 840, 430), (255, 176, 90), 70)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((470, 215, 810, 405), radius=14, fill=(255, 226, 178))
    d.rounded_rectangle((486, 231, 794, 389), radius=8, fill=(34, 24, 17))
    f = font(SERIF, 30)
    for i, line in enumerate(("I almost didn't", "send it.")):
        w = d.textlength(line, font=f)
        d.text((640 - w / 2, 270 + i * 44), line, font=f, fill=(255, 226, 178))
    centered(d, 560, "Heartfelt story", font(SERIF, 34), (214, 178, 130))
    return img


def upbeat() -> Image.Image:
    img = Image.new("RGB", (W, H), (255, 246, 230))
    d = ImageDraw.Draw(img)
    d.ellipse((90, 90, 330, 330), fill=(255, 140, 66))
    d.rounded_rectangle((880, 120, 1190, 220), radius=50, fill=(66, 133, 244))
    d.polygon([(1010, 470), (1042, 540), (1118, 548), (1060, 598), (1078, 672), (1010, 634), (942, 672), (960, 598), (902, 548), (978, 540)], fill=(52, 199, 140))
    d.rounded_rectangle((170, 430, 330, 580), radius=34, fill=(66, 133, 244))
    d.ellipse((205, 480, 235, 510), fill=(255, 255, 255)); d.ellipse((265, 480, 295, 510), fill=(255, 255, 255))
    d.line([(250, 430), (250, 392)], fill=(66, 133, 244), width=8); d.ellipse((238, 372, 262, 396), fill=(255, 140, 66))
    centered(d, 290, "Ship it today!", font(SANS, 120, 1), (40, 44, 60))
    centered(d, 610, "Bright and upbeat", font(SANS, 34), (110, 100, 90))
    return img


def screen_night() -> Image.Image:
    img = gradient((6, 9, 18), (12, 18, 34))
    glow(img, (330, 150, 950, 500), (60, 120, 255), 90)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((350, 170, 930, 480), radius=18, fill=(10, 16, 32), outline=(90, 140, 240), width=3)
    d.rounded_rectangle((385, 205, 640, 255), radius=20, fill=(30, 52, 100))
    d.rounded_rectangle((540, 280, 895, 330), radius=20, fill=(52, 96, 190))
    d.rounded_rectangle((385, 355, 700, 405), radius=20, fill=(30, 52, 100))
    centered(d, 520, "02:17", font(MONO, 64), (120, 170, 255))
    centered(d, 620, "Late-night screen story", font(SANS, 30), (120, 140, 190))
    return img


def explainer() -> Image.Image:
    img = Image.new("RGB", (W, H), (244, 246, 248))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((90, 110, 600, 560), radius=22, fill=(255, 255, 255), outline=(220, 224, 230), width=2)
    for i, (h, c) in enumerate(((120, (190, 200, 215)), (210, (150, 170, 200)), (330, (36, 99, 235)))):
        x = 150 + i * 150
        d.rounded_rectangle((x, 520 - h, x + 100, 520), radius=10, fill=c)
    d.rounded_rectangle((660, 110, 1190, 320), radius=22, fill=(255, 255, 255), outline=(220, 224, 230), width=2)
    d.text((700, 135), "3.2x", font=font(SANS, 120, 1), fill=(36, 99, 235))
    d.text((704, 270), "faster than before", font=font(SANS, 28), fill=(90, 98, 110))
    d.rounded_rectangle((660, 350, 1190, 560), radius=22, fill=(255, 255, 255), outline=(220, 224, 230), width=2)
    for i, (label, w) in enumerate((("Before", 0.62), ("After", 0.2))):
        y = 392 + i * 78
        d.text((694, y), label, font=font(SANS, 26), fill=(90, 98, 110))
        d.rounded_rectangle((820, y + 4, 820 + int(330 * w / 0.62), y + 38), radius=8, fill=(190, 200, 215) if i == 0 else (36, 99, 235))
    centered(d, 628, "Explainer infographic", font(SANS, 34), (90, 98, 110))
    return img


def keynote() -> Image.Image:
    img = Image.new("RGB", (W, H), (4, 4, 6))
    streak = Image.new("RGB", (W, H), (0, 0, 0))
    ImageDraw.Draw(streak).polygon([(-100, 560), (1380, 90), (1380, 190), (-100, 700)], fill=(120, 90, 255))
    streak = streak.filter(ImageFilter.GaussianBlur(70))
    img = Image.blend(img, Image.composite(streak, img, streak.convert("L")), 0.85)
    d = ImageDraw.Draw(img)
    centered(d, 230, "One more", font(SANS, 170, 1), (255, 255, 255))
    centered(d, 400, "thing.", font(SANS, 170, 1), (255, 255, 255))
    centered(d, 640, "Keynote brand film", font(SANS, 32), (170, 160, 210))
    return img


MAKERS = {"heartfelt": heartfelt, "upbeat": upbeat, "screen-night": screen_night, "explainer": explainer, "keynote": keynote}


def main() -> None:
    styles = json.loads((ROOT / "knowledge" / "styles.json").read_text(encoding="utf-8"))["styles"]
    for s in styles:
        make = MAKERS.get(s["id"])
        if not make or not s.get("sample"):
            print("skip", s["id"])
            continue
        out = ROOT / "samples" / s["sample"]
        out.mkdir(parents=True, exist_ok=True)
        make().save(out / "poster.jpg", quality=88, optimize=True)
        print("wrote", out / "poster.jpg")


if __name__ == "__main__":
    main()
