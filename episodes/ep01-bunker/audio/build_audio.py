#!/usr/bin/env python3
"""
Synthesizes 100% original (zero Content-ID) suspense score + bunker/street/lab SFX
for ep01-bunker, ducks under voice.wav using words.json, and masters to -15.0 LUFS.
Output:
  - episodes/ep01-bunker/audio/mix.wav (48 kHz stereo 24-bit)
  - public/episodes/ep01-bunker/mix.wav (copy for Remotion Studio preview)
"""
import json, os, sys, shutil
import numpy as np
from scipy import signal, ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
EP_DIR = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(EP_DIR))
sys.path.insert(0, os.path.join(ROOT, "scripts", "audio"))

from dsp import SR, ns, st, dbg, read_wav, write_wav, integrated, true_peak, fades

with open(os.path.join(EP_DIR, "voice", "timeline.json"), encoding="utf-8") as _f:
    BEATS = json.load(_f)

DUR = float(BEATS["total_dur"])
N = ns(DUR)
RNG = np.random.default_rng(42)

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
    buf[:, i0:i0+n] += c[:, :n] * dbg(gain_db)

def env_ad(n: int, a: float, d: float):
    t = np.arange(n) / SR
    att = np.clip(t / max(a, 1e-4), 0, 1)
    dec = np.exp(-np.maximum(0, t - a) / max(d, 1e-4))
    return att * dec

def lp(x, fc, order=4):
    sos = signal.butter(order, min(fc / (SR * 0.5), 0.99), btype="low", output="sos")
    return signal.sosfilt(sos, x)

def hp(x, fc, order=4):
    sos = signal.butter(order, max(fc / (SR * 0.5), 1e-4), btype="high", output="sos")
    return signal.sosfilt(sos, x)

def bp(x, f1, f2, order=3):
    sos = signal.butter(order, [max(f1/(SR*0.5), 1e-4), min(f2/(SR*0.5), 0.99)], btype="band", output="sos")
    return signal.sosfilt(sos, x)

# ================================================================ SFX Generators
def sfx_door_slam():
    n = ns(1.3)
    t = np.arange(n) / SR
    # Sub impact + metallic resonance + latch
    sub = np.sin(2 * np.pi * (85 * np.exp(-t * 9) + 32) * t) * np.exp(-t * 6.5)
    noise = bp(RNG.standard_normal(n), 140, 1800) * np.exp(-t * 14)
    clang = (np.sin(2*np.pi*310*t) + 0.5*np.sin(2*np.pi*540*t)) * np.exp(-t * 18) * 0.35
    x = sub * 0.9 + noise * 0.55 + clang
    # Lock clack at 0.28s
    i = ns(0.28)
    m = ns(0.18)
    tt = np.arange(m)/SR
    clack = bp(RNG.standard_normal(m), 900, 3800) * np.exp(-tt * 42) * 0.7
    x[i:i+m] += clack
    return fades(np.tanh(x * 1.4), 0.004, 0.25)

def sfx_siren(dur=2.6, f_lo=390.0, f_hi=690.0, rate=0.65):
    n = ns(dur)
    t = np.arange(n) / SR
    lfo = 0.5 - 0.5 * np.cos(2 * np.pi * rate * t)
    freq = f_lo + (f_hi - f_lo) * lfo
    phase = 2 * np.pi * np.cumsum(freq) / SR
    x = np.sin(phase) * 0.65 + np.sin(2 * phase) * 0.22 + np.sin(3 * phase) * 0.08
    x = lp(x, 1600)
    return fades(x, 0.25, 0.45)

def sfx_alarm_klaxon(dur=5.5):
    n = ns(dur)
    t = np.arange(n) / SR
    # Pulsing dystopian bunker horn every 1.1s
    pulse = np.clip(np.sin(2 * np.pi * 0.92 * t) * 2.5, 0, 1) ** 1.4
    freq = 440 + 40 * np.sin(2 * np.pi * 0.92 * t)
    ph = 2 * np.pi * np.cumsum(freq) / SR
    x = (np.sin(ph) * 0.55 + 0.35 * np.sin(ph * 1.5) + 0.15 * np.sin(ph * 2.0)) * pulse
    x = bp(x, 220, 2200)
    return fades(x, 0.08, 0.5)

