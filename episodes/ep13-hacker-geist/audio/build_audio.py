#!/usr/bin/env python3
"""
Synthesizes 100% original (Content-ID-free) sneaky spy-heist / detective-noir
score, ambiances, and plinkfx CC0 procedural SFX locked 1:1 to ep13-hacker-geist
timeline.json (inspired by TWEeVM-y1jE's playful-spy -> noir-checkmate arc):

  - Act 1–3 (0.00–52.20s): 123 BPM D-minor sneaky spy-heist groove —
      plucked acoustic upright bass (Dm7 -> Gm7 -> A7b9 -> Dm7), staccato
      pizzicato strings, playful marimba/vibraphone motif, sly Rhodes minor-9
      chords, muted spy brass stabs, soft jazz brush/rim-click groove.
  - Tension Freeze (52.20–62.50s): Playful groove cuts cold on "Das ist eine
      Fälschung" -> ominous E1/Bb1 tritone cello/sub drone + tense heartbeat.
  - Act 4 (62.50–79.93s): Brief relief swell -> darker stealthy Fm/Cm pulsing
      pizzicato & ticking hi-hat cat-and-mouse groove as Nora springs the trap.
  - Act 5 (79.93–106.09s): Rising dark noir orchestral strings/brass over 40
      envelopes -> massive sub-drop on "Seoul stand nur in DEINEM Umschlag" ->
      silence vacuum + razor-sharp electronic lock CLICK -> brooding triumphant
      Em9 spy-noir cadence as Lukas's photo is revealed.

Masters to -14.8 LUFS, True Peak <= -1.2 dBTP, 48 kHz stereo.
"""
import json
import os
import shutil
import subprocess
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
RNG = np.random.default_rng(13404)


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


def bp(x, f1, f2, order=3):
    sos = signal.butter(
        order,
        [max(f1 / (SR * 0.5), 1e-4), min(f2 / (SR * 0.5), 0.99)],
        btype="band",
        output="sos",
    )
    return signal.sosfilt(sos, x, axis=-1)


def midi_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


# --- Spy-Heist Instruments ---

def upright_bass(midi: float, dur: float = 0.42, vel: float = 0.48):
    """Warm woody plucked acoustic upright bass with finger pluck transient."""
    n = ns(dur)
    t = np.arange(n) / SR
    f = midi_hz(midi)
    # Slight pitch settle on pluck
    f_inst = f * (1.0 + 0.012 * np.exp(-t * 45.0))
    ph = 2 * np.pi * np.cumsum(f_inst) / SR
    body = (
        1.00 * np.sin(ph) * np.exp(-t * 4.2)
        + 0.42 * np.sin(2 * ph + 0.2) * np.exp(-t * 6.5)
        + 0.16 * np.sin(3 * ph + 0.5) * np.exp(-t * 10.0)
    )
    pluck = bp(colored(n, RNG, slope=0.5), 350, 1400) * np.exp(-t * 65.0) * 0.22
    env = np.clip(t / 0.006, 0, 1)
    y = np.tanh((body + pluck) * 1.15) * env * vel
    return fades(lp(y, 900), 0.002, min(0.05, dur * 0.25))


def pizzicato(midi: float, dur: float = 0.28, vel: float = 0.34):
    """Snappy stealthy orchestral pizzicato string pluck."""
    n = ns(dur)
    t = np.arange(n) / SR
    f = midi_hz(midi)
    y = (
        1.00 * np.sin(2 * np.pi * f * t) * np.exp(-t * 9.5)
        + 0.48 * np.sin(2 * np.pi * f * 2.002 * t + 0.3) * np.exp(-t * 14.0)
        + 0.22 * np.sin(2 * np.pi * f * 3.004 * t + 0.6) * np.exp(-t * 21.0)
        + 0.10 * np.sin(2 * np.pi * f * 4.008 * t) * np.exp(-t * 28.0)
    )
    snap = bp(colored(n, RNG, slope=0.0), 1200, 4200) * np.exp(-t * 90.0) * 0.14
    atk = np.clip(t / 0.003, 0, 1)
    return fades((y + snap) * atk * vel, 0.001, min(0.04, dur * 0.25))


def marimba_hit(midi: float, dur: float = 0.34, vel: float = 0.26):
    """Warm woody marimba / detective vibraphone pluck."""
    n = ns(dur)
    t = np.arange(n) / SR
    f = midi_hz(midi)
    y = (
        1.0 * np.sin(2 * np.pi * f * t) * np.exp(-t * 7.8)
        + 0.24 * np.sin(2 * np.pi * f * 4.0 * t + 0.15) * np.exp(-t * 24.0)
    )
    atk = np.clip(t / 0.002, 0, 1)
    return fades(y * atk * vel, 0.001, 0.03)


