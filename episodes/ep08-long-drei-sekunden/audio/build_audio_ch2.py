#!/usr/bin/env python3
"""
Synthesizes 100% original (Content-ID-free) cinematic thriller score & plinkfx CC0 SFX
locked 1:1 to ep08-long-drei-sekunden Chapter 2 (timeline_ch2.json, 152.66s):
  - Title Card & 2A (0–32.7s): Icy indigo Mirror World ambient pad, mechanical puppet footsteps,
                               Mara's mysterious D-minor felt-piano motif & wristband chime
  - 2B Loophole #1 (32.7–62.0s): Silver portal hum, warm bathroom steam, keys drop metal jingle,
                                 3 heavy blackout mirror-cover slams (3 -> 2 -> 1 -> pitch dark!)
  - 2C Loophole #2 (62.0–91.0s): Midnight bedroom silence, phone glow hum, violent granite-glass
                                 shoulder slam + red SYNC LOCKED alarm buzzer
  - 2D Loophole #3 (91.0–152.7s): Elevator ding + metallic double-mirror harmonic resonance,
                                  cascading -3s/-6s/-12s echo pings, frantic light flicker ->
                                  1.15s HARD TOTAL SILENCE DROP -> #47 dread drone + charging footsteps +
                                  hammer slam & elevator door crash -> chilling Chapter 3 cliffhanger.
Masters to -14.7 LUFS, True Peak <= -1.3 dBTP, LRA <= 4.0 LU, 48 kHz stereo.
"""
import json
import os
import shutil
import sys
import numpy as np
from scipy import ndimage, signal

HERE = os.path.dirname(os.path.abspath(__file__))
EP_DIR = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(EP_DIR))
sys.path.insert(0, os.path.join(ROOT, "scripts", "audio"))

from dsp import (
    SR,
    colored,
    dbg,
    fades,
    integrated,
    lra,
    ns,
    plinkfx_sfx,
    read_wav,
    st,
    true_peak,
    write_wav,
)

with open(os.path.join(EP_DIR, "voice", "timeline_ch2.json"), encoding="utf-8") as _f:
    B = json.load(_f)

DUR = float(B["total_dur"])
N = ns(DUR)
RNG = np.random.default_rng(8802)


def add(buf: np.ndarray, t0: float, clip: np.ndarray, gain_db: float = 0.0, pan: float = 0.0):
    i0 = max(0, ns(t0))
    if i0 >= N:
        return
    if clip.ndim == 2:
        c = clip
    else:
        l_g = np.cos((pan + 1.0) * np.pi / 4.0) * np.sqrt(2.0)
        r_g = np.sin((pan + 1.0) * np.pi / 4.0) * np.sqrt(2.0)
        c = np.vstack([clip * l_g, clip * r_g])
    n = min(c.shape[1], N - i0)
    buf[:, i0 : i0 + n] += c[:, :n] * dbg(gain_db)


def lp(x, fc, order=3):
    sos = signal.butter(order, min(fc / (SR * 0.5), 0.99), btype="low", output="sos")
    return signal.sosfilt(sos, x, axis=-1)


def bp(x, f1, f2, order=3):
    sos = signal.butter(
        order,
        [max(f1 / (SR * 0.5), 1e-4), min(f2 / (SR * 0.5), 0.99)],
        btype="band",
        output="sos",
    )
    return signal.sosfilt(sos, x, axis=-1)


def piano_note(freq: float, dur: float, vel: float = 1.0, bright: float = 0.45):
    n = ns(dur)
    t = np.arange(n) / SR
    y = (
        1.00 * np.sin(2 * np.pi * freq * t) * np.exp(-t * 1.4)
        + 0.38 * bright * np.sin(2 * np.pi * freq * 2.001 * t + 0.2) * np.exp(-t * 2.5)
        + 0.14 * bright * np.sin(2 * np.pi * freq * 3.003 * t + 0.4) * np.exp(-t * 3.8)
    )
    thump = lp(RNG.standard_normal(n), 360) * np.exp(-t * 50) * 0.07
    atk = np.clip(t / 0.008, 0, 1)
    return fades((y + thump) * atk * vel * 0.42, 0.004, min(0.18, dur * 0.35))


