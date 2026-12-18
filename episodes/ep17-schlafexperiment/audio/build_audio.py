#!/usr/bin/env python3
"""
Masters the complete 100% Content-ID-free horror audio mix for ep17-schlafexperiment
("Das russische Schlafexperiment" — 102 shots, 9 Acts):
  - Studio-processed multi-voice German narration (`voice/voice.wav`)
  - Original procedural dark Soviet bunker horror score (C-minor sub drone, dissonant
    high glass harmonics, heartbeat pulses, silent drops before reveals)
  - Diegetic ambiences (1940s snow wind, bunker ventilation hum, pressurized gas hiss,
    tape-reel/intercom hiss, infirmary fluorescent hum)
  - `plinkfx` CC0 procedural SFX + custom ECG flatline/gunshot/gas-hiss DSP locked
    to exact shot timestamps in `voice/timeline.json`
  - Mastered to -15.0 LUFS, True Peak <= -1.2 dBTP, 48 kHz stereo.
"""
import json
import os
import shutil
import sys
import numpy as np
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
EP_DIR = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(EP_DIR))
sys.path.insert(0, os.path.join(ROOT, "scripts", "audio"))

from dsp import (
    SR,
    colored,
    dbg,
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
RNG = np.random.default_rng(17015)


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


def hp(x, fc, order=2):
    sos = signal.butter(order, max(fc / (SR * 0.5), 1e-4), btype="high", output="sos")
    return signal.sosfilt(sos, x, axis=-1)


def bp(x, f1, f2, order=2):
    sos = signal.butter(order, [max(f1 / (SR * 0.5), 1e-4), min(f2 / (SR * 0.5), 0.99)], btype="band", output="sos")
    return signal.sosfilt(sos, x, axis=-1)


def synth_gas_hiss(dur_s: float, swell: bool = True) -> np.ndarray:
    n = ns(dur_s)
    t = np.arange(n, dtype=np.float32) / SR
    noise = bp(colored(n, RNG, -0.4), 1400.0, 6800.0)
    if swell:
        env = np.minimum(1.0, t / 0.35) * np.exp(-np.maximum(0.0, t - dur_s * 0.55) * 2.5)
    else:
        env = np.minimum(1.0, t / 0.12) * np.minimum(1.0, (dur_s - t) / 0.25)
    return (noise * env * 0.45).astype(np.float32)


def synth_ecg_beep(freq: float = 1046.0, dur_s: float = 0.085) -> np.ndarray:
    n = ns(dur_s)
    t = np.arange(n, dtype=np.float32) / SR
    env = np.minimum(1.0, t / 0.006) * np.minimum(1.0, (dur_s - t) / 0.015)
    return (np.sin(2 * np.pi * freq * t) * env * 0.36).astype(np.float32)


def synth_flatline(dur_s: float, freq: float = 1020.0) -> np.ndarray:
    n = ns(dur_s)
    t = np.arange(n, dtype=np.float32) / SR
    env = np.minimum(1.0, t / 0.025) * np.minimum(1.0, (dur_s - t) / 0.35)
    return (np.sin(2 * np.pi * freq * t) * env * 0.24).astype(np.float32)


def synth_gunshot() -> np.ndarray:
    """Punchy indoor bunker pistol shot + metallic echo tail."""
    n = ns(1.15)
    t = np.arange(n, dtype=np.float32) / SR
    crack = colored(n, RNG, 0.0) * np.exp(-t * 48.0) * 1.15
    boom = np.sin(2 * np.pi * (145.0 * np.exp(-t * 24.0) + 42.0) * t) * np.exp(-t * 14.0) * 0.9
    tail = bp(colored(n, RNG, -1.0), 220.0, 2200.0) * np.exp(-t * 3.8) * 0.35
    return np.tanh((crack + boom + tail) * 1.4).astype(np.float32)


def build_horror_score() -> np.ndarray:
    """Original dark C-minor Soviet bunker tension score synced across all 9 Acts."""
    t = np.arange(N, dtype=np.float64) / SR
    # C2 (65.41), G2 (98.0), C3 (130.81), Eb3 (155.56), F#3 tritone (185.0)
    lfo = 0.5 + 0.5 * np.sin(2 * np.pi * 0.08 * t)
    dread = np.clip((t - B["s17"]) / 40.0, 0.0, 1.0)
    drone_l = (
        0.42 * np.sin(2 * np.pi * 65.41 * t)
        + 0.22 * np.sin(2 * np.pi * 98.0 * t + 0.25)
        + 0.14 * np.sin(2 * np.pi * 130.81 * t + 0.18 * np.sin(0.28 * t))
        + 0.09 * dread * np.sin(2 * np.pi * 155.56 * t)
        + 0.06 * dread * lfo * np.sin(2 * np.pi * 185.0 * t)
    )
    drone_r = (
        0.42 * np.sin(2 * np.pi * 65.41 * t + 0.09)
        + 0.22 * np.sin(2 * np.pi * 98.0 * t + 0.39)
        + 0.14 * np.sin(2 * np.pi * 130.81 * t - 0.18 * np.sin(0.28 * t))
        + 0.09 * dread * np.sin(2 * np.pi * 155.56 * t + 0.15)
        + 0.06 * dread * (1.0 - lfo) * np.sin(2 * np.pi * 185.0 * t + 0.3)
    )

    # Dynamic dramatic envelope per act: drops into eerie quiet during silence/whispers, swells at crisis
    env = np.full(N, 0.52, dtype=np.float64)
    # Roulette intro energetic dark pulse -> drop on blackout #04
    env *= np.where((t >= B["s04"]) & (t < B["s05"]), 0.12, 1.0)
    # Quiet dread during Day 9 silence (#31..#35)
    env *= np.where((t >= B["s31"]) & (t < B["s36"]), 0.28, 1.0)
    # Drop to bone-chilling quiet for Jonas's intercom answer (#44..#47)
    env *= np.where((t >= B["s44"]) & (t < B["s48"]), 0.22, 1.0)
    # Swell during chamber breach (#50..#62)
    env += 0.32 * ((t >= B["s50"]) & (t < B["s63"])).astype(np.float64)
    # Cold stark infirmary (#63..#71) -> swell on sleepless army vision (#73)
    env += 0.28 * ((t >= B["s72"]) & (t < B["s75"])).astype(np.float64)
    # Climax tension during EEG & shooting (#78..#90)
    env += 0.34 * ((t >= B["s80"]) & (t < B["s91"])).astype(np.float64)
    # Haunting silence under "Wir sind ihr" (#91..#93) & gentle bittersweet warm chord for Act 9 (#94..#102)
    env *= np.where((t >= B["s91"]) & (t < B["s94"]), 0.30, 1.0)
    env *= np.where((t >= B["s94"]), 0.45, 1.0)

    # Poignant bittersweet warm cello/pad undertone for Act 9 farewell (#94..#102)
    farewell_mask = np.clip((t - B["s94"]) / 2.0, 0.0, 1.0)
    warm_pad = (
        0.22 * np.sin(2 * np.pi * 130.81 * t)
        + 0.18 * np.sin(2 * np.pi * 196.00 * t)
        + 0.14 * np.sin(2 * np.pi * 246.94 * t)
    ) * farewell_mask

    raw = np.vstack([
        lp(drone_l * env + warm_pad, 480.0),
        lp(drone_r * env + warm_pad * 0.96, 480.0),
    ]).astype(np.float32)

    # Subtle low tension sub-pulses during high-dread sections
    pulse_windows = [
        (B["s01"] + 0.6, B["s04"] - 0.3, 0.72),
        (B["s26"], B["s31"], 0.85),
        (B["s50"], B["s62"], 0.78),
        (B["s73"], B["s75"], 0.65),
        (B["s80"], B["s90"], 0.72),
    ]
    for t_a, t_b, step in pulse_windows:
        for dt in np.arange(t_a, t_b, step):
            dlen = int(0.32 * SR)
            tt = np.arange(dlen) / SR
            f_sw = 78.0 * np.exp(-tt * 15.0) + 38.0
            ph = 2 * np.pi * np.cumsum(f_sw) / SR
            thump = (np.sin(ph) * np.exp(-tt * 10.5) * 0.55).astype(np.float32)
            add(raw, float(dt), thump, gain_db=-5.0, pan=0.0)

    fi = min(int(0.25 * SR), N // 6)
    fo = min(int(1.80 * SR), N // 6)
    raw[:, :fi] *= np.linspace(0, 1, fi, dtype=np.float32)[None, :]
    raw[:, -fo:] *= np.linspace(1, 0, fo, dtype=np.float32)[None, :]
    rms = float(np.sqrt(np.mean(raw ** 2)) + 1e-9)
    return (raw * (0.082 / rms)).astype(np.float32)


def build_ambience() -> np.ndarray:
    amb = np.zeros((2, N), dtype=np.float32)
    t = np.arange(N) / SR
    # Cold bunker ventilation hum across interior shots
    bunker_hum = lp(hp(colored(N, RNG, -1.6), 42.0), 210.0) * 0.015
    amb += st((bunker_hum * (t >= B["s05"]).astype(np.float32)).astype(np.float32))
    # Exterior 1940s Soviet winter wind on #06
    snow_wind = bp(colored(N, RNG, -1.1), 180.0, 950.0) * 0.025
    amb += st((snow_wind * ((t >= B["s06"]) & (t < B["s07"])).astype(np.float32)).astype(np.float32))
    # Infirmary cold fluorescent 100Hz buzz on Act 6 (#63..#71)
    fluo = (np.sin(2 * np.pi * 100.0 * t) * 0.004 + np.sin(2 * np.pi * 200.0 * t) * 0.002)
    amb += st((fluo * ((t >= B["s63"]) & (t < B["s72"])).astype(np.float32)).astype(np.float32))
    return amb


def build_sfx() -> np.ndarray:
    sfx = np.zeros((2, N), dtype=np.float32)

    # ===== ACT 1: Roulette Intro (#01..#05) & Setup (#06..#14) =====
    add(sfx, B["s01"] + 0.05, plinkfx_sfx("siren", variant=0, pitch=-3.0), gain_db=-10.0)
    for i in range(7):
        add(sfx, B["s01"] + 0.60 + i * 0.48, plinkfx_sfx("ratchet", variant=i % 4, pitch=-2.0), gain_db=-11.5)
    add(sfx, B["s02"] + 0.05, plinkfx_sfx("tick", variant=0, pitch=-4.0), gain_db=-8.0)
    add(sfx, B["s03"] + 0.02, plinkfx_sfx("hit-heavy", variant=0, pitch=-3.0), gain_db=-5.5)
    add(sfx, B["s03"] + 0.85, plinkfx_sfx("whoosh", variant=0, pitch=2.0), gain_db=-9.5)
    add(sfx, B["s03"] + 1.20, plinkfx_sfx("thud", variant=0, pitch=1.0), gain_db=-8.5)
    add(sfx, B["s04"] + 0.02, plinkfx_sfx("dread-drone", variant=0, pitch=-4.0), gain_db=-8.5)
    add(sfx, B["s05"] + 0.02, plinkfx_sfx("horror-sting", variant=0, pitch=-2.0), gain_db=-5.0)
    add(sfx, B["s06"] + 0.10, plinkfx_sfx("wind", variant=0, pitch=-2.0), gain_db=-10.0)
    add(sfx, B["s07"] + 0.15, plinkfx_sfx("ratchet", variant=1, pitch=-5.0), gain_db=-9.5)
    add(sfx, B["s07"] + 0.35, synth_gas_hiss(1.8), gain_db=-8.0)
    add(sfx, B["s08"] + 0.20, plinkfx_sfx("step-heavy", variant=0), gain_db=-11.0, pan=-0.2)
    add(sfx, B["s08"] + 0.85, plinkfx_sfx("step-heavy", variant=1), gain_db=-11.0, pan=0.15)
    add(sfx, B["s09"] + 0.05, plinkfx_sfx("whoosh", variant=1, pitch=-1.0), gain_db=-8.5)
    add(sfx, B["s11"] + 0.15, plinkfx_sfx("static-burst", variant=0, pitch=-2.0), gain_db=-13.0)
    add(sfx, B["s12"] + 0.12, plinkfx_sfx("door-heavy", variant=0, pitch=-3.0), gain_db=-11.5)

    # ===== ACT 2: Chamber, Gas & Paranoia (#15..#25) =====
    add(sfx, B["s16"] + 0.10, plinkfx_sfx("click-hard", variant=0), gain_db=-10.0)
    add(sfx, B["s17"] + 0.08, plinkfx_sfx("door-close", variant=0, pitch=-2.0), gain_db=-5.0)
    add(sfx, B["s17"] + 0.45, plinkfx_sfx("locked", variant=0, pitch=-3.0), gain_db=-7.5)
    add(sfx, B["s17"] + 1.35, synth_gas_hiss(3.2, swell=True), gain_db=-4.5)
    add(sfx, B["s18"] + 0.05, plinkfx_sfx("whoosh", variant=2, pitch=0.0), gain_db=-9.0)
    add(sfx, B["s20"] + 0.12, plinkfx_sfx("static-burst", variant=1, pitch=-3.0), gain_db=-13.5)
    add(sfx, B["s21"] + 2.40, plinkfx_sfx("dread-drone", variant=1, pitch=-3.0), gain_db=-11.0)
    add(sfx, B["s22"] + 0.15, plinkfx_sfx("whisper", variant=0, pitch=-1.0), gain_db=-9.5)
    add(sfx, B["s23"] + 0.10, plinkfx_sfx("static-burst", variant=2, pitch=0.0), gain_db=-11.5)
    add(sfx, B["s25"] + 0.15, plinkfx_sfx("whisper", variant=1, pitch=-2.0), gain_db=-10.0)

    # ===== ACT 3: Day 9 Madness, Silence & O2 Meter (#26..#37) =====
    add(sfx, B["s26"] + 0.05, plinkfx_sfx("whoosh", variant=3, pitch=-1.0), gain_db=-8.5)
    add(sfx, B["s27"] + 0.10, plinkfx_sfx("horror-sting", variant=1, pitch=1.0), gain_db=-8.5)
    add(sfx, B["s27"] + 0.55, plinkfx_sfx("step-metal", variant=0), gain_db=-10.0, pan=-0.35)
    add(sfx, B["s27"] + 1.05, plinkfx_sfx("step-metal", variant=1), gain_db=-10.0, pan=0.35)
    add(sfx, B["s28"] + 0.12, plinkfx_sfx("static-burst", variant=3, pitch=2.0), gain_db=-10.5)
    add(sfx, B["s29"] + 0.05, plinkfx_sfx("horror-sting", variant=2, pitch=2.0), gain_db=-9.0)
    add(sfx, B["s30"] + 0.45, plinkfx_sfx("whoosh", variant=0, pitch=4.0), gain_db=-9.0)
    add(sfx, B["s30"] + 1.40, plinkfx_sfx("thud", variant=1, pitch=2.0), gain_db=-9.5)
    add(sfx, B["s30"] + 2.35, plinkfx_sfx("thud", variant=2, pitch=1.0), gain_db=-9.5)
    add(sfx, B["s31"] + 0.05, plinkfx_sfx("click-hard", variant=1, pitch=-4.0), gain_db=-9.5)
    for i in range(4):
        add(sfx, B["s33"] + 0.15 + i * 0.48, plinkfx_sfx("tick", variant=i % 4, pitch=2.0), gain_db=-7.5)
    for i in range(3):
        add(sfx, B["s34"] + 0.20 + i * 0.52, plinkfx_sfx("button", variant=i % 4, pitch=-1.0), gain_db=-8.5)
    add(sfx, B["s36"] + 0.08, plinkfx_sfx("machine", variant=0, pitch=-4.0), gain_db=-11.0)
    add(sfx, B["s37"] + 0.10, plinkfx_sfx("heartbeat", variant=0, pitch=-1.0), gain_db=-8.0)

    # ===== ACT 4: 5 Days Calendar, Day 14 Intercom & Gas Flush (#38..#49) =====
    for i in range(5):
        add(sfx, B["s38"] + 0.12 + i * 0.36, plinkfx_sfx("whoosh", variant=i % 4, pitch=-1.0 + i * 0.5), gain_db=-8.5)
    add(sfx, B["s41"] + 0.12, plinkfx_sfx("button", variant=0, pitch=-2.0), gain_db=-6.5)
    add(sfx, B["s41"] + 0.25, plinkfx_sfx("static-burst", variant=0, pitch=-1.0), gain_db=-9.5)
    add(sfx, B["s44"] + 0.04, plinkfx_sfx("static-burst", variant=1, pitch=-2.0), gain_db=-10.0)
    add(sfx, B["s46"] + 0.06, plinkfx_sfx("horror-sting", variant=3, pitch=-3.0), gain_db=-9.0)
    for i in range(3):
        add(sfx, B["s48"] + 0.10 + i * 0.45, plinkfx_sfx("tick", variant=i % 4, pitch=1.0), gain_db=-8.0)
    add(sfx, B["s49"] + 0.08, plinkfx_sfx("ratchet", variant=2, pitch=-4.0), gain_db=-7.5)
    add(sfx, B["s49"] + 0.30, synth_gas_hiss(2.2, swell=False), gain_db=-5.5)

    # ===== ACT 5: Begging & Chamber Breach (#50..#62) =====
    add(sfx, B["s50"] + 0.06, plinkfx_sfx("static-burst", variant=2, pitch=2.0), gain_db=-8.5)
    add(sfx, B["s51"] + 0.04, plinkfx_sfx("hit-heavy", variant=1, pitch=-2.0), gain_db=-6.5)
    add(sfx, B["s54"] + 0.05, plinkfx_sfx("lock-open", variant=0, pitch=-3.0), gain_db=-6.5)
    add(sfx, B["s54"] + 0.30, plinkfx_sfx("door-open", variant=0, pitch=-3.0), gain_db=-6.0)
    add(sfx, B["s55"] + 0.08, plinkfx_sfx("jumpscare", variant=0, pitch=-1.0), gain_db=-7.5)
    add(sfx, B["s56"] + 0.25, plinkfx_sfx("step-water", variant=0), gain_db=-8.0)
    for i in range(5):
        add(sfx, B["s57"] + 0.35 + i * 1.45, plinkfx_sfx("step-water", variant=i % 4), gain_db=-9.0, pan=-0.2 + (i % 2) * 0.4)
    add(sfx, B["s57"] + 0.10, plinkfx_sfx("click-hard", variant=2, pitch=2.0), gain_db=-8.5)
    add(sfx, B["s59"] + 0.06, plinkfx_sfx("horror-sting", variant=0, pitch=-4.0), gain_db=-9.5)
    add(sfx, B["s61"] + 0.05, plinkfx_sfx("hit-heavy", variant=2, pitch=-1.0), gain_db=-5.5)
    add(sfx, B["s62"] + 0.15, plinkfx_sfx("metal-clang", variant=0, pitch=2.0), gain_db=-7.0, pan=0.25)
    add(sfx, B["s62"] + 0.40, plinkfx_sfx("step-water", variant=2), gain_db=-8.0, pan=0.25)

    # ===== ACT 6: Infirmary & Commander's Ambition (#63..#74) =====
    for i in range(5):
        add(sfx, B["s63"] + 0.25 + i * 0.42, plinkfx_sfx("ding-correct", variant=i % 4, pitch=5.0), gain_db=-14.0)
    add(sfx, B["s64"] + 0.15, plinkfx_sfx("chains-rattle", variant=0, pitch=-2.0), gain_db=-9.5)
    add(sfx, B["s64"] + 0.85, synth_ecg_beep(1046.0), gain_db=-8.0)
    add(sfx, B["s64"] + 1.45, synth_flatline(1.2), gain_db=-9.5)
    add(sfx, B["s66"] + 0.05, plinkfx_sfx("click-hard", variant=3, pitch=0.0), gain_db=-7.0)
    add(sfx, B["s67"] + 0.20, synth_ecg_beep(1046.0), gain_db=-8.5)
    add(sfx, B["s67"] + 0.95, synth_ecg_beep(1046.0), gain_db=-8.5)
    add(sfx, B["s68"] + 0.06, synth_flatline(2.2), gain_db=-7.0)
    add(sfx, B["s73"] + 0.05, plinkfx_sfx("dread-drone", variant=2, pitch=-3.0), gain_db=-7.5)
    for i in range(5):
        add(sfx, B["s73"] + 0.25 + i * 0.48, plinkfx_sfx("step-heavy", variant=i % 4, pitch=-2.0), gain_db=-9.5)

    # ===== ACT 7: EEG & Sealing the Chamber (#75..#82) =====
    add(sfx, B["s75"] + 0.15, plinkfx_sfx("chains-rattle", variant=1, pitch=-3.0), gain_db=-10.0)
    add(sfx, B["s76"] + 0.25, plinkfx_sfx("click-hard", variant=0, pitch=3.0), gain_db=-10.5)
    add(sfx, B["s78"] + 0.10, plinkfx_sfx("machine", variant=1, pitch=-2.0), gain_db=-12.5)
    add(sfx, B["s78"] + 3.20, plinkfx_sfx("horror-sting", variant=1, pitch=-5.0), gain_db=-9.5)
    add(sfx, B["s82"] + 0.12, plinkfx_sfx("door-heavy", variant=1, pitch=-3.0), gain_db=-4.5)
    add(sfx, B["s82"] + 0.55, plinkfx_sfx("locked", variant=1, pitch=-4.0), gain_db=-6.5)

    # ===== ACT 8: The Shooting & "What Are You?" (#83..#93) =====
    add(sfx, B["s83"] + 0.20, plinkfx_sfx("click-hard", variant=1, pitch=4.0), gain_db=-7.0)
    add(sfx, B["s84"] + 0.10, synth_gunshot(), gain_db=-2.5, pan=-0.1)
    add(sfx, B["s84"] + 0.52, synth_gunshot(), gain_db=-2.8, pan=0.1)
    add(sfx, B["s85"] + 0.15, plinkfx_sfx("body-fall", variant=0, pitch=-2.0), gain_db=-6.0)
    add(sfx, B["s86"] + 0.15, plinkfx_sfx("body-fall", variant=1, pitch=-1.0), gain_db=-7.0)
    add(sfx, B["s87"] + 0.15, plinkfx_sfx("whoosh", variant=1, pitch=2.0), gain_db=-9.0)
    add(sfx, B["s89"] + 0.05, plinkfx_sfx("step-heavy", variant=2), gain_db=-8.0)
    add(sfx, B["s91"] + 0.05, plinkfx_sfx("dread-drone", variant=3, pitch=-4.0), gain_db=-9.5)
    add(sfx, B["s93"] + 0.10, plinkfx_sfx("heartbeat", variant=1, pitch=-2.0), gain_db=-8.5)

    # ===== ACT 9: Deep Sleep & The Only Way Out (#94..#102) =====
    add(sfx, B["s97"] + 0.15, synth_ecg_beep(980.0), gain_db=-9.5)
    add(sfx, B["s97"] + 1.15, synth_ecg_beep(980.0), gain_db=-10.0)
    add(sfx, B["s98"] + 0.08, synth_flatline(3.2, freq=980.0), gain_db=-8.0)
    add(sfx, B["s100"] + 0.08, plinkfx_sfx("whoosh", variant=2, pitch=-4.0), gain_db=-11.5)
    add(sfx, B["s101"] + 0.18, plinkfx_sfx("lock-open", variant=2, pitch=2.0), gain_db=-9.0)
    add(sfx, B["s102"] + 0.10, plinkfx_sfx("dread-drone", variant=0, pitch=-5.0), gain_db=-12.0)

    return sfx


def main():
    voice_path = os.path.join(EP_DIR, "voice", "voice.wav")
    voice, _ = read_wav(voice_path)
    if voice.ndim == 1:
        voice = np.vstack([voice, voice])
    if voice.shape[1] < N:
        voice = np.pad(voice, ((0, 0), (0, N - voice.shape[1])))
    else:
        voice = voice[:, :N]

    mus = build_horror_score()
    amb = build_ambience()
    sfx = build_sfx()

    # Smooth voice-presence sidechain ducking on score (~-6.5 dB while narrating)
    v_mono = np.mean(np.abs(voice), axis=0)
    win = int(0.22 * SR)
    kernel = np.ones(win, dtype=np.float32) / win
    v_env = np.convolve(v_mono, kernel, mode="same")
    duck = 1.0 - 0.56 * np.clip(v_env / 0.042, 0.0, 1.0)
    mus_ducked = mus * duck[None, :]

    mix = voice * dbg(0.0) + mus_ducked * dbg(-6.0) + amb * dbg(-3.5) + sfx * dbg(-2.5)

    # Master cleanly to -15.0 LUFS, true peak <= -1.2 dBTP (2-pass soft peak catch so gunshots don't drag down LUFS)
    mix = mix * dbg(-14.6 - integrated(mix))
    ceiling = dbg(-1.45)
    mix = ceiling * np.tanh(mix / ceiling)
    mix = mix * dbg(-15.0 - integrated(mix))
    mix = ceiling * np.tanh(mix / ceiling)
    tp = true_peak(mix)
    if tp > -1.25:
        mix *= dbg(-1.30 - tp)

    out_wav = os.path.join(HERE, "mix.wav")
    write_wav(out_wav, mix)

    pub_wav = os.path.join(ROOT, "public", "episodes", "ep17-schlafexperiment", "mix.wav")
    os.makedirs(os.path.dirname(pub_wav), exist_ok=True)
    shutil.copy2(out_wav, pub_wav)

    final_lufs = integrated(mix)
    final_tp = true_peak(mix)
    final_lra = lra(mix)
    print(f"Wrote {out_wav} (+ public copy) | {DUR:.2f}s | {final_lufs:.2f} LUFS | TP {final_tp:.2f} dBTP | LRA {final_lra:.1f} LU")


if __name__ == "__main__":
    main()
