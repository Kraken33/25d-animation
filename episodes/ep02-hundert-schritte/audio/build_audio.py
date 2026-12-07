#!/usr/bin/env python3
"""
Synthesizes 100% original (zero Content-ID) whimsical-mystery + storm-heroic + eerie-twist score
and bespoke SFX for ep02-hundert-schritte, ducks smoothly under voice.wav, and masters to -15.0 LUFS.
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
    B = json.load(_f)

DUR = float(B["total_dur"])
N = ns(DUR)
RNG = np.random.default_rng(100)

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
    return np.clip(t / max(a, 1e-4), 0, 1) * np.exp(-np.maximum(0, t - a) / max(d, 1e-4))

def lp(x, fc, order=4):
    sos = signal.butter(order, min(fc / (SR * 0.5), 0.99), btype="low", output="sos")
    return signal.sosfilt(sos, x)

def bp(x, f1, f2, order=3):
    sos = signal.butter(order, [max(f1/(SR*0.5), 1e-4), min(f2/(SR*0.5), 0.99)], btype="band", output="sos")
    return signal.sosfilt(sos, x)

# ================================================================ SFX Generators
def sfx_step_beep(freq=1180.0, dur=0.11):
    n = ns(dur); t = np.arange(n) / SR
    x = (np.sin(2*np.pi*freq*t) + 0.25*np.sin(4*np.pi*freq*t)) * env_ad(n, 0.004, dur * 0.45)
    return fades(x, 0.002, 0.025)

def sfx_freeze_chime():
    n = ns(1.1); t = np.arange(n) / SR
    # Crystalline ice shimmer + downward lock thud
    shimmer = (np.sin(2*np.pi*2100*t)*0.35 + np.sin(2*np.pi*2840*t)*0.25 + np.sin(2*np.pi*3520*t)*0.15) * np.exp(-t*4.2)
    crackle = bp(RNG.standard_normal(n), 3200, 8500) * np.exp(-t*9.0) * 0.35
    thud = np.sin(2*np.pi*(95*np.exp(-t*14)+42)*t) * np.exp(-t*12) * 0.5
    return fades(shimmer + crackle + thud, 0.005, 0.25)

def sfx_footstep(wet=False):
    n = ns(0.16); t = np.arange(n) / SR
    thump = np.sin(2*np.pi*(120*np.exp(-t*25)+45)*t) * np.exp(-t*28) * 0.65
    grit = bp(RNG.standard_normal(n), 800 if not wet else 1600, 3500 if not wet else 7500) * np.exp(-t*(35 if not wet else 22)) * (0.35 if not wet else 0.55)
    return fades(thump + grit, 0.002, 0.03)

def sfx_sneeze_freeze():
    n = ns(0.75); t = np.arange(n) / SR
    burst = bp(RNG.standard_normal(n), 1200, 5500) * env_ad(n, 0.015, 0.09) * 0.6
    ice = (np.sin(2*np.pi*2400*t) + 0.5*np.sin(2*np.pi*3120*t)) * np.exp(-np.maximum(0, t-0.12)*5.5) * (t > 0.12) * 0.45
    return fades(burst + ice, 0.004, 0.18)

def sfx_rain_bed(dur=28.0):
    n = ns(dur); t = np.arange(n) / SR
    # Stereo realistic rain + soft wind gust
    nL = bp(RNG.standard_normal(n), 600, 6800) * 0.22
    nR = bp(RNG.standard_normal(n), 650, 7000) * 0.22
    wind = bp(RNG.standard_normal(n), 180, 620) * (0.5 + 0.5*np.sin(2*np.pi*0.18*t)) * 0.25
    env = fades(np.ones(n), 1.4, 2.0)
    return np.vstack([(nL + wind) * env, (nR + wind * 0.9) * env])

def sfx_thunder(dur=3.8):
    n = ns(dur); t = np.arange(n) / SR
    crack = bp(RNG.standard_normal(n), 280, 2600) * env_ad(n, 0.01, 0.22) * 0.9
    rumble = lp(RNG.standard_normal(n), 160) * env_ad(n, 0.18, 1.35) * (0.7 + 0.3*np.sin(2*np.pi*2.2*t)) * 1.1
    return fades(np.tanh((crack + rumble) * 1.2), 0.005, 0.8)

def sfx_eerie_drop():
    n = ns(2.4); t = np.arange(n) / SR
    sub = np.sin(2*np.pi*(74*np.exp(-t*1.3)+33)*t) * env_ad(n, 0.03, 0.95) * 0.85
    glass = np.sin(2*np.pi*880*t) * np.exp(-t*3.0) * 0.18
    return fades(sub + glass, 0.01, 0.6)

# ================================================================ Original Emotional Score
def build_music():
    L = np.zeros(N); R = np.zeros(N)

    def add_pad(t0, dur, freqs, amp=0.14, fc=1100.0):
        i0 = ns(t0); m = min(ns(dur), N - i0)
        if m <= 0: return
        tt = np.arange(m) / SR
        env = fades(np.ones(m), min(1.0, dur*0.28), min(1.4, dur*0.32))
        ls = np.zeros(m); rs = np.zeros(m)
        for idx, f in enumerate(freqs):
            det = 1.0 + 0.0025 * (idx % 2 * 2 - 1)
            ls += np.sin(2*np.pi*f*tt) * 0.65 + 0.22*np.sin(4*np.pi*f*tt)
            rs += np.sin(2*np.pi*f*det*tt + 0.35) * 0.65 + 0.22*np.sin(4*np.pi*f*det*tt)
        L[i0:i0+m] += lp(ls / len(freqs), fc) * env * amp
        R[i0:i0+m] += lp(rs / len(freqs), fc) * env * amp

    def add_bell_arp(t0, t1, notes, step=0.38, amp=0.11):
        tc = t0; k = 0
        while tc < t1:
            i0 = ns(tc); m = min(ns(step * 1.8), N - i0)
            if m <= 0: break
            tt = np.arange(m) / SR
            f = notes[k % len(notes)]
            tone = (np.sin(2*np.pi*f*tt)*0.75 + np.sin(4*np.pi*f*tt)*0.22 + np.sin(6*np.pi*f*tt)*0.07) * env_ad(m, 0.008, step * 0.85)
            pan = -0.35 if k % 2 == 0 else 0.35
            L[i0:i0+m] += tone * amp * (1.0 - max(0, pan)*0.4)
            R[i0:i0+m] += tone * amp * (1.0 + min(0, pan)*0.4)
            tc += step; k += 1

    def add_pulse(t0, t1, step=0.32, root_hz=73.42, amp=0.20):
        tc = t0; k = 0
        while tc < t1:
            i0 = ns(tc); m = min(ns(step * 0.85), N - i0)
            if m <= 0: break
            tt = np.arange(m) / SR
            f = root_hz * (1.0 if k % 4 != 3 else 1.1224)
            note = (np.sin(2*np.pi*f*tt)*0.7 + np.sin(4*np.pi*f*tt)*0.28) * env_ad(m, 0.01, step * 0.38)
            L[i0:i0+m] += note * amp
            R[i0:i0+m] += note * amp
            tc += step; k += 1

    # Act 1 (0 -> opa_story): Curious whimsical suburban mystery in A minor / C major celesta
    add_pad(0.0, B["opa_story"] + 0.5, [110.0, 164.81, 220.0, 261.63], amp=0.13, fc=1100)
    add_bell_arp(0.2, B["opa_story"], [440.0, 523.25, 659.25, 587.33, 440.0, 523.25, 783.99, 659.25], step=0.42, amp=0.095)

    # Act 2 (opa_story -> mia_bridge): Intrigued discovery (warm Fmaj7 -> G6 -> Am9)
    mid2 = (B["opa_story"] + B["mia_bridge"]) * 0.5
    add_pad(B["opa_story"], mid2 - B["opa_story"] + 0.8, [87.31, 130.81, 174.61, 220.0], amp=0.14, fc=1250)
    add_pad(mid2, B["mia_bridge"] - mid2 + 0.6, [98.0, 146.83, 196.0, 246.94], amp=0.15, fc=1300)
    add_bell_arp(B["opa_story"] + 0.4, B["mia_bridge"] - 0.3, [349.23, 440.0, 523.25, 659.25, 392.0, 493.88, 587.33, 659.25], step=0.38, amp=0.10)

    # Act 3 (mia_bridge -> run_start): Storm crisis & dread (D minor tension + pulsing sub!)
    add_pad(B["mia_bridge"], B["run_start"] - B["mia_bridge"] + 0.6, [73.42, 110.0, 146.83, 174.61], amp=0.20, fc=920)
    add_pulse(B["storm_tower"], B["run_start"], step=0.36, root_hz=73.42, amp=0.21)

    # Act 4 (run_start -> opa_door): Heroic breakthrough & emotional epiphany (soaring C major / F major!)
    add_pad(B["run_start"], B["epiphany"] - B["run_start"] + 0.5, [130.81, 196.0, 261.63, 329.63], amp=0.21, fc=1700)
    add_pulse(B["run_start"], B["epiphany"], step=0.26, root_hz=65.41, amp=0.22)
    add_bell_arp(B["run_start"], B["opa_door"], [523.25, 659.25, 783.99, 1046.5, 659.25, 783.99, 880.0, 1046.5], step=0.28, amp=0.115)
    add_pad(B["epiphany"], B["opa_door"] - B["epiphany"] + 0.8, [174.61, 220.0, 261.63, 329.63, 392.0], amp=0.20, fc=2100)

    # Act 5 (opa_door -> notice_opa): Warm homecoming chord
    add_pad(B["opa_door"], B["notice_opa"] - B["opa_door"] + 0.3, [130.81, 164.81, 196.0, 261.63], amp=0.15, fc=1500)

    # Act 6 (notice_opa -> end): Sudden eerie drop -> chilling unsettling suspense drone!
    add_pad(B["notice_opa"] + 0.2, DUR - B["notice_opa"] - 0.2, [55.0, 110.0, 130.81, 155.56], amp=0.19, fc=620)

    return np.vstack([L, R])

def build_sfx():
    buf = np.zeros((2, N))
    # Freeze chime on rule explanation
    add(buf, B["freeze_rule"] + 1.9, sfx_freeze_chime(), -8.5)
    # Footsteps + digital shoe counter beeps on 93, 92
    add(buf, B["count_93"] - 0.06, sfx_footstep(False), -9.0)
    add(buf, B["count_93"] + 0.02, sfx_step_beep(1120), -11.0)
    add(buf, B["count_92"] - 0.06, sfx_footstep(False), -9.0)
    add(buf, B["count_92"] + 0.02, sfx_step_beep(1060), -11.0)
    # Comic sneeze freeze!
    add(buf, B["sneeze_freeze"] + 1.15, sfx_sneeze_freeze(), -7.5)
    # Postman bright counter ping & Mom counter ping
    add(buf, B["postman"] + 3.4, sfx_step_beep(1480, 0.16), -10.5)
    add(buf, B["mom_counter"] + 1.2, sfx_step_beep(1480, 0.16), -10.5)
    # Heavy rain bed from storm_tower through carry_mia -> fades right at opa_door!
    rain_dur = max(6.0, B["opa_door"] - B["storm_tower"] + 0.5)
    add(buf, B["storm_tower"] - 0.3, sfx_rain_bed(rain_dur), -10.0)
    # Thunderclaps over water tower & when Mia freezes
    add(buf, B["storm_tower"] + 0.8, sfx_thunder(3.4), -6.5)
    add(buf, B["mia_zero"] + 0.85, sfx_freeze_chime(), -7.0)
    add(buf, B["mia_frozen"] + 0.4, sfx_thunder(3.6), -8.5, pan=0.3)
    # Sprint puddles + unchanging 12 counter pings!
    for off in np.arange(0.1, 4.8, 0.28):
        add(buf, B["run_start"] + float(off), sfx_footstep(True), -11.5, pan=float(RNG.uniform(-0.25, 0.25)))
    add(buf, B["shoe_12"] + 0.8, sfx_step_beep(1320, 0.14), -9.5)
    add(buf, B["run_10"] + 1.0, sfx_step_beep(1420, 0.14), -9.5)
    add(buf, B["run_100"] + 0.9, sfx_step_beep(1560, 0.18), -8.5)
    # Chilling sub drop on Grandpa's counterless shoes + final whisper!
    add(buf, B["opa_shoes"] + 0.5, sfx_eerie_drop(), -6.0)
    add(buf, B["final_whisper"] - 0.1, sfx_eerie_drop(), -8.0)
    return buf

def build_duck_envelope(words):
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
        mask[max(0, int((s - 0.06) * rate)):min(m, int((e + 0.10) * rate))] = 1.0
    smooth_low = ndimage.gaussian_filter1d(mask, sigma=0.08 * rate)
    smooth = np.interp(np.linspace(0, DUR, N), np.linspace(0, DUR, m), smooth_low)
    return dbg(-4.5 * smooth)

def soft_limit(x, ceil_db=-1.2):
    ceil = dbg(ceil_db)
    step = SR // 1000
    n_blk = N // step
    pk_blk = np.max(np.abs(x[:, :n_blk * step]).reshape(2, n_blk, step), axis=(0, 2))
    env_low = ndimage.gaussian_filter1d(ndimage.maximum_filter1d(pk_blk, size=10), sigma=4.0)
    env = np.interp(np.linspace(0, DUR, N), np.linspace(0, DUR, n_blk), env_low)
    gain = np.where(env > ceil, ceil / np.maximum(env, 1e-9), 1.0)
    return np.clip(x * gain, -ceil, ceil)

def main():
    v_raw, sr = read_wav(os.path.join(EP_DIR, "voice", "voice.wav"))
    assert sr == SR
    v_mono = v_raw[0] if v_raw.shape[0] == 1 else v_raw.mean(0)
    v_pad = np.zeros(N); v_pad[:min(N, len(v_mono))] = v_mono[:N]
    voice = st(v_pad)
    voice *= dbg(-16.0 - integrated(voice))

    with open(os.path.join(EP_DIR, "voice", "words.json"), encoding="utf-8") as f:
        words = json.load(f)

    duck = build_duck_envelope(words)
    music = build_music() * dbg(-10.5) * duck
    sfx = build_sfx() * dbg(-6.0) * (0.65 + 0.35 * duck)

    mix = voice + music + sfx
    mix *= dbg(-15.0 - integrated(mix))
    mix = soft_limit(mix, -1.2)

    out_mix = os.path.join(HERE, "mix.wav")
    write_wav(out_mix, mix)
    pub_mix = os.path.join(ROOT, "public", "episodes", "ep02-hundert-schritte", "mix.wav")
    os.makedirs(os.path.dirname(pub_mix), exist_ok=True)
    shutil.copy2(out_mix, pub_mix)
    print(f"Wrote {out_mix} ({DUR:.2f}s) | LUFS: {integrated(mix):.2f} | True Peak: {true_peak(mix):.2f} dBTP")

if __name__ == "__main__":
    main()
