#!/usr/bin/env python3
"""
Visual QA sheet generator & quantitative visual-drift scorer for 2.5D Shorts
(uses Python PIL + NumPy — no ffmpeg drawtext or OpenCV needed).

Modes:
  compare  Build 1-to-1 side-by-side sheets (ORIG #XX top / OURS #XX bottom)
           with quantitative Framing/Exposure/Tone match scores & worst-first advice.
  motion   Build a horizontal N-frame motion strip with frame-to-frame pixel
           delta (Δ%) badges to catch frozen characters or over-animation.
  qc       Build a 6x3 (18-frame) full-episode QC contact sheet with automatic
           black/blown-out frame checks.
"""
import argparse
import json
import math
import os
import subprocess
import tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFont


def load_font(size: int):
    for candidate in (
        "/System/Library/Fonts/Helvetica.ttc",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    ):
        if os.path.exists(candidate):
            try:
                return ImageFont.truetype(candidate, size)
            except Exception:
                pass
    return ImageFont.load_default()


def grab_frame(video_path: str, sec: float, tmp_path: str):
    subprocess.run(
        ["ffmpeg", "-y", "-ss", f"{max(0.02, sec):.3f}", "-i", video_path, "-frames:v", "1", "-q:v", "2", tmp_path],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=True,
    )
    return Image.open(tmp_path).convert("RGB")


def _interior(im: Image.Image, size=(90, 160)) -> np.ndarray:
    """Resize and crop inner visual area (excluding top 8% / bottom 14% caption bands)."""
    arr = np.asarray(im.resize(size, Image.BILINEAR), dtype=np.float32)
    h = arr.shape[0]
    return arr[int(h * 0.08) : int(h * 0.86), :, :]


def _edge_mag(gray: np.ndarray) -> np.ndarray:
    gx = np.abs(np.diff(gray, axis=1, prepend=gray[:, :1]))
    gy = np.abs(np.diff(gray, axis=0, prepend=gray[:1, :]))
    return np.hypot(gx, gy)


def _tone_stats(rgb: np.ndarray) -> dict:
    luma = (0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]) / 2.55
    cmax = rgb.max(axis=2)
    cmin = rgb.min(axis=2)
    lit = cmax > 30.0
    sat = float(((cmax - cmin) / (cmax + 1e-6))[lit].mean()) if lit.any() else 0.0
    warmth = float(((rgb[..., 0] - rgb[..., 2]) / 2.55)[lit].mean()) if lit.any() else 0.0
    return {"luma": float(luma.mean()), "contrast": float(luma.std()), "sat": sat, "warmth": warmth, "luma_map": luma}


