#!/usr/bin/env python3
"""
Burn kinetic German subtitles from words.json onto a rendered MP4 using PIL + ffmpeg
(matching src/engine/Subtitles.tsx styling and SAFE_ZONES.combined, with subTop on #02 & #08).
"""
import argparse
import json
import os
import re
import subprocess
from PIL import Image, ImageDraw, ImageFont

W, H, FPS = 1080, 1920, 30
SAFE_TOP = 190
SAFE_BOTTOM = 420


def load_font(size: int):
    for c in (
        "/System/Library/Fonts/Supplemental/Arial Black.ttf",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
    ):
        if os.path.exists(c):
            try:
                return ImageFont.truetype(c, size)
            except Exception:
                pass
    return ImageFont.load_default()


def group_words(words, max_words=3, max_chars=24):
    chunks, cur, chars = [], [], 0

    def flush():
        nonlocal cur, chars
        if not cur:
            return
        chunks.append({"words": cur, "start": cur[0]["s"], "end": cur[-1]["e"]})
        cur, chars = [], 0

    for w in words:
        gap = (w["s"] - cur[-1]["e"]) if cur else 0.0
        next_chars = chars + (1 if cur else 0) + len(w["w"])
        prev_end = bool(cur and re.search(r"[.!?…:]$", cur[-1]["w"]))
        if len(cur) >= max_words or (cur and next_chars > max_chars) or gap > 0.45 or prev_end:
            flush()
        cur.append(w)
        chars += (1 if len(cur) > 1 else 0) + len(w["w"])
    flush()
    return chunks


def draw_chunk_overlay(chunk, t: float, top: bool, font) -> Image.Image:
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)

    # Measure words uppercase & wrap into lines max 880px wide
    words = [(item["w"].upper(), (t >= item["s"] - 0.02 and t <= item["e"] + 0.06) or item.get("accent", False)) for item in chunk["words"]]
    lines = []
    cur_line = []
    cur_w = 0
    space = 16
    for text, hi in words:
        bb = dr.textbbox((0, 0), text, font=font)
        tw = bb[2] - bb[0]
        if cur_line and cur_w + space + tw > 860:
            lines.append((cur_line, cur_w))
            cur_line, cur_w = [], 0
        cur_line.append((text, hi, tw))
        cur_w += (space if len(cur_line) > 1 else 0) + tw
    if cur_line:
        lines.append((cur_line, cur_w))

    line_h = 74
    total_h = len(lines) * line_h
    y_start = (SAFE_TOP + 24) if top else (H - SAFE_BOTTOM - 36 - total_h)

    for li, (line_items, lw) in enumerate(lines):
        x = (W - lw) / 2
        y = y_start + li * line_h
        for text, hi, tw in line_items:
            col = (255, 224, 71, 255) if hi else (255, 255, 255, 255)
            # Drop shadow + thick dark outline matching Subtitles.tsx
            dr.text((x, y + 6), text, font=font, fill=(11, 10, 14, 235), stroke_width=6, stroke_fill=(11, 10, 14, 235))
            dr.text((x, y), text, font=font, fill=col, stroke_width=5, stroke_fill=(11, 10, 14, 255))
            x += tw + space

    return im


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--frames-dir", required=True, help="Directory with Blender f_0000.jpg..f_0515.jpg")
    ap.add_argument("--words", required=True)
    ap.add_argument("--out-video", required=True)
    args = ap.parse_args()

    with open(args.words, "r", encoding="utf-8") as f:
        words = json.load(f)
    chunks = group_words(words)
    font = load_font(62)

    frame_files = sorted(
        os.path.join(args.frames_dir, fn)
        for fn in os.listdir(args.frames_dir)
        if fn.endswith((".jpg", ".png"))
    )
    n_frames = len(frame_files)
    if n_frames == 0:
        raise RuntimeError(f"No frames found in {args.frames_dir}")

    os.makedirs(os.path.dirname(os.path.abspath(args.out_video)), exist_ok=True)
    enc = subprocess.Popen(
        [
            "ffmpeg", "-y", "-v", "error",
            "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "17", "-preset", "medium",
            "-movflags", "+faststart", args.out_video,
        ],
        stdin=subprocess.PIPE,
    )

    overlay_cache = {}
    for fr, fpath in enumerate(frame_files):
        base = Image.open(fpath).convert("RGB")
        t = fr / FPS
        sub_top = (3.20 <= t < 5.233) or (15.667 <= t < 17.20)
        active = next((c for c in chunks if c["start"] - 0.04 <= t <= c["end"] + 0.14), None)
        if active is not None:
            hi_mask = tuple((t >= w["s"] - 0.02 and t <= w["e"] + 0.06) or w.get("accent", False) for w in active["words"])
            ckey = (active["start"], hi_mask, sub_top)
            if ckey not in overlay_cache:
                overlay_cache[ckey] = draw_chunk_overlay(active, t, sub_top, font)
            base.paste(overlay_cache[ckey], (0, 0), overlay_cache[ckey])
        enc.stdin.write(base.tobytes())

    enc.stdin.close()
    enc.wait()
    print(f"Encoded {n_frames} captioned frames -> {args.out_video}")


if __name__ == "__main__":
    main()