def rhodes_stab(midis, dur: float = 0.36, vel: float = 0.22):
    """Warm sly Rhodes electric-piano minor-9 chord stab."""
    n = ns(dur)
    t = np.arange(n) / SR
    y_l = np.zeros(n)
    y_r = np.zeros(n)
    trem = 1.0 + 0.08 * np.sin(2 * np.pi * 5.2 * t)
    for idx, m in enumerate(midis):
        f = midi_hz(m)
        w = (
            1.0 * np.sin(2 * np.pi * f * t) * np.exp(-t * 3.4)
            + 0.20 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 8.0)
            + 0.12 * np.sin(2 * np.pi * f * 7.0 * t) * np.exp(-t * 35.0)  # tine bell
        )
        pan = -0.35 + 0.70 * (idx / max(1, len(midis) - 1))
        y_l += w * (1.0 - pan * 0.4) / len(midis)
        y_r += w * (1.0 + pan * 0.4) / len(midis)
    env = np.clip(t / 0.005, 0, 1) * trem
    out = np.vstack([lp(y_l, 2200), lp(y_r, 2200)]) * env[None, :] * vel
    return fades(out, 0.003, min(0.09, dur * 0.35))


def spy_brass_stab(midis, dur: float = 0.26, vel: float = 0.20):
    """Muted noir brass / sly detective horn punch."""
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for m in midis:
        f = midi_hz(m)
        saw = (
            1.0 * np.sin(2 * np.pi * f * t)
            + 0.55 * np.sin(2 * np.pi * f * 2 * t)
            + 0.32 * np.sin(2 * np.pi * f * 3 * t)
            + 0.18 * np.sin(2 * np.pi * f * 4 * t)
        )
        y += saw / len(midis)
    env = np.clip(t / 0.015, 0, 1) * np.exp(-t * 6.5)
    y = bp(np.tanh(y * 1.4), 260, 2100) * env * vel
    return fades(y, 0.004, 0.05)


def brush_perc(kind: str, vel: float = 0.20):
    """Subtle stealth jazz percussion (kick, rim, brush, tick)."""
    if kind == "kick":
        n = ns(0.14)
        t = np.arange(n) / SR
        f = 95.0 * np.exp(-t * 28.0) + 42.0
        y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 16.0)
        return fades(np.tanh(y * 1.2) * vel, 0.001, 0.02)
    elif kind == "rim":
        n = ns(0.065)
        t = np.arange(n) / SR
        tone = np.sin(2 * np.pi * 880 * t) * np.exp(-t * 65.0) + 0.5 * np.sin(2 * np.pi * 1620 * t) * np.exp(-t * 80.0)
        nz = bp(colored(n, RNG, slope=0.0), 1400, 4800) * np.exp(-t * 75.0)
        return fades((tone * 0.6 + nz * 0.6) * vel, 0.001, 0.015)
    elif kind == "tick":
        n = ns(0.045)
        t = np.arange(n) / SR
        nz = hp(colored(n, RNG, slope=0.0), 5200) * np.exp(-t * 85.0)
        return fades(nz * vel, 0.001, 0.01)
    else:  # brush
        n = ns(0.12)
        t = np.arange(n) / SR
        nz = bp(colored(n, RNG, slope=0.0), 3200, 8800) * np.exp(-t * 26.0)
        return fades(nz * vel, 0.004, 0.03)


def noir_strings(midis, dur: float, vel: float = 0.22, dark: bool = False):
    """Rich lush stereo noir strings / cello pad."""
    n = ns(dur)
    t = np.arange(n) / SR
    y_l = np.zeros(n)
    y_r = np.zeros(n)
    for idx, m in enumerate(midis):
        f = midi_hz(m)
        det = 1.0 + 0.0032 * ((idx % 2) * 2 - 1)
        vib = 1.0 + 0.002 * np.sin(2 * np.pi * 4.5 * t + idx)
        p1 = 2 * np.pi * np.cumsum(f * vib) / SR
        p2 = 2 * np.pi * np.cumsum(f * det * vib) / SR
        h = 0.30 if not dark else 0.16
        w1 = np.sin(p1) + h * np.sin(2 * p1) + 0.12 * h * np.sin(3 * p1)
        w2 = np.sin(p2 + 0.5) + h * np.sin(2 * p2 + 0.3) + 0.12 * h * np.sin(3 * p2)
        y_l += w1 / len(midis)
        y_r += w2 / len(midis)
    atk = min(0.55, dur * 0.25)
    rel = min(0.70, dur * 0.30)
    env = np.clip(t / atk, 0, 1) * np.clip((dur - t) / rel, 0, 1)
    fc = 720 if dark else 1450
    out = np.vstack([lp(y_l, fc), lp(y_r, fc)]) * env[None, :] * vel
    return fades(out, 0.04, 0.12)


