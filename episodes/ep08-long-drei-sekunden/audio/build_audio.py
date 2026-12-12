#!/usr/bin/env python3
"""
Synthesizes 100% original (Content-ID-free) cinematic thriller score, ambiences, and
plinkfx CC0 procedural SFX locked 1:1 to ep08-long-drei-sekunden timeline.json:
  - Cold Open (0–16.5s): Tense crimson-bathroom dread drone, hammer metal clang, frantic palms on glass,
                         tape-rewind sweep into Chapter 1 Title Card ("14 ЧАСОВ РАНЕЕ · ГЛАВА 1")
  - Chapter 1A (18.7–37.4s): Morning bathroom felt-piano + hairline crack glass ping + 3-2-1 mug ticks
  - Chapter 1B (37.4–66.0s): Warm sunlit superpower groove, coffee shatter, bus dash + eerie Mara freeze hush,
                             Doppler diesel truck roar
  - Chapter 1C (66.0–108.8s): Cold fluorescent hum, accelerating thriller ostinato, 3-2-1-0 buzzer,
                              hammer grab, whip-pan -> 1.18s HARD TOTAL SILENCE DROP -> reversed-clock reveal
  - Chapter 1D (108.8–134.4s): Massive glass-shatter world collapse -> metallic chrome faucet portal pull ->
                               icy indigo Mirror World landing + Mara's chilling theme in 2.4s tail.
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

with open(os.path.join(EP_DIR, "voice", "timeline.json"), encoding="utf-8") as _f:
    B = json.load(_f)

DUR = float(B["total_dur"])
N = ns(DUR)
RNG = np.random.default_rng(8801)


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


def piano_note(freq: float, dur: float, vel: float = 1.0, bright: float = 0.48):
    n = ns(dur)
    t = np.arange(n) / SR
    y = (
        1.00 * np.sin(2 * np.pi * freq * t) * np.exp(-t * 1.45)
        + 0.40 * bright * np.sin(2 * np.pi * freq * 2.001 * t + 0.2) * np.exp(-t * 2.6)
        + 0.15 * bright * np.sin(2 * np.pi * freq * 3.003 * t + 0.4) * np.exp(-t * 4.0)
        + 0.05 * bright * np.sin(2 * np.pi * freq * 4.008 * t) * np.exp(-t * 5.5)
    )
    thump = lp(RNG.standard_normal(n), 380) * np.exp(-t * 50) * 0.08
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
    out = np.vstack([lp(y_l, 1200 * dark + 400), lp(y_r, 1200 * dark + 400)]) * env[None, :] * vel
    return fades(out, 0.04, 0.12)


def pulse_bass(freq: float, dur: float, vel: float = 0.45):
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 2 * t)
    env = np.clip(t / 0.008, 0, 1) * np.exp(-t * 5.0)
    return fades(np.tanh(y * 1.1) * env * vel, 0.003, 0.04)


def sfx_rewind_sweep():
    """Tape-rewind frequency sweep into Chapter 1 Title Card."""
    n = ns(1.35)
    t = np.arange(n) / SR
    freq = 180.0 + 1650.0 * (t / 1.35) ** 2.2
    chirp = np.sin(2 * np.pi * np.cumsum(freq) / SR) * 0.25
    noise = bp(RNG.standard_normal(n), 600, 4200) * 0.42
    env = np.sin(np.pi * t / 1.35) ** 1.3
    return fades((chirp + noise) * env * 0.65, 0.02, 0.12)


def sfx_chrome_portal():
    """Metallic liquid-silver suction pull through the bathroom faucet into Mirror World."""
    n = ns(2.2)
    t = np.arange(n) / SR
    f1 = 220.0 + 780.0 * np.exp(-((t - 0.65) / 0.45) ** 2)
    f2 = 330.0 + 1120.0 * np.exp(-((t - 0.80) / 0.55) ** 2)
    shimmer = (
        0.48 * np.sin(2 * np.pi * np.cumsum(f1) / SR)
        + 0.34 * np.sin(2 * np.pi * np.cumsum(f2) / SR)
        + 0.22 * np.sin(2 * np.pi * 1320.0 * t) * np.exp(-t * 2.2)
    )
    whoosh = bp(colored(n, RNG, slope=0.9), 260, 3200) * np.exp(-((t - 0.72) / 0.38) ** 2) * 0.65
    sub = np.sin(2 * np.pi * (82.0 - 38.0 * t / 2.2) * t) * np.exp(-t * 1.4) * 0.50
    env = np.clip(t / 0.08, 0, 1) * np.exp(-np.maximum(0, t - 0.65) * 1.65)
    return fades(np.tanh((shimmer * 0.55 + whoosh + sub) * env * 1.15), 0.01, 0.25)


def sfx_truck_pass():
    n = ns(3.1)
    t = np.arange(n) / SR
    dop = 1.08 - 0.14 * (t / 3.1)
    horn = (
        np.sin(2 * np.pi * np.cumsum(155.5 * dop) / SR)
        + 0.85 * np.sin(2 * np.pi * np.cumsum(196.0 * dop) / SR)
        + 0.45 * np.sin(2 * np.pi * np.cumsum(311.1 * dop) / SR)
    )
    horn_env = np.clip(t / 0.10, 0, 1) * np.clip((2.4 - t) / 0.45, 0, 1)
    horn = np.tanh(horn * 0.95) * horn_env * 0.46
    rush = bp(colored(n, RNG, slope=1.1), 160, 2200) * np.exp(-((t - 1.25) / 0.55) ** 2) * 0.62
    screech_env = np.clip((t - 0.35) / 0.12, 0, 1) * np.exp(-np.maximum(0, t - 0.7) * 1.3)
    screech = (
        0.5 * np.sin(2 * np.pi * (1740 - 280 * t) * t)
        + 0.4 * bp(RNG.standard_normal(n), 1400, 3400)
    ) * screech_env * 0.28
    return fades(np.tanh((horn + rush + screech) * 1.1), 0.02, 0.30)


def sfx_fluorescent_hum(dur: float):
    n = ns(dur)
    t = np.arange(n) / SR
    flicker = 1.0 - 0.22 * (np.sin(2 * np.pi * 6.5 * t) > 0.85)
    hum = (
        0.45 * np.sin(2 * np.pi * 100.0 * t)
        + 0.25 * np.sin(2 * np.pi * 200.0 * t)
        + 0.15 * np.sin(2 * np.pi * 300.0 * t)
        + 0.08 * bp(RNG.standard_normal(n), 1800, 4600)
    ) * flicker * 0.14
    return fades(hum, 0.25, 0.25)


def sfx_clock_tick(pitch_hz: float = 1350.0):
    n = ns(0.09)
    t = np.arange(n) / SR
    click = bp(RNG.standard_normal(n), pitch_hz * 0.7, pitch_hz * 1.6) * np.exp(-t * 85) * 0.65
    body = np.sin(2 * np.pi * pitch_hz * t) * np.exp(-t * 65) * 0.30
    return fades(click + body, 0.001, 0.02)


def build_music():
    mus = np.zeros((2, N), dtype=np.float64)

    t_card = B["ch1_card_start"]
    t_ch1a = B["ch1_morning"]
    t_ch1b = B["ch1_eureka"]
    t_ch1c = B["ch1_night"]
    t_ham  = B["ch1_hammer"]
    t_sil0 = B["silence_drop_start"]
    t_sil1 = B["silence_drop_end"]
    t_crash = B["ch1_crash"]
    t_land  = B["ch1_mirror_land"]

    # --- COLD OPEN (0 .. t_card): Crimson thriller tension + pounding ostinato ---
    add(mus, 0.0, pad_chord([61.74, 123.47, 146.83, 185.00], t_card, vel=0.34, dark=0.62), -1.0)
    t_cur = 0.12
    step_i = 0
    co_notes = [123.47, 146.83, 130.81, 116.54]
    while t_cur < t_card - 0.35:
        f = co_notes[step_i % len(co_notes)]
        add(mus, t_cur, pulse_bass(f * 0.5, 0.36, vel=0.44), -3.2)
        if step_i % 2 == 0:
            add(mus, t_cur, piano_note(f * 2.0, 0.75, vel=0.48, bright=0.38), -5.0, pan=0.16 if step_i % 4 else -0.16)
        t_cur += 0.38
        step_i += 1

    # --- CHAPTER 1A (t_ch1a .. t_ch1b): Minimalist morning C-minor mirror piano ---
    add(mus, t_ch1a, pad_chord([130.81, 196.00, 233.08, 311.13], t_ch1b - t_ch1a + 0.5, vel=0.22, dark=0.75), -2.0)
    ch1a_mel = [
        (t_ch1a + 0.15, 523.25, 1.5), (t_ch1a + 2.40, 466.16, 1.4), (t_ch1a + 4.80, 392.00, 1.6),
        (B["ch1_freeze"] + 0.10, 523.25, 1.3), (B["ch1_mug"] + 0.20, 622.25, 1.4),
        (B["ch1_mug"] + 2.30, 587.33, 1.3), (B["ch1_smile"] + 0.10, 523.25, 1.7),
        (B["ch1_smile"] + 2.20, 466.16, 1.8),
    ]
    for tm, f, d in ch1a_mel:
        if tm < t_ch1b:
            add(mus, tm, piano_note(f, d, vel=0.70, bright=0.55), -3.5, pan=-0.12)

    # --- CHAPTER 1B (t_ch1b .. t_ch1c): Golden city superpower groove (with eerie Mara dip!) ---
    city_n = ns(t_ch1c - t_ch1b + 0.5)
    city_bed = np.vstack([
        bp(colored(city_n, RNG, slope=1.3), 120, 1100),
        bp(colored(city_n, RNG, slope=1.3), 130, 1150),
    ]) * 0.055
    add(mus, t_ch1b, fades(city_bed, 0.4, 0.5), -6.0)

    t_mara0 = B["ch1_mara_clue"]
    t_mara1 = B["ch1_truck"]
    chords_1b = [
        (t_ch1b, 6.4, [155.56, 233.08, 311.13, 392.00], 77.78),
        (t_ch1b + 6.4, 6.4, [174.61, 261.63, 349.23, 440.00], 87.31),
        (t_ch1b + 12.8, t_mara0 - (t_ch1b + 12.8), [196.00, 293.66, 392.00, 466.16], 98.00),
        (t_mara1, t_ch1c - t_mara1, [130.81, 196.00, 261.63, 311.13], 65.41),
    ]
    for cs, cd, cf, bf in chords_1b:
        if cd > 0.4:
            add(mus, cs, pad_chord(cf, cd + 0.25, vel=0.25, dark=1.22), -2.5)
            t_cur = cs
            idx = 0
            while t_cur < cs + cd - 0.15:
                add(mus, t_cur, pulse_bass(bf, 0.42, vel=0.38), -4.5)
                arp_f = cf[idx % len(cf)] * 2.0
                add(mus, t_cur, piano_note(arp_f, 0.55, vel=0.48, bright=0.80), -5.0, pan=0.18 if idx % 2 else -0.18)
                t_cur += 0.508
                idx += 1

    # Eerie cold silver pad during Mara's Clue #2 window freeze!
    add(mus, t_mara0, pad_chord([146.83, 220.00, 311.13, 466.16], t_mara1 - t_mara0 + 0.2, vel=0.26, dark=0.48), -1.5)
    add(mus, t_mara0 + 0.25, piano_note(622.25, 2.2, vel=0.65, bright=0.35), -4.0, pan=0.25)

    # --- CHAPTER 1C (t_ch1c .. t_sil0): Cold fluorescent bathroom + accelerating thriller pulse ---
    add(mus, t_ch1c, sfx_fluorescent_hum(t_sil0 - t_ch1c), -2.0)
    add(mus, t_ch1c, pad_chord([65.41, 130.81, 155.56, 185.00], t_ham - t_ch1c + 0.4, vel=0.30, dark=0.55), -1.5)
    add(mus, t_ham, pad_chord([61.74, 123.47, 146.83, 185.00], t_sil0 - t_ham, vel=0.38, dark=0.65), -0.5)

    t_cur = t_ch1c + 0.2
    step_i = 0
    ost_notes = [130.81, 155.56, 146.83, 123.47]
    while t_cur < t_sil0 - 0.18:
        prog = np.clip((t_cur - t_ch1c) / max(1.0, t_sil0 - t_ch1c), 0.0, 1.0)
        dt = 0.52 - 0.24 * prog
        f = ost_notes[step_i % len(ost_notes)]
        add(mus, t_cur, pulse_bass(f * 0.5, dt * 0.9, vel=0.34 + 0.24 * prog), -3.5)
        if step_i % 2 == 0 or prog > 0.55:
            add(mus, t_cur, piano_note(f * 2.0, dt * 1.1, vel=0.40 + 0.22 * prog, bright=0.35), -5.5, pan=0.15 if step_i % 2 else -0.15)
        t_cur += dt
        step_i += 1

    # --- TWIST #1 (t_sil1 .. t_crash): Haunting hollow revelation ---
    add(mus, t_sil1 + 0.15, pad_chord([65.41, 130.81, 196.00, 246.94], t_crash - t_sil1, vel=0.34, dark=0.50), -1.0)
    for tm, f, d in [
        (t_sil1 + 0.20, 261.63, 2.2),
        (B["ch1_clues"] + 0.10, 246.94, 1.8),
        (B["ch1_clues"] + 3.10, 233.08, 2.2),
        (B["ch1_truth"] + 0.20, 196.00, 2.6),
        (B["ch1_truth"] + 4.00, 155.56, 2.8),
    ]:
        add(mus, tm, piano_note(f, d, vel=0.76, bright=0.38), -2.5)

    # --- CHAPTER 1D (t_land .. DUR): Icy indigo Mirror World & Mara's mysterious motif ---
    add(mus, t_land, pad_chord([73.42, 146.83, 220.00, 277.18], DUR - t_land - 0.1, vel=0.30, dark=0.45), -1.5)
    for tm, f, d in [
        (t_land + 0.40, 440.00, 2.2),
        (t_land + 2.80, 523.25, 2.4),
        (B["ch1_mara_line"] + 0.30, 587.33, 2.6),
        (B["ch1_mara_line"] + 3.20, 440.00, 3.2),
        (DUR - 2.10, 293.66, 2.0),
    ]:
        if tm < DUR - 0.2:
            add(mus, tm, piano_note(f, d, vel=0.64, bright=0.44), -3.2, pan=0.14)

    # HARD 1.18s TOTAL SILENCE DROP (zero music bleed!)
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

    # --- COLD OPEN (0..18.7s) ---
    add(buf, 0.02, plinkfx_sfx("metal-clang", variant=0, pitch=-4.0), -1.5)
    add(buf, 0.18, plinkfx_sfx("glass-break", variant=2, pitch=+2.0), -5.0, pan=0.15)
    add(buf, B["co_face"] + 0.15, plinkfx_sfx("horror-sting", pitch=-3.0), -3.5)
    add(buf, B["co_palms"] + 0.25, plinkfx_sfx("slap", variant=0, pitch=-4.0), -2.0, pan=-0.12)
    add(buf, B["co_palms"] + 0.65, plinkfx_sfx("hit-light", variant=1, pitch=-5.0), -2.5, pan=0.12)
    add(buf, B["co_clock"] + 0.15, plinkfx_sfx("static-burst", pitch=-3.0), -4.0)
    # Rewind sweep into Chapter 1 Title Card!
    add(buf, B["ch1_card_start"] + 0.05, sfx_rewind_sweep(), -1.5)
    add(buf, B["ch1_card_start"] + 1.15, plinkfx_sfx("radar-ping", pitch=-4.0), -3.0)

    # --- CHAPTER 1A: Morning bathroom & Clue #3 hairline crack ---
    add(buf, B["ch1_morning"] + 0.30, plinkfx_sfx("water-drop", variant=0), -5.0, pan=0.22)
    add(buf, B["ch1_morning"] + 3.10, plinkfx_sfx("glass-break", variant=3, pitch=+6.0), -9.0, pan=-0.28)
    t_mug = B["ch1_mug"]
    add(buf, t_mug + 1.35, plinkfx_sfx("countdown", variant=0, pitch=-1.0), -3.5)
    add(buf, t_mug + 1.80, plinkfx_sfx("countdown", variant=1, pitch=-1.0), -3.5)
    add(buf, t_mug + 2.25, plinkfx_sfx("countdown", variant=2, pitch=+1.0), -3.0)
    add(buf, B["ch1_smile"] + 1.50, plinkfx_sfx("horror-sting", pitch=-4.5), -5.5)

    # --- CHAPTER 1B: Street superpower & Mara Clue #2 ---
    add(buf, B["ch1_eureka"] + 0.55, plinkfx_sfx("quest-new", pitch=+2.0), -4.5)
    add(buf, B["ch1_cafe_refl"] + 1.35, plinkfx_sfx("dash", variant=0), -3.5, pan=-0.20)
    t_cof = B["ch1_cafe_smash"]
    add(buf, t_cof + 1.05, plinkfx_sfx("countdown", variant=0), -4.0)
    add(buf, t_cof + 1.40, plinkfx_sfx("countdown", variant=1), -4.0)
    add(buf, t_cof + 1.75, plinkfx_sfx("countdown", variant=2), -3.5)
    add(buf, t_cof + 2.35, plinkfx_sfx("pot-break", variant=0), -1.0, pan=0.15)
    add(buf, t_cof + 2.42, plinkfx_sfx("splash", variant=1), -2.5, pan=0.18)

    add(buf, B["ch1_bus_refl"] + 1.40, plinkfx_sfx("whoosh", variant=1), -3.2, pan=-0.18)
    # Eerie hush + faint whisper on Mara Clue #2!
    add(buf, B["ch1_mara_clue"] + 0.25, plinkfx_sfx("whisper", variant=1, pitch=-2.0), -4.5, pan=0.22)
    add(buf, B["ch1_truck"] + 0.70, sfx_truck_pass(), -0.8, pan=0.12)

    # --- CHAPTER 1C: Night rule-break, hammer & silence drop ---
    add(buf, B["ch1_night"] + 0.05, plinkfx_sfx("door-close", variant=0), -4.0)
    add(buf, B["ch1_raise"] + 0.30, plinkfx_sfx("water-drop", variant=2), -5.5, pan=-0.25)
    t_cl = B["ch1_clench"]
    add(buf, t_cl + 0.35, plinkfx_sfx("heartbeat", variant=1), -2.5)
    add(buf, t_cl + 1.65, sfx_clock_tick(1150.0), -1.5)
    add(buf, t_cl + 2.25, sfx_clock_tick(1280.0), -1.5)
    add(buf, t_cl + 2.85, sfx_clock_tick(1420.0), -1.2)
    add(buf, t_cl + 3.45, plinkfx_sfx("buzzer-wrong", pitch=-3.0), -2.5)
    add(buf, B["ch1_panic"] + 0.30, plinkfx_sfx("dread-drone", pitch=-1.0), -3.0)
    add(buf, B["ch1_panic"] + 2.00, plinkfx_sfx("horror-sting", pitch=-1.5), -2.0)
    add(buf, B["ch1_hammer"] + 0.85, plinkfx_sfx("metal-clang", variant=0, pitch=-3.0), -1.5, pan=0.18)
    add(buf, B["ch1_spin"] + 0.35, plinkfx_sfx("whoosh", variant=2, pitch=-2.0), -1.8)
    add(buf, B["ch1_spin"] + 2.30, plinkfx_sfx("static-burst", pitch=-3.0), -3.5)

    # HARD 1.18s TOTAL SILENCE GATE ON SFX!
    s0 = max(0, ns(B["silence_drop_start"] - 0.02))
    s1 = min(N, ns(B["silence_drop_end"] + 0.02))
    buf[:, s0:s1] = 0.0

    # --- TWIST #1: Reversed clues flashback ---
    add(buf, B["ch1_reversed"] + 0.05, plinkfx_sfx("dread-drone", pitch=-2.0), -3.5)
    t_cf = B["ch1_clues"]
    for idx, dt in enumerate((0.15, 1.35, 2.55, 3.85)):
        add(buf, t_cf + dt, plinkfx_sfx("static-burst", variant=idx % 4, pitch=+2.0), -5.0, pan=-0.2 + 0.13 * idx)
        add(buf, t_cf + dt + 0.05, plinkfx_sfx("whoosh", variant=idx % 4, pitch=+3.0), -5.5)
    add(buf, B["ch1_truth"] + 3.20, plinkfx_sfx("horror-sting", pitch=-2.5), -1.8)

    # --- CHAPTER 1D: Hammer shatter -> Faucet Chrome Portal Pull -> Mirror World Landing ---
    t_cr = B["ch1_crash"]
    add(buf, t_cr + 0.12, plinkfx_sfx("hit-heavy", variant=0, pitch=-3.0), +0.5)
    add(buf, t_cr + 0.16, plinkfx_sfx("glass-break", variant=0), +1.0, pan=-0.28)
    add(buf, t_cr + 0.24, plinkfx_sfx("glass-break", variant=1, pitch=-2.0), +0.5, pan=0.28)
    add(buf, t_cr + 0.45, plinkfx_sfx("rock-crumble", variant=0, pitch=+3.0), -3.0)

    # Chrome faucet portal grab & pull!
    t_fg = B["ch1_faucet_grab"]
    add(buf, t_fg + 1.40, plinkfx_sfx("whoosh", variant=0, pitch=+2.0), -1.5, pan=0.20)
    add(buf, t_fg + 2.30, sfx_chrome_portal(), -0.5)

    # Heavy thud landing on cold blue mirror tiles!
    add(buf, B["ch1_mirror_land"] + 0.25, plinkfx_sfx("hit-heavy", variant=1, pitch=-5.0), -1.5)
    add(buf, B["ch1_mara_line"] + 0.15, plinkfx_sfx("whisper", variant=0, pitch=-1.0), -5.5)
    add(buf, DUR - 1.80, plinkfx_sfx("radar-ping", pitch=-5.0), -4.0)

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
    sfx = build_sfx() * dbg(-4.2) * (0.72 + 0.28 * duck)

    mix = voice + music + sfx
    t_arr = np.arange(N) / SR
    hook_lift = dbg(1.3 * np.clip((3.6 - t_arr) / 0.8, 0.0, 1.0))
    mix *= hook_lift[None, :]

    # Guarantee crisp 1.18s pure silence window before Twist #1
    s0 = max(0, ns(B["silence_drop_start"] + 0.04))
    s1 = min(N, ns(B["silence_drop_end"] - 0.02))
    mix[:, s0:s1] = 0.0

    mix *= dbg(-14.7 - integrated(mix))
    mix = soft_limit(mix, -1.95)

    out_mix = os.path.join(HERE, "mix.wav")
    write_wav(out_mix, mix)

    pub_mix = os.path.join(ROOT, "public", "episodes", "ep08-long-drei-sekunden", "mix.wav")
    os.makedirs(os.path.dirname(pub_mix), exist_ok=True)
    shutil.copy2(out_mix, pub_mix)

    print(
        f"Wrote {out_mix} ({DUR:.2f}s) | LUFS: {integrated(mix):.2f} | "
        f"LRA: {lra(mix):.2f} LU | True Peak: {true_peak(mix):.2f} dBTP"
    )


if __name__ == "__main__":
    main()
