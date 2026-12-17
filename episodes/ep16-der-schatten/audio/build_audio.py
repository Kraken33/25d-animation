#!/usr/bin/env python3
"""
Masters the episode audio mix for ep16-der-schatten ("Der Schatten"):
  - Studio-processed German ElevenLabs voiceover (`voice/voice.wav`)
  - Real ElevenLabs Music BGM (`audio/bgm.mp4`) carved gently in voice midrange
    with a crisp dramatic drop right at the surgical lamp click (`s10`)
  - `plinkfx` CC0 procedural SFX + German siren + EKG heart-monitor pips & flatline tone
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
    integrated,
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
RNG = np.random.default_rng(16016)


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


def load_bgm() -> np.ndarray:
    """Loads ElevenLabs Music track (`audio/bgm.mp4`), carves voice midrange, and shapes s10 punchline drop."""
    bgm_path = os.path.join(HERE, "bgm.mp4")
    proc = subprocess.run(
        [
            "ffmpeg", "-y", "-i", bgm_path,
            "-af", "highpass=f=32,equalizer=f=1800:width_type=q:width=1.0:g=-3.0,equalizer=f=3200:width_type=q:width=1.2:g=-2.5",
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

    # Sharp comedic drop right at the surgical lamp click (s10) so the flatline beep & punchline land clean!
    t = np.arange(N, dtype=np.float64) / SR
    drop_env = np.where(t >= B["s10"], 0.34, 1.0)
    drop_env = lp(drop_env, 18.0, order=2).astype(np.float32)
    raw *= drop_env[None, :]

    fi = min(int(0.06 * SR), N // 8)
    fo = min(int(0.55 * SR), N // 6)
    raw[:, :fi] *= np.linspace(0, 1, fi, dtype=np.float32)[None, :]
    raw[:, -fo:] *= np.linspace(1, 0, fo, dtype=np.float32)[None, :]

    rms = float(np.sqrt(np.mean(raw ** 2)) + 1e-9)
    return (raw * (0.095 / rms)).astype(np.float32)


def synth_siren(dur_s: float) -> np.ndarray:
    n = int(dur_s * SR)
    tt = np.arange(n) / SR
    f = 620.0 + 210.0 * np.sin(2 * np.pi * 2.1 * tt)
    ph = 2 * np.pi * np.cumsum(f) / SR
    sig = 0.55 * np.sin(ph) + 0.20 * np.sin(2 * ph)
    env = np.sin(np.pi * tt / dur_s) ** 0.7
    return lp((sig * env).astype(np.float32), 2600.0)


def synth_ekg_pip(freq: float = 1040.0, dur_s: float = 0.075) -> np.ndarray:
    n = int(dur_s * SR)
    tt = np.arange(n) / SR
    env = np.minimum(1.0, tt / 0.005) * np.minimum(1.0, (dur_s - tt) / 0.012)
    return (np.sin(2 * np.pi * freq * tt) * env * 0.45).astype(np.float32)


def synth_flatline(dur_s: float, freq: float = 960.0) -> np.ndarray:
    n = int(dur_s * SR)
    tt = np.arange(n) / SR
    env = np.minimum(1.0, tt / 0.015) * np.minimum(1.0, (dur_s - tt) / 0.35)
    sig = 0.42 * np.sin(2 * np.pi * freq * tt) + 0.08 * np.sin(2 * np.pi * freq * 2.0 * tt)
    return (sig * env).astype(np.float32)


def build_ambience() -> np.ndarray:
    amb = np.zeros((2, N), dtype=np.float32)
    t = np.arange(N) / SR
    street = lp(hp(colored(N, RNG, -1.2), 70.0), 420.0) * 0.012
    amb += st((street * (t < B["s08"]).astype(np.float32)).astype(np.float32))
    hosp = lp(hp(colored(N, RNG, -0.6), 110.0), 900.0) * 0.009
    amb += st((hosp * (t >= B["s08"]).astype(np.float32)).astype(np.float32))
    return amb


def build_sfx() -> np.ndarray:
    sfx = np.zeros((2, N), dtype=np.float32)

    # Take 1: Fly-in whoosh -> "MORD" impact -> phone click & police siren
    add(sfx, B["p02_end"] + 0.02, plinkfx_sfx("whoosh", variant=0, pitch=-2.0), gain_db=-10.0)
    add(sfx, B["p03_start"] - 0.04, plinkfx_sfx("hit-heavy", variant=0, pitch=-2.0), gain_db=-7.5)
    add(sfx, B["s02"] + 0.05, plinkfx_sfx("click-hard", variant=0, pitch=4.0), gain_db=-8.5)
    add(sfx, B["s02"] + 0.32, synth_siren(1.30), gain_db=-12.5, pan=0.25)

    # Take 2: Swoop to cop -> whip-tilt down/up -> step back -> crane-rocket -> whip to gurney
    add(sfx, B["s04"] - 0.05, plinkfx_sfx("whoosh", variant=1, pitch=2.0), gain_db=-11.5)
    add(sfx, B["s05"] + 0.02, plinkfx_sfx("whoosh", variant=2, pitch=4.0), gain_db=-7.5)
    add(sfx, B["s06"] + 0.35, plinkfx_sfx("step-stone", variant=0, pitch=-2.0), gain_db=-5.5)
    add(sfx, B["s06"] + 0.85, plinkfx_sfx("step-stone", variant=1, pitch=-1.0), gain_db=-6.0)
    add(sfx, B["s07"] + 0.04, plinkfx_sfx("whoosh", variant=3, pitch=2.0), gain_db=-8.5)
    add(sfx, B["p09_start"] - 0.06, plinkfx_sfx("jumpscare", variant=0, pitch=1.0), gain_db=-11.5)

    # Take 3: ER swinging doors burst open under "NOTAUFNAHME"!
    add(sfx, B["s08"] + 0.02, plinkfx_sfx("door-open", variant=0, pitch=1.0), gain_db=-5.5)
    add(sfx, B["s08"] + 0.06, plinkfx_sfx("whoosh", variant=0, pitch=3.0), gain_db=-8.5)

    # Fast panicked EKG monitor beeps from gurney rush through OR until lamp snaps on!
    ekg_t = B["p10_start"] + 0.15
    while ekg_t < B["s10"] - 0.06:
        add(sfx, ekg_t, synth_ekg_pip(1060.0, 0.07), gain_db=-11.0, pan=0.2)
        ekg_t += 0.38

    # Take 4: Crisp surgical lamp CLICK -> instant tragic EKG FLATLINE BEEEEEEP!
    add(sfx, B["s10"] - 0.02, plinkfx_sfx("click-hard", variant=1, pitch=2.0), gain_db=-2.5)
    add(sfx, B["s10"] + 0.02, plinkfx_sfx("button", variant=0, pitch=5.0), gain_db=-5.5)
    flat_dur = max(0.8, DUR - B["s10"] - 0.12)
    add(sfx, B["s10"] + 0.05, synth_flatline(flat_dur, 960.0), gain_db=-12.5, pan=0.15)

    return sfx


def main():
    voice, _ = read_wav(os.path.join(EP_DIR, "voice", "voice.wav"))
    if voice.ndim == 2:
        voice = voice.mean(axis=0)
    if len(voice) < N:
        voice = np.pad(voice, (0, N - len(voice)))
    else:
        voice = voice[:N]
    voice_st = st(voice.astype(np.float32))

    bed = load_bgm()
    amb = build_ambience()
    sfx = build_sfx()

    # Smooth sidechain ducking so the ElevenLabs German voice always sits razor-clear above the BGM!
    v_env = lp(np.abs(voice.astype(np.float64)), 6.0, order=2)
    duck = (1.0 - 0.36 * np.clip(v_env * 7.5, 0.0, 1.0)).astype(np.float32)

    mix = voice_st * dbg(1.0) + bed * duck[None, :] * dbg(-2.2) + amb + sfx * dbg(-1.5)

    # Master cleanly to -15.0 LUFS, True Peak <= -1.2 dBTP
    cur_lufs = integrated(mix)
    mix = mix * dbg(-15.0 - cur_lufs)
    tp = true_peak(mix)
    if tp > -1.25:
        mix = np.tanh(mix * dbg(-1.35 - tp))

    out_wav = os.path.join(HERE, "mix.wav")
    write_wav(out_wav, mix.astype(np.float32))

    final_lufs = integrated(mix)
    final_tp = true_peak(mix)
    print(f"Mastered {out_wav}: {DUR:.2f}s | {final_lufs:.2f} LUFS | TP {final_tp:.2f} dBTP")


if __name__ == "__main__":
    main()