def sfx_sub_drop(dur: float = 1.25, f0: float = 112.0, f1: float = 29.0):
    n = ns(dur)
    t = np.arange(n) / SR
    freqs = f0 * ((f1 / f0) ** np.clip(t / dur, 0, 1))
    ph = 2 * np.pi * np.cumsum(freqs) / SR
    y = np.sin(ph) * np.exp(-t * 2.3) * np.clip(t / 0.010, 0, 1)
    return fades(np.tanh(y * 1.4) * 0.78, 0.003, 0.14)


def sfx_electronic_lock():
    """Sharp metallic solenoid lock click + descending red deny beep."""
    n = ns(0.45)
    t = np.arange(n) / SR
    # Mechanical bolt clack at t=0.02s and t=0.09s
    clack = np.zeros(n)
    for tc, amp in [(0.015, 0.9), (0.085, 0.65)]:
        idx = int(tc * SR)
        ln = min(int(0.055 * SR), n - idx)
        tt = np.arange(ln) / SR
        c = (
            bp(colored(ln, RNG, slope=0.0), 900, 4600) * np.exp(-tt * 70.0)
            + 0.7 * np.sin(2 * np.pi * 620 * tt) * np.exp(-tt * 55.0)
            + 0.5 * np.sin(2 * np.pi * 1840 * tt) * np.exp(-tt * 95.0)
        )
        clack[idx : idx + ln] += c * amp
    # Crisp short red-lock electronic chirp at 0.11s
    beep = np.zeros(n)
    b0 = int(0.11 * SR)
    bn = min(int(0.14 * SR), n - b0)
    tb = np.arange(bn) / SR
    beep[b0 : b0 + bn] = np.sin(2 * np.pi * 520 * tb) * np.exp(-tb * 22.0) * 0.25
    return fades(np.tanh((clack + beep) * 1.25) * 0.75, 0.001, 0.04)


def sfx_heartbeat(vel: float = 0.52):
    n = ns(0.55)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for tc, f0, amp in [(0.02, 54.0, 1.0), (0.20, 46.0, 0.62)]:
        dt = np.maximum(0.0, t - tc)
        mask = t >= tc
        y[mask] += np.sin(2 * np.pi * f0 * dt[mask]) * np.exp(-dt[mask] * 18.0) * amp
    return fades(lp(y, 160) * vel, 0.004, 0.06)


def sfx_paper_slide(dur: float = 0.28):
    n = ns(dur)
    t = np.arange(n) / SR
    nz = bp(colored(n, RNG, slope=0.0), 1400, 5200)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.2
    return fades(nz * env * 0.36, 0.01, 0.04)


def load_suno_bed(mp3_path: str, n_samples: int, voice_lufs: float) -> np.ndarray:
    """Decode Suno MP3 to 48 kHz stereo float64, apply gentle vocal-pocket EQ, and match loudness relative to voice."""
    tmp_wav = os.path.join(HERE, "_suno_bed_48k.wav")
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            mp3_path,
            "-ar",
            str(SR),
            "-ac",
            "2",
            "-c:a",
            "pcm_s24le",
            "-af",
            "highpass=f=38,equalizer=f=2100:t=q:w=1.1:g=-2.4",
            tmp_wav,
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    bed, _ = read_wav(tmp_wav)
    os.remove(tmp_wav)
    if bed.shape[1] < n_samples:
        bed = np.pad(bed, ((0, 0), (0, n_samples - bed.shape[1])))
    else:
        bed = bed[:, :n_samples]
    # Calibrate un-ducked music bed to sit ~7.5 dB below voiceover (ducks to ~-11.5 dB during speech!)
    bed_lufs = integrated(bed)
    bed = bed * dbg((voice_lufs - 7.5) - bed_lufs)
    # Brief dramatic -5.5 dB dip during the door-lock click vacuum (s57..s59) so CLICK pops!
    t_axis = np.arange(n_samples) / SR
    lock_dip = np.ones(n_samples, dtype=np.float64)
    lock_dip[(t_axis >= B["s57"]) & (t_axis <= B["s59"])] = dbg(-5.5)
    lock_dip = ndimage.uniform_filter1d(lock_dip, size=int(0.28 * SR))
    bed = bed * lock_dip[None, :]
    return fades(bed, 0.04, 1.80)


