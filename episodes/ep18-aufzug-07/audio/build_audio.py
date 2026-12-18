#!/usr/bin/env python3
"""
Masters the episode audio mix for ep18-aufzug-07 ("Aufzug 07: Übergewicht"):
  - Studio-processed voiceover (`voice/voice.wav`)
  - Optional Suno/ElevenLabs music bed (`audio/suno_bed.mp3`) OR original dark
    psychological thriller tension bed (pulsing sub-bass, ticking tension,
    1.2s dead-silence vacuum at the twist, clinical lab pad in Act 5)
  - Elevator motor hum, warehouse ambience & `plinkfx` CC0 procedural SFX locked
    to all 52 shot timestamps in `voice/timeline.json`
  - Mastered to -15.0 LUFS, True Peak <= -1.2 dBTP, 48 kHz stereo.
"""
import json
import os
import subprocess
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
    fades,
    integrated,
    lra,
    ns,
    plinkfx_sfx,
    read_wav,
    true_peak,
    write_wav,
)

with open(os.path.join(EP_DIR, "voice", "timeline.json"), encoding="utf-8") as _f:
    B = json.load(_f)

DUR = float(B["total_dur"])
N = ns(DUR)
RNG = np.random.default_rng(18007)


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


def load_or_synth_music_bed() -> np.ndarray:
    """Loads suno_bed.mp3 if present, otherwise builds a dark claustrophobic thriller score."""
    suno_path = os.path.join(HERE, "suno_bed.mp3")
    if os.path.exists(suno_path):
        proc = subprocess.run(
            [
                "ffmpeg", "-y", "-i", suno_path,
                "-af", "equalizer=f=2400:width_type=q:width=1.0:g=-3.0,highpass=f=32",
                "-f", "f32le", "-ar", str(SR), "-ac", "2", "pipe:1",
                "-loglevel", "error",
            ],
            stdout=subprocess.PIPE,
            check=True,
        )
        raw = np.frombuffer(proc.stdout, dtype=np.float32).reshape(-1, 2).T.copy()
        if raw.shape[1] < N:
            raw = np.concatenate([raw, np.zeros((2, N - raw.shape[1]), dtype=np.float32)], axis=1)
        else:
            raw = raw[:, :N]
        return raw

    t = np.arange(N, dtype=np.float64) / SR
    # C-minor dark thriller harmonic bed: C2 (65.41), G2 (98.0), C3 (130.81), Eb3 (155.56)
    pulse = 0.72 + 0.28 * np.sin(2 * np.pi * 1.95 * t)
    drone_l = (
        0.42 * np.sin(2 * np.pi * 65.41 * t) * pulse
        + 0.20 * np.sin(2 * np.pi * 98.00 * t + 0.25)
        + 0.13 * np.sin(2 * np.pi * 130.81 * t + 0.18 * np.sin(0.45 * t))
        + 0.08 * np.sin(2 * np.pi * 155.56 * t)
    )
    drone_r = (
        0.42 * np.sin(2 * np.pi * 65.41 * t + 0.07) * pulse
        + 0.20 * np.sin(2 * np.pi * 98.00 * t + 0.40)
        + 0.13 * np.sin(2 * np.pi * 130.81 * t - 0.18 * np.sin(0.45 * t))
        + 0.08 * np.sin(2 * np.pi * 155.56 * t + 0.22)
    )

    # Sterile high-register clinical lab shimmer for Act 5 (t >= 78.0s)
    lab_pad = (
        0.24 * np.sin(2 * np.pi * 261.63 * t)
        + 0.16 * np.sin(2 * np.pi * 311.13 * t + 0.3)
        + 0.12 * np.sin(2 * np.pi * 392.00 * t)
    ) * np.clip((t - 78.0) / 1.5, 0.0, 1.0)

    # Dynamic act envelope + razor-sharp silence drop at 73.9–75.4s before twist!
    env = np.ones(N, dtype=np.float64) * 0.55
    env += 0.28 * np.clip((t - 8.8) / 3.0, 0.0, 1.0) * (t < 36.5)
    env += 0.34 * np.clip((t - 36.5) / 4.0, 0.0, 1.0) * (t < 53.0)
    env += 0.45 * np.clip((t - 53.0) / 8.0, 0.0, 1.0) * (t < 73.8)
    # Silence drop right before the twist
    silence_mask = np.where((t >= 73.85) & (t < 75.45), 0.04, 1.0)
    env *= silence_mask
    # Clinical Act 5 swell
    env = np.where(t >= 75.5, 0.62 + 0.28 * np.clip((t - 95.0) / 4.0, 0.0, 1.0), env)

    raw_l = lp(drone_l * env, 480.0) + lp(lab_pad * 0.65, 1600.0)
    raw_r = lp(drone_r * env, 480.0) + lp(lab_pad * 0.65, 1600.0)
    raw = np.vstack([raw_l, raw_r]).astype(np.float32)

    # Muffled industrial tension heartbeat pulses in Acts 2–4 (accelerating!)
    pulse_times = (
        list(np.arange(10.5, 36.0, 0.96))
        + list(np.arange(36.5, 52.8, 0.78))
        + list(np.arange(53.0, 73.2, 0.60))
    )
    for dt in pulse_times:
        dlen = int(0.28 * SR)
        tt = np.arange(dlen) / SR
        f_sweep = 78.0 * np.exp(-tt * 9.5) + 34.0
        beat = (np.sin(2 * np.pi * np.cumsum(f_sweep) / SR) * np.exp(-tt * 11.5)).astype(np.float32)
        g = -12.0 if dt < 36.5 else (-9.5 if dt < 53.0 else -7.5)
        add(raw, float(dt), beat, gain_db=g)

    return raw