def score_pair(orig_im: Image.Image, our_im: Image.Image) -> dict:
    """Compute objective composition, exposure, warmth, and subject-offset metrics."""
    a = _interior(orig_im)
    b = _interior(our_im)
    sa = _tone_stats(a)
    sb = _tone_stats(b)

    dl = sb["luma"] - sa["luma"]
    dw = sb["warmth"] - sa["warmth"]
    ds = sb["sat"] - sa["sat"]

    # Structural match: coarse luma correlation + edge-layout cosine similarity
    la, lb = sa["luma_map"], sb["luma_map"]
    la_c, lb_c = la - la.mean(), lb - lb.mean()
    denom = float(np.linalg.norm(la_c) * np.linalg.norm(lb_c)) + 1e-6
    luma_corr = max(0.0, float((la_c * lb_c).sum() / denom))

    ea, eb = _edge_mag(la), _edge_mag(lb)
    # 5x5 box blur via simple strided pooling for tolerance to crisp cel-line differences
    gh, gw = ea.shape[0] // 5, ea.shape[1] // 5
    ea_p = ea[: gh * 5, : gw * 5].reshape(gh, 5, gw, 5).mean(axis=(1, 3))
    eb_p = eb[: gh * 5, : gw * 5].reshape(gh, 5, gw, 5).mean(axis=(1, 3))
    e_sim = float((ea_p * eb_p).sum() / (np.linalg.norm(ea_p) * np.linalg.norm(eb_p) + 1e-6))

    struct_score = round((0.40 * luma_corr + 0.60 * e_sim) * 100.0, 1)
    luma_score = max(0.0, 100.0 - abs(dl) * 2.4)
    tone_score = max(0.0, 100.0 - abs(dw) * 2.2 - abs(ds) * 90.0)
    total = int(round(0.55 * struct_score + 0.25 * luma_score + 0.20 * tone_score))

    # Edge-weighted center of mass to detect major framing shifts
    ys, xs = np.mgrid[0:gh, 0:gw]
    sum_a, sum_b = float(ea_p.sum()) + 1e-6, float(eb_p.sum()) + 1e-6
    cx_a, cy_a = float((ea_p * xs).sum() / sum_a) / max(1, gw), float((ea_p * ys).sum() / sum_a) / max(1, gh)
    cx_b, cy_b = float((eb_p * xs).sum() / sum_b) / max(1, gw), float((eb_p * ys).sum() / sum_b) / max(1, gh)
    dx, dy = cx_b - cx_a, cy_b - cy_a

    advice = []
    if dl > 10.0:
        advice.append(f"too bright ({dl:+.0f} L) -> lower ambientLight/exposure")
    elif dl < -10.0:
        advice.append(f"too dark ({dl:+.0f} L) -> raise key/fill light")
    if dw > 10.0:
        advice.append(f"too warm ({dw:+.0f} W) -> cool key/grade")
    elif dw < -10.0:
        advice.append(f"too cool ({dw:+.0f} W) -> warm key/grade")
    if ds > 0.18:
        advice.append(f"oversaturated ({ds:+.2f})")
    elif ds < -0.18:
        advice.append(f"washed out ({ds:+.2f} sat)")
    if abs(dx) > 0.10:
        advice.append(f"subject shifted {'right' if dx > 0 else 'left'} ({dx:+.2f}) -> adjust camX")
    if abs(dy) > 0.10:
        advice.append(f"subject shifted {'down' if dy > 0 else 'up'} ({dy:+.2f}) -> adjust camY")
    if struct_score < 55.0 and not any("shifted" in a for a in advice):
        advice.append(f"low framing/layout match ({struct_score:.0f}%) -> check shot angle/scale")

    return {
        "score": total,
        "struct": struct_score,
        "dl": round(dl, 1),
        "dw": round(dw, 1),
        "ds": round(ds, 2),
        "dx": round(dx, 2),
        "dy": round(dy, 2),
        "advice": advice,
    }


