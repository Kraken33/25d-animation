#!/usr/bin/env python3
"""
Reference video analyzer & shotlist contact-sheet generator for 2.5D Shorts.
Pure Python (PIL + NumPy + SciPy + ffmpeg/ffprobe — no OpenCV or drawtext needed).

Extracts:
  1. Frame-accurate hard cuts & fade-to-black transitions (@frame precision).
  2. Midpoint stills (orig_shots/shot_XX.jpg) + labeled contact sheets with
     dominant color swatches and motion badges.
  3. Start/Mid/End 3-frame progression sheets for moving or longer shots so
     camera pushes, entrances, and expression beats are never missed.
  4. Pixel-measured color palette (hex), lighting mood, exposure, warmth,
     and key-light direction per shot.
  5. Pure-NumPy/SciPy HPSS audio analysis: voice activity, BPM/beat alignment,
     SFX/impact transients locked to cuts, and 0.5s energy curve.
  6. Compact VIDEO.md-style rhythm_and_sound.md + orig_shots_meta.json.
"""
import argparse
import json
import math
import os
import re
import subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont

try:
    from scipy.ndimage import median_filter as _scipy_median_filter
except ImportError:
    _scipy_median_filter = None


def probe_video(video_path: str) -> dict:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error", "-print_format", "json",
            "-show_entries", "format=duration:stream=codec_type,width,height,r_frame_rate,avg_frame_rate",
            video_path,
        ],
        text=True,
    )
    data = json.loads(out)
    dur = float(data["format"]["duration"])
    vstream = next((s for s in data.get("streams", []) if s.get("codec_type") == "video"), {})
    has_audio = any(s.get("codec_type") == "audio" for s in data.get("streams", []))
    fps_str = vstream.get("avg_frame_rate") or vstream.get("r_frame_rate") or "30/1"
    if "/" in fps_str:
        num, den = fps_str.split("/", 1)
        fps = float(num) / float(den) if float(den) else 30.0
    else:
        fps = float(fps_str)
    return {
        "duration": dur,
        "fps": round(fps, 3),
        "width": int(vstream.get("width") or 1080),
        "height": int(vstream.get("height") or 1920),
        "has_audio": has_audio,
    }


def detect_cuts(video_path: str, threshold: float, min_gap: float) -> list[float]:
    cmd = [
        "ffmpeg", "-hide_banner", "-i", video_path,
        "-vf", f"select='gt(scene,{threshold})',showinfo",
        "-f", "null", "-",
    ]
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    pts = [float(m.group(1)) for m in re.finditer(r"pts_time:([0-9]+\.?[0-9]*)", proc.stderr)]
    cuts = [0.0]
    for t in sorted(pts):
        if t - cuts[-1] >= min_gap:
            cuts.append(t)
    return cuts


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


