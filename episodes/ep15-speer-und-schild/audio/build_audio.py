#!/usr/bin/env python3
"""
Masters the episode audio mix for ep15-speer-und-schild ("Der Speer und der Schild"):
  - Studio-processed voiceover (`voice/voice.wav`)
  - Optional Suno/ElevenLabs music bed (`audio/suno_bed.mp3`) OR atmospheric medieval
    procedural orchestral tension bed (low war-drum pulse + dark string/horn drone)
  - Forge hearth & battlefield wind ambience + `plinkfx` CC0 procedural SFX locked
    to all 47 shot timestamps in `voice/timeline.json`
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
RNG = np.random.default_rng(15015)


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
    """Loads suno_bed.mp3 if present, otherwise builds a rich original medieval tension bed."""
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
    else:
        # Original medieval D-minor tension bed (low cello drone + gentle war drums + nocturnal pulse)
        t = np.arange(N, dtype=np.float64) / SR
        # D2 (73.42), A2 (110.0), D3 (146.83), F3 (174.61)
        drone_l = (
            0.40 * np.sin(2 * np.pi * 73.42 * t)
            + 0.22 * np.sin(2 * np.pi * 110.0 * t + 0.3)
            + 0.14 * np.sin(2 * np.pi * 146.83 * t + 0.15 * np.sin(0.35 * t))
            + 0.08 * np.sin(2 * np.pi * 174.61 * t)
        )
        drone_r = (
            0.40 * np.sin(2 * np.pi * 73.42 * t + 0.08)
            + 0.22 * np.sin(2 * np.pi * 110.0 * t + 0.42)
            + 0.14 * np.sin(2 * np.pi * 146.83 * t - 0.15 * np.sin(0.35 * t))
            + 0.08 * np.sin(2 * np.pi * 174.61 * t + 0.2)
        )
        # Dynamic intensity envelope per act: builds to battle, drops on freeze, creeps at night, swells at reveal
        env = np.ones(N, dtype=np.float64) * 0.55
        env += 0.35 * np.clip((t - 6.0) / 8.0, 0, 1) * (t < 21.5)
        env *= np.where((t >= 21.5) & (t < 33.2), 0.72, 1.0)
        env *= np.where((t >= 46.4) & (t < 60.8), 0.62, 1.0)
        env += 0.38 * np.clip((t - 61.0) / 8.0, 0, 1) * (t < 73.2)
        env *= np.where((t >= 73.2) & (t < 82.8), 0.78, 1.0)
        env += 0.30 * np.clip((t - 82.8) / 3.0, 0, 1)

        raw = np.vstack([lp(drone_l * env, 460.0), lp(drone_r * env, 460.0)]).astype(np.float32)

        # Slow muffled medieval war-drum heartbeat pulses during battle sections
        drum_times = list(np.arange(7.0, 21.2, 0.95)) + list(np.arange(61.0, 72.5, 0.85))
        for dt in drum_times:
            dlen = int(0.35 * SR)
            tt = np.arange(dlen) / SR
            f_sw = 92.0 * np.exp(-tt * 14.0) + 42.0
            ph = 2 * np.pi * np.cumsum(f_sw) / SR
            drum = (np.sin(ph) * np.exp(-tt * 9.5) * 0.65).astype(np.float32)
            add(raw, float(dt), drum, gain_db=-4.0, pan=0.0)

    fi = min(int(0.18 * SR), N // 4)
    fo = min(int(1.40 * SR), N // 4)
    raw[:, :fi] *= np.linspace(0, 1, fi, dtype=np.float32)[None, :]
    raw[:, -fo:] *= np.linspace(1, 0, fo, dtype=np.float32)[None, :]

    rms = float(np.sqrt(np.mean(raw ** 2)) + 1e-9)
    raw = raw * (0.088 / rms)
    return raw.astype(np.float32)


def build_ambience() -> np.ndarray:
    amb = np.zeros((2, N), dtype=np.float32)
    # Outdoor open-field wind across battlefield acts
    wind = lp(hp(colored(N, RNG, -1.2), 90.0), 520.0) * 0.016
    t = np.arange(N) / SR
    outdoor_mask = ((t >= B["s07"]) & (t < B["s28"])) | ((t >= B["s31"]) & (t < B["s41"])) | ((t >= B["s45"]) & (t < B["s47"]))
    amb += st((wind * outdoor_mask.astype(np.float32)).astype(np.float32))

    # Warm forge crackling embers rumble in forge scenes
    forge_rumble = lp(hp(colored(N, RNG, -1.5), 45.0), 260.0) * 0.018
    forge_mask = (t < B["s07"]) | ((t >= 49.4) & (t < 58.3)) | ((t >= B["s41"]) & (t < B["s45"])) | (t >= B["s47"])
    amb += st((forge_rumble * forge_mask.astype(np.float32)).astype(np.float32))
    return amb


def build_sfx() -> np.ndarray:
    sfx = np.zeros((2, N), dtype=np.float32)

    # Act 1: Spear metallic shimmer, shield thud, battlefield wind/horn, marching army, spear thrust
    add(sfx, B["s01"] + 0.12, plinkfx_sfx("metal-clang", variant=0, pitch=4.0), gain_db=-7.5)
    add(sfx, B["s03"] + 0.15, plinkfx_sfx("whoosh", variant=0, pitch=1.0), gain_db=-10.0)
    add(sfx, B["s04"] + 0.08, plinkfx_sfx("hit-heavy", variant=0, pitch=-3.0), gain_db=-7.5)
    add(sfx, B["s04"] + 0.14, plinkfx_sfx("metal-clang", variant=1, pitch=-5.0), gain_db=-9.5)
    add(sfx, B["s07"] + 0.18, plinkfx_sfx("wind", variant=0, pitch=-2.0), gain_db=-11.0)
    add(sfx, B["s10"] + 0.12, plinkfx_sfx("dread-drone", variant=0, pitch=-2.0), gain_db=-12.5)
    for i in range(4):
        add(sfx, B["s10"] + 0.40 + i * 0.52, plinkfx_sfx("step-heavy", variant=i % 4), gain_db=-12.0, pan=-0.2 + i * 0.14)
    add(sfx, B["s11"] + 0.85, plinkfx_sfx("whoosh", variant=1, pitch=2.0), gain_db=-7.5)
    add(sfx, B["s11"] + 1.10, plinkfx_sfx("metal-clang", variant=2, pitch=5.0), gain_db=-11.0)

    # Act 2: Blue king shield step, macro spear/shield clash anticipation, sudden halt, mutual doubt stings
    add(sfx, B["s12"] + 0.35, plinkfx_sfx("step-heavy", variant=0), gain_db=-9.5, pan=0.15)
    add(sfx, B["s12"] + 0.90, plinkfx_sfx("metal-clang", variant=3, pitch=-4.0), gain_db=-10.0, pan=0.15)
    add(sfx, B["s13"] + 0.05, plinkfx_sfx("whoosh", variant=2, pitch=3.0), gain_db=-7.0, pan=-0.2)
    add(sfx, B["s14"] + 0.05, plinkfx_sfx("hit-heavy", variant=1, pitch=-4.0), gain_db=-6.5, pan=0.2)
    add(sfx, B["s15"] + 0.12, plinkfx_sfx("thud", variant=0, pitch=-2.0), gain_db=-9.0)
    add(sfx, B["s16"] + 0.10, plinkfx_sfx("heartbeat", variant=0, pitch=-1.0), gain_db=-8.5)
    add(sfx, B["s18"] + 0.15, plinkfx_sfx("horror-sting", variant=0, pitch=-2.0), gain_db=-12.0)
    add(sfx, B["s19"] + 0.20, plinkfx_sfx("heartbeat", variant=1, pitch=0.0), gain_db=-9.0)
    add(sfx, B["s20"] + 0.15, plinkfx_sfx("heartbeat", variant=2, pitch=1.0), gain_db=-8.5)

    # Act 3: Day 1 -> Day 3 -> Day 7 ticks, soldiers revolt shouts, kings sweating
    add(sfx, B["s21"] + 0.05, plinkfx_sfx("tick", variant=0, pitch=-2.0), gain_db=-8.0)
    add(sfx, B["s22"] + 0.08, plinkfx_sfx("whoosh", variant=0, pitch=-3.0), gain_db=-10.5)
    add(sfx, B["s22"] + 0.65, plinkfx_sfx("tick", variant=1, pitch=-3.0), gain_db=-8.0)
    add(sfx, B["s22"] + 1.38, plinkfx_sfx("tick", variant=2, pitch=-4.0), gain_db=-7.5)
    add(sfx, B["s22"] + 4.35, plinkfx_sfx("thud", variant=1, pitch=1.0), gain_db=-9.5)
    add(sfx, B["s24"] + 1.90, plinkfx_sfx("dread-drone", variant=1, pitch=-3.0), gain_db=-13.0)
    add(sfx, B["s25"] + 0.05, plinkfx_sfx("heartbeat", variant=0, pitch=-2.0), gain_db=-10.0)

    # Act 4: Running messengers at night, workshop door, sealed letters, ominous reply, dawn return
    for i in range(6):
        add(sfx, B["s28"] + 0.25 + i * 0.42, plinkfx_sfx("step-grass", variant=i % 4), gain_db=-9.5, pan=-0.25 if i < 4 else 0.25)
    add(sfx, B["s28"] + 3.10, plinkfx_sfx("door-open", variant=0, pitch=-2.0), gain_db=-10.5)
    add(sfx, B["s28"] + 4.55, plinkfx_sfx("whoosh", variant=3, pitch=4.0), gain_db=-12.0)
    add(sfx, B["s28"] + 6.00, plinkfx_sfx("notify", variant=0, pitch=-2.0), gain_db=-11.5)
    add(sfx, B["s29"] + 0.15, plinkfx_sfx("thud", variant=2, pitch=2.0), gain_db=-10.0, pan=-0.2)
    add(sfx, B["s29"] + 0.55, plinkfx_sfx("thud", variant=3, pitch=2.0), gain_db=-10.0, pan=0.2)
    add(sfx, B["s30"] + 0.12, plinkfx_sfx("horror-sting", variant=1, pitch=-4.0), gain_db=-9.5)
    add(sfx, B["s31"] + 0.20, plinkfx_sfx("wind", variant=1, pitch=-1.0), gain_db=-11.5)

    # Act 5: Final duel steps, millimeters apart tension, forge iron truth reveal & final smirk chord
    add(sfx, B["s32"] + 0.15, plinkfx_sfx("whoosh", variant=0, pitch=2.0), gain_db=-8.5)
    add(sfx, B["s33"] + 0.15, plinkfx_sfx("metal-clang", variant=0, pitch=-3.0), gain_db=-9.0)
    add(sfx, B["s34"] + 0.18, plinkfx_sfx("step-heavy", variant=1), gain_db=-7.5, pan=-0.2)
    add(sfx, B["s35"] + 0.12, plinkfx_sfx("step-heavy", variant=2), gain_db=-7.5, pan=0.2)
    add(sfx, B["s37"] + 0.10, plinkfx_sfx("dread-drone", variant=2, pitch=1.0), gain_db=-10.5)
    add(sfx, B["s38"] + 0.08, plinkfx_sfx("heartbeat", variant=1, pitch=1.0), gain_db=-8.5)
    add(sfx, B["s39"] + 0.08, plinkfx_sfx("heartbeat", variant=2, pitch=2.0), gain_db=-8.5)
    add(sfx, B["s41"] + 0.30, plinkfx_sfx("metal-clang", variant=1, pitch=2.0), gain_db=-10.5)
    add(sfx, B["s42"] + 0.15, plinkfx_sfx("metal-clang", variant=2, pitch=-1.0), gain_db=-10.0)
    add(sfx, B["s42"] + 1.05, plinkfx_sfx("hit-heavy", variant=2, pitch=-5.0), gain_db=-10.0)
    add(sfx, B["s42"] + 2.25, plinkfx_sfx("metal-clang", variant=3, pitch=-3.0), gain_db=-10.5)
    add(sfx, B["s43"] + 0.15, plinkfx_sfx("thud", variant=0, pitch=-4.0), gain_db=-11.0)
    add(sfx, B["s45"] + 0.12, plinkfx_sfx("dread-drone", variant=3, pitch=-2.0), gain_db=-11.0)
    add(sfx, B["s47"] + 0.15, plinkfx_sfx("horror-sting", variant=2, pitch=-5.0), gain_db=-10.0)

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

    mus = load_or_synth_music_bed()
    amb = build_ambience()
    sfx = build_sfx()

    # Smooth voice-presence sidechain ducking on music (~-6.5 dB when narrator speaks)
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
