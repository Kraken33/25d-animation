#!/usr/bin/env python3
"""
Stamps a pixel-identical, ultra-legible 2D bold-ink comic trilogy nameplate bar at the
bottom of the 3:4 safe band (y: 1495..1645 in 1080x1920) on episode covers, then exports
both `cover.png` (1080x1920) and `cover_3x4.png` (1080x1440, y: 240..1680).

Usage:
  python3 scripts/stamp_series_bar.py \
    --src <raw_poster> \
    --out-dir out/Ep18Aufzug07 \
    --series "AUFZUG 07" \
    --tag "ETAGE 40" \
    --accent red
"""
import argparse
import os
from PIL import Image, ImageDraw, ImageFont, ImageOps

ACCENTS = {
    "red":   ((229, 25, 25),  (255, 86, 54),  (255, 232, 48)),   # fill, top-sheen, text
    "cyan":  ((10, 148, 214), (56, 224, 255), (255, 255, 255)),
    "gold":  ((214, 128, 12), (255, 198, 46), (18, 20, 28)),
    "green": ((20, 168, 92),  (68, 232, 140), (255, 255, 255)),
}


def load_font(size: int) -> ImageFont.FreeTypeFont:
    candidates = [
        "/System/Library/Fonts/Supplemental/Arial Black.ttf",
        "/System/Library/Fonts/Supplemental/Impact.ttf",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    ]
    for p in candidates:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def fit_text(draw: ImageDraw.ImageDraw, text: str, max_w: int, start_size: int) -> ImageFont.FreeTypeFont:
    sz = start_size
    while sz >= 32:
        font = load_font(sz)
        bbox = draw.textbbox((0, 0), text, font=font, stroke_width=5)
        if (bbox[2] - bbox[0]) <= max_w:
            return font
        sz -= 2
    return load_font(32)


def draw_series_bar(img: Image.Image, series: str, tag: str, accent_key: str) -> Image.Image:
    out = img.copy().convert("RGBA")
    overlay = Image.new("RGBA", out.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)

    # Bar coordinates inside 1080x1920 -> cleanly BELOW hero's chin & right at bottom of 3:4 crop (y: 240..1680)!
    x0, y0, x1, y1 = 44, 1546, 1036, 1670
    r = 20
    ink = (10, 10, 16, 255)
    brass = (234, 180, 68, 255)
    steel = (18, 22, 34, 255)
    steel_hi = (32, 40, 58, 255)
    acc_fill, acc_hi, acc_txt = ACCENTS.get(accent_key, ACCENTS["red"])

    # 1. Hard comic 3D drop shadow
    d.rounded_rectangle([x0 + 8, y0 + 11, x1 + 8, y1 + 11], radius=r, fill=(0, 0, 0, 210))

    # 2. Thick black comic outer ink frame
    d.rounded_rectangle([x0, y0, x1, y1], radius=r, fill=ink)

    # 3. Brushed-brass comic inner bevel
    d.rounded_rectangle([x0 + 8, y0 + 8, x1 - 8, y1 - 8], radius=r - 6, fill=brass)

    # 4. Dark obsidian-steel plate interior (with crisp black inner line)
    ix0, iy0, ix1, iy1 = x0 + 15, y0 + 15, x1 - 15, y1 - 15
    d.rounded_rectangle([ix0, iy0, ix1, iy1], radius=r - 11, fill=steel, outline=ink, width=4)
    # Cel-shaded upper highlight band
    d.rounded_rectangle([ix0 + 4, iy0 + 4, ix1 - 4, (iy0 + iy1) // 2], radius=r - 13, fill=steel_hi)

    # 5. Right vivid episode-tag badge block (~42% width)
    split_x = ix0 + int((ix1 - ix0) * 0.56)
    px0, py0, px1, py1 = split_x + 6, iy0 + 8, ix1 - 8, iy1 - 8
    d.rounded_rectangle([px0, py0, px1, py1], radius=12, fill=(*acc_fill, 255), outline=ink, width=5)
    d.rounded_rectangle([px0 + 5, py0 + 5, px1 - 5, (py0 + py1) // 2 - 2], radius=8, fill=(*acc_hi, 140))

    # 6. 4 tiny brass corner rivets for authentic diegetic elevator-plate craft
    for rx, ry in [(ix0 + 14, iy0 + 14), (ix0 + 14, iy1 - 14), (split_x - 10, iy0 + 14), (split_x - 10, iy1 - 14)]:
        d.ellipse([rx - 4, ry - 4, rx + 4, ry + 4], fill=brass, outline=ink, width=2)

    # 7. Left bold series text ("AUFZUG 07") — huge & unmistakable even at 110px mobile width!
    left_w = (split_x - 16) - (ix0 + 24)
    f_series = fit_text(d, series, left_w, 64)
    sb = d.textbbox((0, 0), series, font=f_series, stroke_width=5)
    sw, sh = sb[2] - sb[0], sb[3] - sb[1]
    sx = ix0 + 22 + (left_w - sw) // 2 - sb[0]
    sy = iy0 + ((iy1 - iy0) - sh) // 2 - sb[1] - 2
    # Hard drop shadow + pure white with bold ink stroke
    d.text((sx + 4, sy + 4), series, font=f_series, fill=(0, 0, 0, 230), stroke_width=5, stroke_fill=(0, 0, 0, 230))
    d.text((sx, sy), series, font=f_series, fill=(255, 255, 255, 255), stroke_width=5, stroke_fill=ink)

    # 8. Right bold episode floor/chapter tag ("ETAGE 40" / "ETAGE -1" / "TAG 0")
    right_w = (px1 - px0) - 24
    f_tag = fit_text(d, tag, right_w, 58)
    tb = d.textbbox((0, 0), tag, font=f_tag, stroke_width=5)
    tw, th = tb[2] - tb[0], tb[3] - tb[1]
    tx = px0 + ((px1 - px0) - tw) // 2 - tb[0]
    ty = py0 + ((py1 - py0) - th) // 2 - tb[1] - 2
    stroke_c = ink if acc_txt != (18, 20, 28) else (255, 235, 160, 255)
    if acc_txt != (18, 20, 28):
        d.text((tx + 4, ty + 5), tag, font=f_tag, fill=(0, 0, 0, 220), stroke_width=5, stroke_fill=(0, 0, 0, 220))
    d.text((tx, ty), tag, font=f_tag, fill=(*acc_txt, 255), stroke_width=5 if acc_txt != (18, 20, 28) else 2, stroke_fill=stroke_c)

    return Image.alpha_composite(out, overlay).convert("RGB")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    ap.add_argument("--out-dir", required=True)
    ap.add_argument("--series", required=True)
    ap.add_argument("--tag", required=True)
    ap.add_argument("--accent", default="red", choices=list(ACCENTS.keys()))
    args = ap.parse_args()

    src = Image.open(args.src).convert("RGB")
    base = ImageOps.fit(src, (1080, 1920), method=Image.Resampling.LANCZOS)
    stamped = draw_series_bar(base, args.series.upper(), args.tag.upper(), args.accent)

    os.makedirs(args.out_dir, exist_ok=True)
    p_916 = os.path.join(args.out_dir, "cover.png")
    p_34 = os.path.join(args.out_dir, "cover_3x4.png")
    stamped.save(p_916)
    stamped.crop((0, 240, 1080, 1680)).save(p_34)
    print(f"SAVED {p_916} (1080x1920) & {p_34} (1080x1440)")


if __name__ == "__main__":
    main()