def sfx_beep(freq=1100.0, dur=0.14):
    n = ns(dur)
    t = np.arange(n) / SR
    x = (np.sin(2*np.pi*freq*t) + 0.2*np.sin(4*np.pi*freq*t)) * env_ad(n, 0.005, dur * 0.45)
    return fades(x, 0.003, 0.03)

def sfx_error_buzz():
    n = ns(0.65)
    t = np.arange(n) / SR
    x = (signal.sawtooth(2*np.pi*135*t) + 0.6*signal.sawtooth(2*np.pi*142*t)) * 0.35
    x = lp(x, 950)
    gate = ((t < 0.24) | ((t > 0.30) & (t < 0.58))).astype(float)
    gate = ndimage.gaussian_filter1d(gate, sigma=180)
    return fades(x * gate, 0.005, 0.08)

def sfx_typing(dur=1.8):
    n = ns(dur)
    x = np.zeros(n)
    t_cur = 0.04
    while t_cur < dur - 0.1:
        i = ns(t_cur)
        m = ns(0.035)
        tt = np.arange(m)/SR
        click = bp(RNG.standard_normal(m), 1800, 6500) * np.exp(-tt * 140)
        x[i:i+m] += click * RNG.uniform(0.5, 1.0)
        t_cur += RNG.uniform(0.06, 0.14)
    return fades(x, 0.01, 0.05)

def sfx_fist_bang():
    n = ns(0.32)
    t = np.arange(n) / SR
    thud = np.sin(2*np.pi*(115*np.exp(-t*18)+48)*t) * np.exp(-t*14)
    metal = bp(RNG.standard_normal(n), 320, 1400) * np.exp(-t*22) * 0.45
    return fades(np.tanh((thud + metal) * 1.4), 0.002, 0.06)

def sfx_airlock_hiss():
    n = ns(2.0)
    t = np.arange(n) / SR
    hiss = bp(RNG.standard_normal(n), 1400, 7200) * env_ad(n, 0.08, 0.65)
    rumble = lp(RNG.standard_normal(n), 180) * env_ad(n, 0.15, 0.85) * 0.7
    return fades(hiss * 0.55 + rumble * 0.6, 0.03, 0.35)

def sfx_car_whoosh():
    n = ns(2.4)
    t = np.arange(n) / SR
    pan = np.linspace(-0.8, 0.8, n)
    env = np.exp(-((t - 1.1) / 0.42) ** 2)
    road = bp(RNG.standard_normal(n), 180, 1400) * env
    eng_f = 150 - 45 * np.tanh((t - 1.1) * 3.0)
    eng = np.sin(2 * np.pi * np.cumsum(eng_f) / SR) * env * 0.25
    mono = fades(road * 0.65 + eng, 0.15, 0.35)
    L = mono * np.cos((pan + 1) * np.pi / 4)
    R = mono * np.sin((pan + 1) * np.pi / 4)
    return np.vstack([L, R])

def sfx_marker_write(dur=2.3):
    n = ns(dur)
    t = np.arange(n) / SR
    # Rhythmic strokes of felt marker on paper
    strokes = np.clip(np.sin(2 * np.pi * 4.5 * t) * 1.8, 0, 1) * (0.6 + 0.4 * np.sin(2*np.pi*1.1*t))
    scratch = bp(RNG.standard_normal(n), 1600, 4800) * strokes * 0.32
    return fades(scratch, 0.05, 0.12)

def sfx_button_click_boom():
    n = ns(2.2)
    t = np.arange(n) / SR
    # Crisp plastic click at 0.0s
    m = ns(0.05)
    tt = np.arange(m)/SR
    click = bp(RNG.standard_normal(m), 2200, 7500) * np.exp(-tt * 150) * 1.0
    # Deep cinematic sub drop at 0.06s
    sub = np.sin(2 * np.pi * (72 * np.exp(-t * 1.5) + 34) * t) * env_ad(n, 0.06, 0.75) * 0.85
    x = sub.copy()
    x[:m] += click
    return fades(x, 0.002, 0.4)

def sfx_sub_hit():
    n = ns(1.4)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * (82 * np.exp(-t * 3.5) + 36) * t) * env_ad(n, 0.015, 0.45)
    return fades(np.tanh(x * 1.3), 0.005, 0.3)

