#!/usr/bin/env python3
"""
Synthesizes 100% original (zero Content-ID) emotional felt-piano + strings score,
rainstorm & cafe ambiences, and bespoke SFX locked 1:1 to ep07-die-zahl-eins timeline.json:
  - Act 1: Crystalline number chimes + melancholic felt-piano in D minor
  - Act 2: Cozy cafe ambience & cup clinks -> hollow suspense pedal ("почему не ДВОЙКА?")
  - Act 3: Sudden downpour, crosswalk click, massive truck air-horn & tire screech,
           blazing white harmonic surge ("1" in wet reflection)
  - Act 4: Body-shove whoosh, heavy metallic crash, muffled rain & heartbeat ->
           1.05s HARD TOTAL SILENCE DROP (76.34s .. 77.39s, zero music/rain/SFX!)
  - Act 5: Cold icy "0" ping, bittersweet bridge flashback cello/piano,
           glorious D-major sunbeam strings swell + golden 0 -> 1 transformation chime.
Masters to -14.6 LUFS, True Peak <= -1.3 dBTP, 48 kHz stereo.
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

from dsp import SR, colored, dbg, fades, integrated, lra, ns, read_wav, st, true_peak, write_wav

with open(os.path.join(EP_DIR, "voice", "timeline.json"), encoding="utf-8") as _f:
    B = json.load(_f)

DUR = float(B["total_dur"])
N = ns(DUR)
RNG = np.random.default_rng(7070)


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


def env_ad(n: int, a: float, d: float):
    t = np.arange(n) / SR
    return np.clip(t / max(a, 1e-4), 0, 1) * np.exp(-np.maximum(0, t - a) / max(d, 1e-4))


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
    """Warm felt-piano synthesis with soft hammer thump & natural harmonic decay."""
    n = ns(dur)
    t = np.arange(n) / SR
    y = (
        1.00 * np.sin(2 * np.pi * freq * t) * np.exp(-t * 1.35)
        + 0.42 * bright * np.sin(2 * np.pi * freq * 2.001 * t + 0.2) * np.exp(-t * 2.4)
        + 0.16 * bright * np.sin(2 * np.pi * freq * 3.004 * t + 0.5) * np.exp(-t * 3.8)
        + 0.06 * bright * np.sin(2 * np.pi * freq * 4.010 * t) * np.exp(-t * 5.2)
    )
    # Soft felt hammer click
    thump = lp(RNG.standard_normal(n), 420) * np.exp(-t * 48) * 0.09
    atk = np.clip(t / 0.010, 0, 1)
    return fades((y + thump) * atk * vel * 0.42, 0.004, min(0.18, dur * 0.35))


def sfx_number_chime(freqs=(587.33, 880.0, 1174.66), dur=0.95, bright=1.0):
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for k, f in enumerate(freqs):
        y += (0.55 / (k + 1)) * np.sin(2 * np.pi * f * t) * np.exp(-t * (2.2 + k * 0.8))
        y += (0.18 * bright / (k + 1)) * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t * (4.5 + k))
    y *= np.clip(t / 0.008, 0, 1)
    return fades(y, 0.004, 0.18)


def sfx_pale_ping():
    n = ns(1.1)
    t = np.arange(n) / SR
    y = (np.sin(2 * np.pi * 523.25 * t) * 0.55 + np.sin(2 * np.pi * 784.0 * t) * 0.18) * np.exp(-t * 2.6)
    return fades(y * np.clip(t / 0.012, 0, 1), 0.005, 0.22)


def sfx_cup_clink():
    n = ns(0.35)
    t = np.arange(n) / SR
    y = (
        np.sin(2 * np.pi * 2420 * t) * np.exp(-t * 24)
        + 0.65 * np.sin(2 * np.pi * 3880 * t) * np.exp(-t * 32)
        + 0.35 * np.sin(2 * np.pi * 5450 * t) * np.exp(-t * 40)
    )
    return fades(y * 0.42, 0.002, 0.06)


def sfx_heartbeat(bpm_gap=0.52, count=2):
    dur = count * bpm_gap + 0.5
    n = ns(dur)
    y = np.zeros(n)
    for k in range(count):
        for sub_dt, f0, g in ((0.0, 56.0, 0.85), (0.16, 48.0, 0.55)):
            i0 = ns(k * bpm_gap + sub_dt)
            m = min(ns(0.24), n - i0)
            if m > 0:
                tt = np.arange(m) / SR
                y[i0 : i0 + m] += np.sin(2 * np.pi * (f0 * np.exp(-tt * 5.0) + 28.0) * tt) * np.exp(-tt * 14.0) * g
    return fades(y, 0.005, 0.08)


def sfx_thunder_burst():
    n = ns(2.6)
    t = np.arange(n) / SR
    rumble = lp(colored(n, RNG, slope=1.8), 160) * env_ad(n, 0.08, 0.95) * 0.65
    crack = bp(RNG.standard_normal(n), 280, 1600) * env_ad(n, 0.015, 0.28) * 0.28
    return fades(np.tanh((rumble + crack) * 1.4), 0.02, 0.45)


def sfx_crosswalk_green():
    n = ns(0.42)
    t = np.arange(n) / SR
    click = bp(RNG.standard_normal(n), 900, 3400) * np.exp(-t * 60) * 0.5
    beep = (np.sin(2 * np.pi * 1046.5 * t) * (t > 0.04) * (t < 0.22)) * 0.28
    return fades(click + beep, 0.003, 0.04)


def sfx_truck_horn_and_brakes():
    n = ns(3.8)
    t = np.arange(n) / SR
    # Massive twin-tone diesel truck air horn (Doppler approaching!)
    dop = 1.0 + 0.055 * (1.0 - t / 3.8)
    horn = (
        np.sin(2 * np.pi * np.cumsum(146.8 * dop) / SR)
        + 0.85 * np.sin(2 * np.pi * np.cumsum(185.0 * dop) / SR)
        + 0.55 * np.sin(2 * np.pi * np.cumsum(293.6 * dop) / SR)
        + 0.35 * np.sin(2 * np.pi * np.cumsum(440.4 * dop) / SR)
    )
    horn = np.tanh(horn * 0.9) * np.clip(t / 0.14, 0, 1) * np.clip((3.6 - t) / 0.3, 0, 1) * 0.48
    # Piercing tire screech starting at 0.7s
    sc_env = np.clip((t - 0.65) / 0.12, 0, 1) * np.exp(-np.maximum(0, t - 1.1) * 0.7)
    screech = (
        0.55 * np.sin(2 * np.pi * (1680 - 240 * t) * t)
        + 0.45 * np.sin(2 * np.pi * (2240 - 310 * t) * t)
        + 0.40 * bp(RNG.standard_normal(n), 1300, 3600)
    ) * sc_env * 0.36
    # Heavy diesel rumble
    engine = lp(colored(n, RNG, slope=1.5), 240) * np.clip(t / 0.3, 0, 1) * 0.32
    return fades(np.tanh((horn + screech + engine) * 1.15), 0.02, 0.25)


def sfx_white_blaze():
    n = ns(2.2)
    t = np.arange(n) / SR
    swell = np.clip(t / 0.55, 0, 1) * np.exp(-np.maximum(0, t - 0.75) * 1.4)
    chord = (
        0.45 * np.sin(2 * np.pi * 587.33 * t)
        + 0.40 * np.sin(2 * np.pi * 880.0 * t)
        + 0.35 * np.sin(2 * np.pi * 1174.66 * t)
        + 0.28 * np.sin(2 * np.pi * 1760.0 * t)
    )
    air = bp(RNG.standard_normal(n), 1800, 6800) * 0.12
    return fades((chord + air) * swell * 0.62, 0.04, 0.35)


def sfx_shove_and_crash():
    n = ns(3.4)
    t = np.arange(n) / SR
    # Forceful body shove whoosh (0.0..0.55s)
    shove = bp(RNG.standard_normal(n), 220, 1800) * env_ad(n, 0.08, 0.18) * 0.55
    # Heavy metallic collision at 0.85s
    c0 = ns(0.85)
    m = n - c0
    tt = np.arange(m) / SR
    crash = np.zeros(n)
    boom = np.sin(2 * np.pi * (92 * np.exp(-tt * 6.5) + 30) * tt) * np.exp(-tt * 4.5) * 1.15
    metal = (
        bp(RNG.standard_normal(m), 400, 4800) * np.exp(-tt * 3.8) * 0.85
        + (np.sin(2 * np.pi * 312 * tt) + 0.6 * np.sin(2 * np.pi * 748 * tt) + 0.5 * np.sin(2 * np.pi * 1290 * tt))
        * np.exp(-tt * 7.5) * 0.45
    )
    skid = bp(RNG.standard_normal(m), 1100, 2900) * np.clip((tt - 0.15) / 0.1, 0, 1) * np.exp(-tt * 1.4) * 0.32
    # Subtle shock ear-ringing tail
    ring = np.sin(2 * np.pi * 2950 * tt) * np.clip((tt - 0.35) / 0.25, 0, 1) * np.exp(-tt * 1.15) * 0.045
    crash[c0:] = np.tanh((boom + metal + skid) * 1.25) * 0.72 + ring
    return fades(shove + crash, 0.01, 0.35)


def sfx_puddle_splash():
    n = ns(0.85)
    t = np.arange(n) / SR
    y = bp(RNG.standard_normal(n), 600, 4800) * (env_ad(n, 0.03, 0.16) + 0.6 * np.roll(env_ad(n, 0.03, 0.14), ns(0.32)))
    return fades(y * 0.28, 0.01, 0.12)


def sfx_cold_zero():
    n = ns(1.8)
    t = np.arange(n) / SR
    y = (
        0.55 * np.sin(2 * np.pi * 311.13 * t)
        + 0.38 * np.sin(2 * np.pi * 622.25 * t)
        + 0.22 * np.sin(2 * np.pi * 932.33 * t)
    ) * np.exp(-t * 1.55) * np.clip(t / 0.025, 0, 1)
    return fades(y * 0.50, 0.01, 0.35)


def sfx_flashback_whoosh():
    n = ns(1.2)
    t = np.arange(n) / SR
    env = np.sin(np.pi * np.clip(t / 1.1, 0, 1)) ** 1.6
    y = bp(colored(n, RNG, slope=1.0), 320, 2600) * env * 0.36
    tone = np.sin(2 * np.pi * (440.0 + 147.0 * t) * t) * env * 0.12
    return fades(y + tone, 0.02, 0.15)


def sfx_golden_miracle():
    """Cold tone transforming up into radiant shimmering D-major golden chord."""
    n = ns(3.8)
    t = np.arange(n) / SR
    # Ascending harmonic glissando + shimmering Dmaj9 bells
    bells = [587.33, 739.99, 880.0, 1108.73, 1318.51, 1479.98]
    y = np.zeros(n)
    for k, f in enumerate(bells):
        dt = k * 0.11
        tt = np.maximum(0.0, t - dt)
        mask = (t >= dt).astype(float)
        y += mask * np.sin(2 * np.pi * f * tt) * np.exp(-tt * (0.85 + k * 0.12)) * np.clip(tt / 0.02, 0, 1) * (0.28 / (1 + k * 0.15))
    shimmer = bp(RNG.standard_normal(n), 2800, 8200) * np.sin(np.pi * np.clip(t / 3.4, 0, 1)) * 0.06
    return fades(y + shimmer, 0.02, 0.55)


def build_music():
    t = np.arange(N) / SR
    mus = np.zeros((2, N), dtype=np.float64)

    t_cafe = B["cafe_mia"]
    t_crack = B["smile_fades"]
    t_rain = B["rain_crosswalk"]
    t_truck = B["truck_red"]
    t_blaze = B["one_blazes"]
    t_crash = B["hands_shove"]
    t_sil_s = B["silence_drop_start"]
    t_sil_e = B["silence_drop_end"]
    t_flash = B["bridge_5yr"]
    t_sun = B["clouds_part"]

    # 1. Expressive Felt-Piano Score (chord progressions per narrative act)
    # Act 1 (Dm -> Bb -> F -> C): intimate, tender, lonely
    prog_act1 = [
        [293.66, 349.23, 440.00, 523.25],  # Dm7
        [233.08, 293.66, 349.23, 440.00],  # Bbmaj7
        [174.61, 261.63, 349.23, 440.00],  # Fmaj7
        [261.63, 329.63, 392.00, 440.00],  # C6
    ]
    # Act 2 Cafe (Warm Fmaj7 -> G6 -> Em7 -> Am7)
    prog_cafe = [
        [174.61, 261.63, 329.63, 440.00],
        [196.00, 293.66, 329.63, 493.88],
        [164.81, 246.94, 329.63, 392.00],
        [220.00, 261.63, 329.63, 392.00],
    ]
    # Act 5 Flashback (Bittersweet Dm -> Bbmaj7 -> Gm7 -> A7sus4)
    prog_flash = [
        [146.83, 293.66, 349.23, 440.00],
        [116.54, 233.08, 293.66, 349.23],
        [196.00, 233.08, 293.66, 349.23],
        [220.00, 293.66, 329.63, 440.00],
    ]
    # Act 5 Golden Miracle (Glorious Dmaj9 -> Gmaj7 -> Aadd9 -> Dmaj9!)
    prog_gold = [
        [146.83, 293.66, 369.99, 440.00, 554.37, 659.25],  # Dmaj9
        [196.00, 293.66, 369.99, 493.88, 587.33],          # Gmaj7
        [220.00, 329.63, 440.00, 493.88, 659.25],          # Aadd9
        [146.83, 293.66, 369.99, 440.00, 587.33, 739.99],  # Dmaj9 final
    ]

    # Place Act 1 arpeggiated felt piano (0.1s .. t_cafe)
    step = 0.62
    idx = 0
    tm = 0.10
    while tm < t_cafe - 0.3:
        chord = prog_act1[(idx // 4) % len(prog_act1)]
        f = chord[idx % len(chord)]
        add(mus, tm, piano_note(f, 1.8, vel=0.72, bright=0.45), -2.5, pan=0.22 * np.sin(idx * 0.9))
        if idx % 4 == 0:
            add(mus, tm, piano_note(chord[0] * 0.5, 2.4, vel=0.78, bright=0.28), -2.0, pan=-0.12)
        tm += step
        idx += 1

    # Place Act 2 cozy cafe chords (t_cafe .. t_crack)
    tm = t_cafe
    idx = 0
    while tm < t_crack - 0.2:
        chord = prog_cafe[idx % len(prog_cafe)]
        for k, f in enumerate(chord):
            add(mus, tm + k * 0.045, piano_note(f, 2.1, vel=0.62, bright=0.52), -3.0, pan=-0.25 + k * 0.16)
        tm += 1.95
        idx += 1

    # Act 2 crack: sparse ominous low D + high E dissonant tension notes (t_crack .. t_rain)
    add(mus, t_crack + 0.05, piano_note(146.83, 3.0, vel=0.80, bright=0.25), -2.0, pan=0.0)
    add(mus, t_crack + 1.35, piano_note(311.13, 2.4, vel=0.55, bright=0.35), -4.0, pan=0.2)
    add(mus, B["why_not_two"] + 0.10, piano_note(110.0, 2.8, vel=0.85, bright=0.22), -1.5, pan=-0.1)

    # Act 3 urgent dark piano pulse (t_rain .. t_crash)
    tm = t_rain + 0.15
    idx = 0
    while tm < t_crash - 0.25:
        root = 146.83 if (idx // 6) % 2 == 0 else 116.54
        if tm >= t_truck:
            root = 130.81 if idx % 2 == 0 else 138.59
        p_step = 0.44 if tm < t_truck else 0.26
        add(mus, tm, piano_note(root, 0.85, vel=0.76, bright=0.55), -2.5, pan=0.15 * ((-1) ** idx))
        if tm >= t_blaze and idx % 2 == 0:
            add(mus, tm, piano_note(880.0 if idx % 4 == 0 else 1174.66, 1.3, vel=0.62, bright=0.75), -2.5, pan=0.2)
        tm += p_step
        idx += 1

    # Act 4 post-crash sorrowful sparse piano (t_crash + 2.8 .. t_sil_s - 0.35)
    sorrow_notes = [
        (t_crash + 3.0, 146.83), (t_crash + 4.4, 293.66), (t_crash + 5.8, 349.23),
        (t_crash + 7.4, 329.63), (t_crash + 9.2, 233.08), (t_crash + 11.0, 293.66),
        (t_crash + 13.0, 220.00), (t_crash + 15.0, 261.63), (t_crash + 17.2, 146.83),
    ]
    for nt, nf in sorrow_notes:
        if nt < t_sil_s - 0.5:
            add(mus, nt, piano_note(nf, 2.6, vel=0.68, bright=0.32), -2.5, pan=-0.15)

    # Act 5a post-silence icy notes (t_sil_e + 0.2 .. t_flash)
    add(mus, t_sil_e + 0.25, piano_note(146.83, 3.2, vel=0.62, bright=0.25), -3.0)
    add(mus, B["cold_zero"] + 0.40, piano_note(311.13, 2.8, vel=0.52, bright=0.30), -4.0, pan=0.2)
    add(mus, B["weak_smile"] + 0.20, piano_note(293.66, 2.6, vel=0.65, bright=0.40), -2.5, pan=-0.1)

    # Act 5b nostalgic bridge flashback piano (t_flash .. t_sun)
    tm = t_flash
    idx = 0
    while tm < t_sun - 0.3:
        chord = prog_flash[(idx // 4) % len(prog_flash)]
        f = chord[idx % len(chord)]
        add(mus, tm, piano_note(f, 2.1, vel=0.72, bright=0.42), -2.0, pan=0.24 * np.sin(idx * 0.7))
        tm += 0.58
        idx += 1

    # Act 5c GLORIOUS GOLDEN SUNBEAM FINALE in D MAJOR (t_sun .. DUR)
    tm = t_sun
    idx = 0
    while tm < DUR - 0.6:
        chord = prog_gold[min(idx, len(prog_gold) - 1)]
        for k, f in enumerate(chord):
            add(mus, tm + k * 0.055, piano_note(f, 3.4, vel=0.80, bright=0.68), -1.5, pan=-0.35 + k * 0.14)
        tm += 2.35
        idx += 1

    # 2. Lush Emotional String / Warm Pad Bed (detuned stereo chorus)
    def pad_chord(freqs, t0, t1, gain_db=-8.0, fade=0.6):
        i0 = max(0, ns(t0))
        i1 = min(N, ns(t1))
        if i1 <= i0:
            return
        m = i1 - i0
        tt = np.arange(m) / SR
        env = np.clip(tt / fade, 0, 1) * np.clip((tt[-1] - tt) / fade, 0, 1)
        pl = np.zeros(m)
        pr = np.zeros(m)
        for f in freqs:
            pl += np.sin(2 * np.pi * f * 0.997 * tt) + 0.35 * np.sin(2 * np.pi * f * 2.0 * tt)
            pr += np.sin(2 * np.pi * f * 1.003 * tt + 0.4) + 0.35 * np.sin(2 * np.pi * f * 2.0 * tt + 0.3)
        pad = lp(np.vstack([pl, pr]), 1650) * env * (0.18 / max(1, len(freqs) ** 0.6)) * dbg(gain_db)
        mus[:, i0:i1] += pad

    # Act 1 warm bittersweet pad
    pad_chord([146.83, 220.0, 349.23], 0.05, t_cafe, -7.5, 0.8)
    # Act 2 cafe warmth
    pad_chord([174.61, 261.63, 329.63], t_cafe, t_crack, -8.5, 0.6)
    # Act 2/3 tension low cello drone
    pad_chord([73.42, 146.83, 220.0], t_crack, t_crash, -7.0, 0.5)
    # Act 4 tragic low strings (cuts cleanly BEFORE silence_drop_start!)
    pad_chord([73.42, 116.54, 220.0], t_crash + 2.2, t_sil_s - 0.05, -7.5, 0.45)
    # Act 5 flashback warm cello + strings
    pad_chord([146.83, 220.0, 293.66, 349.23], t_flash, t_sun, -6.5, 0.8)
    # Act 5 GOLDEN SUNBEAM FULL STRINGS SWELL (D Major!)
    pad_chord([146.83, 220.0, 293.66, 369.99, 440.0, 587.33], t_sun, DUR - 0.1, -3.5, 0.9)

    # 3. Continuous Rainstorm & Cafe Ambience Bed (cuts DEAD during 1.05s silence drop!)
    rain_raw = bp(colored(N, RNG, slope=0.7), 450, 5800)
    rain_l = rain_raw
    rain_r = np.roll(bp(colored(N, RNG, slope=0.7), 480, 5600), 180)
    rain_bed = np.vstack([rain_l, rain_r]) * 0.085

    # Rain envelope: heavy during Act 3 & Act 4, ZERO in 1.05s silence, gentle in Act 5a/5b, fades away on golden sunbeam!
    rain_env = np.zeros(N)
    rain_env += np.clip((t - t_rain) / 0.6, 0, 1) * np.clip((t_sil_s - t) / 0.06, 0, 1) * 1.0
    rain_env += np.clip((t - (t_sil_e + 0.15)) / 0.4, 0, 1) * np.clip((t_sun + 1.2 - t) / 1.5, 0, 1) * 0.52
    mus += rain_bed * rain_env[None, :]

    # HARD 1.05s TOTAL DIGITAL SILENCE GATE (zero bleed!)
    s0 = max(0, ns(t_sil_s - 0.02))
    s1 = min(N, ns(t_sil_e + 0.02))
    fn = ns(0.03)
    if s0 > fn:
        mus[:, s0 - fn : s0] *= np.linspace(1.0, 0.0, fn)[None, :]
    mus[:, s0:s1] = 0.0
    if s1 + fn < N:
        mus[:, s1 : s1 + fn] *= np.linspace(0.0, 1.0, fn)[None, :]

    return fades(mus, 0.04, 0.65)


def build_sfx():
    buf = np.zeros((2, N), dtype=np.float64)

    # Act 1: Hook chime + character number chimes
    add(buf, 0.02, sfx_number_chime((587.33, 880.0, 1174.66), 1.05, 1.0), -2.0)
    add(buf, B["mia_38"] + 0.60, sfx_number_chime((523.25, 659.25, 783.99, 1046.5), 0.95, 1.1), -2.5, pan=-0.15)
    add(buf, B["tim_14"] + 0.55, sfx_number_chime((440.0, 554.37, 659.25), 0.85, 0.95), -3.0, pan=0.15)
    add(buf, B["baker_5"] + 0.70, sfx_number_chime((349.23, 440.0), 0.75, 0.7), -4.5, pan=-0.1)
    add(buf, B["your_pale_one"] + 0.75, sfx_pale_ping(), -3.0)
    add(buf, B["then_smile"] + 0.30, sfx_number_chime((440.0, 587.33, 880.0), 0.9, 0.8), -5.0)

    # Act 2: Cafe cup clink + suspense heartbeat on "почему не ДВОЙКА?"
    add(buf, B["cafe_mia"] + 0.20, sfx_cup_clink(), -3.5, pan=-0.2)
    add(buf, B["smile_fades"] + 0.15, sfx_heartbeat(0.56, 2), -2.5)
    add(buf, B["why_not_two"] + 1.10, sfx_heartbeat(0.50, 2), -2.0)

    # Act 3: Sudden downpour thunder + green crosswalk + MASSIVE TRUCK + WHITE BLAZE
    add(buf, B["rain_crosswalk"] + 0.05, sfx_thunder_burst(), -2.0)
    add(buf, B["green_step"] + 0.12, sfx_crosswalk_green(), -2.0, pan=0.15)
    add(buf, B["truck_red"] + 0.15, sfx_truck_horn_and_brakes(), -0.5, pan=0.22)
    add(buf, B["one_blazes"] + 0.05, sfx_white_blaze(), -1.5)

    # Act 4: Body shove + crash + puddle crawl + shock heartbeat
    add(buf, B["hands_shove"] + 0.10, sfx_shove_and_crash(), -0.5)
    add(buf, B["crawl_puddles"] + 0.25, sfx_puddle_splash(), -3.5, pan=-0.15)
    add(buf, B["turn_savior"] + 0.90, sfx_heartbeat(0.62, 2), -2.5)

    # HARD 1.05s TOTAL SILENCE GATE ON SFX TOO!
    s0 = max(0, ns(B["silence_drop_start"] - 0.02))
    s1 = min(N, ns(B["silence_drop_end"] + 0.02))
    buf[:, s0:s1] = 0.0

    # Act 5: Cold zero chime, bridge flashback whoosh, warm coffee chime, GOLDEN MIRACLE!
    add(buf, B["cold_zero"] + 0.55, sfx_cold_zero(), -2.0)
    add(buf, B["bridge_5yr"] - 0.15, sfx_flashback_whoosh(), -3.5)
    add(buf, B["hot_coffee"] + 0.65, sfx_number_chime((523.25, 659.25, 783.99), 0.9, 0.7), -5.0)
    add(buf, B["clouds_part"] + 0.05, sfx_flashback_whoosh(), -4.0)
    add(buf, B["zero_to_one"] + 0.95, sfx_golden_miracle(), -1.0)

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
    v_raw, sr = read_wav(os.path.join(EP_DIR, "voice", "voice.wav"))
    assert sr == SR
    v_mono = v_raw[0] if v_raw.shape[0] == 1 else v_raw.mean(0)
    v_pad = np.zeros(N)
    v_pad[: min(N, len(v_mono))] = v_mono[:N]
    voice = st(v_pad)
    voice *= dbg(-15.5 - integrated(voice))

    with open(os.path.join(EP_DIR, "voice", "words.json"), encoding="utf-8") as f:
        words = json.load(f)

    duck = build_duck_envelope(words)
    music = build_music() * dbg(-9.0) * duck
    sfx = build_sfx() * dbg(-4.5) * (0.72 + 0.28 * duck)

    mix = voice + music + sfx
    # Subtle +1.4 dB opening hook presence (0-3.2s) for viral stop-scroll energy (>1.00x benchmark!)
    t_arr = np.arange(N) / SR
    hook_lift = dbg(1.4 * np.clip((3.8 - t_arr) / 0.8, 0.0, 1.0))
    mix *= hook_lift[None, :]
    # Ensure pure 1.05s silence window remains crisp after summing
    s0 = max(0, ns(B["silence_drop_start"] + 0.04))
    s1 = min(N, ns(B["silence_drop_end"] - 0.02))
    mix[:, s0:s1] = 0.0

    mix *= dbg(-14.6 - integrated(mix))
    mix = soft_limit(mix, -1.85)

    out_mix = os.path.join(HERE, "mix.wav")
    write_wav(out_mix, mix)

    pub_mix = os.path.join(ROOT, "public", "episodes", "ep07-die-zahl-eins", "mix.wav")
    os.makedirs(os.path.dirname(pub_mix), exist_ok=True)
    shutil.copy2(out_mix, pub_mix)

    print(
        f"Wrote {out_mix} ({DUR:.2f}s) | LUFS: {integrated(mix):.2f} | "
        f"LRA: {lra(mix):.2f} LU | True Peak: {true_peak(mix):.2f} dBTP"
    )


if __name__ == "__main__":
    main()
