#!/usr/bin/env python3
"""
Generates a 16-second BEFORE vs AFTER SFX comparison for our 2.5D Shorts pipeline:
  - BEFORE: Naive raw Python sine/noise synth (like our earlier hand-written episode SFX)
  - AFTER:  1-line `plinkfx_sfx()` calls (303 CC0 recipes, 4 anti-repetition takes, layered transient+body+tail)

Outputs inside `out/PlinkfxDemo/`:
  1. `before_sfx.wav`               (8s BEFORE only, 48 kHz stereo)
  2. `after_sfx.wav`                (8s AFTER only, 48 kHz stereo)
  3. `ab_comparison.wav`            (16s interleaved A/B mastered to -15.0 LUFS, TP <= -1.2 dBTP)
  4. `spectrogram_before_after.png` (4-row BEFORE vs AFTER waveform + log-spectrogram + LUFS/centroid sheet)
  5. `sfx_before_after.mp4`         (16s 1080x1920 @ 30fps playable A/B comparison video with live playhead)
"""
import json
import os
import subprocess
import sys
import numpy as np
from scipy import signal
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, "scripts", "audio"))

from dsp import (
    SR,
    bp,
    colored,
    dbg,
    fades,
    integrated,
    lp,
    momentary_max,
    ns,
    plinkfx_check,
    plinkfx_measure,
    plinkfx_sfx,
    st,
    true_peak,
    write_wav,
)

OUT_DIR = os.path.join(ROOT, "out", "PlinkfxDemo")
os.makedirs(OUT_DIR, exist_ok=True)
RNG = np.random.default_rng(404)


def add_stereo(buf: np.ndarray, t0: float, clip: np.ndarray, gain_db: float = 0.0, pan: float = 0.0):
    i0 = max(0, ns(t0))
    n_tot = buf.shape[1]
    if i0 >= n_tot:
        return
    if clip.ndim == 2:
        c = clip
    else:
        lg = np.cos((pan + 1.0) * np.pi / 4.0) * np.sqrt(2.0)
        rg = np.sin((pan + 1.0) * np.pi / 4.0) * np.sqrt(2.0)
        c = np.vstack([clip * lg, clip * rg])
    n = min(c.shape[1], n_tot - i0)
    buf[:, i0 : i0 + n] += c[:, :n] * dbg(gain_db)


# ---------------------------------------------------------------- BEFORE (naive hand-coded Python synth)
def old_step():
    n = ns(0.14)
    t = np.arange(n) / SR
    y = lp(RNG.standard_normal(n), 380) * np.exp(-t * 32) * 0.85
    return fades(y, 0.002, 0.02)


def old_door():
    n = ns(0.55)
    t = np.arange(n) / SR
    thud = np.sin(2 * np.pi * (85 * np.exp(-t * 6) + 32) * t) * np.exp(-t * 10) * 0.75
    noise = lp(RNG.standard_normal(n), 450) * np.exp(-t * 14) * 0.45
    return fades(thud + noise, 0.003, 0.08)


def old_hud_beep():
    n = ns(0.28)
    t = np.arange(n) / SR
    click = bp(RNG.standard_normal(n), 900, 3200) * np.exp(-t * 55) * 0.4
    beep = np.sin(2 * np.pi * 1046.5 * t) * (t > 0.03) * (t < 0.22) * 0.35
    return fades(click + beep, 0.003, 0.03)


def old_heartbeat_and_sting():
    n = ns(1.75)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for dt, f0, g in ((0.08, 58.0, 0.8), (0.26, 48.0, 0.55)):
        i0 = ns(dt)
        m = min(ns(0.22), n - i0)
        tt = np.arange(m) / SR
        y[i0 : i0 + m] += np.sin(2 * np.pi * (f0 * np.exp(-tt * 5) + 28) * tt) * np.exp(-tt * 14) * g
    # Flat dissonance sine sting at 0.65s
    i1 = ns(0.65)
    m1 = n - i1
    tt1 = np.arange(m1) / SR
    sting = (np.sin(2 * np.pi * 220 * tt1) + 0.7 * np.sin(2 * np.pi * 233 * tt1)) * np.exp(-tt1 * 2.2) * 0.42
    y[i1:] += sting
    return fades(y, 0.005, 0.12)