def build_ambience() -> np.ndarray:
    amb = np.zeros((2, N), dtype=np.float32)
    t = np.arange(N, dtype=np.float64) / SR

    # Elevator fluorescent hum + faint shaft air + groaning crimson emergency siren loop (Acts 1–4)
    elev_mask = ((t >= 1.8) & (t < 73.8)).astype(np.float64)
    hum = (0.28 * np.sin(2 * np.pi * 100.0 * t) + 0.14 * np.sin(2 * np.pi * 200.0 * t)) * elev_mask
    air_l = lp(hp(colored(N, RNG, 1.0), 90.0), 850.0) * elev_mask * 0.22
    air_r = lp(hp(colored(N, RNG, 1.0), 90.0), 850.0) * elev_mask * 0.22

    # Continuous eerie groaning elevator emergency siren (slow pitch-sweeping horn at 0.55 Hz, Acts 1–4 alarm!)
    siren_mask = ((t >= 8.8) & (t < 73.8)).astype(np.float64) * (1.0 - 0.35 * ((t >= 36.5) & (t < 45.8)))
    siren_freq = 390.0 + 135.0 * np.sin(2 * np.pi * 0.52 * t)
    siren_ph = 2 * np.pi * np.cumsum(siren_freq) / SR
    siren_raw = (0.55 * np.sin(siren_ph) + 0.28 * np.sin(2.0 * siren_ph) + 0.14 * np.sin(3.0 * siren_ph)) * siren_mask
    siren_filt = lp(hp(siren_raw, 240.0), 1450.0) * 0.19

    # Metallic cable strain & hydraulic groans under overload
    strain_mask = ((t >= 9.2) & (t < 73.2)).astype(np.float64)
    strain_f = 92.0 + 28.0 * np.sin(2 * np.pi * 0.21 * t)
    strain_sig = lp(np.sin(2 * np.pi * np.cumsum(strain_f) / SR), 320.0) * strain_mask * 0.14

    # Spacious ground-floor warehouse room tone (Act 5)
    hall_mask = (t >= 75.5).astype(np.float64)
    hall_l = lp(hp(colored(N, RNG, 1.0), 60.0), 1200.0) * hall_mask * 0.20
    hall_r = lp(hp(colored(N, RNG, 1.0), 60.0), 1200.0) * hall_mask * 0.20

    amb[0] = (hum * 0.08 + air_l + siren_filt + strain_sig + hall_l).astype(np.float32)
    amb[1] = (hum * 0.08 + air_r + siren_filt * 0.92 + strain_sig + hall_r).astype(np.float32)
    return amb