def main():
    voice_path = os.path.join(EP_DIR, "voice", "voice.wav")
    voice, _ = read_wav(voice_path)
    if voice.shape[1] < N:
        voice = np.pad(voice, ((0, 0), (0, N - voice.shape[1])))
    else:
        voice = voice[:, :N]

    music = np.zeros((2, N), dtype=np.float64)
    sfx = np.zeros((2, N), dtype=np.float64)
    amb = np.zeros((2, N), dtype=np.float64)

    # =========================================================================
    # 1. ORIGINAL SPY-HEIST / NOIR SCORE (123 BPM, modeled on TWEeVM-y1jE arc)
    # =========================================================================
    BEAT = 60.0 / 123.0  # 0.4878s
    SWING = 0.57         # sneaky spy swung 8th feel

    # --- SECTION A: ACT 1–3 PLAYFUL SNEAKY SPY-HEIST GROOVE (0.00–52.10s, D minor) ---
    # 4-bar walking spy bass + pizzicato + marimba + Rhodes stabs
    # Chords: Bar 0: Dm7 | Bar 1: Dm7/A | Bar 2: Gm7 | Bar 3: A7b9
    BASS_PAT = [
        # Bar 0 (Dm): D2, A2, F2, G2
        [38, 45, 41, 43],
        # Bar 1 (Dm): D2, F2, A2, C3
        [38, 41, 45, 48],
        # Bar 2 (Gm): G2, D3, Bb2, A2
        [43, 50, 46, 45],
        # Bar 3 (A7b9): A2, E2, G2, C#2/A2
        [45, 40, 43, 45],
    ]
    PIZZ_PAT = [
        # (beat_offset, midi, pan)
        [(0.0, 62, -0.25), (0.5 + (SWING - 0.5), 65, 0.15), (1.5 + (SWING - 0.5), 69, -0.15), (2.5 + (SWING - 0.5), 68, 0.25), (3.0, 69, -0.20)],
        [(0.0, 62, -0.20), (1.0, 65, 0.20), (2.0, 69, -0.25), (2.5 + (SWING - 0.5), 72, 0.25), (3.5 + (SWING - 0.5), 69, 0.0)],
        [(0.0, 67, 0.25), (0.5 + (SWING - 0.5), 70, -0.20), (1.5 + (SWING - 0.5), 74, 0.15), (2.5 + (SWING - 0.5), 72, -0.25), (3.0, 70, 0.10)],
        [(0.0, 69, -0.25), (1.0, 67, 0.20), (2.0, 64, -0.15), (2.5 + (SWING - 0.5), 61, 0.25), (3.5 + (SWING - 0.5), 64, 0.0)],
    ]
    CHORDS_A = [
        [50, 53, 57, 60, 64],  # Dm9
        [50, 53, 57, 60],      # Dm7
        [55, 58, 62, 65],      # Gm7
        [49, 55, 58, 64],      # A7b9
    ]

    t_bar = 0.05
    bar_idx = 0
    while t_bar < 51.85:
        b = bar_idx % 4
        # Cheekier brighter groove during pizza & trolling sections
        cheeky = (13.8 <= t_bar <= 19.2) or (36.2 <= t_bar <= 46.8)
        v_scale = 1.08 if cheeky else 0.96

        # Upright bass on every quarter beat
        for q in range(4):
            tq = t_bar + q * BEAT
            if tq >= 51.90:
                break
            add(music, tq, upright_bass(BASS_PAT[b][q], dur=BEAT * 0.92, vel=0.44 * v_scale), gain_db=-4.5, pan=-0.08)
            # Soft jazz percussion
            if q in (0, 2):
                add(music, tq, brush_perc("kick", vel=0.18), gain_db=-10.0)
            if q in (1, 3):
                add(music, tq, brush_perc("rim", vel=0.14 if not cheeky else 0.18), gain_db=-10.5, pan=0.18)
            add(music, tq + BEAT * SWING, brush_perc("brush", vel=0.09), gain_db=-12.0, pan=-0.22)

        # Sneaky pizzicato + marimba motif
        for boff, m, pan in PIZZ_PAT[b]:
            tp = t_bar + boff * BEAT
            if tp >= 51.90:
                break
            add(music, tp, pizzicato(m, dur=0.26, vel=0.28 * v_scale), gain_db=-6.5, pan=pan)
            if cheeky or (bar_idx % 2 == 1):
                add(music, tp, marimba_hit(m + 12 if cheeky else m, dur=0.30, vel=0.18), gain_db=-9.5, pan=-pan * 0.7)

        # Sly Rhodes chord stabs on beat 1.5 and 3.5
        for st_off in (1.0, 3.0):
            ts = t_bar + st_off * BEAT
            if ts < 51.85:
                add(music, ts, rhodes_stab(CHORDS_A[b], dur=0.38, vel=0.19), gain_db=-8.5)

        # Muted spy brass punctuation on turnaround bars
        if b == 3 and (t_bar + 2.5 * BEAT) < 51.85:
            add(music, t_bar + 2.5 * BEAT, spy_brass_stab([57, 61, 64, 67], dur=0.26, vel=0.18), gain_db=-8.0, pan=0.22)
        if b == 0 and bar_idx > 0 and (t_bar + 0.0) < 51.85:
            add(music, t_bar, spy_brass_stab([50, 57, 62], dur=0.24, vel=0.16), gain_db=-9.0, pan=-0.22)

        t_bar += 4 * BEAT
        bar_idx += 1

    # --- SECTION B: TENSION FREEZE (52.10–62.40s, "Das ist eine Fälschung" -> "Intuition") ---
    # Sudden cold drop into E1/Bb1 tritone drone + slow heartbeat!
    add(music, 52.10, noir_strings([40, 46, 52, 59], dur=10.2, vel=0.24, dark=True), gain_db=-5.0)
    add(music, 54.65, noir_strings([28, 40, 46], dur=7.5, vel=0.28, dark=True), gain_db=-4.5)
    for hb_t in [53.2, 54.4, 55.6, 56.8, 58.0, 59.1, 60.2]:
        add(music, hb_t, sfx_heartbeat(vel=0.48), gain_db=-5.5)

    # Brief relief breath at 62.15s ("Du bist sicher, du hast dich rausgeredet")
    add(music, 62.15, noir_strings([48, 55, 60, 64], dur=2.2, vel=0.18, dark=False), gain_db=-7.5)

    # --- SECTION C: ACT 4 DARKER STEALTH CAT-AND-MOUSE (64.10–79.90s, F minor / C minor) ---
    BASS_C = [
        [41, 48, 44, 46],  # Fm
        [41, 44, 48, 51],  # Fm7
        [36, 43, 39, 41],  # Cm
        [43, 38, 41, 47],  # G7b9
    ]
    CHORDS_C = [
        [53, 56, 60, 63],  # Fm7
        [53, 56, 60, 65],  # Fm
        [48, 51, 55, 58],  # Cm7
        [47, 53, 56, 62],  # G7b9
    ]
    t_bar = 64.10
    bar_idx = 0
    while t_bar < 79.80:
        b = bar_idx % 4
        for q in range(4):
            tq = t_bar + q * BEAT
            if tq >= 79.85:
                break
            add(music, tq, upright_bass(BASS_C[b][q], dur=BEAT * 0.85, vel=0.40), gain_db=-5.5, pan=-0.05)
            add(music, tq, brush_perc("tick", vel=0.15), gain_db=-10.0, pan=0.20)
            add(music, tq + BEAT * 0.5, brush_perc("tick", vel=0.10), gain_db=-12.5, pan=-0.18)
            # Stealthy pulsing pizzicato ostinato
            p_note = BASS_C[b][q] + 24
            add(music, tq, pizzicato(p_note, dur=0.22, vel=0.22), gain_db=-7.5, pan=-0.22 if q % 2 == 0 else 0.22)
            add(music, tq + BEAT * 0.5, marimba_hit(p_note + 7, dur=0.20, vel=0.14), gain_db=-10.5, pan=0.15)
        add(music, t_bar + BEAT, rhodes_stab(CHORDS_C[b], dur=0.42, vel=0.17), gain_db=-9.5)
        t_bar += 4 * BEAT
        bar_idx += 1

    # --- SECTION D: ACT 5 NOIR CHECKMATE CLIMAX (79.93–106.09s, E minor / Phrygian) ---
    # 79.93–90.15s: Rising dark noir orchestral chords + accelerating tick over 40 envelopes
    add(music, 79.93, noir_strings([40, 47, 52, 55, 59], dur=4.5, vel=0.25, dark=False), gain_db=-5.5)  # Em
    add(music, 84.35, noir_strings([36, 48, 52, 55, 59], dur=3.9, vel=0.27, dark=False), gain_db=-5.0)  # Cmaj7
    add(music, 88.25, noir_strings([35, 47, 51, 57, 60], dur=2.2, vel=0.30, dark=False), gain_db=-4.5)  # B7b9
    # Rising pizzicato & clock tick from 81.8 to 90.1
    t_tick = 81.80
    step = 0.28
    idx_t = 0
    while t_tick < 90.05:
        m_p = [52, 55, 59, 64, 59, 55][idx_t % 6]
        add(music, t_tick, pizzicato(m_p, dur=0.18, vel=0.24), gain_db=-7.0, pan=-0.25 if idx_t % 2 == 0 else 0.25)
        add(music, t_tick, brush_perc("tick", vel=0.16), gain_db=-9.5)
        t_tick += step
        step = max(0.16, step * 0.985)
        idx_t += 1

    # 90.17–94.00s: Massive checkmate drop ("Seoul stand nur in DEINEM Umschlag")
    add(music, 90.17, noir_strings([28, 40, 47, 52, 55], dur=3.85, vel=0.32, dark=True), gain_db=-3.8)
    add(music, 90.20, spy_brass_stab([40, 47, 52, 55], dur=0.95, vel=0.26), gain_db=-5.5)

    # 94.03–96.00s: Near-silent tension vacuum for the door & lock click!
    add(music, 94.03, noir_strings([28, 40], dur=2.0, vel=0.12, dark=True), gain_db=-11.0)

    # 96.03–106.09s: Board flips -> Lukas's photo -> Nora smiles "Glückwunsch"
    add(music, 96.03, noir_strings([40, 47, 52, 55, 62], dur=5.6, vel=0.30, dark=False), gain_db=-4.2)  # Em7
    add(music, 98.33, noir_strings([28, 40, 52, 59, 66], dur=7.6, vel=0.32, dark=False), gain_db=-3.8)  # Em9 climax!
    # Iconic sly final spy-noir cadence (101.6–105.8s)
    add(music, 101.65, upright_bass(40, dur=0.70, vel=0.45), gain_db=-4.5)
    add(music, 102.35, upright_bass(47, dur=0.55, vel=0.42), gain_db=-5.0)
    add(music, 103.10, upright_bass(40, dur=1.40, vel=0.48), gain_db=-4.0)
    add(music, 103.12, rhodes_stab([52, 55, 59, 66, 69], dur=2.5, vel=0.24), gain_db=-5.5)
    add(music, 104.20, spy_brass_stab([40, 47, 55, 59], dur=0.85, vel=0.22), gain_db=-6.5)
    add(music, 104.95, marimba_hit(76, dur=1.0, vel=0.22), gain_db=-7.5, pan=0.15)

    # Override procedural score with custom Suno AI spy-heist track when present
    suno_mp3 = os.path.join(HERE, "suno_bed.mp3")
    use_suno = os.path.exists(suno_mp3)
    if use_suno:
        music = load_suno_bed(suno_mp3, N, integrated(voice))

    # =========================================================================
    # 2. SUBTLE AMBIENCE BED (Room tone + Cyber hum)
    # =========================================================================
    room_noise = lp(colored(N, RNG, slope=1.2), 260) * 0.012
    amb[0] += room_noise
    amb[1] += np.roll(room_noise, 37)

    # =========================================================================
    # 3. PLINKFX CC0 PROCEDURAL SFX LOCKED TO EVERY KEY SHOT & TRANSIENT
    # =========================================================================
    # Act 1
    add(sfx, 0.03, plinkfx_sfx("notify", variant=0, pitch=-4.0), gain_db=-8.0)
    add(sfx, B["s02"] + 0.05, sfx_paper_slide(0.32), gain_db=-4.0)
    add(sfx, B["s02"] + 1.55, plinkfx_sfx("thud", variant=0, pitch=-3.0), gain_db=-6.5)
    add(sfx, B["s03"] + 0.85, plinkfx_sfx("static-burst", variant=0, pitch=+2.0), gain_db=-10.0)
    add(sfx, B["s03"] + 1.80, sfx_sub_drop(0.75, 95, 34), gain_db=-7.5)
    add(sfx, B["s04"] + 0.10, plinkfx_sfx("radar-ping", variant=0, pitch=-2.0), gain_db=-8.5)
    add(sfx, B["s05"] + 0.06, plinkfx_sfx("type", variant=0), gain_db=-7.0)
    add(sfx, B["s05"] + 0.78, plinkfx_sfx("ding-correct", variant=0, pitch=+1.0), gain_db=-7.5)
    add(sfx, B["s06"] + 0.08, plinkfx_sfx("click-hard", variant=0, pitch=+2.0), gain_db=-8.0)
    add(sfx, B["s07"] + 0.08, plinkfx_sfx("click-hard", variant=1, pitch=+4.0), gain_db=-8.0)
    add(sfx, B["s08"] + 0.06, plinkfx_sfx("ding-correct", variant=1, pitch=+3.0), gain_db=-9.0)
    for k_i, kt in enumerate([14.25, 14.52, 14.85, 15.18]):
        add(sfx, kt, plinkfx_sfx("type", variant=k_i % 4), gain_db=-10.5, pan=0.2)
    add(sfx, B["s10"] + 0.05, plinkfx_sfx("notify", variant=1, pitch=+2.0), gain_db=-7.0)
    add(sfx, B["s10"] + 0.95, plinkfx_sfx("ding-correct", variant=2, pitch=+5.0), gain_db=-7.5)
    add(sfx, B["s12"] + 0.08, plinkfx_sfx("radar-ping", variant=1, pitch=+2.0), gain_db=-6.0)
    add(sfx, B["s12"] + 0.55, plinkfx_sfx("radar-ping", variant=2, pitch=+2.0), gain_db=-7.5)
    # Door knock & door burst
    add(sfx, B["s13"] + 0.06, plinkfx_sfx("thud", variant=1, pitch=+4.0), gain_db=-4.5)
    add(sfx, B["s13"] + 0.24, plinkfx_sfx("thud", variant=2, pitch=+4.5), gain_db=-4.5)
    add(sfx, B["s13"] + 0.42, plinkfx_sfx("thud", variant=3, pitch=+4.0), gain_db=-4.5)
    add(sfx, B["s14"] + 0.04, plinkfx_sfx("door-open", variant=0, pitch=-2.0), gain_db=-3.5)
    add(sfx, B["s14"] + 0.12, plinkfx_sfx("hit-heavy", variant=0, pitch=-3.0), gain_db=-6.0)
    add(sfx, B["s16"] + 0.08, sfx_paper_slide(0.28), gain_db=-4.0)
    add(sfx, B["s16"] + 0.85, plinkfx_sfx("thud", variant=0, pitch=+1.0), gain_db=-5.0)  # FBI stamp
    add(sfx, B["s17"] + 0.06, plinkfx_sfx("click-hard", variant=2, pitch=+1.0), gain_db=-7.0)

    # Act 2
    add(sfx, B["s19"] + 0.12, plinkfx_sfx("whoosh", variant=0, pitch=+2.0), gain_db=-8.5)
    add(sfx, B["s20"] + 0.25, plinkfx_sfx("step-stone", variant=0), gain_db=-9.5)
    add(sfx, B["s20"] + 0.72, plinkfx_sfx("step-stone", variant=1), gain_db=-9.5)
    add(sfx, B["s21"] + 0.14, plinkfx_sfx("click-hard", variant=3), gain_db=-8.5)
    add(sfx, B["s22"] + 0.08, sfx_sub_drop(0.95, 92, 34), gain_db=-6.5)
    add(sfx, B["s24"] + 0.12, plinkfx_sfx("radar-ping", variant=0, pitch=+1.0), gain_db=-7.5)
    add(sfx, B["s24"] + 0.95, plinkfx_sfx("notify", variant=2, pitch=+3.0), gain_db=-7.0)
    add(sfx, B["s25"] + 0.15, plinkfx_sfx("radar-ping", variant=3, pitch=+4.0), gain_db=-8.5)
    add(sfx, B["s27"] + 0.10, plinkfx_sfx("notify", variant=3, pitch=-1.0), gain_db=-7.0)
    add(sfx, B["s29"] + 0.62, plinkfx_sfx("ding-correct", variant=0, pitch=+6.0), gain_db=-5.5)  # +5.000€ bonus!

    # Act 3
    add(sfx, B["s31"] + 0.18, plinkfx_sfx("step-stone", variant=2), gain_db=-10.0)
    add(sfx, B["s32"] + 0.05, sfx_paper_slide(0.30), gain_db=-4.5)
    add(sfx, B["s33"] + 1.55, plinkfx_sfx("horror-sting", variant=0, pitch=-4.0), gain_db=-7.5)
    add(sfx, B["s34"] + 0.12, sfx_sub_drop(0.90, 88, 32), gain_db=-6.0)
    add(sfx, B["s35"] + 0.08, plinkfx_sfx("hit-heavy", variant=1, pitch=-6.0), gain_db=-5.5)
    add(sfx, B["s36"] + 0.04, plinkfx_sfx("dread-drone", variant=0, pitch=-2.0), gain_db=-10.0)
    add(sfx, B["s39"] + 0.95, plinkfx_sfx("door-close", variant=0, pitch=+6.0), gain_db=-5.5)  # folder closes shut!
    add(sfx, B["s40"] + 0.25, plinkfx_sfx("whoosh", variant=1, pitch=-2.0), gain_db=-10.0)

    # Act 4
    add(sfx, B["s41"] + 0.18, sfx_paper_slide(0.26), gain_db=-4.5)
    add(sfx, B["s42"] + 0.06, sfx_paper_slide(0.32), gain_db=-3.5)
    add(sfx, B["s45"] + 0.15, sfx_paper_slide(0.36), gain_db=-3.5)
    add(sfx, B["s45"] + 0.85, sfx_sub_drop(0.70, 90, 38), gain_db=-7.5)
    for ti, tt in enumerate([75.40, 75.72, 76.02, 76.38, 76.72, 77.10, 77.48]):
        add(sfx, tt, plinkfx_sfx("type", variant=ti % 4, pitch=+1.0), gain_db=-9.0)
    add(sfx, 78.35, plinkfx_sfx("whoosh", variant=2, pitch=+5.0), gain_db=-6.5)  # message sent!
    add(sfx, 78.48, plinkfx_sfx("notify", variant=0, pitch=+4.0), gain_db=-7.5)

    # Act 5
    add(sfx, B["s50"] + 0.12, sfx_paper_slide(0.45), gain_db=-5.0)
    for li in range(7):
        add(sfx, B["s51"] + 0.18 + li * 0.24, plinkfx_sfx("tick", variant=li % 4, pitch=+2.0 + li * 0.4), gain_db=-8.5)
    add(sfx, B["s52"] + 0.12, plinkfx_sfx("whoosh", variant=3, pitch=-3.0), gain_db=-7.5)
    add(sfx, B["s53"] + 0.05, plinkfx_sfx("click-hard", variant=0, pitch=+2.0), gain_db=-7.0)
    add(sfx, B["s54"] + 0.06, plinkfx_sfx("notify", variant=1, pitch=-3.0), gain_db=-7.0)
    add(sfx, B["s55"] + 0.08, sfx_sub_drop(1.40, 118, 28), gain_db=-2.8)
    add(sfx, B["s55"] + 0.12, plinkfx_sfx("hit-heavy", variant=2, pitch=-5.0), gain_db=-4.5)
    # Lock click!
    add(sfx, B["s58"] + 0.18, sfx_electronic_lock(), gain_db=-1.5)
    add(sfx, B["s58"] + 0.20, plinkfx_sfx("locked", variant=0, pitch=-1.0), gain_db=-4.0)
    # Investigation board spins 180°
    add(sfx, B["s59"] + 0.20, plinkfx_sfx("whoosh", variant=0, pitch=-4.0), gain_db=-5.5)
    add(sfx, B["s59"] + 0.55, plinkfx_sfx("ratchet", variant=0, pitch=-3.0), gain_db=-9.0)
    # Photo reveal boom
    add(sfx, B["s60"] + 0.08, sfx_sub_drop(1.30, 104, 30), gain_db=-3.5)
    add(sfx, B["s60"] + 0.10, plinkfx_sfx("horror-sting", variant=1, pitch=-3.0), gain_db=-7.0)
    add(sfx, B["s61"] + 0.10, plinkfx_sfx("ding-correct", variant=3, pitch=-2.0), gain_db=-9.5)

    # =========================================================================
    # 4. VOICE-AWARE DUCKING & BROADCAST MASTERING (-14.8 LUFS, <= -1.2 dBTP)
    # =========================================================================
    v_env = np.abs(voice[0]) + np.abs(voice[1])
    v_smooth = ndimage.uniform_filter1d(v_env, size=int(0.18 * SR))
    duck_gain = np.where(v_smooth > 0.015, dbg(-4.0 if use_suno else -3.6), 1.0)
    duck_gain = ndimage.uniform_filter1d(duck_gain, size=int(0.16 * SR))

    mix = (
        voice * dbg(0.0)
        + music * duck_gain[None, :] * dbg(0.0 if use_suno else -7.8)
        + sfx * dbg(-2.5)
        + amb * dbg(-6.0 if use_suno else -4.0)
    )

    # Gentle master fade in/out
    mix = fades(mix, 0.015, 0.25)

    # Master to -14.8 LUFS with safe soft-clipper & true-peak limiter <= -1.2 dBTP
    cur_lufs = integrated(mix)
    gain_needed = -14.8 - cur_lufs
    mix = mix * dbg(gain_needed)

    tp_limit = dbg(-1.35)
    peak = np.max(np.abs(mix))
    if peak > tp_limit:
        # Smooth soft knee limiting
        mix = tp_limit * np.tanh(mix / tp_limit)

    # Second pass tiny LUFS trim if limiter pulled it slightly
    cur_lufs2 = integrated(mix)
    if cur_lufs2 < -15.3:
        mix = np.clip(mix * dbg(min(1.0, -14.9 - cur_lufs2)), -tp_limit, tp_limit)

    out_wav = os.path.join(HERE, "mix.wav")
    write_wav(out_wav, mix)

    # Copy mix.wav to public/audio/ for Remotion staticFile()
    pub_dir = os.path.join(ROOT, "public", "audio")
    os.makedirs(pub_dir, exist_ok=True)
    shutil.copy2(out_wav, os.path.join(pub_dir, "ep13-hacker-geist.wav"))

    print(
        f"Mastered {out_wav}: dur={DUR:.2f}s | LUFS={integrated(mix):.2f} | "
        f"LRA={lra(mix):.2f} | TP={true_peak(mix):.2f} dBTP"
    )


if __name__ == "__main__":
    main()