def old_whoosh_and_hit():
    n = ns(1.6)
    t = np.arange(n) / SR
    whoosh = bp(colored(n, RNG, slope=0.5), 400, 1800) * np.exp(-((t - 0.28) / 0.12) ** 2) * 0.45
    i1 = ns(0.52)
    m1 = n - i1
    tt1 = np.arange(m1) / SR
    hit = (
        np.sin(2 * np.pi * (120 * np.exp(-tt1 * 9) + 35) * tt1) * np.exp(-tt1 * 12) * 0.8
        + bp(RNG.standard_normal(m1), 1600, 5000) * np.exp(-tt1 * 24) * 0.35
    )
    whoosh[i1:] += hit
    return fades(whoosh, 0.004, 0.12)


# ---------------------------------------------------------------- Build 4 paired 2.0-sec clips
SCENARIOS = [
    {
        "id": "1_footsteps_door",
        "title": "1 · ШАГИ + ТЯЖЁЛАЯ ДВЕРЬ БУНКЕРА",
        "before_desc": "Одинаковый LP-шум х3 (loop) + 1 синус-хлопок",
        "after_desc": "step-stone (variant 0, 1, 2) + door-heavy (металл + реверб)",
        "code": 'plinkfx_sfx("step-stone", variant=i) + plinkfx_sfx("door-heavy")',
    },
    {
        "id": "2_hud_alert",
        "title": "2 · ЦИФРОВОЙ HUD / ТРЕВОГА 49/50",
        "before_desc": "Голый sin(1046 Hz) писк без гармоник и хвоста",
        "after_desc": "click-hard + radar-ping + warning + error (объём + панч)",
        "code": 'plinkfx_sfx("click-hard") + plinkfx_sfx("radar-ping") + plinkfx_sfx("warning")',
    },
    {
        "id": "3_horror_twist",
        "title": "3 · ХОРРОР-ТВИСТ / DOUBLE-TAKE",
        "before_desc": "2 синуса пульса + плоское биение 220/233 Hz",
        "after_desc": "heartbeat + static-burst + horror-sting (pitch=-1.5)",
        "code": 'plinkfx_sfx("heartbeat") + plinkfx_sfx("static-burst") + plinkfx_sfx("horror-sting", pitch=-1.5)',
    },
    {
        "id": "4_whoosh_impact",
        "title": "4 · ВЗМАХ + УДАР + РАЗБИТОЕ СТЕКЛО",
        "before_desc": "Полосовой белый шум + затухающий синус",
        "after_desc": "whoosh + hit-heavy + glass-break (транзиент + тело + хвост)",
        "code": 'plinkfx_sfx("whoosh") + plinkfx_sfx("hit-heavy") + plinkfx_sfx("glass-break")',
    },
]


def make_scenario_pair(idx: int):
    dur = 2.0
    n = ns(dur)
    b = np.zeros((2, n), dtype=np.float64)
    a = np.zeros((2, n), dtype=np.float64)

    if idx == 0:
        # BEFORE: identical step repeated 3x + basic thud
        st_old = old_step()
        for k, t0 in enumerate((0.06, 0.34, 0.62)):
            add_stereo(b, t0, st_old, gain_db=0.0, pan=-0.2 + 0.2 * k)
        add_stereo(b, 0.88, old_door(), gain_db=1.0, pan=0.0)

        # AFTER: 3 unique takes of step-stone + heavy dungeon door (starts at 0.72s so full tail rings out!)
        for k, t0 in enumerate((0.06, 0.34, 0.62)):
            add_stereo(a, t0, plinkfx_sfx("step-stone", variant=k), gain_db=2.0, pan=-0.25 + 0.25 * k)
        add_stereo(a, 0.72, plinkfx_sfx("door-heavy", variant=0), gain_db=1.0, pan=0.0)

    elif idx == 1:
        # BEFORE: flat sine beeps
        bp_old = old_hud_beep()
        add_stereo(b, 0.08, bp_old, gain_db=1.0)
        add_stereo(b, 0.52, bp_old, gain_db=1.5)
        add_stereo(b, 1.00, bp_old, gain_db=2.0)

        # AFTER: crisp layered HUD sequence
        add_stereo(a, 0.06, plinkfx_sfx("click-hard", variant=0), gain_db=1.0, pan=-0.15)
        add_stereo(a, 0.30, plinkfx_sfx("radar-ping", variant=0, pitch=2.0), gain_db=-1.0, pan=0.12)
        add_stereo(a, 0.84, plinkfx_sfx("warning", variant=0), gain_db=-1.5, pan=0.0)
        add_stereo(a, 1.42, plinkfx_sfx("error", variant=0), gain_db=0.5, pan=0.0)

    elif idx == 2:
        # BEFORE: simple heartbeat + flat 2-sine dissonance
        add_stereo(b, 0.04, old_heartbeat_and_sting(), gain_db=1.0)

        # AFTER: deep lub-dub + haunted static + orchestral horror sting (room for natural reverb tail)
        add_stereo(a, 0.04, plinkfx_sfx("heartbeat", variant=0), gain_db=2.5)
        add_stereo(a, 0.44, plinkfx_sfx("static-burst", variant=1), gain_db=-5.0, pan=-0.18)
        add_stereo(a, 0.54, plinkfx_sfx("horror-sting", variant=0, pitch=-1.5), gain_db=0.0, pan=0.0)

    else:
        # BEFORE: filtered white noise whoosh + sine drop
        add_stereo(b, 0.06, old_whoosh_and_hit(), gain_db=1.5)

        # AFTER: dynamic whoosh + meaty heavy hit + realistic shattering glass
        add_stereo(a, 0.08, plinkfx_sfx("whoosh", variant=0), gain_db=1.5, pan=-0.22)
        add_stereo(a, 0.48, plinkfx_sfx("hit-heavy", variant=0), gain_db=1.0, pan=0.0)
        add_stereo(a, 0.52, plinkfx_sfx("glass-break", variant=0), gain_db=-1.5, pan=0.18)

    # Smooth tail fade so no slot ends with a click + match loudness fairly per clip!
    b = fades(b, 0.002, 0.14)
    a = fades(a, 0.002, 0.14)
    for buf in (b, a):
        cur_m = momentary_max(buf)
        if np.isfinite(cur_m):
            buf *= dbg(-14.5 - cur_m)
        tp = true_peak(buf)
        if tp > -1.4:
            buf *= dbg(-1.4 - tp)

    return b, a