def build_sfx() -> np.ndarray:
    sfx = np.zeros((2, N), dtype=np.float32)

    # === ACT 1: Fast 1.15s Sprint, Closing Doors, SLAM (t=1.32s), Lock Clank (2.95s), Flicker, Siren ===
    for i, ft in enumerate([0.08, 0.32, 0.56, 0.80, 1.02]):
        gain = -9.5 + i * 1.1
        add(sfx, ft, plinkfx_sfx("step-stone", variant=i % 4), gain_db=gain, pan=0.06 * ((-1) ** i))
    add(sfx, 0.18, plinkfx_sfx("door-open", variant=1, pitch=-5.0), gain_db=-8.5)
    add(sfx, 1.06, plinkfx_sfx("whoosh", pitch=-1.0), gain_db=-4.5)
    add(sfx, 1.30, plinkfx_sfx("door-heavy", pitch=-2.5), gain_db=-1.0)
    add(sfx, 1.35, plinkfx_sfx("metal-clang", variant=0, pitch=-4.5), gain_db=-5.0)
    add(sfx, 2.95, plinkfx_sfx("lock-open", variant=1, pitch=-4.0), gain_db=-4.0)
    add(sfx, B["s04"] + 0.08, plinkfx_sfx("notify", pitch=+2.0), gain_db=-8.5)
    add(sfx, B["s05"] + 0.05, plinkfx_sfx("static-burst", pitch=-2.0), gain_db=-6.0)
    add(sfx, B["s05"] + 0.42, plinkfx_sfx("chains-rattle", pitch=-3.0), gain_db=-5.5)
    add(sfx, B["s05"] + 0.55, plinkfx_sfx("metal-clang", pitch=-4.0), gain_db=-1.5)
    add(sfx, B["s06"] + 0.04, plinkfx_sfx("siren", pitch=-2.0), gain_db=-4.0)
    add(sfx, B["s06"] + 0.25, plinkfx_sfx("alarm", pitch=-1.0), gain_db=-5.5)
    add(sfx, B["s07"] + 0.05, plinkfx_sfx("warning", pitch=-2.0), gain_db=-4.5)
    add(sfx, B["s07"] + 0.90, plinkfx_sfx("horror-sting", pitch=-3.0), gain_db=-6.5)

    # === ACT 2: Tossing Bags & Heavy Echoing Toolbox Down Shaft, Frozen 680 KG ===
    add(sfx, B["s10"] + 0.06, plinkfx_sfx("whoosh", pitch=+2.0), gain_db=-7.5)
    add(sfx, B["s12"] + 0.15, plinkfx_sfx("lock-open", pitch=-2.0), gain_db=-6.0)
    add(sfx, B["s12"] + 0.35, plinkfx_sfx("door-open", pitch=-3.0), gain_db=-6.5)
    add(sfx, B["s13"] + 0.10, plinkfx_sfx("whoosh", pitch=-3.0), gain_db=-5.5)
    add(sfx, B["s13"] + 0.48, plinkfx_sfx("wind", pitch=-2.0), gain_db=-9.0)
    add(sfx, B["s13"] + 0.85, plinkfx_sfx("thud", pitch=-4.0), gain_db=-4.0)
    add(sfx, B["s13"] + 1.25, plinkfx_sfx("thud", variant=1, pitch=-6.0), gain_db=-7.5)
    add(sfx, B["s14"] + 0.25, plinkfx_sfx("whoosh", variant=1), gain_db=-7.0, pan=-0.2)
    add(sfx, B["s14"] + 0.82, plinkfx_sfx("whoosh", variant=2, pitch=-1.0), gain_db=-7.5, pan=0.2)
    add(sfx, B["s14"] + 1.15, plinkfx_sfx("thud", variant=2, pitch=-2.0), gain_db=-5.5, pan=0.2)
    add(sfx, B["s15"] + 0.20, plinkfx_sfx("hit-heavy", pitch=-2.0), gain_db=-3.0)
    add(sfx, B["s15"] + 0.85, plinkfx_sfx("metal-clang", variant=1, pitch=-5.0), gain_db=-2.5)
    add(sfx, B["s15"] + 1.35, plinkfx_sfx("metal-clang", variant=2, pitch=-7.0), gain_db=-6.5)
    add(sfx, B["s17"] + 0.05, plinkfx_sfx("buzzer-wrong", pitch=-2.0), gain_db=-5.0)
    add(sfx, B["s19"] + 0.05, plinkfx_sfx("countdown", pitch=-1.0), gain_db=-6.0)
    add(sfx, B["s19"] + 0.90, plinkfx_sfx("siren", variant=1, pitch=-3.0), gain_db=-7.5)

    # === ACT 3: Math Anomaly 580 KG & Blocked Emergency Call ===
    for i, dt in enumerate([38.7, 39.15, 39.6, 40.0]):
        add(sfx, dt, plinkfx_sfx("tick", variant=i % 4, pitch=+2.0), gain_db=-8.5)
    add(sfx, B["s22"] + 0.05, plinkfx_sfx("horror-sting", variant=1, pitch=-2.0), gain_db=-5.5)
    add(sfx, B["s23"] + 0.08, plinkfx_sfx("radar-ping", pitch=+2.0), gain_db=-7.0)
    add(sfx, B["s25"] + 0.05, plinkfx_sfx("warning", variant=1, pitch=-2.0), gain_db=-5.0)
    add(sfx, B["s26"] + 0.55, plinkfx_sfx("button", variant=0), gain_db=-4.0)
    add(sfx, B["s26"] + 0.90, plinkfx_sfx("button", variant=1), gain_db=-4.5)
    add(sfx, B["s27"] + 0.05, plinkfx_sfx("error", pitch=-2.0), gain_db=-3.5)
    add(sfx, B["s28"] + 0.05, plinkfx_sfx("siren", variant=2, pitch=-1.0), gain_db=-5.5)
    add(sfx, B["s28"] + 0.35, plinkfx_sfx("alarm", variant=1, pitch=-1.0), gain_db=-6.0)

    # === ACT 4: Grab, Hoist & Shove Down Hatch, Beam Landing, Hatch Slam, 5-4-3, Wind-Rush Drop ===
    add(sfx, B["s31"] + 0.15, plinkfx_sfx("hit-heavy", variant=1, pitch=-1.0), gain_db=-4.5)
    add(sfx, B["s31"] + 0.95, plinkfx_sfx("whoosh", variant=3, pitch=-3.0), gain_db=-4.0)
    add(sfx, B["s32"] + 0.10, plinkfx_sfx("whoosh", variant=0, pitch=-4.0), gain_db=-4.5)
    add(sfx, B["s32"] + 0.95, plinkfx_sfx("metal-clang", variant=2, pitch=-3.0), gain_db=-3.0)
    add(sfx, B["s32"] + 1.02, plinkfx_sfx("body-fall", pitch=-2.0), gain_db=-3.5)
    add(sfx, B["s35"] + 0.05, plinkfx_sfx("countdown", variant=1), gain_db=-4.5)
    add(sfx, B["s36"] + 0.08, plinkfx_sfx("door-heavy", variant=1, pitch=-3.0), gain_db=-1.5)
    add(sfx, B["s36"] + 0.15, plinkfx_sfx("metal-clang", variant=3, pitch=-5.0), gain_db=-3.5)
    add(sfx, B["s36"] + 0.95, plinkfx_sfx("step-metal", variant=0, pitch=-2.0), gain_db=-5.0)
    for i, ct in enumerate([71.06, 71.64, 72.22]):
        add(sfx, ct, plinkfx_sfx("radar-ping", variant=i % 4, pitch=-3.0 + i * 1.5), gain_db=-4.5)
    # Rich falling wind rush + whoosh on Lukas's drop (s38)!
    add(sfx, B["s38"] + 0.02, plinkfx_sfx("whoosh", variant=2, pitch=-4.5), gain_db=-2.5)
    add(sfx, B["s38"] + 0.18, plinkfx_sfx("wind", variant=1, pitch=-2.0), gain_db=-4.5)
    add(sfx, B["s38"] + 0.72, plinkfx_sfx("whoosh", variant=1, pitch=-6.0), gain_db=-3.5)

    # === ACT 5: Cushioned Blue Mat Impact, Floodlight Clunks, Double-Fist Glass Pounding, Hydraulic Etage -1 ===
    # Synced 1:1 to s40 mat impact at p=0.24 (75.50 + 0.60 = 76.10s)!
    add(sfx, B["s40"] + 0.56, plinkfx_sfx("body-fall", variant=1, pitch=-4.5), gain_db=-1.5)
    add(sfx, B["s40"] + 0.64, plinkfx_sfx("thud", variant=3, pitch=-5.0), gain_db=-3.0)
    # Giant warehouse floodlight relays clunking on sequentially at s41!
    add(sfx, B["s41"] + 0.12, plinkfx_sfx("lever", variant=0, pitch=-2.0), gain_db=-2.5)
    add(sfx, B["s41"] + 0.24, plinkfx_sfx("lever", variant=1, pitch=-1.0), gain_db=-3.5)
    add(sfx, B["s41"] + 0.34, plinkfx_sfx("machine", pitch=+1.0), gain_db=-6.0)
    add(sfx, B["s45"] + 0.45, plinkfx_sfx("type", variant=0), gain_db=-8.0)
    add(sfx, B["s45"] + 0.85, plinkfx_sfx("type", variant=1), gain_db=-8.5)
    # Violent hollow double-fist glass pounding synced 1:1 to s46 strikes (p=0.16 -> +0.35s, p=0.38 -> +0.84s)!
    add(sfx, B["s46"] + 0.34, plinkfx_sfx("hit-heavy", variant=2, pitch=+2.0), gain_db=-2.0)
    add(sfx, B["s46"] + 0.37, plinkfx_sfx("thud", variant=2, pitch=+3.0), gain_db=-2.5)
    add(sfx, B["s46"] + 0.83, plinkfx_sfx("hit-heavy", variant=3, pitch=+1.5), gain_db=-1.5)
    add(sfx, B["s46"] + 0.86, plinkfx_sfx("thud", variant=3, pitch=+2.5), gain_db=-2.0)
    add(sfx, B["s47"] + 0.10, plinkfx_sfx("ding-correct", pitch=+1.0), gain_db=-5.0)
    add(sfx, B["s48"] + 0.25, plinkfx_sfx("locked", pitch=-2.0), gain_db=-4.0)
    add(sfx, B["s48"] + 0.65, plinkfx_sfx("siren", variant=3, pitch=-4.0), gain_db=-6.0)
    add(sfx, B["s48"] + 0.90, plinkfx_sfx("horror-sting", variant=2, pitch=-4.0), gain_db=-4.5)
    add(sfx, B["s49"] + 0.72, plinkfx_sfx("click-hard", pitch=-1.0), gain_db=-2.5)
    add(sfx, B["s51"] + 0.04, plinkfx_sfx("machine", variant=1, pitch=-5.0), gain_db=-4.5)
    add(sfx, B["s51"] + 0.15, plinkfx_sfx("dread-drone", pitch=-3.0), gain_db=-4.5)
    add(sfx, B["s52"] + 0.05, plinkfx_sfx("radar-ping", variant=2, pitch=-2.0), gain_db=-5.5)
    add(sfx, B["s52"] + 0.45, plinkfx_sfx("horror-sting", variant=3, pitch=-5.0), gain_db=-5.0)

    return sfx