def pad_chord(freqs, dur: float, vel: float = 0.28, dark: float = 1.0):
    n = ns(dur)
    t = np.arange(n) / SR
    y_l = np.zeros(n)
    y_r = np.zeros(n)
    for idx, f in enumerate(freqs):
        det = 1.0 + 0.0025 * (idx % 2 * 2 - 1)
        w1 = np.sin(2 * np.pi * f * t) + 0.25 * dark * np.sin(2 * np.pi * f * 2 * t)
        w2 = np.sin(2 * np.pi * f * det * t + 0.6) + 0.25 * dark * np.sin(2 * np.pi * f * 2 * det * t)
        y_l += w1 / len(freqs)
        y_r += w2 / len(freqs)
    env = np.clip(t / min(0.55, dur * 0.25), 0, 1) * np.clip((dur - t) / min(0.65, dur * 0.28), 0, 1)
    out = np.vstack([lp(y_l, 1200 * dark + 380), lp(y_r, 1200 * dark + 380)]) * env[None, :] * vel
    return fades(out, 0.04, 0.12)


def pulse_bass(freq: float, dur: float, vel: float = 0.45):
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 2 * t)
    env = np.clip(t / 0.008, 0, 1) * np.exp(-t * 5.0)
    return fades(np.tanh(y * 1.1) * env * vel, 0.003, 0.04)


def sfx_elevator_ding():
    n = ns(1.3)
    t = np.arange(n) / SR
    y = (
        0.65 * np.sin(2 * np.pi * 1046.5 * t) * np.exp(-t * 3.1)
        + 0.30 * np.sin(2 * np.pi * 2093.0 * t) * np.exp(-t * 4.8)
        + 0.18 * np.sin(2 * np.pi * 1567.98 * t) * np.exp(-t * 4.2)
    )
    return fades(y * 0.48, 0.002, 0.20)


def sfx_mirror_hum(dur: float, freq_base: float = 110.0):
    n = ns(dur)
    t = np.arange(n) / SR
    mod = 1.0 + 0.12 * np.sin(2 * np.pi * 2.2 * t)
    y = (
        0.42 * np.sin(2 * np.pi * freq_base * t)
        + 0.26 * np.sin(2 * np.pi * freq_base * 1.5 * t)
        + 0.16 * np.sin(2 * np.pi * freq_base * 3.01 * t)
    ) * mod * 0.16
    return fades(y, 0.35, 0.35)


def sfx_portal_open():
    n = ns(1.5)
    t = np.arange(n) / SR
    f = 280.0 + 620.0 * np.exp(-((t - 0.5) / 0.35) ** 2)
    y = 0.45 * np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.35 * bp(colored(n, RNG, 1.0), 400, 2800)
    env = np.sin(np.pi * t / 1.5) ** 1.4
    return fades(y * env * 0.55, 0.02, 0.18)