def spectral_centroid_hz(x_mono: np.ndarray) -> float:
    spec = np.abs(np.fft.rfft(x_mono * np.hanning(len(x_mono)))) + 1e-12
    freqs = np.fft.rfftfreq(len(x_mono), 1.0 / SR)
    return float(np.sum(freqs * spec) / np.sum(spec))


def draw_wave_and_spec(x_mono: np.ndarray, width: int, wave_h: int, spec_h: int, accent_rgb):
    """Renders crisp waveform (top) + log-frequency spectrogram (bottom) matching plinkfx's diagnostic aesthetic."""
    img = Image.new("RGB", (width, wave_h + spec_h), (14, 18, 28))
    draw = ImageDraw.Draw(img)

    # 1. Waveform panel
    draw.rectangle([0, 0, width, wave_h], fill=(16, 21, 32))
    mid = wave_h // 2
    draw.line([0, mid, width, mid], fill=(42, 52, 72), width=1)
    samples_per_px = max(1, len(x_mono) // width)
    for px in range(width):
        seg = x_mono[px * samples_per_px : (px + 1) * samples_per_px]
        if len(seg) == 0:
            continue
        lo = float(np.min(seg))
        hi = float(np.max(seg))
        y1 = int(mid - hi * (wave_h * 0.45))
        y2 = int(mid - lo * (wave_h * 0.45))
        draw.line([px, y1, px, max(y1, y2)], fill=accent_rgb, width=1)

    # 2. Log-frequency spectrogram panel (60 Hz .. 16 kHz)
    f, t, Sxx = signal.spectrogram(x_mono, fs=SR, nperseg=1024, noverlap=768, mode="magnitude")
    db = 20.0 * np.log10(Sxx + 1e-7)
    db = np.clip((db + 75.0) / 68.0, 0.0, 1.0)

    log_freqs = np.geomspace(60.0, 16000.0, spec_h)[::-1]
    t_idx = np.linspace(0, db.shape[1] - 1, width)
    f_idx = np.interp(log_freqs, f, np.arange(len(f)))

    grid_f = np.clip(np.round(f_idx).astype(int), 0, db.shape[0] - 1)
    grid_t = np.clip(np.round(t_idx).astype(int), 0, db.shape[1] - 1)
    mat = db[np.ix_(grid_f, grid_t)]  # (spec_h, width)

    # Warm-to-bright plasma-like colormap
    r = np.clip(mat * 1.8 * accent_rgb[0] + (mat ** 2.4) * 255, 14, 255).astype(np.uint8)
    g = np.clip(mat * 1.2 * accent_rgb[1] + (mat ** 2.8) * 240, 18, 255).astype(np.uint8)
    b = np.clip(mat * 1.4 * accent_rgb[2] + (1.0 - mat) * 28, 22, 255).astype(np.uint8)
    spec_rgb = np.stack([r, g, b], axis=-1)
    spec_im = Image.fromarray(spec_rgb, mode="RGB")
    img.paste(spec_im, (0, wave_h))

    # Reference frequency lines (100 Hz, 1 kHz, 10 kHz)
    draw = ImageDraw.Draw(img)
    for hz, lbl in ((100, "100Hz"), (1000, "1kHz"), (10000, "10kHz")):
        y_rel = int(np.argmin(np.abs(log_freqs - hz)))
        y = wave_h + y_rel
        draw.line([0, y, width, y], fill=(255, 255, 255, 60), width=1)
        draw.text((6, max(wave_h + 2, y - 12)), lbl, fill=(215, 228, 245))

    return img


def load_font(size: int, bold: bool = False):
    candidates = (
        [
            "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
            "/System/Library/Fonts/Helvetica.ttc",
        ]
        if bold
        else [
            "/System/Library/Fonts/Supplemental/Arial.ttf",
            "/System/Library/Fonts/Helvetica.ttc",
        ]
    )
    for p in candidates:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def main():
    before_clips = []
    after_clips = []
    ab_full = np.zeros((2, ns(16.0)), dtype=np.float64)
    metrics = []

    for i, sc in enumerate(SCENARIOS):
        b, a = make_scenario_pair(i)
        before_clips.append(b)
        after_clips.append(a)

        # Interleave into 16s A/B track: [i*4 .. i*4+2] BEFORE, [i*4+2 .. i*4+4] AFTER
        t_b = i * 4.0
        t_a = i * 4.0 + 2.0
        add_stereo(ab_full, t_b, b)
        add_stereo(ab_full, t_a, a)

        # Save per-scenario temp WAVs to run official `plinkfx check` & `measure`
        b_wav = os.path.join(OUT_DIR, f"_{sc['id']}_before.wav")
        a_wav = os.path.join(OUT_DIR, f"_{sc['id']}_after.wav")
        write_wav(b_wav, b, bits=16)
        write_wav(a_wav, a, bits=16)

        m_b = plinkfx_measure(b_wav)
        m_a = plinkfx_measure(a_wav)
        c_a = plinkfx_check(a_wav)
        metrics.append((sc, b, a, m_b, m_a, c_a))

        os.remove(b_wav)
        os.remove(a_wav)

    # Concatenate standalone 8s BEFORE and 8s AFTER WAVs + 16s mastered A/B WAV
    before_all = np.concatenate(before_clips, axis=1)
    after_all = np.concatenate(after_clips, axis=1)

    # Final channel-spec mastering (-15.0 LUFS, TP <= -1.2 dBTP)
    cur_lufs = integrated(ab_full)
    if np.isfinite(cur_lufs):
        ab_full *= dbg(-15.0 - cur_lufs)
    tp = true_peak(ab_full)
    if tp > -1.3:
        ab_full *= dbg(-1.3 - tp)

    write_wav(os.path.join(OUT_DIR, "before_sfx.wav"), before_all, bits=24)
    write_wav(os.path.join(OUT_DIR, "after_sfx.wav"), after_all, bits=24)
    ab_wav_path = os.path.join(OUT_DIR, "ab_comparison.wav")
    write_wav(ab_wav_path, ab_full, bits=24)

    # ---------------------------------------------------------------- 1. Build 4-row Comparison PNG Sheet
    W_PANEL = 660
    WAVE_H = 95
    SPEC_H = 145
    ROW_H = WAVE_H + SPEC_H + 74
    SHEET_W = W_PANEL * 2 + 72
    SHEET_H = 110 + ROW_H * 4 + 28
    sheet = Image.new("RGB", (SHEET_W, SHEET_H), (10, 14, 22))
    dr = ImageDraw.Draw(sheet)

    f_h1 = load_font(30, bold=True)
    f_h2 = load_font(20, bold=True)
    f_sm = load_font(16, bold=False)

    dr.text((28, 20), "plinkfx (CC0 Procedural SFX) — ДО vs ПОСЛЕ (Waveform + Log Spectrogram)", font=f_h1, fill=(242, 248, 255))
    dr.text(
        (28, 60),
        f"Loudness-matched per beat (~-14.5 LUFS momentary)  |  Master: {integrated(ab_full):.1f} LUFS, TP {true_peak(ab_full):.1f} dBTP, 48 kHz stereo",
        font=f_sm,
        fill=(150, 175, 210),
    )

    panel_imgs = []
    for idx, (sc, b, a, m_b, m_a, c_a) in enumerate(metrics):
        y0 = 104 + idx * ROW_H
        dr.rectangle([20, y0, SHEET_W - 20, y0 + ROW_H - 12], fill=(18, 24, 36), outline=(45, 58, 82), width=2)
        dr.text((34, y0 + 10), sc["title"], font=f_h2, fill=(255, 255, 255))

        b_mono = 0.5 * (b[0] + b[1])
        a_mono = 0.5 * (a[0] + a[1])
        cb = float(m_b["centroid"])
        ca = float(m_a["centroid"])

        b_im = draw_wave_and_spec(b_mono, W_PANEL, WAVE_H, SPEC_H, (255, 105, 105))
        a_im = draw_wave_and_spec(a_mono, W_PANEL, WAVE_H, SPEC_H, (62, 245, 163))
        panel_imgs.append((b_im, a_im, cb, ca))

        x_left = 30
        x_right = 42 + W_PANEL
        dr.text((x_left, y0 + 38), f"ДО · {sc['before_desc']}  [centroid {cb:.0f} Hz]", font=f_sm, fill=(255, 145, 145))
        dr.text((x_right, y0 + 38), f"ПОСЛЕ · {sc['after_desc']}  [centroid {ca:.0f} Hz]", font=f_sm, fill=(110, 255, 188))
        sheet.paste(b_im, (x_left, y0 + 62))
        sheet.paste(a_im, (x_right, y0 + 62))

    sheet_path = os.path.join(OUT_DIR, "spectrogram_before_after.png")
    sheet.save(sheet_path)

    # ---------------------------------------------------------------- 2. Render 16s playable 1080x1920 A/B MP4
    VW, VH, FPS = 1080, 1920, 30
    TOTAL_FRAMES = 16 * FPS
    f_big = load_font(44, bold=True)
    f_med = load_font(30, bold=True)
    f_sub = load_font(24, bold=False)
    f_code = load_font(19, bold=True)

    # Pre-scale wide panels for the 1080x1920 video
    vid_panels = []
    for i, (sc, b, a, m_b, m_a, c_a) in enumerate(metrics):
        b_mono = 0.5 * (b[0] + b[1])
        a_mono = 0.5 * (a[0] + a[1])
        b_v = draw_wave_and_spec(b_mono, 940, 150, 230, (255, 105, 105))
        a_v = draw_wave_and_spec(a_mono, 940, 150, 230, (62, 245, 163))
        vid_panels.append((b_v, a_v, float(m_b["centroid"]), float(m_a["centroid"])))

    mp4_path = os.path.join(OUT_DIR, "sfx_before_after.mp4")
    ff = subprocess.Popen(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-f",
            "rawvideo",
            "-vcodec",
            "rawvideo",
            "-s",
            f"{VW}x{VH}",
            "-pix_fmt",
            "rgb24",
            "-r",
            str(FPS),
            "-i",
            "-",
            "-i",
            ab_wav_path,
            "-c:v",
            "libx264",
            "-crf",
            "18",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-shortest",
            "-movflags",
            "+faststart",
            mp4_path,
        ],
        stdin=subprocess.PIPE,
    )

    for fr in range(TOTAL_FRAMES):
        t = fr / FPS
        sc_idx = min(3, int(t // 4.0))
        local = t - sc_idx * 4.0
        is_after = local >= 2.0
        seg_p = (local - (2.0 if is_after else 0.0)) / 2.0

        sc = SCENARIOS[sc_idx]
        b_v, a_v, cb, ca = vid_panels[sc_idx]

        frame_im = Image.new("RGB", (VW, VH), (12, 16, 26))
        d = ImageDraw.Draw(frame_im)

        # Header card
        d.rounded_rectangle([44, 88, VW - 44, 290], radius=24, fill=(20, 26, 40), outline=(60, 76, 106), width=3)
        d.text((76, 114), "PLINKFX · 303 CC0 PROCEDURAL SFX", font=f_sub, fill=(110, 255, 188))
        d.text((76, 152), sc["title"], font=f_big, fill=(255, 255, 255))
        d.text((76, 224), f"Сценарий {sc_idx + 1} из 4   ·   Сначала ДО (2 сек), затем ПОСЛЕ (2 сек)", font=f_sub, fill=(175, 198, 228))

        # BEFORE card (top half)
        b_border = (255, 105, 105) if not is_after else (52, 62, 82)
        b_bg = (42, 20, 28) if not is_after else (18, 22, 34)
        d.rounded_rectangle([44, 336, VW - 44, 896], radius=24, fill=b_bg, outline=b_border, width=5 if not is_after else 2)
        b_badge = "[PLAY] СЕЙЧАС ИГРАЕТ: ДО · Базовый Python-синт" if not is_after else "ДО · Базовый Python-синт"
        d.text((70, 362), b_badge, font=f_med, fill=(255, 130, 130) if not is_after else (160, 120, 128))
        d.text((70, 406), f"{sc['before_desc']}   (centroid: {cb:.0f} Hz)", font=f_sub, fill=(215, 222, 235))
        frame_im.paste(b_v, (70, 456))
        if not is_after:
            px = 70 + int(seg_p * 940)
            d.line([px, 456, px, 456 + 380], fill=(255, 255, 255), width=4)

        # AFTER card (bottom half)
        a_border = (62, 245, 163) if is_after else (52, 62, 82)
        a_bg = (16, 40, 34) if is_after else (18, 22, 34)
        d.rounded_rectangle([44, 936, VW - 44, 1560], radius=24, fill=a_bg, outline=a_border, width=5 if is_after else 2)
        a_badge = "[PLAY] СЕЙЧАС ИГРАЕТ: ПОСЛЕ · plinkfx CC0 (1 строка)" if is_after else "ПОСЛЕ · plinkfx CC0 (1 строка)"
        d.text((70, 962), a_badge, font=f_med, fill=(110, 255, 188) if is_after else (115, 165, 145))
        d.text((70, 1006), f"{sc['after_desc']}   (centroid: {ca:.0f} Hz)", font=f_sub, fill=(215, 238, 228))
        frame_im.paste(a_v, (70, 1056))
        if is_after:
            px = 70 + int(seg_p * 940)
            d.line([px, 1056, px, 1056 + 380], fill=(255, 255, 255), width=4)
        # Code bar inside AFTER card
        d.rounded_rectangle([70, 1462, VW - 70, 1532], radius=14, fill=(10, 14, 22), outline=(62, 245, 163), width=2)
        d.text((90, 1484), sc["code"], font=f_code, fill=(150, 255, 210))

        # Bottom telemetry footer
        d.rounded_rectangle([44, 1600, VW - 44, 1810], radius=22, fill=(18, 24, 36), outline=(55, 70, 96), width=2)
        d.text((74, 1628), "КАК ЭТО РАБОТАЕТ В НАШЕМ ПРОЕКТЕ:", font=f_med, fill=(255, 255, 255))
        d.text((74, 1676), "• 100% CC0 (нулевой риск Content-ID) · 48 kHz · локальный кэш", font=f_sub, fill=(195, 214, 240))
        d.text((74, 1714), "• 4 уникальных тейка на каждый звук (variant=0..3 — шаги не лупятся)", font=f_sub, fill=(195, 214, 240))
        d.text((74, 1752), "• Автопроверка кликов/клиппинга/хвостов через `plinkfx check`", font=f_sub, fill=(195, 214, 240))

        assert ff.stdin is not None
        ff.stdin.write(frame_im.tobytes())

    assert ff.stdin is not None
    ff.stdin.close()
    ff.wait()
    if ff.returncode != 0:
        raise RuntimeError(f"ffmpeg failed with code {ff.returncode}")

    print("=== PLINKFX DEMO TELEMETRY ===")
    print(f"Master ab_comparison.wav: {integrated(ab_full):.2f} LUFS | True Peak: {true_peak(ab_full):.2f} dBTP")
    for sc, _, _, m_b, m_a, c_a in metrics:
        print(f"- {sc['id']}:")
        print(f"    BEFORE measure: {json.dumps(m_b)}")
        print(f"    AFTER  measure: {json.dumps(m_a)}")
        print(f"    AFTER  check:   {json.dumps(c_a)}")
    print("Outputs:")
    for fn in ("before_sfx.wav", "after_sfx.wav", "ab_comparison.wav", "spectrogram_before_after.png", "sfx_before_after.mp4"):
        p = os.path.join(OUT_DIR, fn)
        print(f"  {p} ({os.path.getsize(p) / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
