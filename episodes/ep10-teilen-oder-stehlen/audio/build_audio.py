#!/usr/bin/env python3
"""
Synthesizes 100% original (Content-ID-free) high-stakes obsidian-gold vault thriller score,
ambiences, and plinkfx CC0 procedural SFX locked 1:1 to ep10-teilen-oder-stehlen timeline.json:
  - Act 1 (0–9.4s): Bright urgent hook (+1.5dB lift), vault gold shimmer, button clicks, 03:00 timer.
  - Act 2 (9.4–37.1s): Rule card snaps, 3-pair fail montage fire bursts & betrays, 0% lock.
  - Act 3 (37.1–58.5s): Finale podium power-ups (2 MRD € vs 0 €), 01:00 warning,
                        MASSIVE CHAIR SMASH (metal-clang + glass-break + hit-heavy + sparks).
  - Act 4 (58.5–79.5s): Sizzling sparks, irreversible RED lock-in slam, Viktor outburst,
                        3-step asymmetric math proof HUD pings.
  - Act 5 (79.5–97.0s): Crimson 00:10 alarm + trembling heartbeat -> 0.45s tension drop over
                        subtle -38dB heartbeat/sub bed (NEVER -180dB!) -> GREEN slam ->
                        blinding gold jackpot explosion + 0.65s seamless loop tail.
Masters to -14.7 LUFS, True Peak <= -1.2 dBTP, LRA <= 2.8 LU, 48 kHz stereo.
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
RNG = np.random.default_rng(10100)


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


def pulse_bass(freq: float, dur: float, vel: float = 0.45):
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.sin(2 * np.pi * freq * t) + 0.32 * np.sin(2 * np.pi * freq * 2 * t)
    env = np.clip(t / 0.008, 0, 1) * np.exp(-t * 5.2)
    return fades(np.tanh(y * 1.15) * env * vel, 0.003, 0.04)


def pad_chord(freqs, dur: float, vel: float = 0.28, bright: float = 1.0):
    n = ns(dur)
    t = np.arange(n) / SR
    y_l = np.zeros(n)
    y_r = np.zeros(n)
    for idx, f in enumerate(freqs):
        det = 1.0 + 0.0024 * (idx % 2 * 2 - 1)
        w1 = np.sin(2 * np.pi * f * t) + 0.25 * bright * np.sin(2 * np.pi * f * 2 * t)
        w2 = np.sin(2 * np.pi * f * det * t + 0.5) + 0.25 * bright * np.sin(2 * np.pi * f * 2 * det * t)
        y_l += w1 / len(freqs)
        y_r += w2 / len(freqs)
    env = np.clip(t / min(0.45, dur * 0.25), 0, 1) * np.clip((dur - t) / min(0.55, dur * 0.28), 0, 1)
    out = np.vstack([lp(y_l, 1100 * bright + 420), lp(y_r, 1100 * bright + 420)]) * env[None, :] * vel
    return fades(out, 0.03, 0.10)


def synth_pluck(freq: float, dur: float, vel: float = 0.34, bright: float = 0.6):
    n = ns(dur)
    t = np.arange(n) / SR
    y = (
        1.0 * np.sin(2 * np.pi * freq * t) * np.exp(-t * 4.5)
        + 0.42 * bright * np.sin(2 * np.pi * freq * 2.001 * t + 0.15) * np.exp(-t * 7.0)
        + 0.16 * bright * np.sin(2 * np.pi * freq * 3.003 * t + 0.3) * np.exp(-t * 10.0)
    )
    atk = np.clip(t / 0.004, 0, 1)
    return fades(y * atk * vel, 0.002, min(0.08, dur * 0.3))


def sfx_fire_burst(dur: float = 0.85):
    """Compact flame whoosh when 100M cash burns on Doppel-Rot."""
    n = ns(dur)
    t = np.arange(n) / SR
    nz = colored(n, RNG, 1.0)
    y = bp(nz, 180, 1800) * np.clip(t / 0.04, 0, 1) * np.exp(-t * 3.4)
    sub = np.sin(2 * np.pi * (85 * np.exp(-t * 2.5)) * t) * np.exp(-t * 4.5) * 0.45
    return fades((y * 0.65 + sub) * 0.8, 0.008, 0.12)


def sfx_gold_shimmer(dur: float = 3.2):
    """Bright warm golden jackpot swell + shimmering harmonics."""
    n = ns(dur)
    t = np.arange(n) / SR
    freqs = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
    y_l = np.zeros(n)
    y_r = np.zeros(n)
    for i, f in enumerate(freqs):
        env = np.clip(t / (0.04 + i * 0.03), 0, 1) * np.exp(-t * (0.9 + i * 0.15))
        y_l += np.sin(2 * np.pi * f * t) * env / len(freqs)
        y_r += np.sin(2 * np.pi * f * 1.003 * t + 0.4 * i) * env / len(freqs)
    sparkle = bp(colored(n, RNG, 0.0), 3500, 9500) * np.exp(-t * 2.2) * 0.08
    return fades(np.vstack([y_l + sparkle, y_r + sparkle]) * 0.72, 0.015, 0.25)


def sfx_sub_heartbeat_bed(dur: float = 0.55):
    """Subtle -38dB tension heartbeat bed during 0.45s pre-twist drop (never -180dB!)."""
    n = ns(dur)
    t = np.arange(n) / SR
    # Double thump lub-dub at 0.08s and 0.28s + very quiet 44Hz room tone
    thump1 = np.sin(2 * np.pi * 52 * t) * np.exp(-((t - 0.10) ** 2) / (2 * 0.028 ** 2))
    thump2 = np.sin(2 * np.pi * 46 * t) * np.exp(-((t - 0.28) ** 2) / (2 * 0.032 ** 2)) * 0.75
    drone = np.sin(2 * np.pi * 44 * t) * 0.12
    return fades((thump1 + thump2 + drone) * 0.35, 0.015, 0.025)


def build_music():
    buf = np.zeros((2, N), dtype=np.float64)

    t_rules = B["rules_intro"]
    t_montage = B["greed_wins"]
    t_finale = B["finale_viktor"]
    t_smash = B["chair_smash"]
    t_proof = B["jonas_points"]
    t_alarm = B["ten_seconds"]
    t_drop0 = B["tension_drop_start"]
    t_drop1 = B["tension_drop_end"]
    t_gold = B["gold_explosion"]

    # Subtle obsidian-vault room hum throughout (quiet, ducked cleanly during tension drop)
    t_arr = np.arange(N) / SR
    hum = lp(colored(N, RNG, 2.0), 140) * 0.045 + np.sin(2 * np.pi * 55 * t_arr) * 0.018
    buf += np.vstack([hum, hum])

    # Act 1 (0 -> rules): Sleek high-stakes D-minor pulse (126 BPM = 0.476s)
    beat = 0.476
    t = 0.05
    step = 0
    bass_seq = [73.42, 73.42, 87.31, 65.41]  # D2, D2, F2, C2
    while t < t_montage:
        f = bass_seq[step % len(bass_seq)]
        add(buf, t, pulse_bass(f, 0.32, 0.36), -3.5)
        if step % 2 == 0:
            add(buf, t, synth_pluck(f * 4.0, 0.24, 0.18, 0.7), -5.0, pan=-0.22 if step % 4 == 0 else 0.22)
        t += beat
        step += 1
    add(buf, 0.0, pad_chord([146.83, 220.0, 261.63, 329.63], t_rules, 0.26, 0.9), -4.0)
    add(buf, t_rules, pad_chord([146.83, 174.61, 220.0, 293.66], t_montage - t_rules, 0.25, 0.75), -4.5)

    # Act 2b (Montage): Faster driving 16th-ish ostinato (0.36s step)
    t = t_montage
    step = 0
    m_seq = [73.42, 87.31, 98.00, 82.41]
    while t < t_finale:
        f = m_seq[step % len(m_seq)]
        add(buf, t, pulse_bass(f, 0.26, 0.42), -2.5)
        add(buf, t + 0.18, synth_pluck(f * 4.0, 0.16, 0.20, 0.8), -5.5, pan=0.28 if step % 2 else -0.28)
        t += 0.36
        step += 1

    # Act 3 (Finale Viktor vs Jonas -> Chair Smash): Tense dark billionaire chord + slow predatory pulse
    add(buf, t_finale, pad_chord([110.0, 146.83, 174.61, 220.0], t_smash - t_finale, 0.28, 0.65), -3.5)
    t = t_finale
    step = 0
    while t < t_smash - 0.15:
        add(buf, t, pulse_bass(55.0 if step % 2 == 0 else 65.41, 0.38, 0.38), -3.0)
        t += 0.56
        step += 1

    # Act 4 (After Smash -> Proof): Electrifying intellectual checkmate arpeggio (0.34s)
    add(buf, t_smash + 0.3, pad_chord([146.83, 220.0, 277.18, 329.63], t_alarm - t_smash - 0.3, 0.26, 0.95), -3.5)
    t = t_smash + 0.4
    arp = [293.66, 349.23, 440.0, 523.25, 440.0, 349.23]
    step = 0
    while t < t_alarm:
        if step % 2 == 0:
            add(buf, t, pulse_bass(73.42 if (step // 4) % 2 == 0 else 65.41, 0.28, 0.36), -3.2)
        add(buf, t, synth_pluck(arp[step % len(arp)], 0.22, 0.22, 0.85), -4.5, pan=-0.25 if step % 2 else 0.25)
        t += 0.34
        step += 1

    # Act 5a (10s Crimson Alarm -> Tension Drop): Urgent sub-pulse tightening toward 3..2..1
    add(buf, t_alarm, pad_chord([73.42, 110.0, 155.56, 220.0], t_drop0 - t_alarm, 0.32, 0.5), -2.5)
    t = t_alarm
    while t < t_drop0 - 0.1:
        dt = max(0.24, 0.44 - 0.03 * (t - t_alarm))
        add(buf, t, pulse_bass(55.0, 0.22, 0.46), -1.8)
        t += dt

    # Duck music cleanly during the 0.45s tension drop, keeping subtle -38dB heartbeat bed!
    d0 = max(0, ns(t_drop0))
    d1 = min(N, ns(t_drop1))
    buf[:, d0:d1] *= dbg(-22.0)
    add(buf, t_drop0 - 0.02, sfx_sub_heartbeat_bed(t_drop1 - t_drop0 + 0.06), -14.0)

    # Act 5b (Viktor breaks -> Gold Explosion -> Debate): Euphoric bright D-major / G-major triumph!
    add(buf, t_gold - 0.1, sfx_gold_shimmer(4.2), -2.0)
    add(buf, t_gold, pad_chord([146.83, 220.0, 293.66, 369.99, 440.0], DUR - t_gold, 0.34, 1.35), -2.2)
    t = t_gold + 0.15
    step = 0
    win_arp = [587.33, 739.99, 880.0, 1174.66]
    while t < DUR - 0.35:
        add(buf, t, synth_pluck(win_arp[step % len(win_arp)], 0.30, 0.24, 1.0), -4.0, pan=0.2 if step % 2 else -0.2)
        if step % 2 == 0:
            add(buf, t, pulse_bass(73.42, 0.35, 0.34), -3.5)
        t += 0.38
        step += 1

    return buf


def build_sfx():
    buf = np.zeros((2, N), dtype=np.float64)

    # === ACT 1 (0–9.4s): 0:00.30 money drop whoosh + heavy slam impact, golden shimmer, button clicks ===
    add(buf, 0.02, plinkfx_sfx("whoosh", variant=0, pitch=-2.0), -3.5)
    add(buf, 0.30, plinkfx_sfx("hit-heavy", pitch=+1.0), -1.0)
    add(buf, 0.34, plinkfx_sfx("ding-correct", pitch=+3.0), -4.5, pan=0.15)
    add(buf, B["two_strangers"], plinkfx_sfx("click-hard", variant=0), -4.5, pan=-0.2)
    add(buf, B["two_strangers"] + 0.85, plinkfx_sfx("tick", variant=0), -5.5, pan=0.2)
    add(buf, B["one_button"], plinkfx_sfx("button", variant=0), -3.5)
    add(buf, B["one_button"] + 1.1, plinkfx_sfx("tick", variant=1), -6.0)

    # === ACT 2a (9.4–22.0s): Rule cards snapping onto obsidian vault wall ===
    add(buf, B["rules_intro"], plinkfx_sfx("whoosh", variant=0), -5.0)
    add(buf, B["rule_green"] + 0.4, plinkfx_sfx("ding-correct", variant=0), -4.5, pan=-0.2)
    add(buf, B["rule_red_steal"] + 0.4, plinkfx_sfx("warning", variant=0, pitch=-1.0), -5.0, pan=0.2)
    add(buf, B["rule_double_red"] + 0.5, plinkfx_sfx("buzzer-wrong", variant=0), -4.0)
    add(buf, B["rule_double_red"] + 1.2, sfx_fire_burst(0.85), -3.5)
    add(buf, B["rule_no_share"] + 0.3, plinkfx_sfx("locked", variant=0), -4.0)

    # === ACT 2b (22.0–37.1s): 3-Pair Fail Montage ===
    add(buf, B["greed_wins"], plinkfx_sfx("whoosh", variant=1), -5.0)
    # Pair 1: crying -> double red fire
    add(buf, B["pair1_cry"] + 1.3, plinkfx_sfx("button", variant=1), -4.5, pan=-0.25)
    add(buf, B["pair1_cry"] + 1.5, plinkfx_sfx("button", variant=2), -4.5, pan=0.25)
    add(buf, B["pair1_cry"] + 1.75, sfx_fire_burst(0.85), -2.8)
    add(buf, B["pair1_cry"] + 1.80, plinkfx_sfx("buzzer-wrong", variant=1), -4.5)
    # Pair 2: handshake -> steal
    add(buf, B["pair2_shake"] + 1.1, plinkfx_sfx("click-hard", variant=1), -5.0)
    add(buf, B["pair2_shake"] + 1.8, plinkfx_sfx("horror-sting", pitch=+2.0), -4.5)
    add(buf, B["pair2_shake"] + 2.2, plinkfx_sfx("ding-correct", variant=1, pitch=-2.0), -4.5)
    # Pair 3: bully -> double red fire
    add(buf, B["pair3_bully"] + 0.5, plinkfx_sfx("thud", variant=0), -3.5, pan=-0.2)
    add(buf, B["pair3_bully"] + 1.6, sfx_fire_burst(0.80), -3.0)
    add(buf, B["pair3_bully"] + 1.65, plinkfx_sfx("buzzer-wrong", variant=2), -4.5)
    # 0% ticker
    add(buf, B["zero_percent"] + 0.4, plinkfx_sfx("error", variant=0), -4.0)
    add(buf, B["zero_percent"] + 1.1, plinkfx_sfx("locked", variant=1), -4.5)

    # === ACT 3 (37.1–58.5s): Finale Viktor vs Jonas & MASSIVE CHAIR SMASH ===
    add(buf, B["finale_viktor"], plinkfx_sfx("door-heavy", variant=0), -4.0)
    add(buf, B["finale_viktor"] + 1.1, plinkfx_sfx("radar-ping", variant=0, pitch=-2.0), -4.5, pan=-0.25)
    add(buf, B["finale_jonas"] + 0.9, plinkfx_sfx("radar-ping", variant=1, pitch=+3.0), -4.5, pan=0.25)
    add(buf, B["viktor_taunt"] + 0.3, plinkfx_sfx("click-hard", variant=2), -5.5, pan=-0.2)
    add(buf, B["one_minute"], plinkfx_sfx("warning", variant=1, pitch=+2.0), -4.5)
    # CHAIR SMASH!! Layered transient + metal-clang + glass-break + hit-heavy + electric sparks
    t_hit = B["chair_smash"] + 1.65
    add(buf, B["chair_smash"] + 0.4, plinkfx_sfx("whoosh", variant=2, pitch=-3.0), -3.5)
    add(buf, t_hit, plinkfx_sfx("hit-heavy", variant=0), -0.5)
    add(buf, t_hit + 0.02, plinkfx_sfx("glass-break", variant=0), -1.0)
    add(buf, t_hit + 0.04, plinkfx_sfx("metal-clang", variant=0), -1.5, pan=0.15)
    add(buf, t_hit + 0.14, plinkfx_sfx("static-burst", variant=0), -3.0, pan=-0.15)

    # === ACT 4 (58.5–79.5s): Sparks, RED lock-in, Viktor outburst, Asymmetric Proof ===
    add(buf, B["sparks_lock"], plinkfx_sfx("static-burst", variant=1), -4.5, pan=0.2)
    add(buf, B["sparks_lock"] + 1.8, plinkfx_sfx("button", variant=3, pitch=-2.0), -2.0)
    add(buf, B["sparks_lock"] + 2.0, plinkfx_sfx("locked", variant=2, pitch=-2.0), -2.0)
    add(buf, B["sparks_lock"] + 2.1, plinkfx_sfx("horror-sting", pitch=-1.0), -3.5)
    add(buf, B["viktor_yells"], plinkfx_sfx("thud", variant=1), -3.0, pan=-0.25)
    add(buf, B["jonas_points"], plinkfx_sfx("whoosh", variant=3), -5.5)
    add(buf, B["proof_jonas"] + 0.6, plinkfx_sfx("ding-correct", variant=2), -4.5, pan=0.25)
    add(buf, B["proof_viktor_red"] + 0.8, plinkfx_sfx("error", variant=1), -3.5, pan=-0.25)
    # TWIST 2a: Viktor's savage UNO-reverse ($0 on my name — wife's account!)
    add(buf, B["proof_viktor_green"] + 0.2, plinkfx_sfx("horror-sting", pitch=-2.0), -2.5)
    add(buf, B["proof_viktor_green"] + 2.6, plinkfx_sfx("buzzer-wrong", variant=0, pitch=-1.0), -3.5)
    add(buf, B["proof_viktor_green"] + 5.2, plinkfx_sfx("thud", variant=1, pitch=-2.0), -3.5)

    # === ACT 5: 10s Crimson Alarm + TWIST 2b LIVE FINANZAMT CHECKMATE, Heartbeat, 0.45s Drop, GREEN Slam ===
    add(buf, B["ten_seconds"], plinkfx_sfx("alarm", variant=0), -4.0)
    add(buf, B["ten_seconds"] + 2.2, plinkfx_sfx("radar-ping", variant=0, pitch=+3.0), -2.5)
    add(buf, B["ten_seconds"] + 3.8, plinkfx_sfx("hit-heavy", variant=0, pitch=-1.0), -2.0)
    add(buf, B["ten_seconds"] + 4.0, plinkfx_sfx("ding-correct", variant=3, pitch=+4.0), -2.5)
    add(buf, B["hand_trembles"], plinkfx_sfx("heartbeat", variant=0), -3.0)
    add(buf, B["hand_trembles"] + 1.1, plinkfx_sfx("countdown", variant=1), -4.0)
    add(buf, B["hand_trembles"] + 1.8, plinkfx_sfx("countdown", variant=2), -3.8)
    add(buf, B["hand_trembles"] + 2.4, plinkfx_sfx("countdown", variant=3), -3.5)

    # Viktor breaks -> slams GREEN!
    add(buf, B["viktor_breaks"] + 1.1, plinkfx_sfx("button", variant=0, pitch=+2.0), -1.5)
    add(buf, B["viktor_breaks"] + 1.2, plinkfx_sfx("ding-correct", variant=0, pitch=+4.0), -2.0)

    # Gold Explosion!
    add(buf, B["gold_explosion"], plinkfx_sfx("hit-heavy", variant=1, pitch=+1.0), -1.0)
    add(buf, B["gold_explosion"] + 0.15, plinkfx_sfx("whoosh", variant=0, pitch=+3.0), -3.0)
    add(buf, B["gold_explosion"] + 0.7, plinkfx_sfx("ding-correct", variant=1, pitch=+5.0), -4.0)

    # Final debate punctuation
    add(buf, B["final_debate"], plinkfx_sfx("tick", variant=2, pitch=-2.0), -5.0)
    add(buf, DUR - 0.35, plinkfx_sfx("tick", variant=3, pitch=-4.0), -5.5)

    return buf


def build_duck_envelope(words):
    rate = 100
    m = int(np.ceil(DUR * rate)) + 1
    spans = []
    for w in words:
        s, e = float(w["s"]), float(w["e"])
        if spans and s - spans[-1][1] < 0.20:
            spans[-1][1] = e
        else:
            spans.append([s, e])
    mask = np.zeros(m, dtype=np.float32)
    for s, e in spans:
        mask[max(0, int((s - 0.05) * rate)) : min(m, int((e + 0.07) * rate))] = 1.0
    smooth_low = ndimage.gaussian_filter1d(mask, sigma=0.06 * rate)
    smooth = np.interp(np.linspace(0, DUR, N), np.linspace(0, DUR, m), smooth_low)
    return dbg(-4.5 * smooth)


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
    voice *= dbg(-15.4 - integrated(voice))

    with open(os.path.join(EP_DIR, "voice", "words.json"), encoding="utf-8") as f:
        words = json.load(f)

    duck = build_duck_envelope(words)
    music = build_music() * dbg(-8.5) * duck
    sfx = build_sfx() * dbg(-4.2) * (0.74 + 0.26 * duck)

    mix = voice + music + sfx
    # +1.5 dB opening hook presence (0-3.2s) for viral stop-scroll energy (>=1.1x benchmark)
    t_arr = np.arange(N) / SR
    hook_lift = dbg(1.5 * np.clip((3.4 - t_arr) / 0.7, 0.0, 1.0))
    mix *= hook_lift[None, :]

    mix *= dbg(-14.7 - integrated(mix))
    mix = soft_limit(mix, -1.85)

    out_mix = os.path.join(HERE, "mix.wav")
    write_wav(out_mix, mix)

    pub_mix = os.path.join(ROOT, "public", "episodes", "ep10-teilen-oder-stehlen", "mix.wav")
    os.makedirs(os.path.dirname(pub_mix), exist_ok=True)
    shutil.copy2(out_mix, pub_mix)

    # Verify tension drop bed level (should be ~ -32 to -45 dB, NEVER -180 dB!)
    d0 = ns(B["tension_drop_start"] + 0.04)
    d1 = ns(B["tension_drop_end"] - 0.02)
    drop_rms = float(np.sqrt(np.mean(mix[:, d0:d1] ** 2)))
    drop_db = 20.0 * np.log10(max(drop_rms, 1e-9))

    print(
        f"Wrote {out_mix} ({DUR:.2f}s) | LUFS: {integrated(mix):.2f} | "
        f"LRA: {lra(mix):.2f} LU | True Peak: {true_peak(mix):.2f} dBTP | "
        f"TensionDrop RMS: {drop_db:.1f} dB"
    )


if __name__ == "__main__":
    main()