def build_music():
    mus = np.zeros((2, N), dtype=np.float64)

    t_2a = B["c2_corridor"]
    t_2b = B["c2_l1_intro"]
    t_2c = B["c2_l2_idea"]
    t_2d = B["c2_l3_idea"]
    t_sil0 = B["silence_drop_start"]
    t_sil1 = B["silence_drop_end"]
    t_yank = B["c2_l3_yank"]

    # --- 2A (0 .. t_2b): Cold indigo Mirror World pad + Mara's D-minor motif ---
    add(mus, 0.0, pad_chord([73.42, 146.83, 220.00, 261.63], t_2b + 0.4, vel=0.28, dark=0.52), -1.8)
    add(mus, 0.0, sfx_mirror_hum(t_2b, 110.0), -4.5)
    for tm, f, d in [
        (0.35, 293.66, 1.8), (2.45, 440.00, 1.6), (5.20, 523.25, 1.8),
        (8.10, 466.16, 1.6), (11.20, 440.00, 2.0), (14.20, 349.23, 2.2),
        (18.50, 329.63, 2.0), (22.60, 293.66, 2.4), (27.10, 440.00, 1.8),
        (29.80, 523.25, 1.8),
    ]:
        if tm < t_2b:
            add(mus, tm, piano_note(f, d, vel=0.66, bright=0.45), -3.5, pan=-0.12)

    # --- 2B (t_2b .. t_2c): Loophole #1 tense stealth pulse -> blackout dread ---
    add(mus, t_2b, pad_chord([65.41, 130.81, 155.56, 196.00], t_2c - t_2b + 0.3, vel=0.29, dark=0.62), -1.5)
    t_cur = t_2b + 0.25
    step_i = 0
    l1_notes = [130.81, 155.56, 146.83, 196.00]
    while t_cur < B["c2_l1_blackout"] + 3.2:
        f = l1_notes[step_i % len(l1_notes)]
        add(mus, t_cur, pulse_bass(f * 0.5, 0.42, vel=0.38), -4.0)
        if step_i % 2 == 0:
            add(mus, t_cur, piano_note(f * 2.0, 0.65, vel=0.44, bright=0.52), -5.2, pan=0.18 if step_i % 4 else -0.18)
        t_cur += 0.48
        step_i += 1

    # --- 2C (t_2c .. t_2d): Dark bedroom tension + granite impact ---
    add(mus, t_2c, pad_chord([61.74, 123.47, 146.83, 185.00], t_2d - t_2c + 0.4, vel=0.28, dark=0.44), -1.5)
    for tm, f, d in [
        (t_2c + 0.4, 246.94, 2.2), (B["c2_l2_phone"] + 0.2, 293.66, 2.0),
        (B["c2_l2_slam"] + 0.1, 233.08, 2.2), (B["c2_l2_rule2"] + 0.3, 196.00, 2.5),
        (B["c2_l2_rule2"] + 4.5, 185.00, 2.8),
    ]:
        add(mus, tm, piano_note(f, d, vel=0.68, bright=0.38), -3.2)

    # --- 2D (t_2d .. t_sil0): Double-mirror elevator escalating pulse ---
    add(mus, t_2d, pad_chord([65.41, 130.81, 185.00, 246.94], t_sil0 - t_2d, vel=0.34, dark=0.64), -1.0)
    add(mus, B["c2_l3_enter"], sfx_mirror_hum(t_sil0 - B["c2_l3_enter"], 146.83), -2.5)
    t_cur = t_2d + 0.2
    step_i = 0
    ost = [146.83, 155.56, 130.81, 123.47]
    while t_cur < t_sil0 - 0.18:
        prog = np.clip((t_cur - t_2d) / max(1.0, t_sil0 - t_2d), 0.0, 1.0)
        dt = 0.48 - 0.22 * prog
        f = ost[step_i % len(ost)]
        add(mus, t_cur, pulse_bass(f * 0.5, dt * 0.88, vel=0.36 + 0.24 * prog), -3.2)
        if step_i % 2 == 0 or prog > 0.55:
            add(mus, t_cur, piano_note(f * 2.0, dt * 1.1, vel=0.42 + 0.22 * prog, bright=0.40), -5.0, pan=0.20 if step_i % 2 else -0.20)
        t_cur += dt
        step_i += 1

    # --- AFTER SILENCE DROP (t_sil1 .. DUR): #47 Horror Charge -> Chapter 3 Cliffhanger ---
    add(mus, t_sil1 + 0.10, pad_chord([58.27, 116.54, 146.83, 174.61], t_yank - t_sil1 + 0.4, vel=0.40, dark=0.58), -0.8)
    t_cur = B["c2_l3_charge"]
    step_i = 0
    while t_cur < t_yank + 1.6:
        add(mus, t_cur, pulse_bass(61.74 if step_i % 2 == 0 else 58.27, 0.24, vel=0.58), -2.2)
        t_cur += 0.26
        step_i += 1

    add(mus, t_yank + 2.2, pad_chord([73.42, 146.83, 220.00, 277.18], DUR - (t_yank + 2.2), vel=0.30, dark=0.45), -1.5)
    for tm, f, d in [
        (B["c2_outro"] + 0.3, 440.00, 2.2),
        (B["c2_outro"] + 4.0, 523.25, 2.4),
        (B["c2_outro"] + 7.5, 293.66, 3.0),
        (DUR - 2.1, 220.00, 2.0),
    ]:
        if tm < DUR - 0.2:
            add(mus, tm, piano_note(f, d, vel=0.66, bright=0.42), -3.0)

    # HARD 1.15s TOTAL SILENCE DROP!
    s0 = max(0, ns(t_sil0 - 0.01))
    s1 = min(N, ns(t_sil1 + 0.02))
    fn = ns(0.02)
    if s0 > fn:
        mus[:, s0 - fn : s0] *= np.linspace(1.0, 0.0, fn)[None, :]
    mus[:, s0:s1] = 0.0
    if s1 + fn < N:
        mus[:, s1 : s1 + fn] *= np.linspace(0.0, 1.0, fn)[None, :]

    return fades(mus, 0.04, 0.70)


