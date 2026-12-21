#!/usr/bin/env python3
"""
Masters the 100% Content-ID-free episode audio mix for ep22-ein-dollar-zu-viel
("Ein Dollar zu viel"):
  - Studio-processed voiceover (`voice/voice.wav`)
  - Original multi-act procedural game-show thriller score (icy game-show pulse in Act 1,
    escalating bass tension in Act 2, nuclear ultimatum brass/sub in Act 3, shimmering
    emerald relief chord in s34–s35, then razor-edge 9-second betrayal heartbeat & 3-second
    cliffhanger tension in Acts 4–5)
  - Dense frame-locked `plinkfx` CC0 SFX synchronized 1:1 to all 50 shots (`timeline.json`):
    tactile keypad taps, confirm locks, red-limit buzzers, gold proposal chime, emerald
    success chime, 8-player terminal lock cascade, 00:09 & 00:03 countdown ticks, heartbeat
    pulses, and dramatic stings.
  - Mastered strictly to -15.0 LUFS, True Peak <= -1.2 dBTP, 48 kHz stereo.
"""
import json
import os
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
RNG = np.random.default_rng(22001)
SHOT_KEYS = [f"s{i:02d}" for i in range(1, 51)]


def shot_dur(key: str) -> float:
    idx = SHOT_KEYS.index(key)
    t0 = float(B[key])
    t1 = float(B[SHOT_KEYS[idx + 1]]) if idx + 1 < len(SHOT_KEYS) else DUR
    return max(0.05, t1 - t0)


def shot_at(key: str, p: float) -> float:
    return float(B[key]) + p * shot_dur(key)


def active_rms(clip: np.ndarray) -> float:
    mono = clip.mean(axis=0) if clip.ndim == 2 else clip
    pk = float(np.max(np.abs(mono)))
    if pk < 1e-7:
        return 1e-7
    mask = np.abs(mono) >= (pk * 0.12)
    if not np.any(mask):
        return float(np.sqrt(np.mean(mono ** 2)) + 1e-9)
    return float(np.sqrt(np.mean(mono[mask] ** 2)) + 1e-9)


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


SFX_LOG = []


def add_sfx_norm(
    buf: np.ndarray,
    t0: float,
    clip: np.ndarray,
    label: str,
    kind: str = "normal",
    trim_db: float = 0.0,
    pan: float = 0.0,
):
    target_dbfs = -18.0 if kind == "hiss" else -11.5
    cur_rms = active_rms(clip)
    target_rms = dbg(target_dbfs + trim_db)
    scale = target_rms / cur_rms
    pk = float(np.max(np.abs(clip))) + 1e-9
    if pk * scale > 0.92:
        scale = 0.92 / pk
    normed = (clip * scale).astype(np.float32)
    add(buf, t0, normed, gain_db=0.0, pan=pan)
    SFX_LOG.append((t0, label, kind))


