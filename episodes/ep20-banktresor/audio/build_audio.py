#!/usr/bin/env python3
"""
Masters the episode audio mix for ep20-banktresor
("DER BANKTRESOR: 10 Millionen — 1 Million fehlt"):
  - Studio-processed voiceover (`voice/voice.wav`)
  - Optional Suno/ElevenLabs music bed (`audio/suno_bed.mp3`) OR original high-stakes
    heist thriller score (slick spy bass pulse -> eerie UV dissonance -> pounding chute tension ->
    1.4s dead-silence vacuum at s38 -> warm golden swagger groove in Act 5!)
  - `plinkfx` CC0 procedural SFX locked to all 50 shots in `voice/timeline.json`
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
RNG = np.random.default_rng(20010)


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
    """Loads suno_bed.mp3 if present, else synthesizes an original heist-thriller-to-golden-swagger score."""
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
    # 122 BPM slick heist bass pulse (E minor: E1 41.2, E2 82.41, B2 123.47, G3 196.0)
    bpm = 122.0
    beat_hz = bpm / 60.0
    pulse = 0.58 + 0.42 * np.maximum(0.0, np.sin(2 * np.pi * beat_hz * t)) ** 2
    heist_l = (
        0.38 * np.sin(2 * np.pi * 82.41 * t) * pulse
        + 0.22 * np.sin(2 * np.pi * 123.47 * t + 0.15) * (0.7 + 0.3 * np.sin(2 * np.pi * beat_hz * 0.5 * t))
        + 0.12 * np.sin(2 * np.pi * 164.81 * t)
        + 0.08 * np.sin(2 * np.pi * 196.00 * t + 0.25)
    )
    heist_r = (
        0.38 * np.sin(2 * np.pi * 82.41 * t + 0.12) * pulse
        + 0.22 * np.sin(2 * np.pi * 123.47 * t - 0.15) * (0.7 + 0.3 * np.sin(2 * np.pi * beat_hz * 0.5 * t))
        + 0.12 * np.sin(2 * np.pi * 164.81 * t - 0.20)
        + 0.08 * np.sin(2 * np.pi * 196.00 * t - 0.22)
    )

    # Eerie glassy UV dissonance (Act 3): high tritone/minor-second shimmer
    uv_l = (
        0.24 * np.sin(2 * np.pi * 61.74 * t)
        + 0.14 * np.sin(2 * np.pi * 185.00 * t)
        + 0.10 * np.sin(2 * np.pi * 246.94 * t)
        + 0.07 * np.sin(2 * np.pi * 523.25 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.75 * t))
    )
    uv_r = (
        0.24 * np.sin(2 * np.pi * 61.74 * t + 0.16)
        + 0.14 * np.sin(2 * np.pi * 185.00 * t - 0.14)
        + 0.10 * np.sin(2 * np.pi * 246.94 * t + 0.18)
        + 0.07 * np.sin(2 * np.pi * 554.37 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.75 * t + 0.4))
    )

    # Slick golden triumphant swagger groove (Act 5: E major / warm electric bass & brass pad)
    groove = 0.68 + 0.32 * np.sin(2 * np.pi * beat_hz * 0.5 * t)
    gold_l = (
        0.30 * np.sin(2 * np.pi * 82.41 * t) * groove
        + 0.22 * np.sin(2 * np.pi * 164.81 * t)
        + 0.18 * np.sin(2 * np.pi * 207.65 * t + 0.18)  # G#3 warm major third
        + 0.16 * np.sin(2 * np.pi * 246.94 * t)
        + 0.10 * np.sin(2 * np.pi * 329.63 * t + 0.10)
    )
    gold_r = (
        0.30 * np.sin(2 * np.pi * 82.41 * t + 0.14) * groove
        + 0.22 * np.sin(2 * np.pi * 164.81 * t - 0.10)
        + 0.18 * np.sin(2 * np.pi * 207.65 * t - 0.16)
        + 0.16 * np.sin(2 * np.pi * 246.94 * t + 0.14)
        + 0.10 * np.sin(2 * np.pi * 329.63 * t - 0.12)
    )

    heist = np.vstack([heist_l, heist_r]).astype(np.float32)
    uv = np.vstack([uv_l, uv_r]).astype(np.float32)
    gold = np.vstack([gold_l, gold_r]).astype(np.float32)

    i_a2 = ns(B["s10"])
    i_a3 = ns(B["s20"])
    i_a4 = ns(B["s29"])
    i_vac0 = ns(B["s38"])
    i_gold = ns(B["s39"])
    i_fb = ns(B["s47"])
    i_end_g = ns(B["s49"])

    env_heist = np.zeros(N, dtype=np.float32)
    env_uv = np.zeros(N, dtype=np.float32)
    env_gold = np.zeros(N, dtype=np.float32)

    env_heist[:i_a2] = 0.95
    env_heist[i_a2:i_a3] = 1.08
    env_heist[i_a3:i_a4] = 0.55
    env_heist[i_a4:i_vac0] = 1.25
    # Dead silence vacuum at s38!
    fade_v = ns(0.08)
    env_heist[max(0, i_vac0 - fade_v) : i_vac0] = np.linspace(1.25, 0.0, fade_v)
    env_heist[i_vac0:] = 0.0

    # UV anomaly bed (Act 3 + brief flashback at s47..s48)
    env_uv[i_a3:i_a4] = 0.95
    env_uv[i_fb:i_end_g] = 0.55

    # Golden sunlight swagger groove (s39 -> end, slightly dipped during flashback)
    fade_g = ns(0.35)
    env_gold[i_gold : min(N, i_gold + fade_g)] = np.linspace(0.0, 1.05, min(N, i_gold + fade_g) - i_gold)
    env_gold[min(N, i_gold + fade_g) : i_fb] = 1.05
    env_gold[i_fb:i_end_g] = 0.65
    env_gold[i_end_g:] = 1.12

    mix_bed = heist * env_heist + uv * env_uv + gold * env_gold
    mix_bed = lp(mix_bed, 1800.0, order=2)
    mix_bed = hp(mix_bed, 32.0, order=2)
    mix_bed = fades(mix_bed, 0.06, 0.45)
    return mix_bed.astype(np.float32)


def main():
    voice, _ = read_wav(os.path.join(EP_DIR, "voice", "voice.wav"))
    if voice.shape[1] < N:
        voice = np.pad(voice, ((0, 0), (0, N - voice.shape[1])))
    else:
        voice = voice[:, :N]

    bed = load_or_synth_music_bed()

    # Subtle bank vault & garage ambience
    amb_raw = colored(N, RNG, 1.0)
    amb = np.vstack([lp(hp(amb_raw, 60.0), 420.0), lp(hp(colored(N, RNG, 1.0), 60.0), 420.0)]).astype(np.float32)
    amb *= 0.018
    # Cut ambience in dead-silence vacuum (s38)
    amb[:, ns(B["s38"]) : ns(B["s39"])] = 0.0

    sfx = np.zeros((2, N), dtype=np.float32)

    # === ACT 1: 1-Second Vault-Door Slam Hook & Blood-Red Alarm ===
    s01_dur = max(1.0, B["s02"] - B["s01"])
    door_slam_t = B["s01"] + s01_dur * 0.54
    add(sfx, B["s01"] + s01_dur * 0.08, plinkfx_sfx("whoosh", pitch=+1.5), gain_db=-4.5, pan=-0.15)  # Lukas dives in!
    add(sfx, B["s01"] + s01_dur * 0.34, plinkfx_sfx("step-heavy", variant=0), gain_db=-6.5, pan=0.05) # Boots hit steel floor
    add(sfx, door_slam_t, plinkfx_sfx("door-heavy", pitch=-3.5), gain_db=-0.5, pan=0.0)               # 40-ton steel door SLAMS!
    add(sfx, door_slam_t + 0.06, plinkfx_sfx("hit-heavy", pitch=-3.0), gain_db=-1.0, pan=0.0)         # Sub-bass metallic thump
    add(sfx, door_slam_t + 0.28, plinkfx_sfx("locked", pitch=-2.5), gain_db=-3.0, pan=0.0)            # Heavy locking bolts engage
    add(sfx, B["s03"] + 0.12, plinkfx_sfx("click-hard", variant=0, pitch=+1.0), gain_db=-8.5, pan=-0.2)
    add(sfx, B["s04"] + 0.18, plinkfx_sfx("type", variant=0), gain_db=-9.0, pan=0.2)      # Money scanner counting
    add(sfx, B["s04"] + 0.55, plinkfx_sfx("type", variant=1), gain_db=-9.0, pan=0.2)
    # COLOR SHOCK blood-red alarm (s05..s06)
    add(sfx, B["s05"] + 0.02, plinkfx_sfx("buzzer-wrong", pitch=-1.5), gain_db=-3.0, pan=0.0)
    add(sfx, B["s05"] + 0.08, plinkfx_sfx("alarm", pitch=-1.0), gain_db=-4.5, pan=0.0)
    add(sfx, B["s05"] + 0.12, plinkfx_sfx("horror-sting", pitch=-2.0), gain_db=-5.0, pan=0.0)
    add(sfx, B["s06"] + 0.06, plinkfx_sfx("warning", pitch=+1.0), gain_db=-6.5, pan=0.0)
    add(sfx, B["s08"] + 0.08, plinkfx_sfx("radar-ping", pitch=-2.5), gain_db=-7.5, pan=0.15)

    # === ACT 2: Suspicion & Empty Suitcase #10 ===
    for i, dt in enumerate([0.10, 0.42, 0.78, 1.12]):
        add(sfx, B["s10"] + dt, plinkfx_sfx("step-stone", variant=i % 4), gain_db=-8.0, pan=-0.3 + 0.2 * i)
    add(sfx, B["s12"] + 0.35, plinkfx_sfx("thud", pitch=+1.0), gain_db=-5.5, pan=0.0)     # Backpack slammed on steel table
    add(sfx, B["s12"] + 0.85, plinkfx_sfx("whoosh", pitch=+2.0), gain_db=-8.0, pan=0.1)
    add(sfx, B["s13"] + 0.75, plinkfx_sfx("click-hard", pitch=+4.0), gain_db=-10.0, pan=0.15)  # Subtle metallic key-fob glint!
    # Ripping open suitcases #01..#09 (s15)
    for k in range(5):
        add(sfx, B["s15"] + 0.14 + k * 0.34, plinkfx_sfx("lock-open", variant=k % 4, pitch=+1.0), gain_db=-6.5, pan=-0.4 + k * 0.2)
    # Suitcase #10 slams open EMPTY (s16..s17)
    add(sfx, B["s16"] + 0.22, plinkfx_sfx("lock-open", pitch=-1.5), gain_db=-4.5, pan=0.0)
    add(sfx, B["s16"] + 0.40, plinkfx_sfx("metal-clang", pitch=+1.5), gain_db=-5.0, pan=0.0)
    add(sfx, B["s17"] + 0.06, plinkfx_sfx("horror-sting", pitch=-1.0), gain_db=-5.5, pan=0.0)
    add(sfx, B["s19"] + 0.05, plinkfx_sfx("countdown", pitch=+0.5), gain_db=-5.5, pan=0.0)

    # === ACT 3: Blue UV Anomaly & Radio Receiver Discovery ===
    add(sfx, B["s20"] + 0.22, plinkfx_sfx("button", pitch=+2.0), gain_db=-6.5, pan=0.0)   # UV lamp flicks bright
    add(sfx, B["s20"] + 0.45, plinkfx_sfx("static-burst", pitch=+3.0), gain_db=-10.0, pan=0.0)
    add(sfx, B["s21"] + 0.08, plinkfx_sfx("horror-sting", pitch=+1.5), gain_db=-5.0, pan=0.0)
    add(sfx, B["s23"] + 0.12, plinkfx_sfx("radar-ping", pitch=+2.0), gain_db=-8.5, pan=0.0)
    # Throwing fake money stacks (s24)
    for k in range(4):
        add(sfx, B["s24"] + 0.15 + k * 0.38, plinkfx_sfx("whoosh", variant=k % 4, pitch=+3.0), gain_db=-7.5, pan=-0.3 + 0.2 * k)
    add(sfx, B["s26"] + 0.15, plinkfx_sfx("dread-drone", pitch=-1.0), gain_db=-5.5, pan=0.0)
    add(sfx, B["s27"] + 0.10, plinkfx_sfx("notify", pitch=+4.0), gain_db=-7.5, pan=0.1)   # Cheap radio receiver blink beep
    add(sfx, B["s27"] + 0.85, plinkfx_sfx("notify", pitch=+4.0), gain_db=-8.0, pan=0.1)
    add(sfx, B["s28"] + 0.05, plinkfx_sfx("alarm", pitch=+1.0), gain_db=-5.5, pan=0.0)

    # === ACT 4: Betrayal, Chute Drop & Smoke Countdown ===
    add(sfx, B["s31"] + 0.12, plinkfx_sfx("hit-heavy", pitch=+1.0), gain_db=-5.0, pan=-0.1)
    add(sfx, B["s31"] + 0.40, plinkfx_sfx("step-heavy", variant=0), gain_db=-7.0, pan=-0.2)
    add(sfx, B["s31"] + 0.72, plinkfx_sfx("step-heavy", variant=1), gain_db=-7.0, pan=0.2)
    add(sfx, B["s32"] + 0.25, plinkfx_sfx("door-open", pitch=-2.5), gain_db=-3.0, pan=0.0) # Floor money hatch opens!
    add(sfx, B["s32"] + 0.45, plinkfx_sfx("metal-clang", pitch=-2.0), gain_db=-4.5, pan=0.0)
    add(sfx, B["s33"] + 0.30, plinkfx_sfx("whoosh", pitch=-1.5), gain_db=-3.5, pan=0.0)    # Shoved into chute!
    add(sfx, B["s33"] + 0.85, plinkfx_sfx("body-fall", pitch=-1.0), gain_db=-4.0, pan=0.0)
    add(sfx, B["s34"] + 0.65, plinkfx_sfx("door-heavy", pitch=-2.0), gain_db=-1.0, pan=0.0)# Steel hatch SLAMS above!
    add(sfx, B["s34"] + 0.82, plinkfx_sfx("locked", pitch=-1.5), gain_db=-3.5, pan=0.0)
    # White smoke hissing from pipes (s35)
    add(sfx, B["s35"] + 0.08, plinkfx_sfx("wind", pitch=+4.0), gain_db=-4.0, pan=-0.25)
    add(sfx, B["s35"] + 0.25, plinkfx_sfx("wind", pitch=+3.0), gain_db=-4.5, pan=0.25)
    add(sfx, B["s36"] + 0.06, plinkfx_sfx("countdown", pitch=+0.0), gain_db=-5.0, pan=0.0)
    # Heartbeat + countdown 5. 4. 3. (s37, dynamically locked to 1/3 shot thirds)
    s37_dur = max(1.2, B["s38"] - B["s37"])
    for k, frac in enumerate([0.07, 0.42, 0.78]):
        add(sfx, B["s37"] + s37_dur * frac, plinkfx_sfx("countdown", pitch=+2.0 + k), gain_db=-4.5, pan=0.0)
        add(sfx, B["s37"] + s37_dur * frac, plinkfx_sfx("heartbeat", variant=k % 4), gain_db=-5.0, pan=0.0)
    add(sfx, B["s37"] + s37_dur * 0.92, plinkfx_sfx("ratchet", pitch=+1.5), gain_db=-6.0, pan=0.0)

    # === ACT 5: Sunlit Garage Color-Shock, €10M Trunk & Police Sirens ===
    add(sfx, B["s39"] + 0.04, plinkfx_sfx("door-open", pitch=+1.0), gain_db=-3.0, pan=0.0)  # Bottom hatch opens to sunlight!
    add(sfx, B["s39"] + 0.20, plinkfx_sfx("ding-correct", pitch=+2.0), gain_db=-4.5, pan=0.0)
    add(sfx, B["s39"] + 0.68, plinkfx_sfx("step-stone", variant=0), gain_db=-7.0, pan=0.0)  # Boots land cleanly in garage
    # Key fob click #1 -> car trunk pops open! (s42..s43)
    add(sfx, B["s42"] + 0.45, plinkfx_sfx("click-hard", pitch=+3.0), gain_db=-4.5, pan=0.0)
    add(sfx, B["s42"] + 0.58, plinkfx_sfx("ding-correct", pitch=+5.0), gain_db=-6.0, pan=0.0)  # Car remote double-chirp
    add(sfx, B["s43"] + 0.08, plinkfx_sfx("lock-open", pitch=+0.5), gain_db=-3.5, pan=0.0)
    add(sfx, B["s43"] + 0.22, plinkfx_sfx("whoosh", pitch=+1.0), gain_db=-6.5, pan=0.0)     # Trunk lifts smoothly
    # Key fob click #2 -> vault locks from outside + police sirens! (s45..s46)
    add(sfx, B["s45"] + 0.12, plinkfx_sfx("click-hard", pitch=+2.0), gain_db=-5.0, pan=0.0)
    add(sfx, B["s45"] + 0.30, plinkfx_sfx("locked", pitch=-2.0), gain_db=-3.5, pan=0.0)
    add(sfx, B["s45"] + 0.85, plinkfx_sfx("thud", variant=0, pitch=-1.5), gain_db=-8.0, pan=-0.2)
    add(sfx, B["s45"] + 1.35, plinkfx_sfx("thud", variant=1, pitch=-1.5), gain_db=-8.0, pan=0.2)
    add(sfx, B["s46"] + 0.10, plinkfx_sfx("siren", pitch=+0.5), gain_db=-7.0, pan=0.25)
    # Flashback stings (s47..s48)
    add(sfx, B["s47"] + 0.06, plinkfx_sfx("whoosh", pitch=-2.0), gain_db=-6.5, pan=0.0)
    add(sfx, B["s48"] + 0.35, plinkfx_sfx("click-hard", pitch=+1.5), gain_db=-7.5, pan=0.0)
    # Satisfying trunk slam shut (s49)
    add(sfx, B["s49"] + 0.85, plinkfx_sfx("door-close", pitch=-1.5), gain_db=-4.0, pan=0.0)

    # Voice-priority sidechain ducking on music bed
    v_mono = np.mean(np.abs(voice), axis=0)
    win = ns(0.18)
    env_v = np.convolve(v_mono, np.ones(win, dtype=np.float32) / win, mode="same")
    duck = 1.0 - np.clip(env_v * 9.5, 0.0, 0.56)

    mix = (
        voice * dbg(0.0)
        + bed * duck * dbg(-14.5)
        + amb * dbg(-2.0)
        + sfx * dbg(-1.5)
    )

    # Normalize to -15.0 LUFS with soft true-peak limiter <= -1.2 dBTP
    cur_lufs = integrated(mix)
    gain_db = -15.0 - cur_lufs
    mix = mix * dbg(gain_db)

    tp = true_peak(mix)
    if tp > -1.25:
        ceil_lin = dbg(-1.25)
        mix = np.tanh(mix / ceil_lin * 0.96) * ceil_lin
        cur_lufs2 = integrated(mix)
        if abs(cur_lufs2 - (-15.0)) > 0.15:
            scale = min(dbg(-15.0 - cur_lufs2), dbg(-1.22) / max(1e-6, float(np.max(np.abs(mix)))))
            mix = mix * scale

    out_wav = os.path.join(HERE, "mix.wav")
    write_wav(out_wav, mix.astype(np.float32))
    print(
        f"Mastered {out_wav}: {DUR:.2f}s | LUFS={integrated(mix):.2f} | "
        f"TP={true_peak(mix):.2f} dBTP | LRA={lra(mix):.2f} LU"
    )


if __name__ == "__main__":
    main()