def sfx_crowd_murmur(dur=11.0):
    n = ns(dur)
    t = np.arange(n) / SR
    # Layered formant-filtered noise swells
    n1 = bp(RNG.standard_normal(n), 280, 950) * (0.5 + 0.5*np.sin(2*np.pi*0.35*t))
    n2 = bp(RNG.standard_normal(n), 600, 1750) * (0.5 + 0.5*np.cos(2*np.pi*0.52*t + 1.2))
    swell = np.linspace(0.3, 1.0, n)
    return fades((n1 * 0.5 + n2 * 0.35) * swell, 0.6, 0.8)

# ================================================================ Original Suspense Score
def build_music():
    t = np.arange(N) / SR
    L = np.zeros(N)
    R = np.zeros(N)

    # Helper: warm analog synth pad chord
    def add_pad(t0, dur, freqs, amp=0.14, fc=850.0):
        i0 = ns(t0); m = min(ns(dur), N - i0)
        if m <= 0: return
        tt = np.arange(m) / SR
        env = fades(np.ones(m), min(1.2, dur*0.3), min(1.5, dur*0.35))
        l_s = np.zeros(m); r_s = np.zeros(m)
        for idx, f in enumerate(freqs):
            det = 1.0 + 0.003 * (idx % 2 * 2 - 1)
            l_s += np.sin(2*np.pi*f*tt) * 0.6 + 0.25*np.sin(4*np.pi*f*tt)
            r_s += np.sin(2*np.pi*f*det*tt + 0.4) * 0.6 + 0.25*np.sin(4*np.pi*f*det*tt)
        L[i0:i0+m] += lp(l_s / len(freqs), fc) * env * amp
        R[i0:i0+m] += lp(r_s / len(freqs), fc) * env * amp

    # Helper: ticking cinematic bass pulse
    def add_pulse(t0, t1, step=0.5, root_hz=73.42, amp=0.22):
        tc = t0
        k = 0
        while tc < t1:
            i0 = ns(tc)
            m = min(ns(step * 0.85), N - i0)
            if m <= 0: break
            tt = np.arange(m) / SR
            f = root_hz * (1.0 if k % 4 != 3 else 0.8909) # D -> C subtle movement
            note = (np.sin(2*np.pi*f*tt) * 0.7 + np.sin(4*np.pi*f*tt) * 0.3) * env_ad(m, 0.012, step * 0.38)
            tick = bp(RNG.standard_normal(min(ns(0.03), m)), 2200, 5000) * np.exp(-np.arange(min(ns(0.03), m))/SR * 160) * 0.14
            note[:len(tick)] += tick
            L[i0:i0+m] += note * amp
            R[i0:i0+m] += note * amp
            tc += step
            k += 1

    b = BEATS
    # Section 1 (0 -> alert): Tense arrival in D minor
    add_pad(0.0, b["alert_trigger"] + 0.5, [73.42, 110.0, 146.83, 174.61], amp=0.18, fc=650)
    add_pulse(0.2, b["alert_trigger"], step=0.52, root_hz=73.42, amp=0.14)

    # Section 2 (alert -> propose_count): Alarm & Investigation
    mid_s2 = (b["alert_trigger"] + b["propose_count"]) * 0.5
    add_pad(b["alert_trigger"], mid_s2 - b["alert_trigger"] + 1.0, [73.42, 116.54, 146.83, 220.0], amp=0.17, fc=820)
    add_pad(mid_s2, b["propose_count"] - mid_s2 + 1.0, [65.41, 110.0, 155.56, 196.0], amp=0.18, fc=900)
    add_pulse(b["alert_trigger"], b["propose_count"], step=0.40, root_hz=73.42, amp=0.20)

    # Section 3 (propose_count -> airlock_open): Paradox -> Access Denied -> Panic -> Airlock Countdown
    add_pad(b["propose_count"], b["timer_2min"] - b["propose_count"] + 0.8, [58.27, 116.54, 146.83, 207.65], amp=0.20, fc=980)
    add_pad(b["timer_2min"], b["airlock_open"] - b["timer_2min"], [55.0, 110.0, 138.59, 174.61], amp=0.23, fc=1150)
    add_pulse(b["propose_count"], b["timer_2min"], step=0.35, root_hz=65.41, amp=0.23)
    add_pulse(b["timer_2min"], b["airlock_open"] - 0.15, step=0.27, root_hz=55.0, amp=0.26)

    # Section 4 (airlock_open -> eyes_open): INTENTIONAL SILENCE BEFORE TWIST!

    # Section 5 (eyes_open -> lab_reveal): Bright sunlit street reveal (D major 7 warm glow)
    st_dur = b["lab_reveal"] - b["eyes_open"] + 0.8
    add_pad(b["eyes_open"], st_dur, [146.83, 220.0, 277.18, 369.99, 440.0], amp=0.14, fc=1800)
    i0 = ns(b["eyes_open"]); m = min(ns(st_dur), N - i0)
    breeze = bp(RNG.standard_normal(m), 350, 1800) * fades(np.ones(m), 0.7, 1.0) * 0.035
    L[i0:i0+m] += breeze
    R[i0:i0+m] += breeze * 0.9

    # Section 6 (lab_reveal -> end): Cold lab reveal -> Red button -> Chilling loop 49/50
    add_pad(b["lab_reveal"] - 0.3, b["red_button"] - b["lab_reveal"] + 1.5, [82.41, 123.47, 196.0, 246.94], amp=0.16, fc=780)
    add_pad(b["red_button"] + 0.4, DUR - b["red_button"] - 0.4, [73.42, 110.0, 155.56, 220.0], amp=0.20, fc=920)
    add_pulse(b["red_button"] + 0.5, DUR - 0.6, step=0.44, root_hz=73.42, amp=0.19)

    return np.vstack([L, R])