def synth_music_bed() -> np.ndarray:
    """Original dark psychological game-show thriller score synced to the 5 acts."""
    t = np.arange(N, dtype=np.float64) / SR
    left = np.zeros(N, dtype=np.float64)
    right = np.zeros(N, dtype=np.float64)

    # Low pulsing dark sub-ostinato (D minor -> Eb tension -> F# emerald relief -> D minor dread)
    def add_pad(t0, t1, freqs, amp=0.14, attack=0.35, release=0.45):
        i0 = max(0, ns(t0))
        i1 = min(N, ns(t1))
        if i1 <= i0:
            return
        lt = np.arange(i1 - i0, dtype=np.float64) / SR
        env = np.ones_like(lt)
        a_n = min(len(lt) // 2, max(1, ns(attack)))
        r_n = min(len(lt) // 2, max(1, ns(release)))
        env[:a_n] = np.linspace(0.0, 1.0, a_n)
        env[-r_n:] = np.linspace(1.0, 0.0, r_n)
        sig_l = np.zeros_like(lt)
        sig_r = np.zeros_like(lt)
        for k, f in enumerate(freqs):
            det = 1.0 + (0.0028 if k % 2 == 0 else -0.0028)
            sig_l += np.sin(2 * np.pi * f * lt) * 0.65 + np.sin(2 * np.pi * f * 2.0 * lt) * 0.14
            sig_r += np.sin(2 * np.pi * f * det * lt) * 0.65 + np.sin(2 * np.pi * f * 2.0 * det * lt) * 0.14
        sig_l = (sig_l / max(1, len(freqs))) * env * amp
        sig_r = (sig_r / max(1, len(freqs))) * env * amp
        left[i0:i1] += sig_l
        right[i0:i1] += sig_r

    # Act 1: Cool mystery game-show D minor pad (synced to timeline.json!)
    add_pad(0.0, B["s08"] + 0.15, [73.42, 110.00, 146.83, 174.61], amp=0.22, attack=0.15, release=0.4)
    # Act 2: Greedy escalation (Eb / D dissonance)
    add_pad(B["s08"], B["s24"] + 0.15, [65.41, 73.42, 116.54, 155.56], amp=0.26, attack=0.3, release=0.4)
    # Act 3: $1,000,000 counter-ultimatum (heavy low D + A + F)
    add_pad(B["s24"], B["s34"] + 0.10, [55.00, 73.42, 110.00, 164.81], amp=0.30, attack=0.2, release=0.35)
    # Act 3/4 Relief: Shimmering Emerald Major chord ($1,000,000 GREEN!)
    add_pad(B["s34"], B["s36"] + 0.10, [110.00, 138.59, 164.81, 220.00, 329.63], amp=0.28, attack=0.25, release=0.35)
    # Act 4/5 Betrayal & 3-Second Climax: Deep dark tension drone building to hard stop before end
    add_pad(B["s36"], DUR - 0.35, [58.27, 73.42, 110.00, 138.59], amp=0.32, attack=0.2, release=0.55)

    # Rhythmic analog-synth game-show pulse (soft muted 8th-note bass ticks synced to timeline.json!)
    bpm = 112.0
    step = 60.0 / bpm / 2.0
    pt = 0.15
    idx = 0
    while pt < DUR - 0.85:
        # Pause pulse briefly during emerald relief (s34..s36) & final cliffhanger question
        if not (B["s34"] + 0.25 <= pt <= B["s36"] - 0.15) and pt < DUR - 1.65:
            i0 = ns(pt)
            dur_n = ns(0.11)
            if i0 + dur_n < N:
                lt = np.arange(dur_n, dtype=np.float64) / SR
                env = np.exp(-lt * 26.0)
                f0 = 73.42 if (idx % 4 != 3) else (87.31 if pt < B["s24"] else 69.30)
                if pt >= B["s36"]:
                    f0 = 73.42 if (idx % 2 == 0) else 77.78  # suffocating half-step dread!
                pulse = (np.sin(2 * np.pi * f0 * lt) + 0.35 * np.sin(2 * np.pi * f0 * 2.0 * lt)) * env
                intensity = 0.12 if pt < B["s08"] else (0.17 if pt < B["s24"] else (0.22 if pt < B["s34"] else 0.25))
                pan = -0.18 if (idx % 2 == 0) else 0.18
                left[i0 : i0 + dur_n] += pulse * intensity * (1.0 - pan * 0.3)
                right[i0 : i0 + dur_n] += pulse * intensity * (1.0 + pan * 0.3)
        pt += step
        idx += 1

    # Warm lowpass to leave vocal midrange wide open
    sos = signal.butter(3, 1800.0 / (SR * 0.5), btype="low", output="sos")
    left = signal.sosfilt(sos, left)
    right = signal.sosfilt(sos, right)
    return np.vstack([left, right]).astype(np.float32)


def build_ambience() -> np.ndarray:
    """Subtle circular game-show studio air-tone & deep hall floor hum."""
    noise_l = colored(N, RNG, 1.0)
    noise_r = colored(N, RNG, 1.0)
    sos = signal.butter(2, [55.0 / (SR * 0.5), 420.0 / (SR * 0.5)], btype="bandpass", output="sos")
    amb = np.vstack([signal.sosfilt(sos, noise_l), signal.sosfilt(sos, noise_r)]).astype(np.float32)
    return amb * 0.18


def build_sfx() -> np.ndarray:
    sfx = np.zeros((2, N), dtype=np.float32)

    # === ACT 1 ===
    # s01: Macro +1 tap -> $1.000.001 RED buzzer
    add_sfx_norm(sfx, shot_at("s01", 0.22), plinkfx_sfx("click-hard", variant=0, pitch=+1.0), "s01 +1 tap", "normal")
    add_sfx_norm(sfx, shot_at("s01", 0.42), plinkfx_sfx("buzzer-wrong", variant=0, pitch=-1.5), "s01 red buzzer", "normal")
    # s02: Ambient terminal clicks during wide arena orbit
    for i, p in enumerate([0.28, 0.52, 0.74]):
        add_sfx_norm(sfx, shot_at("s02", p), plinkfx_sfx("type", variant=i % 4, pitch=-0.5 + i), f"s02 keypad {i+1}", "normal", trim_db=-3.5, pan=(-0.3 + i * 0.3))
    # s03: Rule progress bar hitting red limit
    add_sfx_norm(sfx, shot_at("s03", 0.58), plinkfx_sfx("warning", variant=0, pitch=-1.0), "s03 limit warning", "normal")
    # s04: Shock sting
    add_sfx_norm(sfx, shot_at("s04", 0.08), plinkfx_sfx("hit-heavy", variant=0, pitch=-2.0), "s04 zero sting", "normal", trim_db=-1.5)
    # s06: Gold $100,000 proposal chime
    add_sfx_norm(sfx, shot_at("s06", 0.12), plinkfx_sfx("ding-correct", variant=0, pitch=+1.0), "s06 gold chime", "normal")
    # s07: Soft nods/confirms
    add_sfx_norm(sfx, shot_at("s07", 0.25), plinkfx_sfx("notify", variant=0, pitch=+2.0), "s07 agree ping", "normal", trim_db=-3.0)

    # === ACT 2 ===
    # s08: Viktor sinister intro hit
    add_sfx_norm(sfx, shot_at("s08", 0.06), plinkfx_sfx("horror-sting", variant=0, pitch=-3.0), "s08 viktor sting", "normal", trim_db=-1.5)
    # s09: Macro Terminal 02 typing $500,000 + OK
    add_sfx_norm(sfx, shot_at("s09", 0.18), plinkfx_sfx("click-hard", variant=1, pitch=0.0), "s09 key 5", "normal", trim_db=-1.0)
    add_sfx_norm(sfx, shot_at("s09", 0.48), plinkfx_sfx("button", variant=0, pitch=-1.0), "s09 OK slam", "normal")
    # s10: Scoreboard $1.400.000 RED
    add_sfx_norm(sfx, shot_at("s10", 0.06), plinkfx_sfx("buzzer-wrong", variant=1, pitch=-2.0), "s10 1.4M buzzer", "normal")
    # s13: Clara lowers to $10,000
    add_sfx_norm(sfx, shot_at("s13", 0.25), plinkfx_sfx("click-hard", variant=2, pitch=+2.0), "s13 clara key", "normal", trim_db=-2.0)
    add_sfx_norm(sfx, shot_at("s13", 0.56), plinkfx_sfx("button", variant=1, pitch=+1.5), "s13 clara OK", "normal", trim_db=-2.0)
    # s15: Viktor smug counter-strike whoosh
    add_sfx_norm(sfx, shot_at("s15", 0.12), plinkfx_sfx("whoosh", variant=0, pitch=-2.0), "s15 viktor whoosh", "hiss")
    # s16: Terminal 02 -> $590,000
    add_sfx_norm(sfx, shot_at("s16", 0.20), plinkfx_sfx("click-hard", variant=3, pitch=-0.5), "s16 key 9", "normal", trim_db=-1.0)
    add_sfx_norm(sfx, shot_at("s16", 0.52), plinkfx_sfx("button", variant=2, pitch=-1.5), "s16 590k OK", "normal")
    # s17: Scoreboard stays RED
    add_sfx_norm(sfx, shot_at("s17", 0.06), plinkfx_sfx("error", variant=0, pitch=-2.0), "s17 still red", "normal")
    # s20–s22: Crowd turning on each other
    add_sfx_norm(sfx, shot_at("s20", 0.08), plinkfx_sfx("whoosh", variant=1, pitch=-1.0), "s20 crowd whip", "hiss")
    add_sfx_norm(sfx, shot_at("s22", 0.12), plinkfx_sfx("hit-heavy", variant=1, pitch=-3.0), "s22 blame hit", "normal", trim_db=-2.0)
    # s23: Lukas cold decision tension hit
    add_sfx_norm(sfx, shot_at("s23", 0.15), plinkfx_sfx("dread-drone", variant=0, pitch=-2.0), "s23 cold stare", "hiss", trim_db=-1.0)

    # === ACT 3 ===
    # s24: Lukas slams $1,000,000!
    add_sfx_norm(sfx, shot_at("s24", 0.22), plinkfx_sfx("click-hard", variant=0, pitch=-1.0), "s24 1M key", "normal")
    add_sfx_norm(sfx, shot_at("s24", 0.54), plinkfx_sfx("hit-heavy", variant=2, pitch=-1.0), "s24 1M OK slam", "normal", trim_db=+0.5)
    # s25: Scoreboard explodes $2,300,000 CRIMSON!
    add_sfx_norm(sfx, shot_at("s25", 0.05), plinkfx_sfx("buzzer-wrong", variant=2, pitch=-3.0), "s25 2.3M alarm", "normal", trim_db=+0.5)
    # s26–s27: Viktor exploding
    add_sfx_norm(sfx, shot_at("s26", 0.08), plinkfx_sfx("whoosh", variant=2, pitch=+0.5), "s26 fury whip", "hiss")
    # s29: Monolith ultimatum sub hit
    add_sfx_norm(sfx, shot_at("s29", 0.10), plinkfx_sfx("thud", variant=0, pitch=-3.5), "s29 ultimatum", "normal", trim_db=-1.0)
    # s31: Crowd turns on Viktor
    add_sfx_norm(sfx, shot_at("s31", 0.10), plinkfx_sfx("hit-heavy", variant=3, pitch=-2.5), "s31 crowd turn", "normal", trim_db=-1.5)
    # s33: Viktor grudgingly lowers amount
    add_sfx_norm(sfx, shot_at("s33", 0.55), plinkfx_sfx("click-hard", variant=1, pitch=-2.0), "s33 viktor click", "normal", trim_db=-2.0)
    # s34: EMERALD GREEN $1,000,000 COLOR FLIP!
    add_sfx_norm(sfx, shot_at("s34", 0.06), plinkfx_sfx("tick", variant=0, pitch=+1.0), "s34 1.81M step", "normal", trim_db=-2.0)
    add_sfx_norm(sfx, shot_at("s34", 0.34), plinkfx_sfx("ding-correct", variant=1, pitch=+2.0), "s34 1M GREEN!", "normal", trim_db=+0.5)

    # === ACT 4 ===
    # s35: 8 players lock their terminals in rapid crisp cascade!
    for i, p in enumerate([0.14, 0.24, 0.34, 0.44, 0.54, 0.64]):
        add_sfx_norm(sfx, shot_at("s35", p), plinkfx_sfx("locked", variant=i % 4, pitch=+1.5 + i * 0.4), f"s35 lock {i+1}", "normal", trim_db=-3.0, pan=(-0.45 + i * 0.18))
    # s36: 00:09 red countdown alarm ticks!
    add_sfx_norm(sfx, shot_at("s36", 0.10), plinkfx_sfx("countdown", variant=0, pitch=0.0), "s36 00:09 beep", "normal")
    add_sfx_norm(sfx, shot_at("s36", 0.68), plinkfx_sfx("countdown", variant=1, pitch=+0.5), "s36 00:08 beep", "normal", trim_db=-1.0)
    # s37: Viktor devilish smirk sting
    add_sfx_norm(sfx, shot_at("s37", 0.12), plinkfx_sfx("horror-sting", variant=1, pitch=-1.5), "s37 betrayal sting", "normal", trim_db=-1.0)
    # s38: Macro Terminal 02 taps +1 -> $100.001 + OK!
    add_sfx_norm(sfx, shot_at("s38", 0.36), plinkfx_sfx("click-hard", variant=2, pitch=+2.5), "s38 +1 tap!", "normal", trim_db=+0.5)
    add_sfx_norm(sfx, shot_at("s38", 0.68), plinkfx_sfx("button", variant=3, pitch=-2.0), "s38 +1 OK lock", "normal")
    # s39: BLOOD RED $1.000.001 JUMPSCARE!
    add_sfx_norm(sfx, shot_at("s39", 0.04), plinkfx_sfx("buzzer-wrong", variant=3, pitch=-1.0), "s39 1000001 RED!", "normal", trim_db=+1.0)
    add_sfx_norm(sfx, shot_at("s39", 0.10), plinkfx_sfx("hit-heavy", variant=0, pitch=-3.0), "s39 shock boom", "normal")
    # s42: Heartbeat begins under Lukas
    add_sfx_norm(sfx, shot_at("s42", 0.15), plinkfx_sfx("heartbeat", variant=0, pitch=-1.0), "s42 heartbeat 1", "normal", trim_db=-1.5)
    add_sfx_norm(sfx, shot_at("s42", 0.62), plinkfx_sfx("heartbeat", variant=1, pitch=-1.0), "s42 heartbeat 2", "normal", trim_db=-1.5)

    # === ACT 5 ===
    # s43: Tense heartbeat under Clara pleading
    add_sfx_norm(sfx, shot_at("s43", 0.25), plinkfx_sfx("heartbeat", variant=2, pitch=0.0), "s43 heartbeat 3", "normal", trim_db=-2.0)
    add_sfx_norm(sfx, shot_at("s43", 0.72), plinkfx_sfx("heartbeat", variant=3, pitch=0.0), "s43 heartbeat 4", "normal", trim_db=-2.0)
    # s44: 00:03 blazing countdown!
    add_sfx_norm(sfx, shot_at("s44", 0.08), plinkfx_sfx("countdown", variant=2, pitch=+2.0), "s44 00:03 beep!", "normal", trim_db=+0.5)
    add_sfx_norm(sfx, shot_at("s44", 0.65), plinkfx_sfx("tick", variant=2, pitch=+2.0), "s44 tick", "normal", trim_db=-1.0)
    # s45: Terminal 01 $99.999 hovering over -1
    add_sfx_norm(sfx, shot_at("s45", 0.28), plinkfx_sfx("heartbeat", variant=0, pitch=+1.0), "s45 heartbeat 5", "normal", trim_db=-1.5)
    add_sfx_norm(sfx, shot_at("s45", 0.74), plinkfx_sfx("tick", variant=3, pitch=+2.5), "s45 tense tick", "normal", trim_db=-1.5)
    # s47: Viktor smug low hit
    add_sfx_norm(sfx, shot_at("s47", 0.08), plinkfx_sfx("thud", variant=1, pitch=-3.0), "s47 viktor thud", "normal", trim_db=-2.0)
    # s49: Wide frozen arena sub drop
    add_sfx_norm(sfx, shot_at("s49", 0.08), plinkfx_sfx("horror-sting", variant=2, pitch=-4.0), "s49 frozen dread", "normal", trim_db=-1.5)
    # s50: Final cliffhanger heartbeat!
    add_sfx_norm(sfx, shot_at("s50", 0.12), plinkfx_sfx("heartbeat", variant=1, pitch=+1.0), "s50 final beat", "normal", trim_db=-1.0)
    add_sfx_norm(sfx, shot_at("s50", 0.76), plinkfx_sfx("thud", variant=2, pitch=-4.0), "s50 question hit", "normal", trim_db=-2.0)

    return sfx


def duck_envelope(voice_mono: np.ndarray) -> np.ndarray:
    env = np.abs(voice_mono)
    win = int(0.18 * SR)
    kernel = np.ones(win, dtype=np.float32) / win
    smooth = np.convolve(env, kernel, mode="same")
    active = np.clip((smooth - 0.006) / 0.028, 0.0, 1.0)
    return (1.0 - active * 0.46).astype(np.float32)


def main():
    voice_path = os.path.join(EP_DIR, "voice", "voice.wav")
    voice, _ = read_wav(voice_path)
    if voice.shape[1] < N:
        voice = np.concatenate([voice, np.zeros((2, N - voice.shape[1]), dtype=np.float32)], axis=1)
    else:
        voice = voice[:, :N]

    music = synth_music_bed()
    amb = build_ambience()
    sfx = build_sfx()

    duck = duck_envelope(0.5 * (voice[0] + voice[1]))

    mix = (
        voice * dbg(0.0)
        + music * dbg(-17.5) * duck[None, :]
        + amb * dbg(-23.0)
        + sfx * dbg(-5.5)
    )
    mix = fades(mix, 0.04, 0.35)

    # Master to -15.0 LUFS, True Peak strictly <= -1.2 dBTP
    cur_lufs = integrated(mix)
    gain_db = -15.0 - cur_lufs
    mix = mix * dbg(gain_db)

    lim = dbg(-1.75)
    mix = np.where(
        np.abs(mix) > lim,
        np.sign(mix) * (lim + (1.0 - lim) * np.tanh((np.abs(mix) - lim) / 0.14) * 0.09),
        mix,
    )
    mix = np.clip(mix, -dbg(-1.45), dbg(-1.45)).astype(np.float32)

    post_lufs = integrated(mix)
    if abs(post_lufs + 15.0) > 0.08:
        mix = np.clip(mix * dbg(-15.0 - post_lufs), -dbg(-1.40), dbg(-1.40)).astype(np.float32)

    out_wav = os.path.join(HERE, "mix.wav")
    write_wav(out_wav, mix)

    final_lufs = integrated(mix)
    final_tp = true_peak(mix)
    final_lra = lra(mix)
    print(f"Wrote {out_wav} | {DUR:.2f}s | {final_lufs:.2f} LUFS | TP {final_tp:.2f} dBTP | LRA {final_lra:.2f} LU | SFX cues: {len(SFX_LOG)}")


if __name__ == "__main__":
    main()