def extract_thumb_stream(video_path: str, sample_fps: float = 4.0, thumb_w: int = 96, aspect_h_over_w: float = 16 / 9):
    """Decode entire video into tiny RGB thumbnails via one fast ffmpeg pipe."""
    thumb_h = max(32, int(round(thumb_w * aspect_h_over_w)) // 2 * 2)
    cmd = [
        "ffmpeg", "-v", "error", "-i", video_path,
        "-vf", f"fps={sample_fps},scale={thumb_w}:{thumb_h}:flags=bilinear",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-",
    ]
    raw = subprocess.check_output(cmd)
    frame_bytes = thumb_w * thumb_h * 3
    n_frames = len(raw) // frame_bytes
    if n_frames == 0:
        return np.zeros((0, thumb_h, thumb_w, 3), dtype=np.uint8)
    return np.frombuffer(raw[: n_frames * frame_bytes], dtype=np.uint8).reshape(n_frames, thumb_h, thumb_w, 3)


def phase_shift_hint(a_gray: np.ndarray, b_gray: np.ndarray) -> str | None:
    """Conservative 2D FFT phase-correlation pan/tilt hint between two thumbnails."""
    h, w = a_gray.shape
    # Crop inner 75% to reduce border/subtitle interference
    y0, y1 = int(h * 0.12), int(h * 0.85)
    x0, x1 = int(w * 0.12), int(w * 0.88)
    a = a_gray[y0:y1, x0:x1].astype(np.float32)
    b = b_gray[y0:y1, x0:x1].astype(np.float32)
    if a.std() < 6.0 or b.std() < 6.0:
        return None
    a = a - a.mean()
    b = b - b.mean()
    win = np.outer(np.hanning(a.shape[0]), np.hanning(a.shape[1])).astype(np.float32)
    fa = np.fft.fft2(a * win)
    fb = np.fft.fft2(b * win)
    cross = fa * np.conj(fb)
    denom = np.abs(cross) + 1e-6
    corr = np.fft.ifft2(cross / denom).real
    peak_idx = np.unravel_index(np.argmax(corr), corr.shape)
    peak_val = float(corr[peak_idx])
    if peak_val < 0.18:
        return None
    dy, dx = int(peak_idx[0]), int(peak_idx[1])
    if dy > corr.shape[0] // 2:
        dy -= corr.shape[0]
    if dx > corr.shape[1] // 2:
        dx -= corr.shape[1]
    # Note: if image shifts right (+dx), camera panned left
    parts = []
    if abs(dx) >= 3:
        parts.append("pan_left" if dx > 0 else "pan_right")
    if abs(dy) >= 3:
        parts.append("tilt_up" if dy > 0 else "tilt_down")
    return "+".join(parts) if parts else None


def analyze_frame_look(img_path: str) -> dict:
    """Measure dominant 3 hex colors, exposure, contrast, warmth, saturation, and key-light side."""
    im = Image.open(img_path).convert("RGB").resize((135, 240), Image.BILINEAR)
    rgb = np.asarray(im, dtype=np.float32)
    h, w, _ = rgb.shape

    # Perceived luma (0..100)
    luma = (0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]) / 2.55
    luma_mean = float(luma.mean())
    contrast = float(luma.std())
    dark_share = float((luma < 15.0).mean())
    bright_share = float((luma > 82.0).mean())

    # HSV-like saturation on lit pixels
    cmax = rgb.max(axis=2)
    cmin = rgb.min(axis=2)
    sat_map = np.where(cmax > 1.0, (cmax - cmin) / (cmax + 1e-6), 0.0)
    lit = cmax > 35.0
    sat_mean = float(sat_map[lit].mean()) if lit.any() else 0.0

    # Warmth (R - B normalized, -100..+100) on lit non-black pixels
    warm_map = (rgb[..., 0] - rgb[..., 2]) / 2.55
    warmth = float(warm_map[lit].mean()) if lit.any() else 0.0

    # Key light side & vertical bias on central subject region (ignore outer 15% edges & bottom caption band)
    sub = luma[int(h * 0.12) : int(h * 0.78), int(w * 0.12) : int(w * 0.88)]
    lin = (sub / 100.0) ** 2.2
    mid_x = lin.shape[1] // 2
    l_mean = float(lin[:, :mid_x].mean()) + 1e-4
    r_mean = float(lin[:, mid_x:].mean()) + 1e-4
    lr_ratio = max(l_mean, r_mean) / min(l_mean, r_mean)
    top_mean = float(lin[: max(1, int(lin.shape[0] * 0.35)), :].mean()) + 1e-4
    bot_mean = float(lin[int(lin.shape[0] * 0.65) :, :].mean()) + 1e-4
    tb_ratio = top_mean / bot_mean

    if lr_ratio >= 1.38:
        key_side = "left" if l_mean > r_mean else "right"
    elif tb_ratio >= 1.45:
        key_side = "top"
    elif tb_ratio <= 0.72:
        key_side = "bottom"
    else:
        key_side = "even"

    # Dominant 3 distinct colors via 16-bin RGB quantization (crop top/bottom 10% caption/UI margins)
    body = rgb[int(h * 0.08) : int(h * 0.82), :, :].reshape(-1, 3)
    q = (body // 16).astype(np.int32)
    keys = q[:, 0] * 256 + q[:, 1] * 16 + q[:, 2]
    uniq, counts = np.unique(keys, return_counts=True)
    order = np.argsort(-counts)
    palette = []
    palette_vecs = []
    for idx in order:
        k = int(uniq[idx])
        r = (k // 256) * 16 + 8
        g = ((k // 16) % 16) * 16 + 8
        b = (k % 16) * 16 + 8
        vec = np.array([r, g, b], dtype=np.float32)
        if all(float(np.linalg.norm(vec - pv)) >= 48.0 for pv in palette_vecs):
            palette_vecs.append(vec)
            palette.append(f"#{r:02x}{g:02x}{b:02x}")
            if len(palette) >= 3:
                break
    while len(palette) < 3:
        palette.append("#000000")

    # Mood preset suggestion for lights.ts / grade.ts
    if luma_mean < 12.0:
        mood = "black_or_silhouette"
    elif luma_mean < 32.0:
        mood = "night_warm_pool" if warmth > 8.0 else ("night_cool" if warmth < -4.0 else "dark_moody")
    elif luma_mean > 60.0:
        mood = "day_warm" if warmth > 10.0 else ("day_cool" if warmth < -6.0 else "day_bright")
    else:
        mood = "golden_warm" if warmth > 12.0 else ("cool_dusk" if warmth < -6.0 else "neutral_mid")

    return {
        "luma": round(luma_mean, 1),
        "contrast": round(contrast, 1),
        "dark_share": round(dark_share, 2),
        "bright_share": round(bright_share, 2),
        "sat": round(sat_mean, 2),
        "warmth": round(warmth, 1),
        "key_side": key_side,
        "lr_ratio": round(lr_ratio, 2),
        "mood": mood,
        "palette": palette,
    }


def _median_filter_2d(a: np.ndarray, size: int, axis: int) -> np.ndarray:
    if _scipy_median_filter is not None:
        footprint = (size, 1) if axis == 0 else (1, size)
        return _scipy_median_filter(a, size=footprint, mode="nearest")
    # Pure NumPy fallback
    pad = size // 2
    if axis == 0:
        padded = np.pad(a, ((pad, pad), (0, 0)), mode="edge")
        win = np.lib.stride_tricks.sliding_window_view(padded, size, axis=0)
        return np.median(win, axis=-1)
    return _median_filter_2d(a.T, size, 0).T


def _pick_peaks(env: np.ndarray, min_gap: int, thr: np.ndarray | float) -> np.ndarray:
    if len(env) < 3:
        return np.array([], dtype=int)
    if np.ndim(thr) == 0:
        cond = (env[1:-1] > env[:-2]) & (env[1:-1] >= env[2:]) & (env[1:-1] > thr)
    else:
        cond = (env[1:-1] > env[:-2]) & (env[1:-1] >= env[2:]) & (env[1:-1] > thr[1:-1])
    cand = np.where(cond)[0] + 1
    picked = []
    for i in cand[np.argsort(-env[cand])]:
        if all(abs(int(i) - p) >= min_gap for p in picked):
            picked.append(int(i))
    return np.array(sorted(picked), dtype=int)


def analyze_audio(video_path: str, cut_times: list[float], dur: float) -> dict:
    """Pure-NumPy/SciPy HPSS audio analysis: BPM, SFX transients locked to cuts, and energy curve."""
    sr = 22050
    cmd = [
        "ffmpeg", "-v", "error", "-i", video_path,
        "-vn", "-ac", "1", "-ar", str(sr), "-f", "f32le", "-",
    ]
    try:
        raw = subprocess.check_output(cmd)
    except Exception:
        return {"has_audio": False}
    x = np.frombuffer(raw, dtype=np.float32)
    if len(x) < sr // 2 or float(np.sqrt(np.mean(x ** 2))) < 1e-4:
        return {"has_audio": False}

    n_fft, hop = 1024, 256
    t_hop = hop / sr
    n_frames = 1 + max(0, (len(x) - n_fft) // hop)
    if n_frames < 10:
        return {"has_audio": False}

    idx = np.arange(n_fft)[None, :] + hop * np.arange(n_frames)[:, None]
    S = np.abs(np.fft.rfft(x[idx] * np.hanning(n_fft)[None, :], axis=1)).astype(np.float32)
    freqs = np.fft.rfftfreq(n_fft, 1.0 / sr)

    # Harmonic-Percussive Source Separation (HPSS)
    H = _median_filter_2d(S, 17, axis=0)
    P = _median_filter_2d(S, 17, axis=1)
    mh = (H ** 2) / (H ** 2 + P ** 2 + 1e-12)
    Sp = S * (1.0 - mh)

    # Frame energy & 0.5s energy curve (0..9)
    total_e = (S ** 2).sum(axis=1) + 1e-12
    frame_db = 10.0 * np.log10(total_e)
    db_hi = float(np.percentile(frame_db, 95))
    db_lo = db_hi - 36.0
    step_05 = max(1, int(round(0.5 / t_hop)))
    energy_digits = []
    for i in range(0, len(frame_db), step_05):
        v = float(np.mean(frame_db[i : i + step_05]))
        d = int(round(np.clip((v - db_lo) / max(1.0, db_hi - db_lo), 0.0, 1.0) * 9))
        energy_digits.append(str(d))

    # Percussive onset strength
    perc_e = (Sp ** 2).sum(axis=1)
    perc_env = np.sqrt(perc_e)
    # Local baseline (0.6s window) so SFX stand out over steady speech/BGM
    win_frames = max(9, int(round(0.6 / t_hop)) | 1)
    if _scipy_median_filter is not None:
        local_med = _scipy_median_filter(perc_env, size=win_frames, mode="nearest")
    else:
        pad = win_frames // 2
        padded = np.pad(perc_env, (pad, pad), mode="edge")
        local_med = np.median(np.lib.stride_tricks.sliding_window_view(padded, win_frames), axis=-1)

    global_floor = float(np.percentile(perc_env, 75)) * 1.6 + 1e-4
    adaptive_thr = np.maximum(local_med * 2.6, global_floor)
    peak_idx = _pick_peaks(perc_env, min_gap=int(round(0.22 / t_hop)), thr=adaptive_thr)

    # Classify each transient by frequency balance & check lock to hard cuts
    cuts_arr = np.array(cut_times, dtype=np.float64)
    low_band = freqs < 240
    mid_band = (freqs >= 240) & (freqs < 2400)
    high_band = freqs >= 2400

    sfx_events = []
    for p in peak_idx:
        t = float(p * t_hop)
        spec = Sp[p] ** 2
        tot = float(spec.sum()) + 1e-12
        low_r = float(spec[low_band].sum() / tot)
        high_r = float(spec[high_band].sum() / tot)
        centroid = float((freqs * spec).sum() / tot)

        # Width around peak (whoosh lasts longer than crisp click/impact)
        half = perc_env[p] * 0.45
        l_i, r_i = p, p
        while l_i > 0 and perc_env[l_i - 1] > half and p - l_i < 25:
            l_i -= 1
        while r_i + 1 < len(perc_env) and perc_env[r_i + 1] > half and r_i - p < 25:
            r_i += 1
        width_s = (r_i - l_i + 1) * t_hop

        if low_r > 0.42:
            kind = "impact"
        elif width_s >= 0.14 and high_r > 0.20:
            kind = "whoosh"
        elif centroid > 2600 and width_s < 0.10:
            kind = "click_or_ding"
        elif high_r > 0.35:
            kind = "pop_or_chime"
        else:
            kind = "hit"

        strength = round(float(perc_env[p] / (local_med[p] + 1e-5)), 2)
        near_shot = None
        if len(cuts_arr):
            dists = np.abs(cuts_arr - t)
            j = int(np.argmin(dists))
            if dists[j] <= 0.16:
                near_shot = j + 1

        sfx_events.append({
            "t": round(t, 2),
            "kind": kind,
            "strength": strength,
            "centroid_hz": int(round(centroid)),
            "locked_shot": near_shot,
        })

    # Keep top 45 strongest transients sorted chronologically to avoid speech-syllable clutter
    if len(sfx_events) > 45:
        top = sorted(sfx_events, key=lambda e: -e["strength"])[:45]
        sfx_events = sorted(top, key=lambda e: e["t"])

    # Tempo (BPM) estimate from percussive autocorrelation (65..175 BPM)
    odf = np.maximum(0.0, np.diff(perc_env, prepend=perc_env[0]))
    odf = odf - odf.mean()
    bpm = None
    beat_conf = 0.0
    if odf.std() > 1e-6 and len(odf) > int(4.0 / t_hop):
        ac = np.correlate(odf, odf, mode="full")[len(odf) - 1 :]
        if ac[0] > 0:
            ac = ac / ac[0]
            lag_lo = max(1, int(round(60.0 / 175.0 / t_hop)))
            lag_hi = min(len(ac) - 1, int(round(60.0 / 65.0 / t_hop)))
            if lag_hi > lag_lo:
                best_lag = lag_lo + int(np.argmax(ac[lag_lo:lag_hi]))
                beat_conf = round(float(ac[best_lag]), 3)
                if beat_conf >= 0.18:
                    bpm = round(60.0 / (best_lag * t_hop), 1)

    # Cuts landing near strong transients
    cut_lock_ratio = 0.0
    non_zero_cuts = [c for c in cut_times if c > 0.2]
    if non_zero_cuts and len(peak_idx):
        peak_t = peak_idx * t_hop
        dmin = np.min(np.abs(np.array(non_zero_cuts)[:, None] - peak_t[None, :]), axis=1)
        cut_lock_ratio = round(float((dmin <= 0.12).mean()), 2)

    return {
        "has_audio": True,
        "tempo_bpm": bpm,
        "beat_confidence": beat_conf,
        "cuts_on_onset_ratio": cut_lock_ratio,
        "energy_curve_05s": "".join(energy_digits),
        "sfx_events": sfx_events,
    }


def grab_frame(video_path: str, sec: float, out_path: str):
    subprocess.run(
        ["ffmpeg", "-y", "-ss", f"{max(0.02, sec):.3f}", "-i", video_path, "-frames:v", "1", "-q:v", "2", out_path],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=True,
    )


def hex_to_rgb(hx: str) -> tuple[int, int, int]:
    hx = hx.lstrip("#")
    if len(hx) != 6:
        return (40, 40, 40)
    return (int(hx[0:2], 16), int(hx[2:4], 16), int(hx[4:6], 16))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", required=True, help="Path to reference video")
    ap.add_argument("--out-dir", required=True, help="Artifact output directory")
    ap.add_argument("--threshold", type=float, default=0.22, help="ffmpeg scene cut threshold")
    ap.add_argument("--min-gap", type=float, default=0.30, help="Minimum seconds between cuts")
    ap.add_argument("--per-sheet", type=int, default=24, help="Shots per contact sheet (6x4 default)")
    ap.add_argument("--cols", type=int, default=6, help="Columns per contact sheet")
    ap.add_argument("--no-audio", action="store_true", help="Skip audio/SFX transient analysis")
    ap.add_argument("--no-motion-sheets", action="store_true", help="Skip 3-frame start/mid/end sheets for moving shots")
    args = ap.parse_args()

    os.makedirs(args.out_dir, exist_ok=True)
    scratch_dir = os.path.join(args.out_dir, "scratch")
    shots_dir = os.path.join(scratch_dir, "orig_shots")
    os.makedirs(shots_dir, exist_ok=True)

    info = probe_video(args.video)
    dur = info["duration"]
    fps = info["fps"]
    cuts = detect_cuts(args.video, args.threshold, args.min_gap)
    if dur - cuts[-1] < 0.15 and len(cuts) > 1:
        cuts.pop()

    # Fast 4 fps thumbnail stream for change curve, fade detection, and intra-shot motion
    sample_fps = 4.0
    thumbs = extract_thumb_stream(args.video, sample_fps=sample_fps, thumb_w=96, aspect_h_over_w=info["height"] / max(1, info["width"]))
    n_t = len(thumbs)
    if n_t >= 2:
        t_gray = (0.299 * thumbs[..., 0] + 0.587 * thumbs[..., 1] + 0.114 * thumbs[..., 2]).astype(np.float32)
        frame_diffs = np.abs(np.diff(t_gray, axis=0)).mean(axis=(1, 2)) / 255.0
        frame_luma = t_gray.mean(axis=(1, 2))
        # 0.5s visual change curve (2 samples per 0.5s at 4 fps)
        vis_digits = []
        for i in range(0, len(frame_diffs), 2):
            v = float(np.max(frame_diffs[i : i + 2]))
            vis_digits.append(str(min(9, int(round(v * 32.0)))))
        change_curve = "".join(vis_digits)
    else:
        t_gray = np.zeros((0, 1, 1), dtype=np.float32)
        frame_diffs = np.zeros(0, dtype=np.float32)
        frame_luma = np.zeros(0, dtype=np.float32)
        change_curve = ""

    # Pure-NumPy audio & SFX analysis
    audio_info = {"has_audio": False}
    if info["has_audio"] and not args.no_audio:
        audio_info = analyze_audio(args.video, cuts, dur)

    sfx_by_shot: dict[int, list[dict]] = {}
    for ev in audio_info.get("sfx_events", []):
        if ev.get("locked_shot"):
            sfx_by_shot.setdefault(ev["locked_shot"], []).append(ev)

    shots = []
    moving_shots = []
    for i, start in enumerate(cuts):
        end = cuts[i + 1] if i + 1 < len(cuts) else dur
        s_dur = end - start
        mid = start + s_dur * 0.5
        num = i + 1
        img_path = os.path.join(shots_dir, f"shot_{num:02d}.jpg")
        grab_frame(args.video, mid, img_path)

        look = analyze_frame_look(img_path)

        # Intra-shot motion & transition check from 4 fps thumbnail stream
        i0 = min(n_t - 1, max(0, int(round(start * sample_fps)))) if n_t else 0
        i1 = min(n_t, max(i0 + 1, int(round(end * sample_fps)))) if n_t else 0
        trans_in = "start" if i == 0 else "hard_cut"
        if i > 0 and n_t and i0 < len(frame_luma):
            lo_win = frame_luma[max(0, i0 - 1) : min(n_t, i0 + 2)]
            if len(lo_win) and float(lo_win.min()) < 12.0:
                trans_in = "fade_black"

        motion_mean = 0.0
        motion_peak = 0.0
        peak_t = mid
        cam_hint = None
        if n_t and i1 - i0 >= 2:
            # Skip first diff right on cut boundary
            d_slice = frame_diffs[min(len(frame_diffs) - 1, i0 + 1) : max(i0 + 1, min(len(frame_diffs), i1 - 1))]
            if len(d_slice):
                motion_mean = float(d_slice.mean())
                pk = int(np.argmax(d_slice))
                motion_peak = float(d_slice[pk])
                peak_t = min(end - 0.05, start + (pk + 1.5) / sample_fps)
            a_idx = min(n_t - 1, i0 + 1) if i1 - i0 >= 3 else i0
            z_idx = max(a_idx, i1 - 2) if i1 - i0 >= 3 else i1 - 1
            if z_idx > a_idx:
                cam_hint = phase_shift_hint(t_gray[a_idx], t_gray[z_idx])

        if motion_mean < 0.010 and motion_peak < 0.025:
            motion_cls = "still"
        elif motion_mean < 0.028 and motion_peak < 0.065:
            motion_cls = "subtle"
        elif motion_mean < 0.065:
            motion_cls = "active"
        else:
            motion_cls = "action"

        extra_kf = {}
        needs_3kf = (not args.no_motion_sheets) and s_dur >= 0.90 and (motion_cls in ("active", "action") or cam_hint or s_dur >= 2.2)
        if needs_3kf:
            t_a = start + min(0.20, s_dur * 0.14)
            t_z = end - min(0.20, s_dur * 0.14)
            pa = os.path.join(shots_dir, f"shot_{num:02d}_a.jpg")
            pz = os.path.join(shots_dir, f"shot_{num:02d}_z.jpg")
            grab_frame(args.video, t_a, pa)
            grab_frame(args.video, t_z, pz)
            extra_kf = {"start_img": pa, "end_img": pz, "start_t": round(t_a, 2), "end_t": round(t_z, 2)}

        sh_entry = {
            "shot": num,
            "start": round(start, 3),
            "end": round(end, 3),
            "mid": round(mid, 3),
            "duration": round(s_dur, 2),
            "start_frame": int(round(start * fps)),
            "end_frame": int(round(end * fps)),
            "transition_in": trans_in,
            "motion_class": motion_cls,
            "motion_mean": round(motion_mean, 4),
            "motion_peak": round(motion_peak, 4),
            "peak_motion_t": round(peak_t, 2),
            "camera_hint": cam_hint,
            "look": look,
            "locked_sfx": sfx_by_shot.get(num, []),
            "path": img_path,
            **({"keyframes": extra_kf} if extra_kf else {}),
        }
        shots.append(sh_entry)
        if needs_3kf:
            moving_shots.append(sh_entry)

    # 1. Build main shotlist contact sheets (with color swatch strip + motion badge)
    W, H, HDR = 270, 480, 44
    font = load_font(15)
    font_sm = load_font(12)
    badge_colors = {
        "still": (120, 130, 150),
        "subtle": (110, 210, 175),
        "active": (255, 195, 75),
        "action": (255, 95, 95),
    }
    n_sheets = math.ceil(len(shots) / args.per_sheet)
    sheet_paths = []
    for s_idx in range(n_sheets):
        chunk = shots[s_idx * args.per_sheet : (s_idx + 1) * args.per_sheet]
        rows = math.ceil(len(chunk) / args.cols)
        sheet = Image.new("RGB", (W * args.cols, (H + HDR) * rows), (14, 16, 22))
        draw = ImageDraw.Draw(sheet)
        for idx, sh in enumerate(chunk):
            c, r = idx % args.cols, idx // args.cols
            x, y = c * W, r * (H + HDR)
            im = Image.open(sh["path"]).convert("RGB").resize((W, H), Image.LANCZOS)
            draw.text(
                (x + 8, y + 4),
                f"#{sh['shot']:02d} {sh['start']:.1f}-{sh['end']:.1f}s (@{sh['start_frame']})",
                fill=(255, 224, 120),
                font=font,
            )
            # Motion badge + key-light indicator + 3-color palette swatches on row 2 of header
            mc = sh["motion_class"].upper()
            bc = badge_colors.get(sh["motion_class"], (180, 180, 180))
            meta_txt = f"{mc} · {sh['look']['key_side']} · L{int(round(sh['look']['luma']))}"
            if sh.get("camera_hint"):
                short_cam = (
                    sh["camera_hint"]
                    .replace("pan_left", "panL")
                    .replace("pan_right", "panR")
                    .replace("tilt_up", "tiltU")
                    .replace("tilt_down", "tiltD")
                )
                meta_txt += f" · {short_cam}"
            draw.text((x + 8, y + 23), meta_txt[:30], fill=bc, font=font_sm)
            for pi, hx in enumerate(sh["look"]["palette"][:3]):
                sx = x + W - 12 - (3 - pi) * 16
                draw.rectangle([sx, y + 23, sx + 13, y + 36], fill=hex_to_rgb(hx), outline=(70, 75, 90))
            sheet.paste(im, (x, y + HDR))
        out_sheet = os.path.join(args.out_dir, f"orig_shotlist_sheet_{s_idx + 1}.jpg")
        sheet.save(out_sheet, quality=92)
        sheet_paths.append(out_sheet)

    # 2. Build 3-frame progression sheets (START -> MID -> END) for moving / longer shots
    motion_sheet_paths = []
    if moving_shots:
        per_ms = 6  # 6 moving shots per sheet (2 cols x 3 rows, each cell = 3 frames wide)
        mw, mh, mhdr = 180, 320, 34
        cell_w = mw * 3 + 12
        for ms_idx in range(math.ceil(len(moving_shots) / per_ms)):
            chunk = moving_shots[ms_idx * per_ms : (ms_idx + 1) * per_ms]
            cols_m = 2 if len(chunk) > 1 else 1
            rows_m = math.ceil(len(chunk) / cols_m)
            msheet = Image.new("RGB", (cell_w * cols_m, (mh + mhdr) * rows_m), (12, 14, 20))
            mdraw = ImageDraw.Draw(msheet)
            for idx, sh in enumerate(chunk):
                c, r = idx % cols_m, idx // cols_m
                x, y = c * cell_w, r * (mh + mhdr)
                kf = sh["keyframes"]
                cam_lbl = f" [{sh['camera_hint']}]" if sh.get("camera_hint") else ""
                mdraw.text(
                    (x + 8, y + 8),
                    f"#{sh['shot']:02d} {sh['start']:.1f}-{sh['end']:.1f}s · {sh['motion_class'].upper()}{cam_lbl}",
                    fill=(130, 235, 255),
                    font=font,
                )
                triple = [
                    ("START", kf["start_img"], kf["start_t"]),
                    ("MID", sh["path"], sh["mid"]),
                    ("END", kf["end_img"], kf["end_t"]),
                ]
                for ti, (lbl, pth, ts) in enumerate(triple):
                    im = Image.open(pth).convert("RGB").resize((mw, mh), Image.LANCZOS)
                    tx = x + ti * mw
                    msheet.paste(im, (tx, y + mhdr))
                    mdraw.rectangle([tx + 4, y + mhdr + 4, tx + 96, y + mhdr + 22], fill=(0, 0, 0))
                    mdraw.text((tx + 8, y + mhdr + 6), f"{lbl} {ts:.1f}s", fill=(255, 230, 125), font=font_sm)
            out_ms = os.path.join(args.out_dir, f"orig_moving_keyframes_sheet_{ms_idx + 1}.jpg")
            msheet.save(out_ms, quality=90)
            motion_sheet_paths.append(out_ms)

    # 3. Write compact VIDEO.md-style rhythm_and_sound.md
    cuts_per_min = round(len(shots) / max(0.01, dur / 60.0), 1)
    mean_shot = round(dur / max(1, len(shots)), 2)
    md_lines = [
        "# Reference Rhythm, Lighting & Sound Telemetry",
        "",
        f"- **Source:** `{os.path.basename(args.video)}` · `{info['width']}x{info['height']}` · `{fps:g} fps` · `{dur:.2f}s`",
        f"- **Pacing:** `{len(shots)}` shots · `{cuts_per_min}` cuts/min · mean `{mean_shot}s`/shot · `{len(moving_shots)}` moving/long shots with 3-frame strips",
    ]
    if audio_info.get("has_audio"):
        bpm_txt = f"{audio_info['tempo_bpm']} BPM (conf {audio_info['beat_confidence']})" if audio_info.get("tempo_bpm") else "no rigid beat"
        md_lines.append(
            f"- **Audio:** {bpm_txt} · cuts locked to transients: `{int(audio_info['cuts_on_onset_ratio'] * 100)}%` · `{len(audio_info['sfx_events'])}` detected SFX peaks"
        )
    if change_curve:
        md_lines += ["", "**Visual Change Curve (0.5s/digit, 0 still – 9 huge change):**", f"`{change_curve}`"]
    if audio_info.get("energy_curve_05s"):
        md_lines += ["", "**Audio Energy Curve (0.5s/digit, 0 quiet – 9 peak):**", f"`{audio_info['energy_curve_05s']}`"]

    md_lines += [
        "",
        "## Shot-by-Shot Measured Telemetry",
        "",
        "| Shot | Time (s) | @Frames | Dur | Trans | Motion / Cam | Mood & Key Light | Luma / Warm | Palette Hexes | Locked SFX |",
        "| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |",
    ]
    for sh in shots:
        lk = sh["look"]
        mot = sh["motion_class"] + (f" ({sh['camera_hint']})" if sh.get("camera_hint") else "")
        sfx_txt = ", ".join(f"{e['kind']}@{e['t']}s" for e in sh["locked_sfx"]) if sh["locked_sfx"] else "—"
        md_lines.append(
            f"| `#{sh['shot']:02d}` | {sh['start']:.2f}–{sh['end']:.2f} | `@{sh['start_frame']}–@{sh['end_frame']}` | {sh['duration']:.2f}s "
            f"| {sh['transition_in']} | {mot} | {lk['mood']} / `{lk['key_side']}` | L{lk['luma']} / W{lk['warmth']:+.0f} "
            f"| `{' '.join(lk['palette'])}` | {sfx_txt} |"
        )

    if audio_info.get("sfx_events"):
        md_lines += [
            "",
            "## Detected SFX / Transient Cue Map (Draft for `audio/cues.md`)",
            "",
            "| Time (s) | Type | Strength | Centroid | Cut Lock |",
            "| :--- | :--- | :--- | :--- | :--- |",
        ]
        for ev in audio_info["sfx_events"]:
            lock = f"Shot `#{ev['locked_shot']:02d}`" if ev.get("locked_shot") else "mid-shot"
            md_lines.append(f"| `{ev['t']:.2f}s` | {ev['kind']} | {ev['strength']}x | {ev['centroid_hz']} Hz | {lock} |")

    rhythm_md_path = os.path.join(scratch_dir, "rhythm_and_sound.md")
    with open(rhythm_md_path, "w", encoding="utf-8") as f:
        f.write("\n".join(md_lines) + "\n")

    meta_path = os.path.join(scratch_dir, "orig_shots_meta.json")
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(
            {
                "video": args.video,
                "source": info,
                "duration": round(dur, 3),
                "cuts_per_min": cuts_per_min,
                "mean_shot_s": mean_shot,
                "change_curve_05s": change_curve,
                "audio": audio_info,
                "shots": shots,
                "sheets": sheet_paths,
                "motion_sheets": motion_sheet_paths,
                "rhythm_md": rhythm_md_path,
            },
            f,
            indent=2,
        )

    print(f"Detected {len(shots)} shots across {dur:.2f}s ({fps:g} fps, {cuts_per_min} cuts/min)")
    print(f"  Main contact sheets ({len(sheet_paths)}):")
    for p in sheet_paths:
        print("   ", p)
    if motion_sheet_paths:
        print(f"  3-frame moving-shot sheets ({len(motion_sheet_paths)}, {len(moving_shots)} shots):")
        for p in motion_sheet_paths:
            print("   ", p)
    print("  Rhythm & Sound telemetry:", rhythm_md_path)
    print("  Metadata JSON:", meta_path)


if __name__ == "__main__":
    main()
