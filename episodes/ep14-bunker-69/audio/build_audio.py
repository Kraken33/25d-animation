#!/usr/bin/env python3
"""
Masters the final German episode mix for ep14-bunker-69:
  - German ElevenLabs studio-processed voiceover (`voice/voice.wav`)
  - Suno AI bespoke orchestral-comedy-to-thriller soundtrack (`audio/suno_bed.mp3`)
    with speech-presence EQ pocket + smooth sidechain ducking + clean fade-out
  - Subtle bunker HVAC ambience + `plinkfx` CC0 procedural SFX locked dynamically
    to all 42 shot timestamps in `voice/timeline.json`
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
    st,
    true_peak,
    write_wav,
)

with open(os.path.join(EP_DIR, "voice", "timeline.json"), encoding="utf-8") as _f:
    B = json.load(_f)

DUR = float(B["total_dur"])
N = ns(DUR)
RNG = np.random.default_rng(14069)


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


def load_suno_bed() -> np.ndarray:
    """Loads suno_bed.mp3 at 48kHz stereo, carves gentle vocal clarity pocket, fits DUR cleanly."""
    suno_path = os.path.join(HERE, "suno_bed.mp3")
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
        pad = np.zeros((2, N - raw.shape[1]), dtype=np.float32)
        raw = np.concatenate([raw, pad], axis=1)
    else:
        raw = raw[:, :N]

    # Clean 0.15s fade-in and 1.2s smooth fade-out at episode end
    fi = min(int(0.15 * SR), N // 4)
    fo = min(int(1.20 * SR), N // 4)
    raw[:, :fi] *= np.linspace(0, 1, fi, dtype=np.float32)[None, :]
    raw[:, -fo:] *= np.linspace(1, 0, fo, dtype=np.float32)[None, :]

    # Normalize bed RMS before ducking
    rms = float(np.sqrt(np.mean(raw ** 2)) + 1e-9)
    raw = raw * (0.095 / rms)
    return raw.astype(np.float32)


def build_ambience() -> np.ndarray:
    amb = np.zeros((2, N), dtype=np.float32)
    base_noise = colored(N, RNG, -1.0)
    hvac = lp(hp(base_noise, 48.0), 240.0)
    amb += st(hvac * 0.012)

    # Subtle conveyor motor hum from s25..s30
    t_start = float(B["s25"])
    t_end = float(B["s30"])
    c_len = max(100, ns(t_end - t_start))
    t_c = np.arange(c_len) / SR
    hum = (np.sin(2 * np.pi * 88 * t_c) * 0.4 + np.sin(2 * np.pi * 176 * t_c) * 0.2) * 0.022
    add(amb, t_start, fades(hum.astype(np.float32), 0.3, 0.4), gain_db=-4.0)
    return amb


def build_sfx() -> np.ndarray:
    sfx = np.zeros((2, N), dtype=np.float32)

    # Act 1: LED reveals, footsteps, phone schedule pops, double-book buzz
    add(sfx, B["s01"] + 0.72, plinkfx_sfx("notify", pitch=1.0), gain_db=-10.0)
    add(sfx, B["s02"] - 0.10, plinkfx_sfx("ding-correct", pitch=2.0), gain_db=-8.5)
    add(sfx, B["s03"] + 0.15, plinkfx_sfx("step-stone", variant=0), gain_db=-12.0)
    add(sfx, B["s03"] + 0.65, plinkfx_sfx("step-stone", variant=1), gain_db=-12.5)
    add(sfx, B["s03"] + 1.35, plinkfx_sfx("ding-correct", pitch=4.0), gain_db=-8.0)
    add(sfx, B["s04"] + 0.12, plinkfx_sfx("whoosh", pitch=2.0), gain_db=-11.5)
    # Phone schedule 4 date pops (Shot #06)
    for i in range(4):
        add(sfx, B["s06"] + 0.20 + i * 0.38, plinkfx_sfx("notify", variant=i % 4, pitch=i * 1.5), gain_db=-10.0, pan=-0.1 + i * 0.08)
    add(sfx, B["s07"] + 0.20, plinkfx_sfx("notify", pitch=-2.0), gain_db=-10.0)
    add(sfx, B["s08"] + 0.10, plinkfx_sfx("buzzer-wrong", pitch=1.0), gain_db=-10.5)
    add(sfx, B["s10"] + 0.20, plinkfx_sfx("click-hard", pitch=-2.0), gain_db=-12.0)

    # Act 2: Tiptoe to storage, arcade clicks, kitchen clatter, 200 portions pulse, Date-Plan shock
    add(sfx, B["s11"] + 0.25, plinkfx_sfx("step-stone", variant=0), gain_db=-12.0)
    add(sfx, B["s11"] + 0.75, plinkfx_sfx("step-stone", variant=1), gain_db=-12.5)
    add(sfx, B["s12"] + 0.25, plinkfx_sfx("button", variant=0, pitch=4.0), gain_db=-14.0)
    add(sfx, B["s12"] + 0.85, plinkfx_sfx("button", variant=1, pitch=6.0), gain_db=-14.0)
    add(sfx, B["s13"] + 0.25, plinkfx_sfx("metal-clang", pitch=5.0), gain_db=-16.0, pan=0.2)
    add(sfx, B["s14"] + 0.10, plinkfx_sfx("radar-ping", pitch=-3.0), gain_db=-11.0)
    add(sfx, B["s14"] + 1.85, plinkfx_sfx("warning", pitch=-2.0), gain_db=-12.5)
    add(sfx, B["s16"] + 0.18, plinkfx_sfx("whoosh", pitch=-1.0), gain_db=-10.5)
    add(sfx, B["s16"] + 1.15, plinkfx_sfx("horror-sting", pitch=3.0), gain_db=-13.5)

    # Act 3: Scandal, dizzy Sunday bubble pop, doctor's chart flip & grim pointer tap
    add(sfx, B["s19"] + 0.12, plinkfx_sfx("thud", pitch=2.0), gain_db=-13.0)
    add(sfx, B["s20"] + 0.10, plinkfx_sfx("whoosh", pitch=1.0), gain_db=-13.5)
    add(sfx, B["s21"] + 0.65, plinkfx_sfx("notify", pitch=5.0), gain_db=-12.0)
    add(sfx, B["s21"] + 2.55, plinkfx_sfx("click-hard", pitch=4.0), gain_db=-11.5)
    add(sfx, B["s22"] + 1.65, plinkfx_sfx("whoosh", pitch=-2.0), gain_db=-11.0)
    add(sfx, B["s23"] + 0.25, plinkfx_sfx("click-hard", pitch=1.0), gain_db=-12.0)
    add(sfx, B["s23"] + 3.45, plinkfx_sfx("dread-drone", pitch=-1.0), gain_db=-11.5)

    # Act 4: Conveyor, tech corridor footsteps, Door 68 reveal, intercom click & static
    add(sfx, B["s25"] + 0.18, plinkfx_sfx("machine", pitch=-2.0), gain_db=-13.5)
    add(sfx, B["s27"] + 0.10, plinkfx_sfx("ratchet", pitch=-3.0), gain_db=-14.5)
    add(sfx, B["s29"] + 0.35, plinkfx_sfx("step-metal", variant=0), gain_db=-10.5)
    add(sfx, B["s29"] + 0.90, plinkfx_sfx("step-metal", variant=1), gain_db=-10.5)
    add(sfx, B["s29"] + 1.45, plinkfx_sfx("step-metal", variant=2), gain_db=-11.0)
    add(sfx, B["s30"] + 0.18, plinkfx_sfx("hit-heavy", pitch=-3.0), gain_db=-9.5)
    add(sfx, B["s30"] + 0.75, plinkfx_sfx("step-metal", variant=3), gain_db=-11.5)
    add(sfx, B["s30"] + 1.35, plinkfx_sfx("step-metal", variant=0), gain_db=-12.0)
    add(sfx, B["s31"] + 0.12, plinkfx_sfx("horror-sting", pitch=-4.0), gain_db=-10.5)
    add(sfx, B["s32"] + 0.55, plinkfx_sfx("button", variant=2, pitch=-1.0), gain_db=-6.5)
    add(sfx, B["s32"] + 0.85, plinkfx_sfx("static-burst", pitch=1.0), gain_db=-10.0)

    # Act 5: Vault 68 world-flip, twin red airlock buttons, massive sliding bulkhead, shoulder pat, whisper & shock!
    add(sfx, B["s34"] + 0.08, plinkfx_sfx("whoosh", pitch=-2.0), gain_db=-10.5)
    add(sfx, B["s36"] + 0.22, plinkfx_sfx("button", variant=0, pitch=-4.0), gain_db=-5.5)
    add(sfx, B["s37"] + 0.18, plinkfx_sfx("button", variant=1, pitch=-4.0), gain_db=-5.5)
    add(sfx, B["s38"] - 0.05, plinkfx_sfx("lock-open", pitch=-2.0), gain_db=-6.0)
    add(sfx, B["s38"] + 0.05, plinkfx_sfx("door-heavy", pitch=-1.0), gain_db=-5.0)
    add(sfx, B["s40"] + 0.20, plinkfx_sfx("thud", pitch=1.0), gain_db=-10.0)
    add(sfx, B["s40"] + 1.55, plinkfx_sfx("whisper", pitch=0.0), gain_db=-8.0)
    add(sfx, B["s42"] + 0.15, plinkfx_sfx("error", pitch=-3.0), gain_db=-11.5)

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

    mus = load_suno_bed()
    amb = build_ambience()
    sfx = build_sfx()

    # Smooth voice-presence sidechain ducking on Suno soundtrack (~-6.5 dB when narrator speaks)
    v_mono = np.mean(np.abs(voice), axis=0)
    win = int(0.22 * SR)
    kernel = np.ones(win, dtype=np.float32) / win
    v_env = np.convolve(v_mono, kernel, mode="same")
    duck = 1.0 - 0.54 * np.clip(v_env / 0.042, 0.0, 1.0)
    mus_ducked = mus * duck[None, :]

    mix = voice * dbg(0.0) + mus_ducked * dbg(-5.5) + amb * dbg(-3.5) + sfx * dbg(-2.0)

    # Master to -15.0 LUFS, true peak <= -1.2 dBTP
    cur_lufs = integrated(mix)
    mix = mix * dbg(-15.0 - cur_lufs)

    # Transparent soft-clip ceiling at -1.4 dBFS
    ceiling = dbg(-1.4)
    mix = ceiling * np.tanh(mix / ceiling)
    tp = true_peak(mix)
    if tp > -1.25:
        mix *= dbg(-1.35 - tp)

    out_wav = os.path.join(HERE, "mix.wav")
    write_wav(out_wav, mix)

    final_lufs = integrated(mix)
    final_tp = true_peak(mix)
    final_lra = lra(mix)
    print(f"Wrote {out_wav} | {DUR:.2f}s | {final_lufs:.2f} LUFS | TP {final_tp:.2f} dBTP | LRA {final_lra:.1f} LU")


if __name__ == "__main__":
    main()
