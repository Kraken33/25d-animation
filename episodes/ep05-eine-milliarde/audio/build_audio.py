#!/usr/bin/env python3
"""
Synthesizes 100% original (zero Content-ID) high-stakes game-theory thriller score +
bespoke arena vault, blast-door slam, tablet clicks, error buzz, confiscation stamp,
flamethrower ignition, mid-re-hook impact, tablet glass smash, squeaky marker-on-glass,
and ascending vote-counter SFX for ep05-eine-milliarde.
Ducks smoothly under voice.wav and masters to -15.0 LUFS / <= -1.2 dBTP.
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

from dsp import SR, dbg, fades, integrated, ns, read_wav, st, true_peak, write_wav

with open(os.path.join(EP_DIR, "voice", "timeline.json"), encoding="utf-8") as _f:
    B = json.load(_f)

DUR = float(B["total_dur"])
N = ns(DUR)
RNG = np.random.default_rng(4799)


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


def lp(x, fc, order=4):
    sos = signal.butter(order, min(fc / (SR * 0.5), 0.99), btype="low", output="sos")
    return signal.sosfilt(sos, x)


def bp(x, f1, f2, order=3):
    sos = signal.butter(order, [max(f1 / (SR * 0.5), 1e-4), min(f2 / (SR * 0.5), 0.99)], btype="band", output="sos")
    return signal.sosfilt(sos, x)


# ================================================================ Bespoke SFX
def sfx_sub_boom(dur: float = 1.4, f0: float = 95.0, f1: float = 34.0):
    n = ns(dur)
    t = np.arange(n) / SR
    freq = f1 + (f0 - f1) * np.exp(-t * 5.0)
    sub = np.sin(2 * np.pi * np.cumsum(freq) / SR) * env_ad(n, 0.008, dur * 0.42) * 0.95
    punch = bp(RNG.standard_normal(n), 180, 1400) * np.exp(-t * 24) * 0.42
    return fades(sub + punch, 0.003, 0.25)


def sfx_whoosh(dur: float = 0.55, lo: float = 250, hi: float = 2400):
    n = ns(dur)
    t = np.arange(n) / SR
    peak = np.exp(-((t - dur * 0.48) / (dur * 0.20)) ** 2)
    noise = bp(RNG.standard_normal(n), lo, hi) * peak * 0.72
    return fades(noise, 0.04, 0.08)


def sfx_door_slam():
    n = ns(0.85)
    t = np.arange(n) / SR
    thud = np.sin(2 * np.pi * (110 * np.exp(-t * 14) + 32) * t) * np.exp(-t * 9) * 0.95
    clang = (np.sin(2 * np.pi * 290 * t) + 0.5 * np.sin(2 * np.pi * 540 * t)) * np.exp(-t * 18) * 0.42
    grit = bp(RNG.standard_normal(n), 450, 3200) * np.exp(-t * 28) * 0.55
    return fades(thud + clang + grit, 0.002, 0.14)


def sfx_ui_click(freq: float = 1650.0):
    n = ns(0.14)
    t = np.arange(n) / SR
    tone = (np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 1.5 * t)) * env_ad(n, 0.002, 0.032) * 0.65
    click = bp(RNG.standard_normal(n), 2200, 6500) * np.exp(-t * 120) * 0.35
    return fades(tone + click, 0.001, 0.02)


def sfx_error_buzz():
    n = ns(0.42)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for t0 in (0.0, 0.17):
        i = ns(t0)
        m = min(ns(0.14), n - i)
        tt = np.arange(m) / SR
        sq = np.tanh(2.5 * np.sin(2 * np.pi * 195 * tt)) + 0.4 * np.sin(2 * np.pi * 278 * tt)
        x[i : i + m] += lp(sq, 1800) * env_ad(m, 0.004, 0.07) * 0.55
    return fades(x, 0.002, 0.04)


def sfx_stamp_slam():
    n = ns(0.50)
    t = np.arange(n) / SR
    thump = np.sin(2 * np.pi * (140 * np.exp(-t * 22) + 42) * t) * np.exp(-t * 16) * 0.90
    slap = bp(RNG.standard_normal(n), 900, 4200) * np.exp(-t * 48) * 0.65
    return fades(thump + slap, 0.002, 0.08)


def sfx_flamethrower(dur: float = 1.65):
    n = ns(dur)
    t = np.arange(n) / SR
    # Mechanical servo click -> pilot spark -> roaring gas ignition
    roar_env = np.clip((t - 0.12) / 0.18, 0, 1) * np.exp(-np.maximum(0, t - 0.55) / 0.65)
    roar = (
        lp(RNG.standard_normal(n), 420) * 0.72
        + bp(RNG.standard_normal(n), 500, 2600) * 0.45
    ) * roar_env
    spark = bp(RNG.standard_normal(n), 2800, 7200) * np.exp(-np.abs(t - 0.12) * 80) * 0.55
    return fades(roar + spark, 0.005, 0.25)


def sfx_clock_chime():
    n = ns(1.3)
    t = np.arange(n) / SR
    bell = (
        np.sin(2 * np.pi * 523.25 * t) * np.exp(-t * 2.8) * 0.55
        + np.sin(2 * np.pi * 1046.5 * t) * np.exp(-t * 4.5) * 0.30
        + np.sin(2 * np.pi * 1568.0 * t) * np.exp(-t * 7.0) * 0.18
    )
    return fades(bell, 0.003, 0.25)


def sfx_epiphany_sting():
    n = ns(1.1)
    t = np.arange(n) / SR
    # Crisp glassy harmonic chord (D5 + A5 + F#6 shimmer)
    chord = (
        np.sin(2 * np.pi * 587.33 * t) * 0.45
        + np.sin(2 * np.pi * 880.0 * t) * 0.35
        + np.sin(2 * np.pi * 1479.98 * t) * 0.22
    ) * env_ad(n, 0.006, 0.35)
    sub = np.sin(2 * np.pi * 73.42 * t) * env_ad(n, 0.008, 0.28) * 0.45
    return fades(chord + sub, 0.003, 0.20)


def sfx_alarm_pulse(n_beeps: int = 2, freq: float = 880.0):
    n = ns(0.38 * n_beeps + 0.15)
    x = np.zeros(n)
    for k in range(n_beeps):
        i = ns(k * 0.36)
        m = min(ns(0.22), n - i)
        tt = np.arange(m) / SR
        tone = (np.sin(2 * np.pi * freq * tt) + 0.28 * np.sin(2 * np.pi * freq * 1.5 * tt)) * env_ad(m, 0.005, 0.09)
        x[i : i + m] += tone * 0.58
    return fades(x, 0.002, 0.05)


def sfx_tablet_smash():
    """Massive glass + aluminum tablet impact onto concrete floor + tiny electrical spark crackle."""
    n = ns(1.45)
    t = np.arange(n) / SR
    # Heavy floor thud
    thud = np.sin(2 * np.pi * (160 * np.exp(-t * 28) + 38) * t) * np.exp(-t * 14) * 0.95
    # Crisp shattering glass burst
    shatter = bp(RNG.standard_normal(n), 2200, 9200) * np.exp(-t * 18) * 0.85
    # High-pitched glass shards tinkling 0.08..0.65s
    shards = np.zeros(n)
    for k in range(18):
        ts = 0.04 + float(RNG.uniform(0.0, 0.55))
        f = float(RNG.uniform(2800, 6800))
        i = ns(ts)
        m = min(ns(0.07), n - i)
        if m > 0:
            tt = np.arange(m) / SR
            shards[i : i + m] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 65) * float(RNG.uniform(0.08, 0.22))
    # Tiny electric crackle on cracked screen
    spark = bp(RNG.standard_normal(n), 3200, 8500) * np.exp(-np.abs(t - 0.32) * 55) * 0.42
    return fades(thud + shatter + shards + spark, 0.001, 0.22)


def sfx_marker_write(dur: float = 1.6):
    """Realistic felt-tip marker squeaking/scribbling across glass."""
    n = ns(dur)
    t = np.arange(n) / SR
    # 5 quick rhythmic strokes
    strokes = np.zeros(n)
    for k in range(6):
        t0 = 0.08 + k * (dur - 0.25) / 6.0
        sd = 0.14
        i = ns(t0)
        m = min(ns(sd), n - i)
        if m <= 0:
            break
        tt = np.arange(m) / SR
        env = np.sin(np.pi * tt / sd) ** 1.4
        f_sq = 1950 + 480 * np.sin(2 * np.pi * 9.0 * tt + k)
        squeak = np.sin(2 * np.pi * np.cumsum(f_sq) / SR) * 0.28 + bp(RNG.standard_normal(m), 1600, 4800) * 0.45
        strokes[i : i + m] += squeak * env
    return fades(strokes, 0.02, 0.12)


def sfx_vote_chime(freq: float, dur: float = 0.36):
    n = ns(dur)
    t = np.arange(n) / SR
    tone = (
        np.sin(2 * np.pi * freq * t) * 0.65
        + np.sin(2 * np.pi * freq * 2.0 * t) * 0.24
    ) * env_ad(n, 0.004, dur * 0.42)
    return fades(tone, 0.002, 0.06)


def sfx_victory_chord():
    n = ns(2.2)
    t = np.arange(n) / SR
    freqs = [293.66, 369.99, 440.0, 587.33, 880.0]  # D major shimmering triumph
    sig = sum(np.sin(2 * np.pi * f * t) for f in freqs) / len(freqs)
    sig *= env_ad(n, 0.015, 0.85)
    sub = np.sin(2 * np.pi * 73.42 * t) * env_ad(n, 0.01, 0.75) * 0.55
    return fades(sig * 0.75 + sub, 0.005, 0.45)


def sfx_mystery_bell():
    n = ns(2.0)
    t = np.arange(n) / SR
    # Haunting suspended Dsus2 / add9 glass bell
    sig = (
        np.sin(2 * np.pi * 587.33 * t) * 0.45
        + np.sin(2 * np.pi * 659.25 * t) * 0.35
        + np.sin(2 * np.pi * 1174.66 * t) * 0.20
    ) * env_ad(n, 0.01, 0.78)
    return fades(sig, 0.004, 0.40)


# ================================================================ Original Score
def build_music():
    L = np.zeros(N)
    R = np.zeros(N)

    def add_pad(t0, dur, freqs, amp=0.16, fc=1000, fi=0.35, fo=0.45):
        i0 = max(0, ns(t0))
        m = min(ns(dur), N - i0)
        if m <= 0:
            return
        tt = np.arange(m) / SR
        env = fades(np.ones(m), min(fi, dur * 0.3), min(fo, dur * 0.35))
        ls = np.zeros(m)
        rs = np.zeros(m)
        for idx, f in enumerate(freqs):
            det = 1.0 + 0.0024 * (1 if idx % 2 == 0 else -1)
            ls += np.sin(2 * np.pi * f * tt) * 0.65 + 0.22 * np.sin(4 * np.pi * f * tt)
            rs += np.sin(2 * np.pi * f * det * tt + 0.35) * 0.65 + 0.22 * np.sin(4 * np.pi * f * det * tt)
        L[i0 : i0 + m] += lp(ls / len(freqs), fc) * env * amp
        R[i0 : i0 + m] += lp(rs / len(freqs), fc) * env * amp

    def add_pulse(t0, t1, step=0.36, pattern=(73.42, 73.42, 87.31, 65.41), amp=0.22, bright=False):
        tc = t0
        k = 0
        while tc < t1:
            i0 = ns(tc)
            m = min(ns(step * 0.92), N - i0)
            if m <= 0:
                break
            tt = np.arange(m) / SR
            f = pattern[k % len(pattern)]
            hit = (
                np.sin(2 * np.pi * f * tt) * 0.76
                + np.sin(4 * np.pi * f * tt) * (0.28 if bright else 0.18)
            ) * env_ad(m, 0.006, step * 0.46)
            if bright and k % 2 == 1:
                tick = bp(RNG.standard_normal(m), 3400, 7800) * np.exp(-tt * 75) * 0.12
                hit += tick
            pan = 0.12 if k % 2 == 0 else -0.12
            L[i0 : i0 + m] += hit * amp * (1.0 - pan)
            R[i0 : i0 + m] += hit * amp * (1.0 + pan)
            tc += step
            k += 1

    # Act 1 (0 -> war_greed): High-stakes D minor game-show pulse right from frame 0!
    add_pad(0.0, B["war_greed"] + 0.5, [73.42, 110.0, 146.83, 174.61], amp=0.17, fc=1150, fi=0.12)
    add_pulse(0.06, B["war_greed"], step=0.35, pattern=(73.42, 73.42, 87.31, 82.41), amp=0.22, bright=True)

    # Act 2 (war_greed -> hero_intro): Faster chaotic greed pulse -> dark impasse drop at hours_18
    add_pad(B["war_greed"], B["hours_18"] - B["war_greed"] + 0.4, [73.42, 116.54, 146.83, 220.0], amp=0.18, fc=1250)
    add_pulse(B["war_greed"], B["hours_18"], step=0.30, pattern=(73.42, 87.31, 73.42, 69.30), amp=0.23, bright=True)
    add_pad(B["hours_18"], B["hero_intro"] - B["hours_18"] + 0.2, [65.41, 98.0, 130.81, 155.56], amp=0.19, fc=780, fo=0.15)

    # Act 3 (hero_intro -> no_chance): MID RE-HOOK! Crisp intriguing A-minor/D-dorian shift -> racing smash buildup!
    add_pad(B["hero_intro"], B["tablet_smash"] - B["hero_intro"] + 0.2, [110.0, 164.81, 220.0, 261.63], amp=0.20, fc=1400, fi=0.15)
    add_pulse(B["hero_intro"], B["tablet_smash"], step=0.27, pattern=(110.0, 110.0, 130.81, 123.47), amp=0.24, bright=True)
    # Brief tension hold right after smash until no_chance
    add_pad(B["tablet_smash"] + 0.3, B["no_chance"] - B["tablet_smash"] - 0.1, [73.42, 138.59, 220.0], amp=0.17, fc=900)

    # Act 4 (no_chance -> crowd_fury): Clever mastermind Sherlock-style steady pulse!
    add_pad(B["no_chance"], B["crowd_fury"] - B["no_chance"] + 0.3, [73.42, 110.0, 164.81, 220.0], amp=0.18, fc=1300)
    add_pulse(B["no_chance"], B["crowd_fury"], step=0.34, pattern=(73.42, 110.0, 98.0, 82.41), amp=0.20, bright=True)

    # Act 5 (crowd_fury -> marker_write): BLOODY RED FURY! Heavy low aggressive pulse!
    add_pad(B["crowd_fury"], B["marker_write"] - B["crowd_fury"] + 0.3, [55.0, 82.41, 116.54, 164.81], amp=0.24, fc=1150, fi=0.10)
    add_pulse(B["crowd_fury"], B["marker_write"], step=0.24, pattern=(55.0, 55.0, 61.74, 55.0), amp=0.27, bright=True)

    # Act 5b & 6 (marker_write -> won_billion): Eerie pause -> explosive triumphant build!
    add_pad(B["marker_write"], B["rush_vote"] - B["marker_write"] + 0.2, [73.42, 146.83, 220.0, 329.63], amp=0.15, fc=1450)
    add_pad(B["rush_vote"], B["won_billion"] - B["rush_vote"] + 1.2, [73.42, 146.83, 185.0, 220.0, 293.66], amp=0.22, fc=1700, fi=0.15)
    add_pulse(B["rush_vote"], B["count_99"], step=0.22, pattern=(146.83, 185.0, 220.0, 293.66), amp=0.24, bright=True)

    # Final Open-Loop Mystery Tail (final_mystery -> end)
    add_pad(B["final_mystery"] - 0.15, DUR - B["final_mystery"] + 0.1, [73.42, 146.83, 164.81, 220.0], amp=0.18, fc=1100, fi=0.25, fo=0.55)

    return np.vstack([L, R])


def build_sfx():
    buf = np.zeros((2, N))

    # === ACT 1 ===
    add(buf, 0.22, sfx_sub_boom(1.3, 105, 36), -4.5)                          # $1,000,000,000 reveal
    add(buf, B["hook_only_if"] + 2.0, sfx_whoosh(0.55), -7.5, pan=-0.2)       # fast pan over crowd
    add(buf, B["hook_only_if"] + 3.6, sfx_whoosh(0.50), -7.5, pan=0.2)
    add(buf, B["locked_24h"] + 0.15, sfx_door_slam(), -4.8)                   # heavy hall doors SLAM!
    add(buf, B["locked_24h"] + 1.05, sfx_ui_click(1420), -8.5)                # 24:00:00 timer lock
    add(buf, B["secret_vote"] + 0.85, sfx_ui_click(1880), -7.5)               # tablet tap
    add(buf, B["no_self_vote"] + 0.35, sfx_error_buzz(), -6.0)                # red self-vote error!
    add(buf, B["need_99"] + 0.25, sfx_sub_boom(0.8, 85, 42), -7.5)            # 99/99 gold UI
    add(buf, B["no_sharing"] + 0.25, sfx_stamp_slam(), -5.5)                  # NO SHARING rule
    add(buf, B["no_sharing"] + 2.55, sfx_stamp_slam(), -4.8)                  # CONFISCATION stamp!
    add(buf, B["flamethrower"] + 0.45, sfx_flamethrower(1.7), -5.2)           # flamethrower ignition!

    # === ACT 2 ===
    add(buf, B["fighter_threat"] + 0.25, sfx_sub_boom(0.85, 92, 38), -6.5)    # fighter slam
    add(buf, B["fighter_threat"] + 2.15, sfx_error_buzz(), -7.5)              # 0 votes!
    add(buf, B["woman_cries"] + 1.95, sfx_whoosh(0.45, 300, 1800), -8.0)      # crowd turns away
    add(buf, B["businessman_offer"] + 0.65, sfx_ui_click(1550), -7.5)         # $10M offer card
    add(buf, B["businessman_offer"] + 4.35, sfx_stamp_slam(), -5.5)           # crossed out!
    add(buf, B["hours_18"] + 0.10, sfx_clock_chime(), -5.5)                   # 18 hours elapsed
    add(buf, B["let_it_burn"] + 0.20, sfx_sub_boom(0.9, 80, 35), -6.5)        # impasse hit

    # === ACT 3: NUCLEAR MID RE-HOOK (46–59 s) ===
    add(buf, B["hero_intro"] + 0.05, sfx_sub_boom(1.5, 118, 34), -3.2)        # BIGGEST IMPACT: Lukas #47!
    add(buf, B["loophole"] + 0.18, sfx_epiphany_sting(), -4.5)                # yellow loophole flash!
    add(buf, B["timer_10min"] + 0.08, sfx_alarm_pulse(2, 920.0), -5.5)        # red 10:00 timer alarm!
    add(buf, B["walk_to_cube"] + 1.35, sfx_whoosh(0.45, 400, 3200), -6.5)     # raises tablet
    add(buf, B["tablet_smash"] + 0.22, sfx_tablet_smash(), -2.8)              # MASSIVE TABLET SMASH!!
    add(buf, B["crowd_idiot"] + 0.08, sfx_sub_boom(0.75, 85, 38), -7.0)       # crowd shock

    # === ACT 4: MATH REVEAL ===
    add(buf, B["no_chance"] + 0.08, sfx_epiphany_sting(), -5.8)               # -1 vote reveal
    add(buf, B["math_99"] + 0.15, sfx_ui_click(1320), -7.5)                   # 99 foreign votes
    add(buf, B["math_no_tablet"] + 0.25, sfx_sub_boom(0.85, 78, 36), -7.2)    # broken tablet pulse
    add(buf, B["math_98_vs_99"] + 0.35, sfx_stamp_slam(), -5.8, pan=-0.35)    # 98/99 RED X
    add(buf, B["math_98_vs_99"] + 3.45, sfx_vote_chime(1174.66, 0.45), -5.5, pan=0.35)  # 99/99 GREEN CHECK!

    # === ACT 5: CROWD FURY & MYSTERY LINE ===
    add(buf, B["crowd_fury"] + 0.04, sfx_sub_boom(1.2, 110, 32), -4.2)        # bloody red fury slam!
    add(buf, B["timer_3min"] + 0.08, sfx_alarm_pulse(2, 1040.0), -5.5)        # 03:00 alarm
    add(buf, B["timer_3min"] + 0.85, sfx_flamethrower(1.0), -7.0)             # flamethrower primed
    add(buf, B["marker_write"] + 0.20, sfx_ui_click(2100), -7.0)              # marker cap pop
    add(buf, B["marker_write"] + 0.95, sfx_marker_write(1.75), -4.8)          # squeaky marker on glass!
    add(buf, B["faces_change"] + 1.10, sfx_epiphany_sting(), -6.2)            # faces flip!

    # === ACT 6: PAYOFF CASCADE & OPEN ENDING ===
    for k in range(5):
        add(buf, B["rush_vote"] + 0.35 + k * 0.24, sfx_ui_click(1450 + k * 140), -7.8, pan=(-0.3 + k * 0.15))
    add(buf, B["count_50"] + 0.45, sfx_vote_chime(587.33, 0.38), -5.8)        # 50
    add(buf, B["count_80"] + 0.10, sfx_vote_chime(739.99, 0.38), -5.4)        # 80
    add(buf, B["count_98"] + 0.15, sfx_vote_chime(880.00, 0.42), -5.0)        # 98
    add(buf, B["count_99"] + 0.08, sfx_victory_chord(), -4.2)                 # 99/99 VICTORY!
    add(buf, B["final_mystery"] + 0.10, sfx_mystery_bell(), -5.2)             # What did he write?

    return buf


def build_duck_envelope(words):
    rate = 200
    m = int(DUR * rate) + 1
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
    return dbg(-4.2 * smooth)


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
    voice *= dbg(-16.0 - integrated(voice))

    with open(os.path.join(EP_DIR, "voice", "words.json"), encoding="utf-8") as f:
        words = json.load(f)

    duck = build_duck_envelope(words)
    music = build_music() * dbg(-10.2) * duck
    sfx = build_sfx() * dbg(-5.5) * (0.70 + 0.30 * duck)

    mix = voice + music + sfx
    mix *= dbg(-15.0 - integrated(mix))
    mix = soft_limit(mix, -1.5)

    out_mix = os.path.join(HERE, "mix.wav")
    write_wav(out_mix, mix)

    pub_mix = os.path.join(ROOT, "public", "episodes", "ep05-eine-milliarde", "mix.wav")
    os.makedirs(os.path.dirname(pub_mix), exist_ok=True)
    shutil.copy2(out_mix, pub_mix)

    print(f"Wrote {out_mix} ({DUR:.2f}s) | LUFS: {integrated(mix):.2f} | True Peak: {true_peak(mix):.2f} dBTP")


if __name__ == "__main__":
    main()
