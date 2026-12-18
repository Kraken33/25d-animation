#!/usr/bin/env python3
"""
Masters the episode audio mix for ep19-etage-minus-eins
("AUFZUG 07 · Etage -1: 9 Gäste, 8 Stühle"):
  - Studio-processed voiceover (`voice/voice.wav`)
  - Optional Suno/ElevenLabs music bed (`audio/suno_bed.mp3`) OR original dark
    psychological thriller tension score (metallic bass tension, ticking clock,
    1.3s dead-silence vacuum at 00:00, warm golden release pad at AUSGANG,
    chilling dark cello/piano tail on the ERBAUER dossier reveal)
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
RNG = np.random.default_rng(19007)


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
    """Loads suno_bed.mp3 if present, else synthesizes an original dark-to-golden-to-chilling score."""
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
    # D-minor tense arena drone: D2 (73.42), A2 (110.0), D3 (146.83), F3 (174.61)
    pulse = 0.70 + 0.30 * np.sin(2 * np.pi * 2.15 * t)
    drone_l = (
        0.40 * np.sin(2 * np.pi * 73.42 * t) * pulse
        + 0.20 * np.sin(2 * np.pi * 110.00 * t + 0.22)
        + 0.13 * np.sin(2 * np.pi * 146.83 * t + 0.18 * np.sin(0.5 * t))
        + 0.08 * np.sin(2 * np.pi * 174.61 * t)
    )
    drone_r = (
        0.40 * np.sin(2 * np.pi * 73.42 * t + 0.12) * pulse
        + 0.20 * np.sin(2 * np.pi * 110.00 * t - 0.18)
        + 0.13 * np.sin(2 * np.pi * 146.83 * t - 0.14 * np.sin(0.5 * t))
        + 0.08 * np.sin(2 * np.pi * 174.61 * t + 0.25)
    )

    # Golden release major chord (D major: D3 146.83, F#3 185.0, A3 220.0, D4 293.66) for AUSGANG (s43..s46)
    gold_l = (
        0.26 * np.sin(2 * np.pi * 146.83 * t)
        + 0.22 * np.sin(2 * np.pi * 185.00 * t + 0.2)
        + 0.20 * np.sin(2 * np.pi * 220.00 * t)
        + 0.15 * np.sin(2 * np.pi * 293.66 * t + 0.1)
    )
    gold_r = (
        0.26 * np.sin(2 * np.pi * 146.83 * t + 0.15)
        + 0.22 * np.sin(2 * np.pi * 185.00 * t - 0.1)
        + 0.20 * np.sin(2 * np.pi * 220.00 * t + 0.2)
        + 0.15 * np.sin(2 * np.pi * 293.66 * t - 0.15)
    )

    # Eerie icy clinical cello/bell tail for ERBAUER dossier reveal (s46..end)
    chill_l = (
        0.34 * np.sin(2 * np.pi * 55.00 * t)
        + 0.18 * np.sin(2 * np.pi * 110.00 * t)
        + 0.10 * np.sin(2 * np.pi * 233.08 * t)  # Bb3 minor-sixth dissonance
        + 0.06 * np.sin(2 * np.pi * 587.33 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.45 * t))
    )
    chill_r = (
        0.34 * np.sin(2 * np.pi * 55.00 * t + 0.14)
        + 0.18 * np.sin(2 * np.pi * 110.00 * t - 0.12)
        + 0.10 * np.sin(2 * np.pi * 233.08 * t + 0.22)
        + 0.06 * np.sin(2 * np.pi * 587.33 * t - 0.15) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.45 * t))
    )

    bed = np.vstack([drone_l, drone_r]).astype(np.float32)
    gold = np.vstack([gold_l, gold_r]).astype(np.float32)
    chill = np.vstack([chill_l, chill_r]).astype(np.float32)

    # Blend per act
    t_vac0 = B["s38"]
    t_cage = B["s39"]
    t_gold = B["s43"]
    t_corr = B["s46"]

    env_dark = np.ones(N, dtype=np.float32)
    env_gold = np.zeros(N, dtype=np.float32)
    env_chill = np.zeros(N, dtype=np.float32)

    # Escalate dark bed slightly from Act 2..4
    i_a2 = ns(B["s10"])
    i_a3 = ns(B["s20"])
    i_vac0 = ns(t_vac0)
    i_cage = ns(t_cage)
    i_gold = ns(t_gold)
    i_corr = ns(t_corr)

    env_dark[i_a2:i_a3] = 1.12
    env_dark[i_a3:i_vac0] = 1.25
    # Dead silence vacuum at s38 (00:00 pause before cages slam!)
    fade_v = ns(0.08)
    env_dark[max(0, i_vac0 - fade_v) : i_vac0] = np.linspace(1.25, 0.0, fade_v)
    env_dark[i_vac0:i_cage] = 0.0
    env_dark[i_cage:i_gold] = 1.15
    fade_g = ns(0.45)
    env_dark[i_gold : min(N, i_gold + fade_g)] = np.linspace(1.15, 0.0, min(N, i_gold + fade_g) - i_gold)
    env_dark[min(N, i_gold + fade_g) :] = 0.0

    # Golden release pad (s43 -> s46)
    env_gold[i_gold : min(N, i_gold + fade_g)] = np.linspace(0.0, 1.0, min(N, i_gold + fade_g) - i_gold)
    env_gold[min(N, i_gold + fade_g) : i_corr] = 1.0
    fade_c = ns(0.55)
    env_gold[i_corr : min(N, i_corr + fade_c)] = np.linspace(1.0, 0.0, min(N, i_corr + fade_c) - i_corr)

    # Chilling Ep 3 ERBAUER tail (s46 -> end)
    env_chill[i_corr : min(N, i_corr + fade_c)] = np.linspace(0.0, 1.05, min(N, i_corr + fade_c) - i_corr)
    env_chill[min(N, i_corr + fade_c) :] = 1.05

    mix_bed = bed * env_dark + gold * env_gold + chill * env_chill
    mix_bed = lp(mix_bed, 1650.0, order=2)
    mix_bed = hp(mix_bed, 34.0, order=2)
    # Soft fade-out on final 0.5s
    mix_bed = fades(mix_bed, 0.08, 0.45)
    return mix_bed.astype(np.float32)


def main():
    voice, _ = read_wav(os.path.join(EP_DIR, "voice", "voice.wav"))
    if voice.shape[1] < N:
        voice = np.pad(voice, ((0, 0), (0, N - voice.shape[1])))
    else:
        voice = voice[:, :N]

    bed = load_or_synth_music_bed()

    # Subtle room ambience (sterile underground arena hum)
    amb_raw = colored(N, RNG, 1.0)
    amb = np.vstack([lp(hp(amb_raw, 65.0), 420.0), lp(hp(colored(N, RNG, 1.0), 65.0), 420.0)]).astype(np.float32)
    amb *= 0.018
    # Cut ambience in dead-silence vacuum (s38)
    amb[:, ns(B["s38"]) : ns(B["s39"])] = 0.0

    sfx = np.zeros((2, N), dtype=np.float32)

    # === ACT 1: 1-Second Explosive Door-Burst Hook & 9 vs 8 Rule ===
    add(sfx, 0.04, plinkfx_sfx("ding-correct", pitch=-3.0), gain_db=-4.5, pan=0.0)       # Elevator arrival chime at -1
    add(sfx, 0.14, plinkfx_sfx("door-heavy", pitch=+1.5), gain_db=-2.0, pan=0.0)         # Heavy riveted doors unlock & blast open!
    add(sfx, 0.35, plinkfx_sfx("whoosh", pitch=-1.0), gain_db=-5.5, pan=0.0)             # Air rush into white arena
    # 9 people spilling onto concrete/steel arena floor
    for i, dt in enumerate([1.68, 1.92, 2.18, 2.42, 2.68, 2.94]):
        add(sfx, dt, plinkfx_sfx("step-stone", variant=i % 4), gain_db=-9.5, pan=-0.35 + 0.14 * i)
    # Color shock crimson alarm ignition (s05)
    add(sfx, B["s05"] + 0.02, plinkfx_sfx("alarm", pitch=-1.0), gain_db=-4.5, pan=0.0)
    add(sfx, B["s05"] + 0.08, plinkfx_sfx("horror-sting", pitch=-2.0), gain_db=-5.0, pan=0.0)
    add(sfx, B["s06"] + 0.05, plinkfx_sfx("warning", pitch=+1.0), gain_db=-7.0, pan=0.0)
    add(sfx, B["s08"] + 0.10, plinkfx_sfx("radar-ping", pitch=-2.0), gain_db=-8.5, pan=0.2)

    # === ACT 2: Stampede & Chair 8 Dilemma ===
    add(sfx, B["s10"] + 0.04, plinkfx_sfx("whoosh", pitch=+2.0), gain_db=-5.0, pan=-0.2)
    for i, dt in enumerate([0.12, 0.34, 0.56, 0.78, 1.02, 1.26, 1.48]):
        add(sfx, B["s10"] + dt, plinkfx_sfx("step-heavy", variant=i % 4), gain_db=-7.5, pan=-0.3 + 0.1 * i)
    # Brandt slams into Chair 1 + metallic seat click
    add(sfx, B["s11"] + 0.45, plinkfx_sfx("thud", pitch=+1.0), gain_db=-5.5, pan=-0.2)
    add(sfx, B["s11"] + 0.55, plinkfx_sfx("click-hard", pitch=-1.0), gain_db=-7.5, pan=-0.2)
    # Chairs 2-7 rapid lock-ins
    for idx in range(6):
        add(sfx, B["s12"] + 0.18 + idx * 0.27, plinkfx_sfx("click-hard", variant=idx % 4, pitch=+1.0), gain_db=-8.5, pan=-0.45 + idx * 0.18)
    # Clara sprints to Chair 8 (s15)
    for i, dt in enumerate([0.10, 0.32, 0.54, 0.76, 0.98, 1.22]):
        add(sfx, B["s15"] + dt, plinkfx_sfx("step-stone", variant=i % 4, pitch=+1.5), gain_db=-7.0, pan=0.15)
    add(sfx, B["s16"] + 0.05, plinkfx_sfx("countdown", pitch=+0.0), gain_db=-6.5, pan=0.0)
    add(sfx, B["s18"] + 0.15, plinkfx_sfx("warning", pitch=-2.0), gain_db=-9.5, pan=-0.25)

    # === ACT 3: Mid-Video Anomaly — Hidden Clamps & Overhead Glass Cages ===
    add(sfx, B["s20"] + 0.25, plinkfx_sfx("metal-clang", pitch=+4.0), gain_db=-7.5, pan=0.1)
    add(sfx, B["s21"] + 0.04, plinkfx_sfx("horror-sting", pitch=+1.0), gain_db=-5.5, pan=0.0)
    add(sfx, B["s23"] + 0.12, plinkfx_sfx("click-hard", pitch=+2.0), gain_db=-8.0, pan=0.0)
    add(sfx, B["s24"] + 0.15, plinkfx_sfx("machine", pitch=-2.0), gain_db=-8.0, pan=0.0)
    add(sfx, B["s25"] + 0.06, plinkfx_sfx("dread-drone", pitch=-1.0), gain_db=-5.0, pan=0.0)
    add(sfx, B["s25"] + 0.40, plinkfx_sfx("ratchet", pitch=-2.0), gain_db=-6.5, pan=0.0)
    add(sfx, B["s28"] + 0.05, plinkfx_sfx("alarm", pitch=+1.0), gain_db=-6.0, pan=0.0)

    # === ACT 4: Crisis, Disbelief & Sacrifice Reversal ===
    add(sfx, B["s32"] + 0.18, plinkfx_sfx("step-wood", variant=0, pitch=-2.0), gain_db=-8.0, pan=-0.25)
    add(sfx, B["s32"] + 0.85, plinkfx_sfx("step-wood", variant=1, pitch=-2.0), gain_db=-8.0, pan=-0.18)
    add(sfx, B["s32"] + 1.50, plinkfx_sfx("step-wood", variant=2, pitch=-2.0), gain_db=-8.5, pan=-0.10)
    add(sfx, B["s34"] + 0.04, plinkfx_sfx("siren", pitch=+0.0), gain_db=-7.5, pan=0.0)
    add(sfx, B["s35"] + 0.18, plinkfx_sfx("whoosh", pitch=+1.0), gain_db=-4.5, pan=0.15)
    add(sfx, B["s35"] + 0.35, plinkfx_sfx("step-heavy", variant=0), gain_db=-7.5, pan=0.10)
    add(sfx, B["s35"] + 0.65, plinkfx_sfx("step-heavy", variant=1), gain_db=-7.5, pan=0.20)
    # Heartbeat + countdown ticks (5. 4. 3.)
    for k, dt in enumerate([0.05, 0.58, 1.12]):
        add(sfx, B["s37"] + dt, plinkfx_sfx("countdown", pitch=+2.0 + k), gain_db=-5.0, pan=0.0)
        add(sfx, B["s37"] + dt, plinkfx_sfx("heartbeat", variant=k % 4), gain_db=-5.5, pan=0.0)
    add(sfx, B["s37"] + 1.65, plinkfx_sfx("ratchet", pitch=+2.0), gain_db=-6.5, pan=0.0)

    # === ACT 5: Massive Glass-Cage Slam, Golden Exit & Ep-3 Dossier Reveal ===
    # KRA-BUMM! 7 Glass cylinders slam down onto steel floor
    add(sfx, B["s39"] + 0.02, plinkfx_sfx("hit-heavy", pitch=-3.0), gain_db=-0.5, pan=0.0)
    add(sfx, B["s39"] + 0.06, plinkfx_sfx("door-heavy", pitch=-2.5), gain_db=-1.0, pan=-0.2)
    add(sfx, B["s39"] + 0.14, plinkfx_sfx("metal-clang", pitch=-1.5), gain_db=-3.0, pan=0.25)
    # Wrist clamps snap shut on Chair 1 (s40)
    add(sfx, B["s40"] + 0.15, plinkfx_sfx("locked", pitch=+1.0), gain_db=-3.0, pan=-0.1)
    add(sfx, B["s40"] + 0.32, plinkfx_sfx("metal-clang", pitch=+3.0), gain_db=-5.0, pan=0.1)
    # Trapped passengers pounding on thick bulletproof glass (s41)
    for k, dt in enumerate([0.15, 0.52, 0.88, 1.32, 1.72]):
        add(sfx, B["s41"] + dt, plinkfx_sfx("thud", variant=k % 4, pitch=-2.0 + (k % 2)), gain_db=-5.0, pan=-0.4 + 0.2 * k)
    # Empty Chair 8 soft click (s42)
    add(sfx, B["s42"] + 0.20, plinkfx_sfx("lock-open", pitch=-2.0), gain_db=-7.5, pan=0.0)
    # COLOR SHOCK: Golden exit vault slides open (s43)
    add(sfx, B["s43"] + 0.04, plinkfx_sfx("ding-correct", pitch=+2.0), gain_db=-4.0, pan=0.0)
    add(sfx, B["s43"] + 0.16, plinkfx_sfx("door-open", pitch=-1.5), gain_db=-3.5, pan=0.0)
    # Footsteps into empty control corridor (s45..s46)
    for k, dt in enumerate([0.30, 0.85, 1.40, 1.95]):
        add(sfx, B["s45"] + dt, plinkfx_sfx("step-stone", variant=k % 4), gain_db=-10.0, pan=-0.1 + 0.05 * k)
    add(sfx, B["s46"] + 0.35, plinkfx_sfx("step-stone", variant=2), gain_db=-9.5, pan=0.0)
    # Chilling Ep 3 ERBAUER dossier & photo stings (s48..s50)
    add(sfx, B["s48"] + 0.10, plinkfx_sfx("radar-ping", pitch=-4.0), gain_db=-7.5, pan=0.0)
    add(sfx, B["s49"] + 0.08, plinkfx_sfx("horror-sting", pitch=-3.0), gain_db=-4.0, pan=0.0)
    add(sfx, B["s50"] + 0.12, plinkfx_sfx("dread-drone", pitch=-4.0), gain_db=-5.0, pan=0.0)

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
        # Fine re-trim to land cleanly at -15.0 LUFS while respecting ceiling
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
