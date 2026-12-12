#!/usr/bin/env python3
"""
Synthesizes 100% original (Content-ID-free) psychological-thriller score, bathroom/street
ambiences, and plinkfx CC0 procedural SFX locked 1:1 to ep08-drei-sekunden timeline.json:
  - Act 1 (0–12s): Eerie morning bathroom ticking, sink drips, C-minor felt piano + 3-2-1 mirror ping
  - Act 2 (12–37s): Warm upbeat city pulse (superpower euphoria), porcelain coffee shatter + splash,
                    crosswalk bus dash + Doppler truck air-horn & tire screech
  - Act 3 (37–56s): Cold night bathroom hum, accelerating heartbeat, 3-2-1-0 rule-break buzzer,
                    chilling reflection-panic horror sting & dread drone
  - Act 4 (56–74.5s): Hammer grab metal clang, palms hitting glass, frantic heartbeat, whip-pan whoosh ->
                    1.05s HARD TOTAL SILENCE DROP (73.50s .. 74.55s, zero music/ambience/SFX!)
  - Act 5 (74.5–108s): Reversed-clock dread, rapid rewind clue flashbacks, massive stereo hammer +
                    glass-shatter world collapse, chilling whisper + delayed blink ping in 2.05s tail.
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
RNG = np.random.default_rng(8080)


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


def piano_note(freq: float, dur: float, vel: float = 1.0, bright: float = 0.48):
    """Dark felt-piano / thriller Rhodes tone with soft hammer attack."""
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
    env = np.clip(t / min(0.6, dur * 0.25), 0, 1) * np.clip((dur - t) / min(0.7, dur * 0.28), 0, 1)
    out = np.vstack([lp(y_l, 1200 * dark + 400), lp(y_r, 1200 * dark + 400)]) * env[None, :] * vel
    return fades(out, 0.04, 0.12)


def pulse_bass(freq: float, dur: float, vel: float = 0.45):
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 2 * t)
    env = np.clip(t / 0.008, 0, 1) * np.exp(-t * 5.2)
    return fades(np.tanh(y * 1.1) * env * vel, 0.003, 0.04)


def sfx_truck_pass():
    """Doppler diesel truck horn + tire screech + massive street air rush."""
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
    """Cold night bathroom fluorescent tube buzz (50 Hz + 100 Hz + subtle flicker)."""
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


def sfx_blink_chime():
    """Subtle eerie glassy eye-blink ping inside the final 2.0s visual tail."""
    n = ns(0.55)
    t = np.arange(n) / SR
    y = (
        0.55 * np.sin(2 * np.pi * 1046.5 * t) * np.exp(-t * 6.0)
        + 0.30 * np.sin(2 * np.pi * 1567.98 * t) * np.exp(-t * 9.0)
    )
    return fades(y * 0.42, 0.003, 0.12)


def build_music():
    mus = np.zeros((2, N), dtype=np.float64)

    t_act2 = B["illusion_thought"]
    t_act3 = B["night_bath"]
    t_act4 = B["grabs_hammer"]
    t_sil0 = B["silence_drop_start"]
    t_sil1 = B["silence_drop_end"]
    t_crash = B["hammer_crash"]

    # --- ACT 1 (0 .. t_act2): Minimalist C-minor mirror piano + eerie pulse ---
    add(mus, 0.0, pad_chord([130.81, 196.00, 233.08, 311.13], t_act2 + 0.4, vel=0.22, dark=0.75), -2.0)
    act1_mel = [
        (0.05, 523.25, 1.4), (1.45, 466.16, 1.2), (2.95, 392.00, 1.5),
        (4.85, 523.25, 1.1), (6.10, 622.25, 1.3), (7.60, 587.33, 1.2),
        (8.95, 523.25, 1.6), (10.70, 466.16, 1.6),
    ]
    for tm, f, d in act1_mel:
        if tm < t_act2:
            add(mus, tm, piano_note(f, d, vel=0.72, bright=0.55), -3.5, pan=-0.12)

    # --- ACT 2 (t_act2 .. t_act3): Warm upbeat golden superpower groove (Eb major / C minor) ---
    # Light warm city air bed
    city_n = ns(t_act3 - t_act2 + 0.5)
    city_bed = np.vstack([
        bp(colored(city_n, RNG, slope=1.3), 120, 1100),
        bp(colored(city_n, RNG, slope=1.3), 130, 1150),
    ]) * 0.06
    add(mus, t_act2, fades(city_bed, 0.4, 0.5), -6.0)

    # Bright rhythmic arpeggio & upbeat bass (118 BPM -> 0.508s beat)
    chords_act2 = [
        (t_act2, 6.2, [155.56, 233.08, 311.13, 392.00], 77.78),      # Eb maj7
        (t_act2 + 6.2, 6.2, [174.61, 261.63, 349.23, 440.00], 87.31),  # F / Ab
        (t_act2 + 12.4, 6.2, [196.00, 293.66, 392.00, 466.16], 98.00), # Gm7
        (t_act2 + 18.6, t_act3 - (t_act2 + 18.6), [130.81, 196.00, 261.63, 311.13], 65.41),
    ]
    for cs, cd, cf, bf in chords_act2:
        if cd > 0.3:
            add(mus, cs, pad_chord(cf, cd + 0.25, vel=0.26, dark=1.25), -2.5)
            t_cur = cs
            idx = 0
            while t_cur < cs + cd - 0.15:
                add(mus, t_cur, pulse_bass(bf, 0.42, vel=0.40), -4.5)
                arp_f = cf[idx % len(cf)] * 2.0
                add(mus, t_cur, piano_note(arp_f, 0.55, vel=0.52, bright=0.82), -5.0, pan=0.18 if idx % 2 else -0.18)
                t_cur += 0.508
                idx += 1

    # --- ACT 3 & ACT 4 (t_act3 .. t_sil0): Cold fluorescent bathroom + accelerating thriller pulse ---
    add(mus, t_act3, sfx_fluorescent_hum(t_sil0 - t_act3), -2.0)
    add(mus, t_act3, pad_chord([65.41, 130.81, 155.56, 185.00], t_act4 - t_act3 + 0.4, vel=0.30, dark=0.55), -1.5)
    add(mus, t_act4, pad_chord([61.74, 123.47, 146.83, 185.00], t_sil0 - t_act4, vel=0.38, dark=0.65), -0.5)

    # Accelerating dark thriller ostinato (0.50s -> 0.28s pulse in Act 4!)
    t_cur = t_act3 + 0.2
    step_i = 0
    ost_notes = [130.81, 155.56, 146.83, 123.47]
    while t_cur < t_sil0 - 0.18:
        prog = np.clip((t_cur - t_act3) / max(1.0, t_sil0 - t_act3), 0.0, 1.0)
        dt = 0.52 - 0.24 * prog
        f = ost_notes[step_i % len(ost_notes)]
        add(mus, t_cur, pulse_bass(f * 0.5, dt * 0.9, vel=0.34 + 0.24 * prog), -3.5)
        if step_i % 2 == 0 or prog > 0.55:
            add(mus, t_cur, piano_note(f * 2.0, dt * 1.1, vel=0.40 + 0.22 * prog, bright=0.35), -5.5, pan=0.15 if step_i % 2 else -0.15)
        t_cur += dt
        step_i += 1

    # --- ACT 5 (t_sil1 .. DUR): Haunting hollow revelation -> collapse -> chilling void ---
    add(mus, t_sil1 + 0.15, pad_chord([65.41, 130.81, 196.00, 246.94], t_crash - t_sil1, vel=0.34, dark=0.50), -1.0)
    act5_notes = [
        (t_sil1 + 0.20, 261.63, 2.2),
        (B["clues_flash"] + 0.10, 246.94, 1.6),
        (B["always_mirrored"] + 0.10, 233.08, 2.0),
        (B["mirror_normal"] + 0.15, 196.00, 2.6),
        (B["twist_reveal"] + 0.10, 155.56, 2.6),
        (B["you_are_late"] + 0.15, 130.81, 3.2),
    ]
    for tm, f, d in act5_notes:
        add(mus, tm, piano_note(f, d, vel=0.76, bright=0.38), -2.5)

    # After hammer crash: sparse obsidian void drone
    add(mus, t_crash + 0.45, pad_chord([65.41, 130.81, 246.94], DUR - t_crash - 0.5, vel=0.24, dark=0.35), -3.0)

    # HARD 1.05s TOTAL SILENCE DROP (zero music bleed!)
    s0 = max(0, ns(t_sil0 - 0.01))
    s1 = min(N, ns(t_sil1 + 0.02))
    fn = ns(0.02)
    if s0 > fn:
        mus[:, s0 - fn : s0] *= np.linspace(1.0, 0.0, fn)[None, :]
    mus[:, s0:s1] = 0.0
    if s1 + fn < N:
        mus[:, s1 : s1 + fn] *= np.linspace(0.0, 1.0, fn)[None, :]

    return fades(mus, 0.04, 0.65)


def build_sfx():
    buf = np.zeros((2, N), dtype=np.float64)

    # --- ACT 1: Morning bathroom mirror hook (0–12s) ---
    add(buf, 0.02, plinkfx_sfx("radar-ping", pitch=-3.0), -2.5)
    add(buf, B["bath_freeze"] + 0.15, plinkfx_sfx("water-drop", variant=0), -5.0, pan=0.25)
    # 3, 2, 1 countdown ticks on mug_reach
    t_mug = B["mug_reach"]
    add(buf, t_mug + 1.35, plinkfx_sfx("countdown", variant=0, pitch=-1.0), -3.5)
    add(buf, t_mug + 1.75, plinkfx_sfx("countdown", variant=1, pitch=-1.0), -3.5)
    add(buf, t_mug + 2.15, plinkfx_sfx("countdown", variant=2, pitch=+1.0), -3.0)
    add(buf, B["late_smile"] + 1.50, plinkfx_sfx("horror-sting", pitch=-4.0), -5.5)

    # --- ACT 2: Superpower — Cafe coffee & Crosswalk truck (12–37s) ---
    add(buf, B["future_flash"] + 0.60, plinkfx_sfx("quest-new", pitch=+2.0), -4.5)
    add(buf, B["cafe_window"] + 1.25, plinkfx_sfx("dash", variant=0), -3.5, pan=-0.20)
    # Cafe coffee 3, 2, 1 + mug shatter & hot splash!
    t_cof = B["cafe_coffee"]
    add(buf, t_cof + 1.05, plinkfx_sfx("countdown", variant=0), -4.0)
    add(buf, t_cof + 1.40, plinkfx_sfx("countdown", variant=1), -4.0)
    add(buf, t_cof + 1.75, plinkfx_sfx("countdown", variant=2), -3.5)
    add(buf, t_cof + 2.35, plinkfx_sfx("pot-break", variant=0), -1.0, pan=0.15)
    add(buf, t_cof + 2.42, plinkfx_sfx("splash", variant=1), -2.5, pan=0.18)

    # Crosswalk bus reflection & massive speeding truck!
    add(buf, B["bus_crosswalk"] + 1.60, plinkfx_sfx("whoosh", variant=1), -3.0, pan=-0.18)
    add(buf, B["truck_red"] + 0.70, sfx_truck_pass(), -0.8, pan=0.12)
    add(buf, B["euphoria_laugh"] + 0.05, plinkfx_sfx("heartbeat", variant=0), -4.5)

    # --- ACT 3: Night bathroom rule-break Mid-Anomaly (37–56s) ---
    add(buf, B["night_bath"] + 0.05, plinkfx_sfx("door-close", variant=0), -4.0)
    add(buf, B["raise_hand"] + 0.30, plinkfx_sfx("water-drop", variant=2), -5.5, pan=-0.25)
    add(buf, B["clench_fists"] + 0.45, plinkfx_sfx("heartbeat", variant=1), -2.5)
    # 3. 2. 1. ZERO! -> Rule broken!
    t_cnt = B["countdown_zero"]
    add(buf, t_cnt + 0.05, sfx_clock_tick(1150.0), -1.5)
    add(buf, t_cnt + 0.60, sfx_clock_tick(1280.0), -1.5)
    add(buf, t_cnt + 1.15, sfx_clock_tick(1420.0), -1.2)
    add(buf, t_cnt + 1.75, plinkfx_sfx("buzzer-wrong", pitch=-3.0), -2.5)
    add(buf, B["reflection_panic"] + 0.25, plinkfx_sfx("dread-drone", pitch=-1.0), -3.0)
    add(buf, B["turns_pale"] + 0.25, plinkfx_sfx("horror-sting", pitch=-1.0), -1.8)

    # --- ACT 4: Crisis — Hammer, glass slam & spin to wall clock (56–74.5s) ---
    add(buf, B["grabs_hammer"] + 1.60, plinkfx_sfx("metal-clang", variant=0, pitch=-3.0), -1.5, pan=0.18)
    add(buf, B["silent_scream"] + 0.40, plinkfx_sfx("heartbeat", variant=2), -1.5)
    add(buf, B["hands_glass"] + 0.45, plinkfx_sfx("slap", variant=0, pitch=-4.0), -2.0, pan=-0.10)
    add(buf, B["hands_glass"] + 0.72, plinkfx_sfx("hit-light", variant=1, pitch=-5.0), -2.5, pan=0.12)
    add(buf, B["hammer_swing"] + 0.40, plinkfx_sfx("swing", variant=0, pitch=-2.0), -2.0)
    add(buf, B["spin_door"] + 0.35, plinkfx_sfx("whoosh", variant=2, pitch=-2.0), -1.8)
    add(buf, B["wall_clock"] + 1.25, plinkfx_sfx("static-burst", pitch=-3.0), -3.5)

    # HARD 1.05s TOTAL SILENCE GATE ON SFX TOO!
    s0 = max(0, ns(B["silence_drop_start"] - 0.02))
    s1 = min(N, ns(B["silence_drop_end"] + 0.02))
    buf[:, s0:s1] = 0.0

    # --- ACT 5: Reversed clock, flashback clues, HAMMER SHATTER & delayed blink ---
    add(buf, B["all_reversed"] + 0.05, plinkfx_sfx("dread-drone", pitch=-2.0), -3.5)
    # 4 crisp rewind clue flashes (sweater, cafe, STOP, morning clock)
    t_cl = B["clues_flash"]
    for idx, dt in enumerate((0.10, 1.35, 2.55, 3.85)):
        add(buf, t_cl + dt, plinkfx_sfx("static-burst", variant=idx % 4, pitch=+2.0), -5.0, pan=-0.2 + 0.13 * idx)
        add(buf, t_cl + dt + 0.05, plinkfx_sfx("whoosh", variant=idx % 4, pitch=+3.0), -5.5)

    add(buf, B["mirror_normal"] + 2.35, plinkfx_sfx("radar-ping", pitch=-5.0), -3.5)
    add(buf, B["you_are_late"] + 0.10, plinkfx_sfx("horror-sting", pitch=-2.5), -1.8)

    # MASSIVE HAMMER SHATTER — stereo glass explosion!
    t_cr = B["hammer_crash"]
    add(buf, t_cr + 0.08, plinkfx_sfx("hit-heavy", variant=0, pitch=-3.0), +0.5)
    add(buf, t_cr + 0.12, plinkfx_sfx("glass-break", variant=0), +1.0, pan=-0.28)
    add(buf, t_cr + 0.18, plinkfx_sfx("glass-break", variant=1, pitch=-2.0), +0.5, pan=0.28)
    add(buf, t_cr + 0.32, plinkfx_sfx("rock-crumble", variant=0, pitch=+4.0), -3.5)

    # Chilling whisper & eerie delayed eye-blink chime inside 2.05s tail!
    add(buf, B["loop_whisper"] - 0.10, plinkfx_sfx("whisper", variant=0), -5.0)
    add(buf, B["loop_whisper"] + 0.35, plinkfx_sfx("music-box", pitch=-3.0), -7.5)
    add(buf, DUR - 0.85, sfx_blink_chime(), -3.0)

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
    # Subtle +1.4 dB opening hook presence (0-3.2s) for viral stop-scroll energy
    t_arr = np.arange(N) / SR
    hook_lift = dbg(1.4 * np.clip((3.6 - t_arr) / 0.8, 0.0, 1.0))
    mix *= hook_lift[None, :]

    # Guarantee crisp 1.05s pure silence window before Act 5 twist
    s0 = max(0, ns(B["silence_drop_start"] + 0.04))
    s1 = min(N, ns(B["silence_drop_end"] - 0.02))
    mix[:, s0:s1] = 0.0

    mix *= dbg(-14.7 - integrated(mix))
    mix = soft_limit(mix, -1.95)

    out_mix = os.path.join(HERE, "mix.wav")
    write_wav(out_mix, mix)

    pub_mix = os.path.join(ROOT, "public", "episodes", "ep08-drei-sekunden", "mix.wav")
    os.makedirs(os.path.dirname(pub_mix), exist_ok=True)
    shutil.copy2(out_mix, pub_mix)

    print(
        f"Wrote {out_mix} ({DUR:.2f}s) | LUFS: {integrated(mix):.2f} | "
        f"LRA: {lra(mix):.2f} LU | True Peak: {true_peak(mix):.2f} dBTP"
    )


if __name__ == "__main__":
    main()
