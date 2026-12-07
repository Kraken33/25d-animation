#!/usr/bin/env python3
"""
Generate high-res crisp signage textures and transparent facial-expression decals
for the Blender 5.3 Act 1 render of ep04-zweihundert-jahre.
"""
import math
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "textures")
os.makedirs(OUT_DIR, exist_ok=True)


def load_font(size: int, mono: bool = False):
    candidates = (
        [
            "/System/Library/Fonts/Menlo.ttc",
            "/System/Library/Fonts/Courier.ttc",
            "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
        ]
        if mono
        else [
            "/System/Library/Fonts/Supplemental/Arial Black.ttf",
            "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
            "/System/Library/Fonts/Helvetica.ttc",
        ]
    )
    for c in candidates:
        if os.path.exists(c):
            try:
                return ImageFont.truetype(c, size)
            except Exception:
                pass
    return ImageFont.load_default()


def draw_centered(draw: ImageDraw.ImageDraw, xy, text: str, font, fill):
    bbox = draw.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    draw.text((xy[0] - tw / 2 - bbox[0], xy[1] - th / 2 - bbox[1]), text, font=font, fill=fill)


def make_pod_sign():
    W, H = 1024, 384
    im = Image.new("RGB", (W, H), (144, 156, 172))
    dr = ImageDraw.Draw(im)

    # Vertical metallic sheen gradient
    for y in range(H):
        t = y / H
        shade = int(136 + 22 * math.sin(t * math.pi))
        dr.line([(0, y), (W, y)], fill=(shade - 8, shade, shade + 12))

    # Top & bottom red-white hazard stripes
    sh = 46
    for y0 in (0, H - sh):
        dr.rectangle([0, y0, W, y0 + sh], fill=(202, 208, 218))
        for x in range(-sh * 2, W + sh * 2, 68):
            poly = [(x, y0 + sh), (x + 34, y0 + sh), (x + 34 + sh, y0), (x + sh, y0)]
            dr.polygon(poly, fill=(148, 30, 38))
        # Clamp stripes cleanly
        if y0 == 0:
            dr.rectangle([0, sh, W, sh + 4], fill=(28, 38, 52))
        else:
            dr.rectangle([0, y0 - 4, W, y0], fill=(28, 38, 52))

    # Re-fill center plate cleanly so diagonal stripes never bleed into center
    dr.rectangle([0, sh + 4, W, H - sh - 4], fill=(142, 154, 170))
    # Subtle grime & edge frame
    dr.rectangle([3, 3, W - 4, H - 4], outline=(30, 40, 56), width=6)

    # Corner bolts
    for bx, by in [(36, sh + 30), (W - 36, sh + 30), (36, H - sh - 30), (W - 36, H - sh - 30)]:
        dr.ellipse([bx - 11, by - 11, bx + 11, by + 11], fill=(58, 68, 84), outline=(22, 30, 42), width=3)

    draw_centered(dr, (W / 2, 114), "KAPSEL 118", load_font(44), (38, 50, 68))
    draw_centered(dr, (W / 2, 232), "NICHT WECKEN", load_font(104), (144, 22, 28))

    # Subtle weathered paint chips
    for i in range(55):
        sx = (i * 197 + 13) % W
        sy = sh + 8 + ((i * 73) % (H - sh * 2 - 16))
        dr.rectangle([sx, sy, sx + 5 + (i % 12), sy + 2 + (i % 3)], fill=(142, 154, 170))

    im.save(os.path.join(OUT_DIR, "pod_sign.png"))


def make_timer(time_text: str, filename: str):
    W, H = 1024, 384
    im = Image.new("RGB", (W, H), (10, 6, 10))
    dr = ImageDraw.Draw(im)

    # Red glow layer for digits
    glow = Image.new("RGB", (W, H), (0, 0, 0))
    gdr = ImageDraw.Draw(glow)
    draw_centered(gdr, (W / 2, 246), time_text, load_font(184, mono=True), (255, 58, 38))
    glow = glow.filter(ImageFilter.GaussianBlur(18))

    # Composite glow softly onto dark plate
    im = Image.blend(im, glow, 0.55)
    dr = ImageDraw.Draw(im)

    # Outer crisp red LED bezel
    dr.rectangle([12, 12, W - 13, H - 13], outline=(232, 58, 42), width=10)
    draw_centered(dr, (W / 2, 86), "BIS AUSGANGSSPERRUNG", load_font(42), (242, 166, 146))
    draw_centered(dr, (W / 2, 246), time_text, load_font(184, mono=True), (255, 76, 52))

    # Subtle CRT scanlines
    for y in range(0, H, 6):
        dr.line([(16, y), (W - 16, y)], fill=(8, 4, 8), width=2)

    im.save(os.path.join(OUT_DIR, filename))