def duck_envelope(voice_mono: np.ndarray) -> np.ndarray:
    env = np.abs(voice_mono)
    win = int(0.18 * SR)
    kernel = np.ones(win, dtype=np.float32) / win
    smooth = np.convolve(env, kernel, mode="same")
    active = np.clip((smooth - 0.006) / 0.028, 0.0, 1.0)
    # Duck music ~5.5 dB under active speech
    return (1.0 - active * 0.47).astype(np.float32)


def main():
    voice_path = os.path.join(EP_DIR, "voice", "voice.wav")
    voice, _ = read_wav(voice_path)
    if voice.shape[1] < N:
        voice = np.concatenate([voice, np.zeros((2, N - voice.shape[1]), dtype=np.float32)], axis=1)
    else:
        voice = voice[:, :N]

    music = load_or_synth_music_bed()
    amb = build_ambience()
    sfx = build_sfx()

    duck = duck_envelope(0.5 * (voice[0] + voice[1]))

    mix = (
        voice * dbg(0.0)
        + music * dbg(-17.5) * duck[None, :]
        + amb * dbg(-19.5)
        + sfx * dbg(-2.5)
    )
    mix = fades(mix, 0.04, 0.35)

    # Master to -15.0 LUFS, True Peak <= -1.2 dBTP
    cur_lufs = integrated(mix)
    gain_db = -15.0 - cur_lufs
    mix = mix * dbg(gain_db)

    # Soft brickwall peak safety limiter at -1.4 dBFS
    lim = dbg(-1.4)
    mix = np.where(np.abs(mix) > lim, np.sign(mix) * (lim + (1.0 - lim) * np.tanh((np.abs(mix) - lim) / 0.15) * 0.12), mix)
    mix = np.clip(mix, -dbg(-1.25), dbg(-1.25)).astype(np.float32)

    out_wav = os.path.join(HERE, "mix.wav")
    write_wav(out_wav, mix)

    final_lufs = integrated(mix)
    final_tp = true_peak(mix)
    final_lra = lra(mix)
    print(f"Wrote {out_wav} | {DUR:.2f}s | {final_lufs:.2f} LUFS | TP {final_tp:.2f} dBTP | LRA {final_lra:.2f} LU")


if __name__ == "__main__":
    main()