def build_sfx():
    b = BEATS
    buf = np.zeros((2, N))
    # Door slams shut right behind hero
    add(buf, b["door_closed"] + 2.8, sfx_door_slam(), -4.0)
    # Distant sirens outside
    add(buf, b["sirens_end"] - 0.15, sfx_siren(2.0, 390, 680, 0.7), -11.0, pan=0.25)
    # Normal screen beep ("50 Plätze")
    add(buf, b["hall_screen"] + 1.4, sfx_beep(960, 0.18), -10.0)
    # Red alert klaxon
    add(buf, b["alert_trigger"] + 0.1, sfx_alarm_klaxon(4.6), -10.5)
    # ID card scan beep
    add(buf, b["show_pass"] + 0.1, sfx_beep(1320, 0.14), -9.0)
    # Guards scanning wristbands
    for off in [0.6, 1.7, 2.8, 3.8]:
        add(buf, b["guards_scan"] + off, sfx_beep(1240, 0.11), -12.0, pan=RNG.uniform(-0.4, 0.4))
    add(buf, b["scan_board"] + 0.5, sfx_beep(1680, 0.22), -10.0)
    # Commander typing + ACCESS DENIED buzzer
    add(buf, b["terminal_typing"] - 0.2, sfx_typing(2.0), -9.0)
    add(buf, b["access_denied"] - 0.08, sfx_error_buzz(), -7.5)
    # Crowd panic rumble
    add(buf, b["crowd_panic"] - 0.2, sfx_crowd_murmur(max(4.0, b["airlock_glass"] - b["crowd_panic"])), -11.0)
    # Airlock door slams behind hero
    add(buf, b["airlock_glass"] - 0.25, sfx_door_slam(), -5.5)
    # Oxygen countdown warning beeps + fist banging
    for off in [0.0, 1.0, 2.0, 3.0]:
        add(buf, b["oxygen_announce"] + 0.9 + off, sfx_beep(980, 0.12), -11.0)
    for off in [0.05, 0.48, 0.92, 1.36]:
        add(buf, b["fist_bang"] + off, sfx_fist_bang(), -6.5)
    # Final 5 - 4 - 3 beeps
    add(buf, b["count_5"] - 0.04, sfx_beep(1180, 0.16), -8.0)
    add(buf, b["count_4"] - 0.04, sfx_beep(1320, 0.16), -7.5)
    add(buf, b["count_3"] - 0.04, sfx_beep(1480, 0.20), -7.0)
    # Airlock opens with pressurized hiss
    add(buf, b["airlock_open"] - 0.08, sfx_airlock_hiss(), -5.0)
    # Street passing car whoosh
    add(buf, b["street_cars"] + 0.1, sfx_car_whoosh(), -8.5)
    # Scientist writing with marker on clipboard
    add(buf, b["clipboard_write"] + 0.1, sfx_marker_write(2.3), -8.0)
    # Red button click + cinematic boom
    add(buf, b["red_button"] + 0.25, sfx_button_click_boom(), -5.0)
    # Return of bunker alert chime + final 49 / 50 hits
    add(buf, b["final_achtung"] - 0.15, sfx_alarm_klaxon(2.8), -12.0)
    add(buf, b["show_49"] + 0.7, sfx_sub_hit(), -6.5)
    add(buf, b["show_50"] + 0.65, sfx_sub_hit(), -5.5)
    return buf