def make_sys_screen(is_red: bool, filename: str):
    W, H = 860, 1080
    bg = (11, 7, 11) if is_red else (7, 16, 36)
    accent = (238, 52, 38) if is_red else (68, 198, 240)
    accent_hi = (255, 88, 68) if is_red else (120, 224, 255)

    im = Image.new("RGB", (W, H), bg)
    # Soft glow behind triangle
    glow = Image.new("RGB", (W, H), (0, 0, 0))
    gdr = ImageDraw.Draw(glow)
    cx, cy, r = W / 2, 355, 142
    tri = [(cx, cy - r * 0.92), (cx + r * 0.96, cy + r * 0.72), (cx - r * 0.96, cy + r * 0.72)]
    gdr.polygon(tri, outline=accent_hi, width=26)
    glow = glow.filter(ImageFilter.GaussianBlur(24))
    im = Image.blend(im, glow, 0.45)

    dr = ImageDraw.Draw(im)
    # Top banner
    dr.rectangle([28, 42, W - 28, 128], fill=accent)
    draw_centered(dr, (W / 2, 86), "BUNKERSYSTEM", load_font(48), (8, 12, 20))

    # Crisp warning triangle
    dr.line(tri + [tri[0]], fill=accent_hi, width=18, joint="curve")
    # Exclamation mark
    dr.rectangle([cx - 11, cy - 42, cx + 11, cy + 40], fill=accent_hi)
    dr.ellipse([cx - 13, cy + 56, cx + 13, cy + 82], fill=accent_hi)

    if is_red:
        draw_centered(dr, (W / 2, 585), "OBERFLÄCHE", load_font(78), (245, 248, 255))
        draw_centered(dr, (W / 2, 678), "TÖDLICH", load_font(66), (255, 218, 212))
    else:
        draw_centered(dr, (W / 2, 582), "ACHTUNG", load_font(82), (245, 248, 255))
        draw_centered(dr, (W / 2, 672), "ABSCHALTUNG LÄUFT", load_font(46), (216, 242, 255))

    for y in range(0, H, 7):
        dr.line([(0, y), (W, y)], fill=(5, 7, 14), width=2)

    im.save(os.path.join(OUT_DIR, filename))


def make_face_decal(expr: str, filename: str):
    """Draw crisp 1024x1024 transparent facial expression decal for Hero's 3D head."""
    S = 1024
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)
    ink = (29, 17, 38, 255)

    # Chin dot stubble strictly along the very bottom jaw rim (no mid-cheek smiley arc!)
    for i in range(38):
        u = i / 37.0
        ang = math.pi * 0.14 + u * math.pi * 0.72
        rx, ry = 468, 430
        cx = S * 0.5 + math.cos(ang) * rx
        cy = S * 0.53 + math.sin(ang) * ry
        r = 7 + (i % 3) * 2
        dr.ellipse([cx - r, cy - r, cx + r, cy + r], fill=ink)
        if i % 2 == 0:
            cx2 = S * 0.5 + math.cos(ang) * (rx - 20)
            cy2 = S * 0.53 + math.sin(ang) * (ry - 20)
            dr.ellipse([cx2 - 5, cy2 - 5, cx2 + 5, cy2 + 5], fill=(29, 17, 38, 215))

    if expr == "grimace":
        # Squinting > < eyes + clenched teeth (Shot #01 waking up!)
        dr.line([(290, 415), (418, 460), (290, 505)], fill=ink, width=26, joint="curve")
        dr.line([(724, 460), (595, 460)], fill=ink, width=26)
        dr.ellipse([616, 444, 678, 498], fill=ink)
        dr.rounded_rectangle([404, 595, 620, 695], radius=28, fill=(248, 250, 254, 255), outline=ink, width=18)
        dr.line([(412, 645), (612, 645)], fill=ink, width=12)
        for tx in (458, 512, 566):
            dr.line([(tx, 602), (tx, 688)], fill=ink, width=12)

    elif expr in ("worried", "worried_sweat", "lookup"):
        ey = 435 if expr == "lookup" else 472
        dr.ellipse([348, ey - 38, 412, ey + 40], fill=ink)
        dr.ellipse([612, ey - 38, 676, ey + 40], fill=ink)
        dr.line([(322, ey - 74), (432, ey - 94)], fill=ink, width=20)
        dr.line([(702, ey - 74), (592, ey - 94)], fill=ink, width=20)
        pts = []
        for i in range(41):
            u = i / 40.0
            mx = 420 + u * 184
            my = 646 + math.sin(u * math.pi * 4.0) * 18
            pts.append((mx, my))
        dr.line(pts, fill=ink, width=20, joint="curve")

        if expr == "worried_sweat":
            sx, sy = 768, 336
            dr.ellipse([sx - 26, sy - 2, sx + 26, sy + 48], fill=(142, 220, 252, 255), outline=ink, width=11)
            dr.polygon([(sx, sy - 50), (sx + 24, sy + 16), (sx - 24, sy + 16)], fill=(142, 220, 252, 255))
            dr.line([(sx, sy - 50), (sx + 26, sy + 18)], fill=ink, width=11)
            dr.line([(sx, sy - 50), (sx - 26, sy + 18)], fill=ink, width=11)
            dr.ellipse([sx - 9, sy + 5, sx + 2, sy + 22], fill=(242, 252, 255, 255))

    elif expr == "shock":
        dr.ellipse([306, 388, 496, 574], fill=(252, 253, 255, 255), outline=ink, width=20)
        dr.ellipse([528, 388, 718, 574], fill=(252, 253, 255, 255), outline=ink, width=20)
        dr.ellipse([380, 456, 428, 504], fill=ink)
        dr.ellipse([596, 456, 644, 504], fill=ink)
        dr.ellipse([434, 606, 590, 774], fill=(128, 22, 28, 255), outline=ink, width=20)

    im.save(os.path.join(OUT_DIR, filename))


def main():
    make_pod_sign()
    make_timer("08:00", "timer_0800.png")
    make_timer("07:59", "timer_0759.png")
    make_timer("07:57", "timer_0757.png")
    make_sys_screen(False, "sys_cyan.png")
    make_sys_screen(True, "sys_red.png")
    make_face_decal("grimace", "face_grimace.png")
    make_face_decal("worried", "face_worried.png")
    make_face_decal("worried_sweat", "face_worried_sweat.png")
    make_face_decal("shock", "face_shock.png")
    make_face_decal("lookup", "face_lookup.png")
    print("Generated all Blender Act 1 textures in:", OUT_DIR)


if __name__ == "__main__":
    main()