def cmd_compare(args):
    t0 = args.start_frame / args.fps
    items = []
    for raw in args.shots.split(","):
        parts = raw.strip().split(":")
        if len(parts) < 2:
            continue
        shot_num = int(parts[0])
        world_t = float(parts[1])
        label = parts[2] if len(parts) > 2 else ""
        items.append((shot_num, world_t, label))

    W, H, HDR = 270, 480, 46
    sheet = Image.new("RGB", (W * len(items), (H + HDR) * 2), (16, 18, 24))
    draw = ImageDraw.Draw(sheet)
    font = load_font(16)
    font_sm = load_font(12)

    results = []
    with tempfile.TemporaryDirectory() as td:
        for i, (shot_num, world_t, label) in enumerate(items):
            orig_path = os.path.join(args.orig_dir, f"shot_{shot_num:02d}.jpg")
            oim_raw = Image.open(orig_path).convert("RGB")
            uim_raw = grab_frame(args.video, world_t - t0, os.path.join(td, f"u_{i}.jpg"))
            metrics = score_pair(oim_raw, uim_raw)
            results.append({"shot": shot_num, "t": world_t, "label": label, **metrics})

            oim = oim_raw.resize((W, H), Image.LANCZOS)
            uim = uim_raw.resize((W, H), Image.LANCZOS)
            x = i * W
            draw.text((x + 8, 6), f"ORIG #{shot_num:02d} {label}", fill=(255, 220, 120), font=font)
            draw.text((x + 8, 26), f"ref shot_{shot_num:02d}.jpg", fill=(155, 165, 185), font=font_sm)
            sheet.paste(oim, (x, HDR))

            sc = metrics["score"]
            sc_col = (120, 235, 145) if sc >= 75 else ((255, 215, 95) if sc >= 55 else (255, 105, 105))
            draw.text((x + 8, H + HDR + 6), f"OURS #{shot_num:02d} ({world_t:.2f}s)", fill=(130, 235, 255), font=font)
            draw.text(
                (x + 8, H + HDR + 26),
                f"Match {sc}/100 · S{int(round(metrics['struct']))}% · dL{metrics['dl']:+.0f} dW{metrics['dw']:+.0f}",
                fill=sc_col,
                font=font_sm,
            )
            sheet.paste(uim, (x, H + HDR * 2))

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    sheet.save(args.out, quality=92)
    print("Saved compare sheet:", args.out)
    if results:
        mean_sc = round(sum(r["score"] for r in results) / len(results), 1)
        print(f"Visual Match Summary (mean {mean_sc}/100, worst-first):")
        for r in sorted(results, key=lambda x: x["score"]):
            adv = "; ".join(r["advice"]) if r["advice"] else "good match"
            print(
                f"  #{r['shot']:02d} ({r['t']:.2f}s {r['label']}): {r['score']}/100 "
                f"[struct {r['struct']:.0f}%, dL {r['dl']:+.1f}, dW {r['dw']:+.1f}] -> {adv}"
            )
        if args.scores_json:
            with open(args.scores_json, "w", encoding="utf-8") as f:
                json.dump({"mean_score": mean_sc, "shots": results}, f, indent=2)
            print("Saved scores JSON:", args.scores_json)


def cmd_motion(args):
    t0 = args.start_frame / args.fps
    times = [float(x.strip()) for x in args.times.split(",") if x.strip()]
    W, H, HDR = 270, 480, 46
    sheet = Image.new("RGB", (W * len(times), H + HDR), (16, 18, 24))
    draw = ImageDraw.Draw(sheet)
    font = load_font(16)
    font_sm = load_font(13)
    draw.text((12, 12), args.title, fill=(245, 248, 255), font=font)

    deltas = []
    prev_arr = None
    with tempfile.TemporaryDirectory() as td:
        for i, wt in enumerate(times):
            rel = wt if args.relative else (wt - t0)
            im_raw = grab_frame(args.video, rel, os.path.join(td, f"m_{i}.jpg"))
            cur_arr = _interior(im_raw, size=(135, 240))
            delta_pct = None
            if prev_arr is not None:
                diff = np.abs(cur_arr - prev_arr).max(axis=2)
                delta_pct = float((diff > 12.0).mean() * 100.0)
                deltas.append(delta_pct)
            prev_arr = cur_arr

            im = im_raw.resize((W, H), Image.LANCZOS)
            x = i * W
            sheet.paste(im, (x, HDR))
            badge_w = 185 if delta_pct is not None else 95
            draw.rectangle([x + 6, HDR + 6, x + 6 + badge_w, HDR + 32], fill=(0, 0, 0))
            if delta_pct is None:
                draw.text((x + 12, HDR + 9), f"{wt:.2f}s", fill=(255, 235, 130), font=font_sm)
            else:
                d_col = (255, 105, 105) if delta_pct < 0.15 else ((120, 235, 145) if delta_pct <= 14.0 else (255, 200, 80))
                draw.text((x + 12, HDR + 9), f"{wt:.2f}s · d{delta_pct:.1f}%", fill=d_col, font=font_sm)

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    sheet.save(args.out, quality=92)
    print("Saved motion strip:", args.out)
    if deltas:
        mean_d = sum(deltas) / len(deltas)
        max_d = max(deltas)
        if mean_d < 0.15:
            verdict = "NEAR-STATIC (check for accidental frozen character/prop!)"
        elif mean_d <= 5.5:
            verdict = "RESTRAINED LIVING MOTION (grounded subtle animation)"
        elif mean_d <= 18.0:
            verdict = "ACTIVE PROP / WALK / CAMERA MOTION"
        else:
            verdict = "HIGH MOTION (verify intentional action, not jitter/over-animation)"
        print(f"Motion Delta: mean {mean_d:.2f}%, max {max_d:.2f}% -> {verdict}")


