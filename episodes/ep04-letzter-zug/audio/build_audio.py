#!/usr/bin/env python3
"""
Synthesizes 100% original (zero Content-ID) nocturnal subway-thriller score + bespoke train,
brake screech, glass shatter, sparks, door hiss, and news-glitch SFX for ep04-letzter-zug.
Ducks smoothly under voice.wav using words.json and masters to -15.0 LUFS / <= -1.2 dBTP.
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
RNG = np.random.default_rng(2314)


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


# ================================================================ Subway SFX
def sfx_train_bed(dur: float):
    """Continuous speeding subway cabin rumble + rhythmic rail-joint clacks (accelerating!)."""
    n = ns(dur)
    t = np.arange(n) / SR
    # Deep low tunnel rumble
    rumble_l = lp(RNG.standard_normal(n), 135) * 0.34
    rumble_r = lp(RNG.standard_normal(n), 140) * 0.34
    # Tunnel air rush
    rush = bp(RNG.standard_normal(n), 280, 1100) * (0.10 + 0.04 * np.sin(2 * np.pi * 1.9 * t))
    # Rhythmic rail clack-clack every ~0.55s -> speeds up slightly
    clack = np.zeros(n)
    tc = 0.18
    while tc < dur - 0.3:
        period = max(0.32, 0.56 - 0.18 * (tc / max(dur, 1.0)))
        for off, g in [(0.0, 1.0), (0.11, 0.72)]:
            i = ns(tc + off)
            m = min(ns(0.06), n - i)
            if m <= 0:
                break
            tt = np.arange(m) / SR
            hit = (
                np.sin(2 * np.pi * (110 * np.exp(-tt * 35) + 45) * tt) * np.exp(-tt * 40) * 0.55
                + bp(RNG.standard_normal(m), 900, 3200) * np.exp(-tt * 55) * 0.35
            )
            clack[i : i + m] += hit * g * 0.42
        tc += period
    env = fades(np.ones(n), 0.12, 0.45)
    return np.vstack([(rumble_l + rush + clack) * env, (rumble_r + rush * 0.92 + clack) * env])


def sfx_station_whoosh(dur: float = 1.6):
    """High-speed Doppler whoosh passing a station platform."""
    n = ns(dur)
    t = np.arange(n) / SR
    peak = np.exp(-((t - dur * 0.45) / (dur * 0.18)) ** 2)
    noise = bp(RNG.standard_normal(n), 260, 2600) * peak * 0.75
    tone_f = 340 - 150 * (t / dur)
    tone = np.sin(2 * np.pi * np.cumsum(tone_f) / SR) * peak * 0.25
    return fades(noise + tone, 0.08, 0.25)


def sfx_metal_lock():
    """Heavy pneumatic subway door lock bolt."""
    n = ns(0.35)
    t = np.arange(n) / SR
    thud = np.sin(2 * np.pi * (95 * np.exp(-t * 16) + 38) * t) * np.exp(-t * 18) * 0.85
    clack = bp(RNG.standard_normal(n), 1200, 4800) * np.exp(-t * 42) * 0.65
    return fades(thud + clack, 0.002, 0.06)


def sfx_lever_jam():
    """Two strained metallic clunks of a jammed emergency brake lever."""
    n = ns(0.65)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for t0, p in [(0.04, 1.0), (0.30, 1.08)]:
        i = ns(t0)
        m = min(ns(0.22), n - i)
        tt = np.arange(m) / SR
        clang = (np.sin(2 * np.pi * 410 * p * tt) + 0.6 * np.sin(2 * np.pi * 780 * p * tt)) * np.exp(-tt * 22) * 0.55
        grit = bp(RNG.standard_normal(m), 1100, 4200) * np.exp(-tt * 35) * 0.5
        x[i : i + m] += clang + grit
    return fades(x, 0.002, 0.08)


def sfx_sub_shock(dur: float = 2.4):
    """Deep cinematic psychological shock drop (no reflection!)."""
    n = ns(dur)
    t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * (76 * np.exp(-t * 1.4) + 30) * t) * env_ad(n, 0.02, 1.0) * 0.95
    glass = (np.sin(2 * np.pi * 1046.5 * t) + 0.5 * np.sin(2 * np.pi * 1108.7 * t)) * np.exp(-t * 2.5) * 0.16
    return fades(sub + glass, 0.005, 0.5)


def sfx_phone_ping():
    """Crisp breaking-news phone notification chime."""
    n = ns(0.45)
    t = np.arange(n) / SR
    p1 = np.sin(2 * np.pi * 1318.5 * t) * env_ad(n, 0.004, 0.10) * 0.55
    t2 = np.maximum(0, t - 0.11)
    p2 = np.sin(2 * np.pi * 1760.0 * t2) * np.exp(-t2 * 12) * (t > 0.11) * 0.55
    return fades(p1 + p2, 0.002, 0.06)


def sfx_glass_shatter():
    """Sharp safety-glass box smash + tinkling shards."""
    n = ns(0.95)
    t = np.arange(n) / SR
    impact = bp(RNG.standard_normal(n), 600, 7500) * env_ad(n, 0.002, 0.09) * 0.95
    shards = np.zeros(n)
    for k in range(14):
        i = ns(0.03 + k * 0.045 + RNG.uniform(0, 0.02))
        m = min(ns(0.14), n - i)
        if m <= 0:
            continue
        tt = np.arange(m) / SR
        f = RNG.uniform(2800, 6800)
        shards[i : i + m] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 34) * RNG.uniform(0.12, 0.28)
    return fades(np.tanh((impact + shards) * 1.2), 0.001, 0.15)


def sfx_brake_screech(dur: float = 5.2):
    """Intense steel-on-steel emergency braking screech + electric sparks."""
    n = ns(dur)
    t = np.arange(n) / SR
    # Pitch glides slowly down as train decelerates
    f1 = 2380 - 620 * (t / dur) + 45 * np.sin(2 * np.pi * 7.5 * t)
    f2 = 3190 - 780 * (t / dur) - 35 * np.sin(2 * np.pi * 5.2 * t)
    screech = (
        np.sin(2 * np.pi * np.cumsum(f1) / SR) * 0.22
        + np.sin(2 * np.pi * np.cumsum(f2) / SR) * 0.14
    )
    grind = bp(RNG.standard_normal(n), 900, 4800) * 0.32
    sparks = bp(RNG.standard_normal(n), 4200, 9500) * (np.sin(2 * np.pi * 23 * t) > 0.72) * 0.35
    # Heavy deceleration rumble
    rumble = lp(RNG.standard_normal(n), 180) * 0.45
    env = fades(np.ones(n), 0.15, 0.35)
    return (screech + grind + sparks + rumble) * env


def sfx_beep(freq: float = 1100.0, dur: float = 0.16):
    n = ns(dur)
    t = np.arange(n) / SR
    x = (np.sin(2 * np.pi * freq * t) + 0.2 * np.sin(4 * np.pi * freq * t)) * env_ad(n, 0.004, dur * 0.45)
    return fades(x, 0.002, 0.03)


def sfx_door_hiss(dur: float = 1.15):
    """Pneumatic subway door release hiss + slide."""
    n = ns(dur)
    t = np.arange(n) / SR
    hiss = bp(RNG.standard_normal(n), 1800, 7500) * env_ad(n, 0.02, 0.28) * 0.7
    slide = bp(RNG.standard_normal(n), 350, 1400) * np.exp(-((t - 0.55) / 0.30) ** 2) * 0.38
    return fades(hiss + slide, 0.005, 0.18)


def sfx_door_slam():
    """Final subway doors slamming shut in your face."""
    n = ns(0.95)
    t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * (88 * np.exp(-t * 10) + 34) * t) * np.exp(-t * 7.5) * 0.95
    clang = (np.sin(2 * np.pi * 340 * t) + 0.5 * np.sin(2 * np.pi * 590 * t)) * np.exp(-t * 16) * 0.35
    hiss = bp(RNG.standard_normal(n), 1600, 5200) * env_ad(n, 0.005, 0.12) * 0.45
    return fades(np.tanh((sub + clang + hiss) * 1.25), 0.002, 0.2)


def sfx_monitor_glitch():
    """Digital news screen glitch rewriting 7 -> 6 / 1."""
    n = ns(0.55)
    t = np.arange(n) / SR
    burst = bp(RNG.standard_normal(n), 1500, 7200) * (np.sin(2 * np.pi * 34 * t) > 0.3) * 0.55
    tone = signal.square(2 * np.pi * 440 * t) * 0.12 * (t < 0.22)
    return fades(burst + tone, 0.002, 0.08)


# ================================================================ Original Thriller Score
def build_music():
    L = np.zeros(N)
    R = np.zeros(N)

    def add_pad(t0, dur, freqs, amp=0.16, fc=950.0, fi=0.6, fo=0.8):
        i0 = max(0, ns(t0))
        m = min(ns(dur), N - i0)
        if m <= 0:
            return
        tt = np.arange(m) / SR
        env = fades(np.ones(m), min(fi, dur * 0.3), min(fo, dur * 0.35))
        ls = np.zeros(m)
        rs = np.zeros(m)
        for idx, f in enumerate(freqs):
            det = 1.0 + 0.0025 * (1 if idx % 2 == 0 else -1)
            ls += np.sin(2 * np.pi * f * tt) * 0.65 + 0.22 * np.sin(4 * np.pi * f * tt)
            rs += np.sin(2 * np.pi * f * det * tt + 0.35) * 0.65 + 0.22 * np.sin(4 * np.pi * f * det * tt)
        L[i0 : i0 + m] += lp(ls / len(freqs), fc) * env * amp
        R[i0 : i0 + m] += lp(rs / len(freqs), fc) * env * amp

    def add_pulse(t0, t1, step=0.36, root_hz=73.42, amp=0.20):
        tc = t0
        k = 0
        while tc < t1:
            i0 = ns(tc)
            m = min(ns(step * 0.9), N - i0)
            if m <= 0:
                break
            tt = np.arange(m) / SR
            f = root_hz * (1.0 if k % 4 != 3 else 1.06)
            hit = (np.sin(2 * np.pi * f * tt) * 0.8 + np.sin(4 * np.pi * f * tt) * 0.2) * env_ad(m, 0.008, step * 0.48)
            L[i0 : i0 + m] += hit * amp
            R[i0 : i0 + m] += hit * amp
            tc += step
            k += 1

    # Act 1 (0 -> passengers_turn): Urgent driving D minor subway pulse RIGHT FROM 0.0s!
    add_pad(0.0, B["passengers_turn"] + 0.6, [73.42, 110.0, 146.83, 174.61], amp=0.17, fc=1050, fi=0.15)
    add_pulse(0.08, B["passengers_turn"], step=0.38, root_hz=73.42, amp=0.20)

    # Act 2 (passengers_turn -> phone_news): Uncanny eerie suspension -> tritone chill on no_reflection
    add_pad(B["passengers_turn"], B["window_freeze"] - B["passengers_turn"] + 0.5, [73.42, 116.54, 146.83, 220.0], amp=0.16, fc=860)
    add_pad(B["window_freeze"], B["phone_news"] - B["window_freeze"] + 0.4, [65.41, 130.81, 185.0, 246.94], amp=0.20, fc=760)

    # Act 3 (phone_news -> train_stops): Maximum racing tension + accelerating bass pulse!
    add_pad(B["phone_news"], B["epiphany_smash"] - B["phone_news"] + 0.4, [73.42, 110.0, 155.56, 220.0], amp=0.21, fc=1100)
    add_pulse(B["phone_news"], B["epiphany_smash"], step=0.33, root_hz=73.42, amp=0.22)
    add_pad(B["epiphany_smash"], B["train_stops"] - B["epiphany_smash"] - 0.1, [55.0, 110.0, 138.59, 174.61], amp=0.24, fc=1300, fo=0.12)
    add_pulse(B["epiphany_smash"], B["train_stops"] - 0.25, step=0.25, root_hz=55.0, amp=0.26)

    # Brief dramatic silence at train_stops -> warm relief chord at doors_escape -> drops on doors_shut!
    add_pad(B["doors_escape"], B["doors_shut"] - B["doors_escape"] + 0.2, [130.81, 164.81, 196.0, 261.63], amp=0.15, fc=1650, fi=0.4, fo=0.15)

    # Act 4 Twist (platform_monitor -> end): Haunting emotional bittersweet minor-9th chord!
    add_pad(B["platform_monitor"] - 0.2, DUR - B["platform_monitor"] - 0.1, [55.0, 82.41, 130.81, 164.81, 246.94], amp=0.21, fc=900, fi=0.5, fo=0.45)

    return np.vstack([L, R])


def build_sfx():
    buf = np.zeros((2, N))
    # Continuous speeding train bed from 0.0s right until train_stops!
    add(buf, 0.0, sfx_train_bed(B["train_stops"] - 0.15), -9.5)
    # Immediate hook SFX at 0.25s + station blur whoosh at 2.1s!
    add(buf, 0.25, sfx_station_whoosh(1.4), -7.5, pan=-0.2)
    add(buf, 2.4, sfx_station_whoosh(1.5), -6.5, pan=0.2)
    # Locked doors bolt + warning beep
    add(buf, B["doors_locked"] + 0.1, sfx_metal_lock(), -6.0)
    add(buf, B["doors_locked"] + 2.3, sfx_beep(960, 0.18), -9.0)
    # Jammed emergency brake yank
    add(buf, B["brake_jammed"] + 0.85, sfx_lever_jam(), -5.5)
    # No reflection deep shock drop!
    add(buf, B["no_reflection"] + 1.45, sfx_sub_shock(2.4), -5.0)
    # Phone breaking news ping
    add(buf, B["phone_news"] + 1.15, sfx_phone_ping(), -8.5)
    # Overhead clock urgent beep
    add(buf, B["clock_2312"] + 1.5, sfx_beep(1240, 0.14), -9.0)
    # Smash override glass + screaming sparks brake! (synced to "Du schlägst die Scheibe ein")
    add(buf, B["epiphany_smash"] + 3.45, sfx_glass_shatter(), -4.5)
    screech_dur = max(2.5, B["train_stops"] - B["sparks_scream"] - 0.1)
    add(buf, B["sparks_scream"] - 0.1, sfx_brake_screech(screech_dur), -8.5)
    # Ascending countdown beeps 5 -> 4 -> 3
    add(buf, B["count_5"] - 0.03, sfx_beep(1180, 0.15), -7.5)
    add(buf, B["count_4"] - 0.03, sfx_beep(1340, 0.15), -7.0)
    add(buf, B["count_3"] - 0.03, sfx_beep(1520, 0.18), -6.5)
    # Doors hiss open -> slam shut in your face!
    add(buf, B["doors_escape"] + 0.15, sfx_door_hiss(1.15), -6.5)
    add(buf, B["doors_shut"] + 1.1, sfx_door_slam(), -4.5)
    # Platform monitor glitch + chilling sub drop on 1 victim!
    add(buf, B["platform_monitor"] + 2.2, sfx_monitor_glitch(), -7.0)
    add(buf, B["one_victim"] + 0.2, sfx_sub_shock(2.6), -5.5)
    add(buf, B["final_question"] - 0.08, sfx_sub_shock(2.0), -8.0)
    return buf


def build_duck_envelope(words):
    rate = 200
    m = int(DUR * rate) + 1
    spans = []
    for w in words:
        s, e = float(w["s"]), float(w["e"])
        if spans and s - spans[-1][1] < 0.24:
            spans[-1][1] = e
        else:
            spans.append([s, e])
    mask = np.zeros(m, dtype=np.float32)
    for s, e in spans:
        mask[max(0, int((s - 0.05) * rate)) : min(m, int((e + 0.09) * rate))] = 1.0
    smooth_low = ndimage.gaussian_filter1d(mask, sigma=0.08 * rate)
    smooth = np.interp(np.linspace(0, DUR, N), np.linspace(0, DUR, m), smooth_low)
    return dbg(-4.5 * smooth)


def soft_limit(x, ceil_db=-1.2):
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
    music = build_music() * dbg(-10.5) * duck
    sfx = build_sfx() * dbg(-5.8) * (0.68 + 0.32 * duck)

    mix = voice + music + sfx
    mix *= dbg(-15.0 - integrated(mix))
    mix = soft_limit(mix, -1.6)

    out_mix = os.path.join(HERE, "mix.wav")
    write_wav(out_mix, mix)

    pub_mix = os.path.join(ROOT, "public", "episodes", "ep04-letzter-zug", "mix.wav")
    os.makedirs(os.path.dirname(pub_mix), exist_ok=True)
    shutil.copy2(out_mix, pub_mix)

    print(f"Wrote {out_mix} ({DUR:.2f}s) | LUFS: {integrated(mix):.2f} | True Peak: {true_peak(mix):.2f} dBTP")


if __name__ == "__main__":
    main()
