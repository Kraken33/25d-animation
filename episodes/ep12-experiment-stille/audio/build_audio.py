#!/usr/bin/env python3
"""
Synthesizes 100% original (Content-ID-free) psychological-thriller silence-arena score,
ambiances, and plinkfx CC0 procedural SFX locked 1:1 to ep12-experiment-stille timeline.json:
  - Act 1: Heavy blast-door slam, $500K digital counter roll-up, harsh red X buzzer,
           studio microphone hum, spotlight clunk, 24h warning chime, roaring flame burn -> $0.
  - Act 2: Cold psych-war bass pulse, fighter loom growl, crying woman soft sniffle,
           crowd turn-away whoosh, businessman phone click & million-dollar chime.
  - Act 3: 18-hour rapid time-lapse ticks, 101->31 counter lock, eerie empty hall drone,
           Lukas (#101) corner motif, rule-board epiphany ping + yellow/red highlighter hits.
  - Act 4: Mastermind realization swell, 10-minute red countdown beep, measured footsteps
           to center ring, paper unfold, crisp felt-marker scribble scratch, sheet hoist.
  - Act 5: 12-person tense hush -> 0.42s near-silence freeze (over subtle heartbeat bed) ->
           explosive simultaneous shout burst -> piercing red mic alarms & 12x elimination buzzers ->
           calm victorious Lukas bass -> deep mystery boom on red "?" riddle ending.

Masters to -14.8 LUFS, True Peak <= -1.2 dBTP, 48 kHz stereo.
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
RNG = np.random.default_rng(12101)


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


def pulse_bass(freq: float, dur: float, vel: float = 0.44):
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.sin(2 * np.pi * freq * t) + 0.28 * np.sin(2 * np.pi * freq * 2 * t)
    env = np.clip(t / 0.008, 0, 1) * np.exp(-t * 4.8)
    return fades(np.tanh(y * 1.15) * env * vel, 0.003, 0.04)


def pad_chord(freqs, dur: float, vel: float = 0.24, bright: float = 0.9):
    n = ns(dur)
    t = np.arange(n) / SR
    y_l = np.zeros(n)
    y_r = np.zeros(n)
    for idx, f in enumerate(freqs):
        det = 1.0 + 0.0024 * (idx % 2 * 2 - 1)
        w1 = np.sin(2 * np.pi * f * t) + 0.22 * bright * np.sin(2 * np.pi * f * 2 * t)
        w2 = np.sin(2 * np.pi * f * det * t + 0.4) + 0.22 * bright * np.sin(2 * np.pi * f * 2 * det * t)
        y_l += w1 / len(freqs)
        y_r += w2 / len(freqs)
    env = np.clip(t / min(0.45, dur * 0.25), 0, 1) * np.clip((dur - t) / min(0.55, dur * 0.28), 0, 1)
    out = np.vstack([lp(y_l, 950 * bright + 380), lp(y_r, 950 * bright + 380)]) * env[None, :] * vel
    return fades(out, 0.03, 0.10)


def synth_pluck(freq: float, dur: float, vel: float = 0.30, bright: float = 0.65):
    n = ns(dur)
    t = np.arange(n) / SR
    y = (
        1.0 * np.sin(2 * np.pi * freq * t) * np.exp(-t * 4.8)
        + 0.38 * bright * np.sin(2 * np.pi * freq * 2.001 * t + 0.1) * np.exp(-t * 7.5)
        + 0.14 * bright * np.sin(2 * np.pi * freq * 3.002 * t + 0.25) * np.exp(-t * 11.0)
    )
    atk = np.clip(t / 0.004, 0, 1)
    return fades(y * atk * vel, 0.002, min(0.08, dur * 0.3))


def sfx_sub_drop(dur: float = 1.15, f0: float = 115.0, f1: float = 30.0):
    n = ns(dur)
    t = np.arange(n) / SR
    freqs = f0 * ((f1 / f0) ** np.clip(t / dur, 0, 1))
    phase = 2 * np.pi * np.cumsum(freqs) / SR
    y = np.sin(phase) * np.exp(-t * 2.4) * np.clip(t / 0.012, 0, 1)
    return fades(np.tanh(y * 1.35) * 0.72, 0.004, 0.12)


def sfx_fire_whoosh(dur: float = 1.55):
    """Stylized rising flame roar for $500,000 burning to $0."""
    n = ns(dur)
    t = np.arange(n) / SR
    noise = colored(n, RNG, slope=1.0)
    roar = bp(noise, 140, 1100) * 0.75 + bp(colored(n, RNG, slope=0.0), 1800, 5200) * 0.25
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.15
    # Crackle bursts
    crack = (RNG.random(n) > 0.996).astype(float) * RNG.uniform(0.3, 1.0, n)
    crack = bp(crack, 2200, 6800) * 0.45
    return fades((roar + crack) * env * 0.80, 0.04, 0.14)


def sfx_marker_scribble(dur: float = 1.25):
    """Tactile felt-tip marker gliding rapidly across paper."""
    n = ns(dur)
    t = np.arange(n) / SR
    base = bp(colored(n, RNG, slope=0.0), 1400, 4800)
    mod = 0.55 + 0.45 * np.sin(2 * np.pi * 11.5 * t) * np.sin(2 * np.pi * 3.7 * t)
    env = np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.08, 0, 1)
    return fades(base * mod * env * 0.55, 0.02, 0.06)


def sfx_crowd_shout_burst(dur: float = 0.75):
    """Stylized multi-voice startled crowd outburst (12 people blurting 1 word at once)."""
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    # Layered formant-filtered vocal-like bursts at staggered micro-offsets
    formants = [(420, 1250), (540, 1650), (350, 1050), (620, 1900), (480, 1450)]
    for i, (f1, f2) in enumerate(formants):
        off = int(i * 0.024 * SR)
        m = n - off
        if m <= 200:
            continue
        tm = np.arange(m) / SR
        f0 = 135.0 + i * 38.0 + 18.0 * np.sin(2 * np.pi * 6.0 * tm)
        buzz = np.tanh(3.0 * np.sin(2 * np.pi * np.cumsum(f0) / SR)) + 0.35 * colored(m, RNG, slope=1.0)
        v = bp(buzz, f1 * 0.85, f1 * 1.25) * 0.65 + bp(buzz, f2 * 0.85, f2 * 1.25) * 0.45
        env = np.clip(tm / 0.018, 0, 1) * np.exp(-tm * 5.2)
        y[off:] += v * env * 0.40
    return fades(np.tanh(y * 1.25) * 0.85, 0.005, 0.12)


def build_music():
    m = np.zeros((2, N))

    # Cold sterile silence-hall room air (subtle continuous floor, never dead digital zero)
    room_l = lp(colored(N, RNG, slope=2.0), 260) * 0.028
    room_r = lp(colored(N, RNG, slope=2.0), 260) * 0.028
    m += np.vstack([room_l, room_r])

    # Act 1: Cold ominous D-minor psychological tension
    add(m, 0.0, pad_chord([73.42, 110.0, 146.83, 174.61], B["s06_war"] + 0.6, vel=0.22, bright=0.72))
    # Act 2: Psych-war dark pulsing bed (Dm -> Bb -> A)
    add(m, B["s06_war"], pad_chord([73.42, 110.0, 138.59, 174.61], B["s13_18h"] - B["s06_war"] + 0.4, vel=0.22, bright=0.80))
    # Act 3: Hollow 18h fatigue -> Lukas sharp analytical curiosity (Dm9)
    add(m, B["s13_18h"], pad_chord([73.42, 110.0, 164.81, 220.0], B["s22_realize_head"] - B["s13_18h"] + 0.4, vel=0.23, bright=0.88))
    # Act 4: Mastermind rising plan (driving darker tension)
    add(m, B["s22_realize_head"], pad_chord([65.41, 98.0, 146.83, 196.0], B["tension_drop_start"] - B["s22_realize_head"] + 0.05, vel=0.25, bright=0.95))
    # Act 5 post-shout: Red alarm tension -> calm eerie riddle chord
    add(m, B["s33_shout"] + 0.35, pad_chord([69.30, 103.83, 146.83, 207.65], B["s36_no_sound"] - B["s33_shout"], vel=0.24, bright=1.0))
    add(m, B["s36_no_sound"], pad_chord([73.42, 110.0, 164.81, 233.08], DUR - B["s36_no_sound"], vel=0.24, bright=0.75))

    # Minimal thriller ticking bass pulse (stops during tension_drop & riddle freeze!)
    t_cur = 0.15
    step_i = 0
    while t_cur < DUR - 0.5:
        in_drop = (B["tension_drop_start"] - 0.08) <= t_cur <= (B["tension_drop_end"] + 0.05)
        if not in_drop:
            if t_cur < B["s13_18h"]:
                step = 0.52
                freqs = [73.42, 73.42, 87.31, 65.41]
                vel = 0.24
            elif t_cur < B["s22_realize_head"]:
                step = 0.48
                freqs = [73.42, 82.41, 87.31, 110.0]
                vel = 0.22
            elif t_cur < B["tension_drop_start"]:
                step = 0.40
                freqs = [73.42, 73.42, 98.0, 110.0]
                vel = 0.28
            elif t_cur < B["s36_no_sound"]:
                step = 0.32
                freqs = [73.42, 77.78, 87.31, 69.30]
                vel = 0.32
            else:
                step = 0.65
                freqs = [73.42, 65.41]
                vel = 0.20

            f = freqs[step_i % len(freqs)]
            add(m, t_cur, pulse_bass(f, step * 0.85, vel=vel), gain_db=-4.0)
            if step_i % 2 == 1 and t_cur >= B["s16_lukas_intro"] and t_cur < B["tension_drop_start"]:
                add(m, t_cur, synth_pluck(f * 4.0, 0.22, vel=0.14, bright=0.7), gain_db=-7.5, pan=0.25 if step_i % 4 == 1 else -0.25)
            step_i += 1
            t_cur += step
        else:
            t_cur += 0.08

    # Duck music sharply during tension_drop_start..tension_drop_end (keep subtle -36dB room floor)
    t_arr = np.arange(N) / SR
    in_freeze = (t_arr >= B["tension_drop_start"]) & (t_arr <= B["tension_drop_end"])
    freeze_env = np.where(in_freeze, 0.08, 1.0)
    freeze_env = ndimage.gaussian_filter1d(freeze_env, sigma=0.015 * SR)
    m *= freeze_env[None, :]
    return m


def build_sfx():
    sfx = np.zeros((2, N))

    # === ACT 1: Blast doors, $500K roll, Red X RAUS, Mic hum, Spotlight, 24h Burn ===
    add(sfx, 0.55, plinkfx_sfx("door-heavy", variant=0, pitch=-1.5), gain_db=-1.0)
    add(sfx, 0.72, sfx_sub_drop(0.75, 95.0, 32.0), gain_db=-3.5)
    add(sfx, B["s02_prize"] - 0.04, plinkfx_sfx("ding-correct", variant=0, pitch=-2.0), gain_db=-4.0)
    for k in range(6):
        add(sfx, B["s02_prize"] + 0.12 + k * 0.11, plinkfx_sfx("tick", variant=k % 4, pitch=k * 0.8), gain_db=-9.5)
    add(sfx, B["s02_rule"] + 0.05, plinkfx_sfx("hit-heavy", variant=0, pitch=-1.0), gain_db=-3.5)
    # Red X RAUS slam
    add(sfx, B["s03_out"] + 0.95, plinkfx_sfx("buzzer-wrong", variant=0, pitch=-1.0), gain_db=-2.0)
    add(sfx, B["s03_out"] + 0.98, plinkfx_sfx("thud", variant=0, pitch=-2.0), gain_db=-2.5)
    # Mic macro ping + spotlight switch
    add(sfx, B["s04_mics"] + 0.90, plinkfx_sfx("radar-ping", variant=0, pitch=+2.0), gain_db=-6.5)
    add(sfx, B["s04_one_winner"] + 0.05, plinkfx_sfx("click-hard", variant=1, pitch=-2.0), gain_db=-4.5)
    add(sfx, B["s04_24h"] + 0.10, plinkfx_sfx("warning", variant=0, pitch=-1.0), gain_db=-5.0)
    # $500,000 burns to $0
    add(sfx, B["s05_burn"] - 0.05, sfx_fire_whoosh(1.65), gain_db=-2.0)
    add(sfx, B["s05_burn"] + 1.10, sfx_sub_drop(0.80, 90.0, 28.0), gain_db=-3.0)

    # === ACT 2: Psych-war, Fighter loom, Crying woman, Turn away, Businessman phone ===
    add(sfx, B["s06_fighter"] + 0.55, plinkfx_sfx("thud", variant=1, pitch=-3.5), gain_db=-3.0)
    add(sfx, B["s07_no_flinch"] + 0.05, plinkfx_sfx("tick", variant=1, pitch=-4.0), gain_db=-8.0)
    add(sfx, B["s08_cry"] + 0.15, plinkfx_sfx("water-drop", variant=0, pitch=+1.0), gain_db=-7.5, pan=-0.15)
    add(sfx, B["s08_cry"] + 0.85, plinkfx_sfx("water-drop", variant=1, pitch=+2.0), gain_db=-8.0, pan=0.15)
    add(sfx, B["s09_turn_away"] + 0.05, plinkfx_sfx("whoosh", variant=0, pitch=-1.0), gain_db=-4.0)
    add(sfx, B["s10_phone"] + 0.55, plinkfx_sfx("click-hard", variant=2, pitch=+3.0), gain_db=-5.0)
    add(sfx, B["s11_bribe"] + 0.05, plinkfx_sfx("notify", variant=0, pitch=+2.0), gain_db=-4.5)
    add(sfx, B["s12_no_bite"] + 0.05, plinkfx_sfx("thud", variant=2, pitch=-2.0), gain_db=-4.5)

    # === ACT 3: 18h time-lapse, 31 left, Lukas intro, Rule board epiphany ===
    for k in range(8):
        add(sfx, B["s13_18h"] + k * 0.13, plinkfx_sfx("tick", variant=k % 4, pitch=1.0 + k * 0.5), gain_db=-8.0)
    add(sfx, B["s14_31_left"] + 0.15, plinkfx_sfx("countdown", variant=0, pitch=-1.0), gain_db=-5.0)
    add(sfx, B["s14_31_left"] + 1.05, plinkfx_sfx("hit-heavy", variant=1, pitch=-2.0), gain_db=-3.5)
    add(sfx, B["s16_lukas_intro"] + 0.25, plinkfx_sfx("notify", variant=2, pitch=-1.0), gain_db=-6.5)
    add(sfx, B["s18_detail"] + 0.20, plinkfx_sfx("radar-ping", variant=1, pitch=+4.0), gain_db=-4.0)
    add(sfx, B["s19_written"] - 0.03, plinkfx_sfx("hit-heavy", variant=2, pitch=-1.0), gain_db=-2.0)
    add(sfx, B["s20_rule_quote"] + 0.20, plinkfx_sfx("whoosh", variant=1, pitch=+3.0), gain_db=-5.5)
    add(sfx, B["s21_distinction"] + 3.18, plinkfx_sfx("hit-heavy", variant=3, pitch=-1.5), gain_db=-2.0)
    add(sfx, B["s21_distinction"] + 3.21, sfx_sub_drop(0.70, 105.0, 32.0), gain_db=-3.5)

    # === ACT 4: Realization, 10 min red clock, Footsteps to center, Paper & Marker ===
    add(sfx, B["s22_realize_head"] + 0.05, plinkfx_sfx("whoosh", variant=2, pitch=-2.0), gain_db=-5.5)
    add(sfx, B["s25_10min"] + 0.05, plinkfx_sfx("countdown", variant=1, pitch=+1.0), gain_db=-4.0)
    add(sfx, B["s25_10min"] + 0.95, plinkfx_sfx("countdown", variant=2, pitch=+1.0), gain_db=-4.5)
    # Grounded footsteps walking to center ring
    for k in range(5):
        add(sfx, B["s26_walk_center"] + k * 0.32, plinkfx_sfx("step-stone", variant=k % 4, pitch=-1.0), gain_db=-6.5, pan=(-0.15 if k % 2 == 0 else 0.15))
    add(sfx, B["s27_3min"] - 0.02, plinkfx_sfx("hit-heavy", variant=0, pitch=-2.0), gain_db=-2.5)
    add(sfx, B["s28_paper"] + 0.20, plinkfx_sfx("whoosh", variant=3, pitch=+5.0), gain_db=-6.5)
    add(sfx, B["s29_write"] + 0.10, sfx_marker_scribble(1.30), gain_db=-3.0)
    add(sfx, B["s30_raise"] + 0.15, plinkfx_sfx("whoosh", variant=1, pitch=+1.0), gain_db=-4.5)

    # === ACT 5: Freeze -> 12x Simultaneous Shout -> Red Mic Alarm -> Mystery "?" Ending ===
    add(sfx, B["s32_freeze"] + 0.15, sfx_sub_drop(0.55, 85.0, 34.0), gain_db=-5.0)
    # Subtle heartbeat inside the 0.42s pre-shout freeze (keeps bed alive, never -180dB)
    add(sfx, B["tension_drop_start"] + 0.05, plinkfx_sfx("heartbeat", variant=0), gain_db=-7.5)
    # Explosive simultaneous 12-person outburst!
    add(sfx, B["s33_shout"] + 2.85, sfx_crowd_shout_burst(0.80), gain_db=-1.0)
    add(sfx, B["s33_shout"] + 2.90, plinkfx_sfx("hit-heavy", variant=2, pitch=-1.0), gain_db=-2.0)
    # Red microphone alarms & rapid 12x elimination buzzers!
    add(sfx, B["s35_mics_red"] - 0.04, plinkfx_sfx("alarm", variant=0, pitch=+1.0), gain_db=-3.5)
    add(sfx, B["s35_mics_red"] + 0.65, plinkfx_sfx("alarm", variant=1, pitch=+1.0), gain_db=-4.5)
    for k in range(6):
        add(sfx, B["s35_12_out"] + 0.05 + k * 0.16, plinkfx_sfx("buzzer-wrong", variant=k % 4, pitch=+1.5), gain_db=-6.5, pan=(k % 3 - 1) * 0.3)
    # Calm Lukas smile -> Deep mystery boom on "?"
    add(sfx, B["s36_no_sound"] + 0.20, plinkfx_sfx("ding-correct", variant=2, pitch=-4.0), gain_db=-6.0)
    add(sfx, B["s37_riddle"] - 0.04, sfx_sub_drop(1.60, 105.0, 28.0), gain_db=-1.5)
    add(sfx, B["s37_riddle"] + 0.02, plinkfx_sfx("horror-sting", variant=0, pitch=-1.0), gain_db=-3.5)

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
    sfx = build_sfx() * dbg(-4.2) * (0.74 + 0.26 * duck)

    mix = voice + music + sfx
    # +1.4 dB opening hook presence (0–3.2s)
    t_arr = np.arange(N) / SR
    hook_lift = dbg(1.4 * np.clip((3.2 - t_arr) / 0.7, 0.0, 1.0))
    mix *= hook_lift[None, :]

    mix *= dbg(-14.8 - integrated(mix))
    mix = soft_limit(mix, -1.8)

    out_mix = os.path.join(HERE, "mix.wav")
    write_wav(out_mix, mix)

    pub_mix = os.path.join(ROOT, "public", "episodes", "ep12-experiment-stille", "mix.wav")
    os.makedirs(os.path.dirname(pub_mix), exist_ok=True)
    shutil.copy2(out_mix, pub_mix)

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
