#!/usr/bin/env python3
"""
Synthesizes 100% original (Content-ID-free) cinematic bunker-thriller score, ambiences,
and plinkfx CC0 procedural SFX locked 1:1 to ep09-bunker-remake timeline.json:
  - Act 1 (0–9.8s): Stop-scroll 50->51 HUD clicks, heavy blast door slam, distant civil-defense
                    siren, sudden red-alarm klaxon + horror sting.
  - Act 2 (9.8–32.7s): Claustrophobic bunker hum, crowd whispers, commander lock-bolt, rotating
                       metal footsteps (variant 0..3), green wristband scan pings + 05:00 warning.
  - Act 3 (32.7–49.4s): Mid-anomaly re-acceleration (driving thriller ostinato), manual count ticks,
                        50-vs-51 dread drone, terminal typing -> ZUGRIFF VERWEIGERT buzzer + sting.
  - Act 4 (49.4–75.2s): 02:00 panic alarm, guards drag + airlock slam, muffled glass hum, 4 heavy
                        fist slams against glass, 5-4-3 sub hits, pneumatic hiss ->
                        1.05s HARD TOTAL SILENCE DROP (74.13s .. 75.18s).
  - Act 5 (75.2–105.9s): Maximum contrast warm sunlit street breeze + birds + distant traffic ->
                         sterile white-coat lab hum, clipboard pen scratch, tactile red button click,
                         brutal bunker alarm loop return (49 PLÄTZE / 50 MENSCHEN) + 2.05s tail.
Masters to -14.7 LUFS, True Peak <= -1.3 dBTP, LRA <= 4.0 LU, 48 kHz stereo.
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
RNG = np.random.default_rng(9051)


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
    y = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 2 * t)
    env = np.clip(t / 0.008, 0, 1) * np.exp(-t * 5.0)
    return fades(np.tanh(y * 1.15) * env * vel, 0.003, 0.04)


def pad_chord(freqs, dur: float, vel: float = 0.28, dark: float = 1.0):
    n = ns(dur)
    t = np.arange(n) / SR
    y_l = np.zeros(n)
    y_r = np.zeros(n)
    for idx, f in enumerate(freqs):
        det = 1.0 + 0.0025 * (idx % 2 * 2 - 1)
        w1 = np.sin(2 * np.pi * f * t) + 0.25 * dark * np.sin(2 * np.pi * f * 2 * t)
        w2 = np.sin(2 * np.pi * f * det * t + 0.6) + 0.25 * dark * np.sin(2 * np.pi * f * 2 * det * t)
        y_l += w1 / len(freqs)
        y_r += w2 / len(freqs)
    env = np.clip(t / min(0.55, dur * 0.25), 0, 1) * np.clip((dur - t) / min(0.65, dur * 0.28), 0, 1)
    out = np.vstack([lp(y_l, 1200 * dark + 380), lp(y_r, 1200 * dark + 380)]) * env[None, :] * vel
    return fades(out, 0.04, 0.12)


def synth_piano(freq: float, dur: float, vel: float = 0.36, bright: float = 0.45):
    n = ns(dur)
    t = np.arange(n) / SR
    y = (
        1.0 * np.sin(2 * np.pi * freq * t) * np.exp(-t * 1.6)
        + 0.38 * bright * np.sin(2 * np.pi * freq * 2.001 * t + 0.2) * np.exp(-t * 2.8)
        + 0.14 * bright * np.sin(2 * np.pi * freq * 3.003 * t + 0.4) * np.exp(-t * 4.2)
    )
    atk = np.clip(t / 0.008, 0, 1)
    return fades(y * atk * vel, 0.004, min(0.16, dur * 0.35))


def sfx_distant_siren(dur: float = 3.6):
    """Distant civil-defense air-raid siren outside heavy steel doors."""
    n = ns(dur)
    t = np.arange(n) / SR
    f = 390.0 + 230.0 * (0.5 - 0.5 * np.cos(2 * np.pi * t / max(dur, 0.5)))
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = 0.72 * np.sin(ph) + 0.26 * np.sin(2 * ph) + 0.10 * np.sin(3 * ph)
    y = lp(y, 1300)
    env = np.clip(t / 0.45, 0, 1) * np.clip((dur - t) / 0.65, 0, 1)
    return fades(y * env * 0.32, 0.08, 0.20)


def sfx_pneumatic_hiss(dur: float = 1.6):
    """Pressurized heavy airlock seal release hiss."""
    n = ns(dur)
    t = np.arange(n) / SR
    noise = bp(colored(n, RNG, slope=0.35), 950, 5600)
    low = lp(colored(n, RNG, slope=1.2), 260) * 0.45
    env = np.clip(t / 0.05, 0, 1) * np.exp(-t * 2.1)
    return fades((noise * 0.75 + low) * env * 0.58, 0.01, 0.15)


def sfx_glass_thump():
    """Heavy muffled fist impact on reinforced airlock glass."""
    n = ns(0.32)
    t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * (92.0 * np.exp(-t * 8.0) + 46.0) * t) * np.exp(-t * 14.0)
    knk = bp(RNG.standard_normal(n), 280, 1100) * np.exp(-t * 28.0) * 0.45
    return fades(np.tanh((sub * 0.9 + knk) * 1.4) * 0.75, 0.002, 0.04)


def sfx_pen_scratch(dur: float = 1.3):
    """Crisp felt-pen / ballpoint writing strokes on paper clipboard."""
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for st_t, ln in ((0.05, 0.22), (0.34, 0.18), (0.58, 0.28), (0.94, 0.24)):
        i0 = ns(st_t)
        m = min(ns(ln), n - i0)
        if m <= 0:
            continue
        tt = np.arange(m) / SR
        stroke = bp(RNG.standard_normal(m), 1800, 6200) * np.sin(np.pi * tt / ln)
        y[i0 : i0 + m] += stroke * 0.45
    return fades(y, 0.01, 0.04)


def sfx_sunlit_street(dur: float):
    """Bright warm city-morning ambience: soft breeze, gentle birdsong, distant cars."""
    n = ns(dur)
    t = np.arange(n) / SR
    breeze = bp(colored(n, RNG, slope=1.15), 140, 1200) * 0.14
    traffic = lp(colored(n, RNG, slope=1.5), 320) * (0.16 + 0.08 * np.sin(2 * np.pi * t / 3.4))
    birds = np.zeros(n)
    for bt, f0, f1 in (
        (0.45, 2900, 3850),
        (0.82, 3400, 2750),
        (2.15, 3100, 4100),
        (2.45, 3600, 3000),
        (4.30, 3050, 3950),
        (5.90, 3300, 2800),
        (7.10, 2950, 3750),
    ):
        if bt >= dur - 0.3:
            continue
        m = ns(0.16)
        i0 = ns(bt)
        if i0 + m >= n:
            continue
        tt = np.arange(m) / SR
        f = f0 + (f1 - f0) * (tt / 0.16) + 180 * np.sin(2 * np.pi * 24 * tt)
        chirp = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / 0.16) ** 1.6
        birds[i0 : i0 + m] += chirp * 0.15
    L = breeze + traffic + birds * 0.85
    R = np.roll(breeze, 900) + traffic * 0.92 + np.roll(birds, 220) * 1.05
    return fades(np.vstack([L, R]), 0.25, 0.45)


def build_music() -> np.ndarray:
    buf = np.zeros((2, N), dtype=np.float64)

    # 1. Act 1 + Act 2 (0.0 -> propose_count): Claustrophobic C-minor bunker thriller pulse
    t_a3 = B["propose_count"]
    t_a4 = B["timer_2min"]
    t_sil0 = B["silence_drop_start"]
    t_sil1 = B["silence_drop_end"]
    t_lab = B["dark_window_lab"]
    t_loop = B["bunker_loop"]

    # Deep bunker low-end rumble bed (0 -> silence drop)
    bunker_n = ns(t_sil0)
    b_hum = lp(colored(bunker_n, RNG, slope=1.6), 140) * 0.22
    t_b = np.arange(bunker_n) / SR
    b_drone = (0.14 * np.sin(2 * np.pi * 65.41 * t_b) + 0.08 * np.sin(2 * np.pi * 98.0 * t_b))
    add(buf, 0.0, np.vstack([b_hum + b_drone, np.roll(b_hum, 600) + b_drone * 0.95]), -4.0)

    # Act 1–2 pulsing thriller bass (C2 -> G1 -> Ab1 -> G1)
    beat = 0.50  # 120 BPM
    roots_a12 = [65.41, 65.41, 61.74, 51.91]
    t = 0.04
    step = 0
    while t < t_a3 - 0.1:
        f = roots_a12[(step // 4) % len(roots_a12)]
        vel = 0.48 if step % 4 == 0 else (0.30 if step % 2 == 0 else 0.18)
        add(buf, t, pulse_bass(f, 0.34, vel), -4.5 if t < B["alarm_red"] else -3.0)
        if step % 8 == 0:
            chord = [f * 2, f * 2 * 1.1892, f * 2 * 1.4983]
            add(buf, t, pad_chord(chord, 3.8, 0.22, dark=0.65), -5.0)
        t += beat
        step += 1

    # Act 3 (propose_count -> timer_2min): Mid-anomaly re-acceleration! (140 BPM tense 8th ostinato)
    beat3 = 0.428
    t = t_a3
    step = 0
    arp_notes = [261.63, 311.13, 392.00, 369.99]  # C4 Eb4 G4 F#4 (tritone unease!)
    while t < t_a4 - 0.1:
        f = 65.41 if (step // 8) % 2 == 0 else 58.27
        add(buf, t, pulse_bass(f, 0.28, 0.52 if step % 2 == 0 else 0.34), -2.2)
        add(buf, t, synth_piano(arp_notes[step % 4], 0.38, 0.24, bright=0.58), -5.5, pan=(-0.22 if step % 2 == 0 else 0.22))
        t += beat3
        step += 1

    # Act 4 (timer_2min -> silence_drop_start): Maximum claustrophobia & escalating sub-throb
    beat4 = 0.36
    t = t_a4
    step = 0
    while t < t_sil0 - 0.12:
        add(buf, t, pulse_bass(55.0 if step % 4 < 2 else 51.91, 0.25, 0.56), -1.8)
        if step % 4 == 0:
            add(buf, t, pad_chord([110.0, 155.56, 207.65], 1.5, 0.26, dark=0.85), -4.0)
        t += beat4
        step += 1

    # Act 5A (nothing_happens -> dark_window_lab): Warm sunlit major-7th awe + street ambience!
    street_dur = max(1.0, t_lab - t_sil1 + 0.5)
    add(buf, t_sil1 + 0.12, sfx_sunlit_street(street_dur), -2.0)
    add(buf, B["open_eyes_sky"], pad_chord([261.63, 329.63, 392.00, 493.88], 4.8, 0.28, dark=1.15), -4.5)
    add(buf, B["normal_street"], pad_chord([220.00, 261.63, 329.63, 392.00], 4.4, 0.26, dark=1.1), -5.0)
    for idx, nf in enumerate((523.25, 659.25, 587.33, 493.88)):
        add(buf, B["open_eyes_sky"] + idx * 1.15, synth_piano(nf, 1.5, 0.26, bright=0.72), -6.0, pan=-0.18 + 0.12 * idx)

    # Act 5B (dark_window_lab -> bunker_loop): Cold sterile observation lab hum + eerie minor triad
    lab_dur = max(1.0, t_loop - t_lab + 0.3)
    lab_n = ns(lab_dur)
    t_l = np.arange(lab_n) / SR
    lab_hum = 0.10 * np.sin(2 * np.pi * 100.0 * t_l) + 0.05 * np.sin(2 * np.pi * 200.0 * t_l) + lp(colored(lab_n, RNG, slope=0.9), 500) * 0.08
    add(buf, t_lab, fades(np.vstack([lab_hum, lab_hum]), 0.20, 0.25), -5.0)
    add(buf, t_lab + 0.1, pad_chord([146.83, 174.61, 220.00, 277.18], lab_dur, 0.24, dark=0.60), -4.8)

    # Act 5C (bunker_loop -> end): Chilling bunker loop return + dark lingering drone into 2.05s tail!
    end_dur = max(1.0, DUR - t_loop)
    add(buf, t_loop, pad_chord([65.41, 98.00, 155.56, 196.00], end_dur, 0.34, dark=0.72), -2.5)
    t = t_loop + 0.15
    while t < DUR - 0.35:
        add(buf, t, pulse_bass(65.41, 0.38, 0.44), -3.5)
        t += 0.65

    # HARD 1.05s TOTAL SILENCE GATE ON MUSIC!
    s0 = max(0, ns(t_sil0 - 0.02))
    s1 = min(N, ns(t_sil1 + 0.02))
    buf[:, s0:s1] = 0.0

    return buf


def build_sfx() -> np.ndarray:
    buf = np.zeros((2, N), dtype=np.float64)

    # --- ACT 1: Stop-scroll hook 50->51, blast door slam, sirens, red alarm ---
    add(buf, 0.05, plinkfx_sfx("click-hard", variant=0), -2.5)
    add(buf, 0.85, plinkfx_sfx("radar-ping", pitch=+2.0), -2.8)
    add(buf, 1.95, plinkfx_sfx("warning", pitch=-2.0), -2.0)  # 51 jump-cut slam!
    add(buf, B["door_last_sec"] + 0.15, plinkfx_sfx("step-metal", variant=0), -4.0, pan=-0.18)
    add(buf, B["door_last_sec"] + 0.48, plinkfx_sfx("step-metal", variant=1), -4.0, pan=0.14)
    add(buf, B["door_last_sec"] + 1.15, plinkfx_sfx("door-heavy", variant=0), -0.5)
    add(buf, B["door_last_sec"] + 1.55, sfx_distant_siren(3.2), -2.5, pan=0.12)
    add(buf, B["alarm_red"] + 0.08, plinkfx_sfx("alarm", variant=0, pitch=-1.0), -1.8)
    add(buf, B["alarm_red"] + 0.22, plinkfx_sfx("horror-sting", pitch=-1.5), -2.5)
    add(buf, B["alarm_red"] + 2.15, plinkfx_sfx("countdown", variant=0), -3.8)

    # --- ACT 2: Accusation, whispers, commander lock, biometric wristband scans ---
    add(buf, B["all_stare"] + 0.15, plinkfx_sfx("whoosh", variant=0, pitch=-2.0), -3.2)
    add(buf, B["show_pass"] + 0.35, plinkfx_sfx("click-hard", variant=1), -4.0)
    add(buf, B["show_pass"] + 1.75, plinkfx_sfx("whisper", variant=0), -3.5, pan=-0.22)
    add(buf, B["show_pass"] + 2.35, plinkfx_sfx("whisper", variant=1), -4.0, pan=0.22)
    add(buf, B["commander_order"] + 0.45, plinkfx_sfx("locked", variant=0, pitch=-2.0), -1.8)
    add(buf, B["control_window"] + 0.40, plinkfx_sfx("static-burst", variant=0, pitch=-3.0), -5.0)
    # Guards footsteps (4 anti-repetition variants!) + biometric scan pings
    t_gs = B["guards_scan"]
    for i in range(4):
        add(buf, t_gs + 0.15 + i * 0.46, plinkfx_sfx("step-metal", variant=i % 4), -4.8, pan=-0.20 + 0.14 * i)
    add(buf, t_gs + 1.45, plinkfx_sfx("radar-ping", variant=0, pitch=+4.0), -3.2, pan=-0.15)
    add(buf, t_gs + 2.15, plinkfx_sfx("radar-ping", variant=1, pitch=+4.0), -3.2, pan=0.15)
    add(buf, B["scan_50_valid"] + 0.35, plinkfx_sfx("ding-correct", variant=0), -2.8)
    add(buf, B["timer_5min"] + 0.55, plinkfx_sfx("warning", variant=1, pitch=-3.0), -2.2)

    # --- ACT 3: Mid-anomaly recount, stubborn 51, terminal typing -> ZUGRIFF VERWEIGERT ---
    t_mc = B["manual_count"]
    for i in range(5):
        add(buf, t_mc + 0.12 + i * 0.34, plinkfx_sfx("tick", variant=i % 4, pitch=+1.0 * i), -3.8)
    add(buf, B["realize_50"] + 0.25, plinkfx_sfx("ding-correct", variant=1, pitch=-2.0), -3.5)
    add(buf, B["stubborn_51"] + 0.25, plinkfx_sfx("dread-drone", pitch=-1.5), -2.8)
    add(buf, B["stubborn_51"] + 1.25, plinkfx_sfx("click-hard", variant=2, pitch=-2.0), -2.2)
    add(buf, B["stubborn_51"] + 1.65, plinkfx_sfx("click-hard", variant=3, pitch=+1.0), -2.0)
    # Commander typing furiously on terminal
    t_ct = B["cmd_terminal"]
    for i in range(7):
        add(buf, t_ct + 0.60 + i * 0.22, plinkfx_sfx("type", variant=i % 4), -4.0, pan=0.08)
    add(buf, B["access_denied"] + 0.85, plinkfx_sfx("buzzer-wrong", pitch=-2.5), -1.0)
    add(buf, B["access_denied"] + 0.92, plinkfx_sfx("horror-sting", pitch=-2.0), -2.2)

    # --- ACT 4: Panic, guards drag, airlock slam, 10s oxygen, 4 fist bangs, 5-4-3, outer hiss ---
    add(buf, B["timer_2min"] + 0.08, plinkfx_sfx("alarm", variant=1, pitch=+1.0), -2.0)
    add(buf, B["crowd_yell"] + 0.20, plinkfx_sfx("heartbeat", variant=0), -2.5)
    add(buf, B["guards_drag"] + 0.25, plinkfx_sfx("hit-heavy", variant=0, pitch=-2.0), -1.5)
    add(buf, B["guards_drag"] + 1.45, plinkfx_sfx("door-heavy", variant=1, pitch=-1.0), -0.5)
    add(buf, B["guards_drag"] + 1.85, plinkfx_sfx("locked", variant=1, pitch=-3.0), -2.0)
    add(buf, B["glass_cold"] + 0.45, plinkfx_sfx("heartbeat", variant=1), -2.0)
    add(buf, B["oxygen_10"] + 0.40, plinkfx_sfx("warning", variant=0, pitch=+2.0), -2.2)
    add(buf, B["oxygen_10"] + 1.60, plinkfx_sfx("countdown", variant=0), -3.0)
    # 4 heavy fist slams on thick glass + 5. 4. 3.
    t_fb = B["fist_bang"]
    for i, dt in enumerate((0.22, 0.72, 1.22, 1.72)):
        add(buf, t_fb + dt, sfx_glass_thump(), -0.5, pan=(-0.12 if i % 2 == 0 else 0.12))
    add(buf, t_fb + 2.25, plinkfx_sfx("countdown", variant=1, pitch=-2.0), -1.8)
    add(buf, t_fb + 2.85, plinkfx_sfx("countdown", variant=2, pitch=-3.0), -1.5)
    add(buf, t_fb + 3.45, plinkfx_sfx("countdown", variant=3, pitch=-4.0), -1.2)
    # Outer blast door pneumatic hiss -> slams directly into 1.05s HARD SILENCE DROP!
    add(buf, B["outer_hiss"] + 0.10, sfx_pneumatic_hiss(1.7), -0.8)
    add(buf, B["outer_hiss"] + 0.25, plinkfx_sfx("door-open", variant=0, pitch=-2.0), -2.0)

    # HARD 1.05s TOTAL SILENCE GATE ON SFX TOO!
    s0 = max(0, ns(B["silence_drop_start"] - 0.02))
    s1 = min(N, ns(B["silence_drop_end"] + 0.02))
    buf[:, s0:s1] = 0.0

    # --- ACT 5: Sunlight breath, lab reveal, clipboard scratch, red button, 49/50 loop alarm ---
    add(buf, B["open_eyes_sky"] + 0.10, plinkfx_sfx("whoosh", variant=2, pitch=+3.0), -5.5)
    add(buf, B["dark_window_lab"] + 0.08, plinkfx_sfx("whoosh", variant=3, pitch=-3.0), -3.5)
    add(buf, B["sci_note"] + 0.45, sfx_pen_scratch(1.5), -1.5, pan=0.14)
    # Tactile heavy red button press!
    add(buf, B["red_button"] + 0.65, plinkfx_sfx("button", variant=0, pitch=-2.0), +0.5)
    add(buf, B["red_button"] + 0.72, plinkfx_sfx("click-hard", variant=0, pitch=-4.0), -1.0)
    # Return to bunker: brutal siren + alarm + 49/50 odometer flip + chilling ending tick
    add(buf, B["bunker_loop"] + 0.10, plinkfx_sfx("alarm", variant=0, pitch=-1.0), -1.2)
    add(buf, B["bunker_loop"] + 0.25, plinkfx_sfx("horror-sting", pitch=-2.5), -1.5)
    add(buf, B["screen_49_50"] + 1.05, plinkfx_sfx("click-hard", variant=1, pitch=-3.0), -1.8)
    add(buf, B["screen_49_50"] + 2.15, plinkfx_sfx("click-hard", variant=2, pitch=-4.0), -1.8)
    add(buf, B["final_question"] + 0.15, plinkfx_sfx("dread-drone", pitch=-3.0), -3.5)
    add(buf, DUR - 1.15, plinkfx_sfx("tick", variant=0, pitch=-4.0), -4.5)
    add(buf, DUR - 0.55, plinkfx_sfx("tick", variant=1, pitch=-5.0), -5.0)

    return buf


def build_duck_envelope(words):
    rate = 100
    m = int(np.ceil(DUR * rate)) + 1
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
    return dbg(-4.8 * smooth)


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
    voice *= dbg(-15.5 - integrated(voice))

    with open(os.path.join(EP_DIR, "voice", "words.json"), encoding="utf-8") as f:
        words = json.load(f)

    duck = build_duck_envelope(words)
    music = build_music() * dbg(-8.8) * duck
    sfx = build_sfx() * dbg(-4.0) * (0.72 + 0.28 * duck)

    mix = voice + music + sfx
    # Subtle +1.4 dB opening hook presence (0-3.2s) for viral stop-scroll energy
    t_arr = np.arange(N) / SR
    hook_lift = dbg(1.4 * np.clip((3.6 - t_arr) / 0.8, 0.0, 1.0))
    mix *= hook_lift[None, :]

    # Guarantee crisp 1.05s pure silence window before Act 5 twist
    s0 = max(0, ns(B["silence_drop_start"] + 0.04))
    s1 = min(N, ns(B["silence_drop_end"] - 0.02))
    mix[:, s0:s1] = 0.0

    mix *= dbg(-14.7 - integrated(mix))
    mix = soft_limit(mix, -1.95)

    out_mix = os.path.join(HERE, "mix.wav")
    write_wav(out_mix, mix)

    pub_mix = os.path.join(ROOT, "public", "episodes", "ep09-bunker-remake", "mix.wav")
    os.makedirs(os.path.dirname(pub_mix), exist_ok=True)
    shutil.copy2(out_mix, pub_mix)

    print(
        f"Wrote {out_mix} ({DUR:.2f}s) | LUFS: {integrated(mix):.2f} | "
        f"LRA: {lra(mix):.2f} LU | True Peak: {true_peak(mix):.2f} dBTP"
    )


if __name__ == "__main__":
    main()
