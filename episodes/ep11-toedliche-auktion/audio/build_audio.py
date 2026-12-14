#!/usr/bin/env python3
"""
Synthesizes 100% original (Content-ID-free) dark-gold VIP luxury auction thriller score,
ambiences, and plinkfx CC0 procedural SFX locked 1:1 to ep11-toedliche-auktion timeline.json:
  - Act 1 (0–14.7s): Urgent gold-vault hook (+1.5dB lift), glass-case slam, cash flutter, gavel tap,
                     brutal rule-card pings & dark 2nd-place horror sting.
  - Act 2 (14.7–36.6s): VIP crowd murmur & smug laugh, rapid ascending bid clicks ($10M->$200M->$500M),
                        heavy rival lock-in bass, escalating $800M -> $900M -> $999M tension.
  - Act 3 (36.6–58.6s): Gavel countdown ticks (3... 2...), MASSIVE shock sting on $1,000,000,001!,
                        crisp analytical 2-column math proof pings (-$900M vs -$1, -$999M vs -$100M).
  - Act 4 (58.6–79.7s): Crimson panic spiral pulse ($1.5B -> $3B -> $4.9B -> $5.0B),
                        red credit-limit buzzer, 0.46s tension drop over -38dB heartbeat bed
                        (NEVER -180dB!), THUNDEROUS GAVEL SLAM ("VERKAUFT!"), somber low cello drone.
  - Act 5 (79.7–100.1s): Vault latch click, crisp bill flip + heavy rubber stamp ("SPIELGELD!"),
                         calm smirk reveal ("$0"), blinding gold jackpot chord (+$8.9B) + 0.65s tail.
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
RNG = np.random.default_rng(11100)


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
    y = np.sin(2 * np.pi * freq * t) + 0.30 * np.sin(2 * np.pi * freq * 2 * t)
    env = np.clip(t / 0.008, 0, 1) * np.exp(-t * 5.0)
    return fades(np.tanh(y * 1.15) * env * vel, 0.003, 0.04)


def pad_chord(freqs, dur: float, vel: float = 0.28, bright: float = 1.0):
    n = ns(dur)
    t = np.arange(n) / SR
    y_l = np.zeros(n)
    y_r = np.zeros(n)
    for idx, f in enumerate(freqs):
        det = 1.0 + 0.0022 * (idx % 2 * 2 - 1)
        w1 = np.sin(2 * np.pi * f * t) + 0.24 * bright * np.sin(2 * np.pi * f * 2 * t)
        w2 = np.sin(2 * np.pi * f * det * t + 0.45) + 0.24 * bright * np.sin(2 * np.pi * f * 2 * det * t)
        y_l += w1 / len(freqs)
        y_r += w2 / len(freqs)
    env = np.clip(t / min(0.45, dur * 0.25), 0, 1) * np.clip((dur - t) / min(0.55, dur * 0.28), 0, 1)
    out = np.vstack([lp(y_l, 1050 * bright + 420), lp(y_r, 1050 * bright + 420)]) * env[None, :] * vel
    return fades(out, 0.03, 0.10)


def synth_pluck(freq: float, dur: float, vel: float = 0.32, bright: float = 0.65):
    n = ns(dur)
    t = np.arange(n) / SR
    y = (
        1.0 * np.sin(2 * np.pi * freq * t) * np.exp(-t * 4.6)
        + 0.40 * bright * np.sin(2 * np.pi * freq * 2.001 * t + 0.12) * np.exp(-t * 7.2)
        + 0.15 * bright * np.sin(2 * np.pi * freq * 3.002 * t + 0.28) * np.exp(-t * 10.5)
    )
    atk = np.clip(t / 0.004, 0, 1)
    return fades(y * atk * vel, 0.002, min(0.08, dur * 0.3))


def sfx_cash_flutter(dur: float = 0.55):
    """Crisp fluttering $100 bills shimmer."""
    n = ns(dur)
    t = np.arange(n) / SR
    nz = colored(n, RNG, 0.0)
    band = bp(nz, 1800, 6400)
    flutter = 0.5 + 0.5 * np.sin(2 * np.pi * 26.0 * t + 0.4)
    env = np.clip(t / 0.03, 0, 1) * np.exp(-t * 4.0)
    return fades(band * flutter * env * 0.65, 0.005, 0.06)


def sfx_sub_drop(dur: float = 1.15, f0: float = 115.0, f1: float = 32.0):
    n = ns(dur)
    t = np.arange(n) / SR
    freqs = f0 * (f1 / f0) ** (t / max(dur, 0.01))
    phase = 2 * np.pi * np.cumsum(freqs) / SR
    env = np.clip(t / 0.015, 0, 1) * np.exp(-t * 2.6)
    return fades(np.sin(phase) * env * 0.88, 0.005, 0.10)


def sfx_jackpot_swell(dur: float = 2.5):
    """Triumphant golden D-major chord bloom for +$8.9B reveal."""
    n = ns(dur)
    t = np.arange(n) / SR
    chord = [146.83, 220.00, 293.66, 369.99, 440.00, 587.33, 739.99]
    y_l = np.zeros(n)
    y_r = np.zeros(n)
    for i, f in enumerate(chord):
        s = np.sin(2 * np.pi * f * t) + 0.32 * np.sin(2 * np.pi * f * 2 * t)
        s2 = np.sin(2 * np.pi * f * 1.003 * t + 0.4) + 0.30 * np.sin(2 * np.pi * f * 2.004 * t)
        env_i = np.clip((t - i * 0.035) / 0.16, 0, 1) * np.exp(-np.maximum(0, t - 0.55) * 1.15)
        y_l += s * env_i / len(chord)
        y_r += s2 * env_i / len(chord)
    shimmer = bp(colored(n, RNG, 0.0), 3200, 9600) * np.clip(t / 0.18, 0, 1) * np.exp(-t * 1.7) * 0.20
    return fades(np.vstack([y_l + shimmer, y_r + shimmer]) * 0.92, 0.01, 0.25)


def build_music() -> np.ndarray:
    mus = np.zeros((2, N), dtype=np.float64)

    # Rich, quiet dark-mahogany auction hall ambience bed
    room = lp(colored(N, RNG, 1.5), 320) * 0.040
    mus += st(room)

    # Phase 1: Act 1 & Act 2 (0 -> gavel_count) — D-minor luxury thriller pulse (118 BPM)
    t_a1_end = B["gavel_count"]
    step = 60.0 / 118.0 * 0.5  # 16th/8th feel (~0.254s)
    arp = [146.83, 174.61, 220.00, 261.63, 220.00, 174.61, 164.81, 220.00]  # Dm9 / Am
    t = 0.05
    idx = 0
    while t < t_a1_end - 0.15:
        if idx % 2 == 0:
            bf = 58.27 if (idx // 8) % 4 == 2 else (65.41 if (idx // 8) % 4 == 3 else 73.42)
            add(mus, t, pulse_bass(bf, 0.34, vel=0.38), gain_db=-4.0)
        if t >= B["crowd_laugh"] - 0.2:
            pan = -0.22 if idx % 2 == 0 else 0.22
            add(mus, t, synth_pluck(arp[idx % len(arp)], 0.28, vel=0.22, bright=0.75), gain_db=-5.0, pan=pan)
        t += step
        idx += 1

    add(mus, 0.1, pad_chord([146.83, 220.00, 261.63, 329.63], B["crowd_laugh"], vel=0.22, bright=0.8), gain_db=-4.0)
    add(mus, B["crowd_laugh"], pad_chord([146.83, 220.00, 293.66, 349.23], B["gavel_count"] - B["crowd_laugh"], vel=0.26, bright=1.0), gain_db=-3.5)

    # Phase 2: Act 3 (gavel_count -> spiral_start) — Analytical math thriller (focused, crisp)
    t_math_start = B["crowd_shock"]
    t_math_end = B["spiral_start"]
    add(mus, t_math_start, pad_chord([146.83, 220.00, 293.66, 329.63], t_math_end - t_math_start, vel=0.25, bright=1.1), gain_db=-4.0)
    t = t_math_start + 0.1
    m_notes = [293.66, 329.63, 349.23, 440.00, 349.23, 329.63]
    mi = 0
    while t < t_math_end - 0.2:
        add(mus, t, synth_pluck(m_notes[mi % len(m_notes)], 0.34, vel=0.20, bright=0.85), gain_db=-5.5, pan=0.18 if mi % 2 else -0.18)
        if mi % 2 == 0:
            add(mus, t, pulse_bass(73.42, 0.36, vel=0.32), gain_db=-5.5)
        t += 0.34
        mi += 1

    # Phase 3: Act 4 (spiral_start -> tension_drop_start) — High-BPM Crimson Death Spiral!
    t_sp0 = B["spiral_start"]
    t_drop0 = B["tension_drop_start"]
    add(mus, t_sp0, pad_chord([110.00, 155.56, 220.00, 293.66], t_drop0 - t_sp0, vel=0.34, bright=1.25), gain_db=-2.5)
    t = t_sp0
    si = 0
    while t < t_drop0 - 0.12:
        # Accelerating panic step from 0.23s down to 0.15s
        frac = (t - t_sp0) / max(t_drop0 - t_sp0, 0.1)
        dt = 0.23 - 0.075 * frac
        add(mus, t, pulse_bass(69.30 if si % 4 == 3 else 73.42, 0.22, vel=0.48), gain_db=-2.2)
        if si % 2 == 1:
            add(mus, t, synth_pluck(440.0 * (1.0 + 0.12 * frac), 0.18, vel=0.25, bright=1.1), gain_db=-4.5, pan=-0.25 if si % 4 == 1 else 0.25)
        t += dt
        si += 1

    # Tension Drop Bed (tension_drop_start -> tension_drop_end, 0.46s):
    # Subtle -38 dB deep sub-pulse + heartbeat bed (NEVER -180dB silence!)
    d0 = ns(t_drop0)
    d1 = ns(B["tension_drop_end"])
    mus[:, d0:d1] *= 0.08
    n_drop = max(1, d1 - d0)
    td = np.arange(n_drop) / SR
    sub_bed = np.sin(2 * np.pi * 52.0 * td) * 0.055 * (0.65 + 0.35 * np.sin(2 * np.pi * 4.2 * td))
    mus[:, d0:d1] += st(sub_bed)

    # Phase 4: Post-VERKAUFT Somber Shock (sold_slam -> stamp_prop)
    add(mus, B["sold_slam"] + 0.15, pad_chord([73.42, 110.00, 146.83, 174.61], B["stamp_prop"] - B["sold_slam"], vel=0.27, bright=0.65), gain_db=-3.5)

    # Phase 5: Twist 2 Gold Knockout (stamp_prop -> end) — Confident triumphant D-major glow!
    t_tw2 = B["stamp_prop"] + 0.25
    add(mus, t_tw2, pad_chord([146.83, 220.00, 293.66, 369.99], DUR - t_tw2, vel=0.32, bright=1.2), gain_db=-2.5)
    t = B["profit_89"]
    w_notes = [293.66, 369.99, 440.00, 587.33, 440.00, 369.99]
    wi = 0
    while t < DUR - 0.55:
        add(mus, t, synth_pluck(w_notes[wi % len(w_notes)], 0.36, vel=0.28, bright=1.25), gain_db=-4.0, pan=0.20 if wi % 2 else -0.20)
        if wi % 2 == 0:
            add(mus, t, pulse_bass(146.83, 0.34, vel=0.36), gain_db=-4.0)
        t += 0.27
        wi += 1

    return mus


def build_sfx() -> np.ndarray:
    sfx = np.zeros((2, N), dtype=np.float64)

    # === ACT 1: $1B Vault Slam + $1 Startgebot + Brutal Rules ===
    add(sfx, 0.04, plinkfx_sfx("hit-heavy", variant=0, pitch=-2.0), gain_db=-1.5)
    add(sfx, 0.08, sfx_sub_drop(0.95, 110.0, 34.0), gain_db=-3.0)
    add(sfx, 0.22, sfx_cash_flutter(0.60), gain_db=-3.5, pan=0.10)
    add(sfx, B["hook_1d"], plinkfx_sfx("ding-correct", variant=0, pitch=+2.0), gain_db=-3.5)
    add(sfx, B["hook_1d"] + 0.15, plinkfx_sfx("whoosh", variant=0), gain_db=-5.0)
    add(sfx, B["rules_intro"], plinkfx_sfx("click-hard", variant=0), gain_db=-4.0)
    add(sfx, B["rule_nodeals"], plinkfx_sfx("buzzer-wrong", variant=0, pitch=-1.0), gain_db=-4.5)
    add(sfx, B["rule_second_trap"], plinkfx_sfx("horror-sting", variant=0, pitch=-1.5), gain_db=-2.0)
    add(sfx, B["rule_second_trap"] + 0.10, sfx_sub_drop(0.85, 95.0, 32.0), gain_db=-4.0)

    # === ACT 2: 50 Rich Bidders Escalation ($10M -> $200M -> $500M -> $999M) ===
    add(sfx, B["crowd_laugh"], plinkfx_sfx("whoosh", variant=1), gain_db=-5.5)
    # Rapid ascending bid clicks
    for i, dt in enumerate([0.1, 0.85, 1.55, 2.25]):
        add(sfx, B["bids_explode"] + dt, plinkfx_sfx("click-hard", variant=i % 4, pitch=i * 2.0), gain_db=-3.5, pan=-0.2 + 0.13 * i)
    add(sfx, B["crowd_bails"], plinkfx_sfx("door-close", variant=0, pitch=-2.0), gain_db=-4.5)
    add(sfx, B["two_rivals"], plinkfx_sfx("thud", variant=0, pitch=-2.0), gain_db=-2.5)
    add(sfx, B["bid_800"], plinkfx_sfx("radar-ping", variant=0, pitch=0.0), gain_db=-4.0, pan=-0.25)
    add(sfx, B["bid_900"], plinkfx_sfx("radar-ping", variant=1, pitch=+2.0), gain_db=-3.5, pan=0.25)
    add(sfx, B["bid_999"], plinkfx_sfx("radar-ping", variant=2, pitch=+4.0), gain_db=-2.5, pan=-0.25)
    add(sfx, B["bid_999"] + 0.08, plinkfx_sfx("metal-clang", variant=0, pitch=-3.0), gain_db=-5.0)
    add(sfx, B["hall_freezes"], plinkfx_sfx("dread-drone", variant=0, pitch=-2.0), gain_db=-5.5)

    # === ACT 3: Gavel 3..2.. -> $1,000,000,001 SHOCK -> Math Proof ===
    add(sfx, B["gavel_count"] + 0.45, plinkfx_sfx("countdown", variant=0, pitch=0.0), gain_db=-3.0)
    add(sfx, B["gavel_count"] + 1.00, plinkfx_sfx("countdown", variant=1, pitch=+1.5), gain_db=-2.5)
    # MASSIVE $1,000,000,001 SHOCK!
    add(sfx, B["bid_1b_plus_1"] + 0.25, plinkfx_sfx("horror-sting", variant=1, pitch=+1.0), gain_db=-1.0)
    add(sfx, B["bid_1b_plus_1"] + 0.25, plinkfx_sfx("hit-heavy", variant=1, pitch=-1.0), gain_db=-2.0)
    add(sfx, B["bid_1b_plus_1"] + 0.30, sfx_sub_drop(1.10, 125.0, 30.0), gain_db=-2.5)
    # Crisp 2-column math board pings
    add(sfx, B["crowd_shock"] + 1.10, plinkfx_sfx("notify", variant=0, pitch=+1.0), gain_db=-4.0)
    add(sfx, B["math_h_quit"] + 0.35, plinkfx_sfx("buzzer-wrong", variant=1, pitch=-2.0), gain_db=-4.5, pan=-0.22)
    add(sfx, B["math_h_win"] + 0.35, plinkfx_sfx("ding-correct", variant=1, pitch=+1.0), gain_db=-3.5, pan=0.22)
    add(sfx, B["math_m_trap"], plinkfx_sfx("lock-open", variant=0, pitch=-3.0), gain_db=-3.5)
    add(sfx, B["math_m_calc"] + 0.20, plinkfx_sfx("buzzer-wrong", variant=2, pitch=-1.5), gain_db=-4.5, pan=-0.22)
    add(sfx, B["math_m_win"] + 0.15, plinkfx_sfx("ding-correct", variant=2, pitch=+0.5), gain_db=-4.0, pan=0.22)

    # === ACT 4: Crimson Spiral -> Credit Limit Red -> 0.46s Drop -> GAVEL SLAM VERKAUFT! ===
    add(sfx, B["spiral_start"], plinkfx_sfx("warning", variant=0, pitch=-1.0), gain_db=-3.0)
    for i, b_key in enumerate(["spiral_bids", "spiral_3b", "spiral_49b"]):
        add(sfx, B[b_key], plinkfx_sfx("alarm", variant=i % 4, pitch=i * 1.5), gain_db=-4.5, pan=-0.2 + 0.2 * i)
    add(sfx, B["bid_5b"] + 0.25, plinkfx_sfx("hit-heavy", variant=2, pitch=-2.0), gain_db=-2.0)
    add(sfx, B["limit_hit"] + 1.55, plinkfx_sfx("error", variant=0, pitch=-2.0), gain_db=-2.0, pan=0.20)
    add(sfx, B["limit_hit"] + 1.95, plinkfx_sfx("buzzer-wrong", variant=3, pitch=-3.0), gain_db=-2.5, pan=0.20)

    # Heartbeat inside the 0.46s pre-VERKAUFT tension drop
    add(sfx, B["tension_drop_start"] + 0.06, plinkfx_sfx("heartbeat", variant=0), gain_db=-7.5)

    # THUNDEROUS WOODEN GAVEL SLAM ON "VERKAUFT!"
    add(sfx, B["sold_slam"] - 0.04, plinkfx_sfx("thud", variant=1, pitch=-3.0), gain_db=0.5)
    add(sfx, B["sold_slam"] - 0.03, plinkfx_sfx("hit-heavy", variant=3, pitch=-1.5), gain_db=-0.5)
    add(sfx, B["sold_slam"] - 0.02, sfx_sub_drop(1.25, 120.0, 28.0), gain_db=-1.5)

    # === ACT 5: Vault Click -> Bill Flip -> SPIELGELD Stamp -> +$8.9B GOLD EXPLOSION ===
    add(sfx, B["open_case"] + 0.35, plinkfx_sfx("lock-open", variant=1, pitch=+1.0), gain_db=-3.0)
    add(sfx, B["open_case"] + 1.65, sfx_cash_flutter(0.45), gain_db=-2.5)
    # Crisp rubber stamp slam on SPIELGELD!
    add(sfx, B["stamp_prop"] + 0.35, plinkfx_sfx("thud", variant=2, pitch=+1.0), gain_db=-1.0)
    add(sfx, B["stamp_prop"] + 0.37, plinkfx_sfx("horror-sting", variant=2, pitch=+2.0), gain_db=-2.5)
    add(sfx, B["host_zero"] + 0.55, plinkfx_sfx("ding-correct", variant=3, pitch=+3.0), gain_db=-4.0)
    # Blinding +$8.9B gold explosion!
    add(sfx, B["profit_89"] - 0.05, sfx_jackpot_swell(2.6), gain_db=-1.5)
    add(sfx, B["profit_89"] + 0.02, sfx_cash_flutter(0.95), gain_db=-2.5)
    add(sfx, B["cta_end"] + 0.15, plinkfx_sfx("notify", variant=1, pitch=+2.0), gain_db=-4.5)

    return sfx


def build_duck_envelope(words):
    spans = [(w["s"], w["e"]) for w in words]
    rate = 100
    m = int(DUR * rate) + 2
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
    sfx = build_sfx() * dbg(-4.0) * (0.74 + 0.26 * duck)

    mix = voice + music + sfx
    # +1.5 dB opening hook presence (0-3.2s) for viral stop-scroll energy
    t_arr = np.arange(N) / SR
    hook_lift = dbg(1.5 * np.clip((3.4 - t_arr) / 0.7, 0.0, 1.0))
    mix *= hook_lift[None, :]

    mix *= dbg(-14.7 - integrated(mix))
    mix = soft_limit(mix, -1.85)

    out_mix = os.path.join(HERE, "mix.wav")
    write_wav(out_mix, mix)

    pub_mix = os.path.join(ROOT, "public", "episodes", "ep11-toedliche-auktion", "mix.wav")
    os.makedirs(os.path.dirname(pub_mix), exist_ok=True)
    shutil.copy2(out_mix, pub_mix)

    # Verify tension drop bed level (-30 to -45 dB, NEVER -180 dB!)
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