def build_sfx():
    buf = np.zeros((2, N), dtype=np.float64)

    # Title card ping
    add(buf, 0.15, plinkfx_sfx("radar-ping", pitch=-4.0), -3.0)
    add(buf, B["c2_mara_story"] + 0.65, plinkfx_sfx("music-box", pitch=+2.0), -5.0, pan=0.18)

    # 2B Loophole #1: Portal open -> steam writing -> keys drop -> 3 heavy mirror blackout slams!
    add(buf, B["c2_l1_intro"] + 2.40, sfx_portal_open(), -2.0)
    add(buf, B["c2_l1_steam"] + 0.60, plinkfx_sfx("whisper", variant=0, pitch=+2.0), -6.5)
    add(buf, B["c2_l1_backfire"] + 3.20, plinkfx_sfx("horror-sting", pitch=-3.0), -3.5)
    add(buf, B["c2_l1_panic"] + 0.70, plinkfx_sfx("metal-clang", variant=1, pitch=+4.0), -2.8, pan=-0.20)
    # 3 heavy mirror blackout slams (3 -> 2 -> 1 -> pitch black!)
    t_blk = B["c2_l1_blackout"]
    add(buf, t_blk + 0.12, plinkfx_sfx("door-close", variant=0, pitch=-2.0), -1.0, pan=-0.30)
    add(buf, t_blk + 1.85, plinkfx_sfx("door-close", variant=1, pitch=-3.0), -0.8, pan=0.28)
    add(buf, t_blk + 2.95, plinkfx_sfx("hit-heavy", variant=0, pitch=-4.0), -0.5, pan=0.0)

    # 2C Loophole #2: Phone glow -> VIOLENT GRANITE SHOULDER SLAM -> red lock buzzer!
    add(buf, B["c2_l2_phone"] + 3.40, plinkfx_sfx("radar-ping", pitch=+2.0), -5.0)
    t_slm = B["c2_l2_slam"]
    add(buf, t_slm + 2.35, plinkfx_sfx("hit-heavy", variant=1, pitch=-2.0), +0.6)
    add(buf, t_slm + 2.42, plinkfx_sfx("metal-clang", variant=0, pitch=-5.0), -1.5)
    add(buf, B["c2_l2_rule2"] + 0.30, plinkfx_sfx("buzzer-wrong", pitch=-2.0), -2.2)

    # 2D Loophole #3: Double-mirror elevator ding, cascading -3/-6/-12 pings, flicker anomaly
    add(buf, B["c2_l3_warn"] + 0.35, plinkfx_sfx("heartbeat", variant=1), -2.5)
    add(buf, B["c2_l3_enter"] + 1.65, sfx_elevator_ding(), -1.5)
    add(buf, B["c2_l3_enter"] + 1.95, sfx_portal_open(), -2.5)
    # Cascading infinite-reflection delay pings (-3s, -6s, -12s)
    t_tun = B["c2_l3_tunnel"]
    for idx, dt in enumerate((3.4, 4.4, 5.4, 6.3)):
        add(buf, t_tun + dt, plinkfx_sfx("countdown", variant=idx % 3, pitch=-1.0 - idx * 1.2), -3.5 - idx * 0.5, pan=(-0.3 + 0.2 * idx))
    add(buf, B["c2_l3_anomaly"] + 0.15, plinkfx_sfx("static-burst", variant=0, pitch=-1.0), -2.5)
    add(buf, B["c2_l3_anomaly"] + 1.15, plinkfx_sfx("static-burst", variant=1, pitch=-2.0), -2.2)

    # HARD 1.15s TOTAL SILENCE GATE ON SFX!
    s0 = max(0, ns(B["silence_drop_start"] - 0.02))
    s1 = min(N, ns(B["silence_drop_end"] + 0.02))
    buf[:, s0:s1] = 0.0

    # #47 horror reveal -> charge -> hammer slam -> Mara yank + elevator crash!
    add(buf, B["c2_l3_47"] + 0.10, plinkfx_sfx("dread-drone", pitch=-2.0), -2.5)
    add(buf, B["c2_l3_47"] + 3.40, plinkfx_sfx("metal-clang", variant=0, pitch=-4.0), -1.8)
    add(buf, B["c2_l3_charge"] + 0.10, plinkfx_sfx("horror-sting", pitch=-1.5), -1.2)
    add(buf, B["c2_l3_yank"] + 0.30, plinkfx_sfx("whoosh", variant=2, pitch=+2.0), -1.2)
    add(buf, B["c2_l3_yank"] + 1.50, plinkfx_sfx("glass-break", variant=0, pitch=-1.0), +0.6, pan=-0.2)
    add(buf, B["c2_l3_yank"] + 1.65, plinkfx_sfx("door-close", variant=0, pitch=-4.0), +0.4)
    add(buf, DUR - 1.90, plinkfx_sfx("radar-ping", pitch=-5.0), -3.5)

    return buf