def cmd_qc(args):
    stamps = []
    for raw in args.stamps.split(","):
        parts = raw.strip().split(":")
        if len(parts) >= 2:
            stamps.append((float(parts[0]), parts[1]))
    cols = args.cols
    rows = math.ceil(len(stamps) / cols)
    W, H = 240, 426
    sheet = Image.new("RGB", (W * cols, H * rows), (12, 14, 20))
    draw = ImageDraw.Draw(sheet)
    font = load_font(15)

    warnings = []
    with tempfile.TemporaryDirectory() as td:
        for idx, (ts, lbl) in enumerate(stamps):
            im_raw = grab_frame(args.video, ts, os.path.join(td, f"q_{idx}.jpg"))
            luma = float(np.asarray(im_raw.resize((60, 106), Image.BILINEAR), dtype=np.float32).mean() / 2.55)
            if luma < 3.0 and idx < len(stamps) - 1:
                warnings.append(f"Frame {lbl} ({ts:.1f}s) appears near-black (L={luma:.1f})")
            elif luma > 97.0:
                warnings.append(f"Frame {lbl} ({ts:.1f}s) appears blown-out white (L={luma:.1f})")

            im = im_raw.resize((W, H), Image.LANCZOS)
            c, r = idx % cols, idx // cols
            x, y = c * W, r * H
            sheet.paste(im, (x, y))
            draw.rectangle([x + 4, y + 4, x + 190, y + 26], fill=(0, 0, 0))
            draw.text((x + 8, y + 6), f"{lbl} ({ts:.1f}s)", fill=(255, 235, 130), font=font)

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    sheet.save(args.out, quality=92)
    print("Saved QC contact sheet:", args.out)
    if warnings:
        print("QC Warnings:")
        for w in warnings:
            print("  WARNING:", w)
    else:
        print(f"QC Frame Check: {len(stamps)}/{len(stamps)} frames clean (no accidental black/blown frames)")


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="mode", required=True)

    p1 = sub.add_parser("compare")
    p1.add_argument("--video", required=True)
    p1.add_argument("--orig-dir", required=True)
    p1.add_argument("--shots", required=True, help="Comma-separated shotNum:worldSec:Label")
    p1.add_argument("--start-frame", type=int, default=0)
    p1.add_argument("--fps", type=float, default=30.0)
    p1.add_argument("--scores-json", default="", help="Optional path to save quantitative JSON scores")
    p1.add_argument("--out", required=True)

    p2 = sub.add_parser("motion")
    p2.add_argument("--video", required=True)
    p2.add_argument("--times", required=True, help="Comma-separated timestamps in seconds")
    p2.add_argument("--start-frame", type=int, default=0)
    p2.add_argument("--fps", type=float, default=30.0)
    p2.add_argument("--relative", action="store_true", help="Treat --times as clip-relative seconds")
    p2.add_argument("--title", default="Motion Verification Strip")
    p2.add_argument("--out", required=True)

    p3 = sub.add_parser("qc")
    p3.add_argument("--video", required=True)
    p3.add_argument("--stamps", required=True, help="Comma-separated worldSec:Label")
    p3.add_argument("--cols", type=int, default=6)
    p3.add_argument("--out", required=True)

    args = ap.parse_args()
    if args.mode == "compare":
        cmd_compare(args)
    elif args.mode == "motion":
        cmd_motion(args)
    else:
        cmd_qc(args)


if __name__ == "__main__":
    main()