def build_duck_envelope(words):
    # Compute smooth envelope at 200 Hz then upsample to 48 kHz (instant!)
    rate = 200
    m = int(DUR * rate) + 1
    spans = []
    for w in words:
        s, e = float(w["s"]), float(w["e"])
        if spans and s - spans[-1][1] < 0.25:
            spans[-1][1] = e
        else:
            spans.append([s, e])
    mask = np.zeros(m, dtype=np.float32)
    for s, e in spans:
        i0 = max(0, int((s - 0.06) * rate))
        i1 = min(m, int((e + 0.10) * rate))
        mask[i0:i1] = 1.0
    smooth_low = ndimage.gaussian_filter1d(mask, sigma=0.08 * rate)
    t_low = np.linspace(0, DUR, m)
    t_hi = np.linspace(0, DUR, N)
    smooth = np.interp(t_hi, t_low, smooth_low)
    return dbg(-4.5 * smooth)

def soft_limit(x, ceil_db=-1.2):
    ceil = dbg(ceil_db)
    # Compute peak envelope at 1000 Hz then upsample (instant & smooth)
    step = SR // 1000
    n_blk = N // step
    pk_blk = np.max(np.abs(x[:, :n_blk * step]).reshape(2, n_blk, step), axis=(0, 2))
    env_low = ndimage.maximum_filter1d(pk_blk, size=10)
    env_low = ndimage.gaussian_filter1d(env_low, sigma=4.0)
    t_low = np.linspace(0, DUR, n_blk)
    t_hi = np.linspace(0, DUR, N)
    env = np.interp(t_hi, t_low, env_low)
    gain = np.where(env > ceil, ceil / np.maximum(env, 1e-9), 1.0)
    return np.clip(x * gain, -ceil, ceil)

def main():
    voice_path = os.path.join(EP_DIR, "voice", "voice.wav")
    words_path = os.path.join(EP_DIR, "voice", "words.json")
    v_raw, sr = read_wav(voice_path)
    assert sr == SR, f"Expected {SR}, got {sr}"
    v_mono = v_raw[0] if v_raw.shape[0] == 1 else v_raw.mean(0)
    v_pad = np.zeros(N)
    v_pad[:min(N, len(v_mono))] = v_mono[:N]
    voice = st(v_pad)

    with open(words_path, encoding="utf-8") as f:
        words = json.load(f)

    # Normalize voice to -16 LUFS reference before blending
    v_lufs = integrated(voice)
    voice *= dbg(-16.0 - v_lufs)

    duck = build_duck_envelope(words)
    music = build_music() * dbg(-10.5) * duck
    sfx = build_sfx() * dbg(-6.0) * (0.65 + 0.35 * duck)

    mix = voice + music + sfx
    # Master to -15.0 LUFS + True Peak <= -1.2 dBTP
    cur_lufs = integrated(mix)
    mix *= dbg(-15.0 - cur_lufs)
    mix = soft_limit(mix, -1.2)
    final_lufs = integrated(mix)
    final_tp = true_peak(mix)

    out_mix = os.path.join(HERE, "mix.wav")
    write_wav(out_mix, mix)

    pub_mix = os.path.join(ROOT, "public", "episodes", "ep01-bunker", "mix.wav")
    os.makedirs(os.path.dirname(pub_mix), exist_ok=True)
    shutil.copy2(out_mix, pub_mix)

    print(f"Wrote {out_mix} ({DUR:.2f}s) | LUFS: {final_lufs:.2f} | True Peak: {final_tp:.2f} dBTP")

if __name__ == "__main__":
    main()