def build_duck_envelope(words):
    rate = 100
    m = int(np.ceil(DUR * rate)) + 1
    spans = []
    for w in words:
        s, e = float(w["s"]), float(w["e"])
        if spans and s - spans[-1][1] < 0.22:
            spans[-1][1] = e
        else:
            spans.append([s, e])
    mask = np.zeros(m, dtype=np.float32)
    for s, e in spans:
        mask[max(0, int((s - 0.05) * rate)) : min(m, int((e + 0.08) * rate))] = 1.0
    smooth_low = ndimage.gaussian_filter1d(mask, sigma=0.07 * rate)
    smooth = np.interp(np.linspace(0, DUR, N), np.linspace(0, DUR, m), smooth_low)
    return dbg(-4.8 * smooth)


def soft_limit(x, ceil_db=-1.4):
    ceil = dbg(ceil_db)
    step = SR // 1000
    n_blk = N // step
    pk_blk = np.max(np.abs(x[:, : n_blk * step]).reshape(2, n_blk, step), axis=(0, 2))
    env_low = ndimage.gaussian_filter1d(ndimage.maximum_filter1d(pk_blk, size=10), sigma=4.0)
    env = np.interp(np.linspace(0, DUR, N), np.linspace(0, DUR, n_blk), env_low)
    gain = np.where(env > ceil, ceil / np.maximum(env, 1e-9), 1.0)
    return np.clip(x * gain, -ceil, ceil)


def main():
    v_raw, sr = read_wav(os.path.join(EP_DIR, "voice", "voice_ch2.wav"))
    assert sr == SR
    v_mono = v_raw[0] if v_raw.shape[0] == 1 else v_raw.mean(0)
    v_pad = np.zeros(N)
    v_pad[: min(N, len(v_mono))] = v_mono[:N]
    voice = st(v_pad)
    voice *= dbg(-15.5 - integrated(voice))

    with open(os.path.join(EP_DIR, "voice", "words_ch2.json"), encoding="utf-8") as f:
        words = json.load(f)

    duck = build_duck_envelope(words)
    music = build_music() * dbg(-9.0) * duck
    sfx = build_sfx() * dbg(-4.2) * (0.72 + 0.28 * duck)

    mix = voice + music + sfx

    # Guarantee crisp 1.15s pure silence window before #47 reveal
    s0 = max(0, ns(B["silence_drop_start"] + 0.04))
    s1 = min(N, ns(B["silence_drop_end"] - 0.02))
    mix[:, s0:s1] = 0.0

    mix *= dbg(-14.7 - integrated(mix))
    mix = soft_limit(mix, -1.95)

    out_mix = os.path.join(HERE, "mix_ch2.wav")
    write_wav(out_mix, mix)

    pub_mix = os.path.join(ROOT, "public", "episodes", "ep08-long-drei-sekunden", "mix_ch2.wav")
    os.makedirs(os.path.dirname(pub_mix), exist_ok=True)
    shutil.copy2(out_mix, pub_mix)

    print(
        f"Wrote {out_mix} ({DUR:.2f}s) | LUFS: {integrated(mix):.2f} | "
        f"LRA: {lra(mix):.2f} LU | True Peak: {true_peak(mix):.2f} dBTP"
    )


if __name__ == "__main__":
    main()
