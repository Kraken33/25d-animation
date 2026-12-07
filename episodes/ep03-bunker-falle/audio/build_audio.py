#!/usr/bin/env python3
"""
Synthesizes 100% original (zero Content-ID) dark psychological bunker-thriller score
and bespoke mechanical/CCTV/ventilation SFX for ep03-bunker-falle, ducks cleanly
under voice.wav, and masters to -15.0 LUFS / <= -1.2 dBTP (48 kHz stereo).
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
RNG = np.random.default_rng(303)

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
def sfx_tv_alert():
    """Eerie dual-tone emergency broadcast alert."""
    n = ns(1.35); t = np.arange(n) / SR
    # 3 crisp emergency bursts (853Hz + 960Hz classic EAS dissonance)
    gate = ((t < 0.28) | ((t > 0.42) & (t < 0.70)) | ((t > 0.84) & (t < 1.24))).astype(float)
    gate = ndimage.gaussian_filter1d(gate, sigma=0.008 * SR)
    tone = (np.sin(2*np.pi*853*t) + np.sin(2*np.pi*960*t)) * 0.35
    static = bp(RNG.standard_normal(n), 1800, 6200) * 0.08
    return fades((tone + static) * gate, 0.01, 0.12)

def sfx_hatch_slam():
    """Heavy steel bunker hatch slam with concrete subterranean resonance."""
    n = ns(1.3); t = np.arange(n) / SR
    sub = np.sin(2*np.pi*(92*np.exp(-t*10.0) + 34)*t) * np.exp(-t*5.5) * 0.95
    clang = (np.sin(2*np.pi*310*t) + 0.6*np.sin(2*np.pi*538*t) + 0.4*np.sin(2*np.pi*892*t)) * np.exp(-t*11.0) * 0.42
    impact = bp(RNG.standard_normal(n), 220, 2400) * env_ad(n, 0.003, 0.14) * 0.75
    return fades(np.tanh((sub + clang + impact) * 1.15), 0.002, 0.35)

def sfx_deadbolt(pitch=1.0):
    """Crisp metallic slide-bolt clack."""
    n = ns(0.24); t = np.arange(n) / SR
    slide = bp(RNG.standard_normal(n), 1400*pitch, 4600*pitch) * env_ad(n, 0.006, 0.035) * 0.5
    latch_t = np.maximum(0, t - 0.055)
    clack = (np.sin(2*np.pi*780*pitch*latch_t) + 0.7*np.sin(2*np.pi*1640*pitch*latch_t)) * np.exp(-latch_t*38) * (t > 0.055) * 0.65
    thud = np.sin(2*np.pi*140*latch_t) * np.exp(-latch_t*30) * (t > 0.055) * 0.55
    return fades(slide + clack + thud, 0.002, 0.04)

def sfx_hand_crank(dur=2.4):
    """Rhythmic manual hand-crank ventilation whir + subtle ratchet clicks."""
    n = ns(dur); t = np.arange(n) / SR
    lfo = 0.55 + 0.45 * np.sin(2*np.pi*2.2*t)
    air = bp(RNG.standard_normal(n), 240, 1450) * lfo * 0.28
    gear = bp(RNG.standard_normal(n), 1600, 4200) * (np.sin(2*np.pi*13.2*t) > 0.82) * 0.25
    hum = np.sin(2*np.pi*(115 + 18*np.sin(2*np.pi*2.2*t))*t) * 0.12
    return fades(air + gear + hum, 0.18, 0.28)

def sfx_cctv_click():
    """Sharp digital relay click + brief CRT static burst."""
    n = ns(0.18); t = np.arange(n) / SR
    click = bp(RNG.standard_normal(n), 2000, 7500) * np.exp(-t*48) * 0.6
    beep = np.sin(2*np.pi*1920*t) * np.exp(-t*32) * 0.25
    return fades(click + beep, 0.001, 0.03)

def sfx_tape_scrub(dur=1.4, rising=True):
    """CCTV archive fast-forward / rewind digital glitch whir."""
    n = ns(dur); t = np.arange(n) / SR
    f = (420 + 520*(t/dur)) if rising else (980 - 520*(t/dur))
    whir = np.sin(2*np.pi*np.cumsum(f)/SR) * 0.18
    chatter = bp(RNG.standard_normal(n), 1800, 6400) * (0.5 + 0.5*np.sin(2*np.pi*28*t)) * 0.24
    return fades(whir + chatter, 0.06, 0.15)

def sfx_sub_shock(dur=2.6):
    """Deep cinematic thriller shock drop."""
    n = ns(dur); t = np.arange(n) / SR
    sub = np.sin(2*np.pi*(78*np.exp(-t*1.5) + 31)*t) * env_ad(n, 0.025, 1.05) * 0.95
    metal = (np.sin(2*np.pi*587.33*t) + 0.5*np.sin(2*np.pi*622.25*t)) * np.exp(-t*2.4) * 0.14
    return fades(sub + metal, 0.008, 0.65)

def sfx_pipe_scrape(dur=2.8):
    """Creepy echoing metallic scraping & fingernails resonating inside a steel vent pipe."""
    n = ns(dur); t = np.arange(n) / SR
    # Three echoing duct resonance modes + narrow-band noise scrapes
    burst = (
        np.exp(-((t - 0.55)/0.28)**2)
        + 0.75 * np.exp(-((t - 1.35)/0.22)**2)
        + 0.9 * np.exp(-((t - 2.10)/0.30)**2)
    )
    noise = RNG.standard_normal(n)
    scrape = bp(noise, 1100, 3200) * 0.35 + bp(noise, 3400, 5800) * 0.18
    duct = (
        np.sin(2*np.pi*268*t) * 0.20
        + np.sin(2*np.pi*536*t + 0.4) * 0.14
        + np.sin(2*np.pi*804*t + 1.1) * 0.08
    ) * bp(noise, 200, 900) * 3.5
    raw_sig = (scrape + duct) * burst
    # Simple hollow pipe slapback delay
    d1 = int(0.065 * SR); d2 = int(0.14 * SR)
    out = raw_sig.copy()
    out[d1:] += raw_sig[:-d1] * 0.45
    out[d2:] += raw_sig[:-d2] * 0.22
    return fades(out, 0.08, 0.35)

def sfx_hatch_thud():
    """Ominous muffled metallic knock from above the bunker hatch."""
    n = ns(0.65); t = np.arange(n) / SR
    k1 = np.sin(2*np.pi*(75*np.exp(-t*14)+36)*t) * np.exp(-t*10) * 0.8
    t2 = np.maximum(0, t - 0.26)
    k2 = np.sin(2*np.pi*(72*np.exp(-t2*14)+34)*t2) * np.exp(-t2*9) * (t > 0.26) * 0.9
    return fades(k1 + k2, 0.005, 0.18)

# ================================================================ Original Thriller Score
def build_music():
    L = np.zeros(N); R = np.zeros(N)

    def add_pad(t0, dur, freqs, amp=0.14, fc=850.0, fade_in=0.9, fade_out=1.1):
        i0 = ns(t0); m = min(ns(dur), N - i0)
        if m <= 0: return
        tt = np.arange(m) / SR
        env = fades(np.ones(m), min(fade_in, dur*0.35), min(fade_out, dur*0.35))
        ls = np.zeros(m); rs = np.zeros(m)
        for idx, f in enumerate(freqs):
            det = 1.0 + 0.003 * (idx % 2 * 2 - 1)
            ls += np.sin(2*np.pi*f*tt) * 0.65 + 0.22*np.sin(4*np.pi*f*tt)
            rs += np.sin(2*np.pi*f*det*tt + 0.4) * 0.65 + 0.22*np.sin(4*np.pi*f*det*tt)
        L[i0:i0+m] += lp(ls / len(freqs), fc) * env * amp
        R[i0:i0+m] += lp(rs / len(freqs), fc) * env * amp

    def add_pulse(t0, t1, step=0.44, root_hz=65.41, amp=0.18):
        tc = t0; k = 0
        while tc < t1:
            i0 = ns(tc); m = min(ns(step * 0.85), N - i0)
            if m <= 0: break
            tt = np.arange(m) / SR
            f = root_hz * (1.0 if k % 4 != 3 else 0.94387)  # C2 -> B1 dark tension
            note = (np.sin(2*np.pi*f*tt)*0.78 + np.sin(4*np.pi*f*tt)*0.22) * env_ad(m, 0.015, step * 0.42)
            L[i0:i0+m] += note * amp
            R[i0:i0+m] += note * amp
            tc += step; k += 1

    def add_heartbeat(t0, t1, period=0.92, amp=0.22):
        tc = t0
        while tc < t1:
            for off, g in [(0.0, 1.0), (0.24, 0.65)]:
                i0 = ns(tc + off); m = min(ns(0.28), N - i0)
                if m <= 0: break
                tt = np.arange(m) / SR
                thump = np.sin(2*np.pi*(62*np.exp(-tt*14)+32)*tt) * env_ad(m, 0.01, 0.09)
                L[i0:i0+m] += thump * amp * g
                R[i0:i0+m] += thump * amp * g
            tc += period

    # Act 1a (0 -> tv_outbreak): Tense prep groove in C minor
    add_pad(0.0, B["tv_outbreak"] + 0.4, [65.41, 130.81, 155.56, 196.0], amp=0.14, fc=950)
    add_pulse(0.2, B["tv_outbreak"], step=0.48, root_hz=65.41, amp=0.14)

    # Act 1b & Act 2 (tv_outbreak -> two_weeks_empty): Deep bunker claustrophobia (C minor / Ab dark drone)
    add_pad(B["tv_outbreak"], B["two_weeks_empty"] - B["tv_outbreak"] + 0.5, [65.41, 98.0, 130.81, 155.56], amp=0.17, fc=720)
    add_pulse(B["hatch_slam"], B["two_weeks_empty"] - 0.5, step=0.52, root_hz=65.41, amp=0.15)

    # Act 3a (two_weeks_empty -> crow_fence): Eerie brief false-relief lift (Abmaj7 open air)
    add_pad(B["two_weeks_empty"], B["crow_fence"] - B["two_weeks_empty"] + 0.2, [103.83, 155.56, 196.0, 246.94], amp=0.14, fc=1200, fade_in=0.7, fade_out=0.5)

    # Act 3b (crow_fence -> pipe_scratch): Unsettling frozen-time tritone suspense (C + F# + B)
    add_pad(B["crow_fence"], B["pipe_scratch"] - B["crow_fence"] + 0.3, [65.41, 130.81, 185.0, 246.94], amp=0.18, fc=780, fade_in=0.5, fade_out=0.6)
    add_pulse(B["open_archive"], B["pipe_scratch"], step=0.38, root_hz=65.41, amp=0.17)

    # Act 4 (pipe_scratch -> freeze_still): Rising horror dread — cuts DEAD at freeze_still!
    add_pad(B["pipe_scratch"], B["freeze_still"] - B["pipe_scratch"], [55.0, 65.41, 123.47, 130.81, 185.0], amp=0.22, fc=920, fade_in=0.6, fade_out=0.12)
    add_pulse(B["never_left"], B["freeze_still"] - 0.1, step=0.30, root_hz=61.74, amp=0.21)

    # Act 5a (freeze_still -> no_fresh_air): INTENTIONAL TOTAL SILENCE ("Totenstille im Bunker")!
    # Act 5b (no_fresh_air -> end): Suffocating heartbeat + chilling low drone to hard black cut
    add_heartbeat(B["no_fresh_air"], B["worst_part"], period=0.86, amp=0.23)
    add_pad(B["no_fresh_air"] + 0.2, DUR - B["no_fresh_air"] - 0.55, [55.0, 110.0, 123.47, 155.56], amp=0.19, fc=620, fade_in=0.8, fade_out=0.35)

    return np.vstack([L, R])

def build_sfx():
    buf = np.zeros((2, N))
    # TV biohazard emergency alert
    add(buf, B["tv_outbreak"] - 0.12, sfx_tv_alert(), -9.5)
    # Heavy hatch slam + 3 sequential steel deadbolts
    add(buf, B["hatch_slam"] + 0.45, sfx_hatch_slam(), -5.5)
    add(buf, B["three_locks"] + 0.05, sfx_deadbolt(0.95), -7.0, pan=-0.2)
    add(buf, B["three_locks"] + 0.42, sfx_deadbolt(1.03), -7.0, pan=0.0)
    add(buf, B["three_locks"] + 0.78, sfx_deadbolt(1.12), -6.5, pan=0.2)
    # Manual hand crank
    add(buf, B["hand_crank"] - 0.1, sfx_hand_crank(2.5), -9.0)
    # CCTV relay clicks & time-lapse fast forward
    add(buf, B["camera_yard"] + 0.2, sfx_cctv_click(), -9.5)
    add(buf, B["two_weeks_empty"] - 0.45, sfx_tape_scrub(1.3, rising=True), -10.5)
    add(buf, B["two_weeks_empty"] + 0.85, sfx_cctv_click(), -10.0)
    # Crow frozen timestamp jump clicks
    add(buf, B["crow_yesterday"] - 0.05, sfx_cctv_click(), -10.5)
    add(buf, B["crow_two_days"] - 0.05, sfx_cctv_click(), -10.5)
    add(buf, B["crow_seven_days"] - 0.05, sfx_cctv_click(), -10.0)
    # Archive rewind scrub + blood-freezing shock drop!
    add(buf, B["open_archive"] + 0.25, sfx_tape_scrub(1.35, rising=False), -9.5)
    add(buf, B["blood_freezes"] + 0.35, sfx_sub_shock(2.5), -5.0)
    # Creepy scraping from the ventilation pipe!
    add(buf, B["pipe_scratch"] + 0.35, sfx_pipe_scrape(3.1), -6.5, pan=0.15)
    add(buf, B["someone_there"] + 0.15, sfx_pipe_scrape(1.8), -8.5, pan=-0.1)
    # Live CCTV snap back online
    add(buf, B["never_left"] - 0.08, sfx_cctv_click(), -8.0)
    # Abrupt crank stop clunk -> dead silence!
    add(buf, B["freeze_still"] + 0.12, sfx_deadbolt(0.72), -10.5)
    # Threatening knock on hatch above ("finden die Luke")
    add(buf, B["keep_cranking"] + 1.95, sfx_hatch_thud(), -7.5)
    # Chilling sub drop on final question ("Was würdest du tun?")
    add(buf, B["final_question"] - 0.12, sfx_sub_shock(2.2), -6.0)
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
    sfx = build_sfx() * dbg(-5.5) * (0.68 + 0.32 * duck)

    mix = voice + music + sfx
    mix *= dbg(-15.0 - integrated(mix))
    mix = soft_limit(mix, -1.6)

    out_mix = os.path.join(HERE, "mix.wav")
    write_wav(out_mix, mix)
    pub_mix = os.path.join(ROOT, "public", "episodes", "ep03-bunker-falle", "mix.wav")
    os.makedirs(os.path.dirname(pub_mix), exist_ok=True)
    shutil.copy2(out_mix, pub_mix)
    print(f"Wrote {out_mix} ({DUR:.2f}s) | LUFS: {integrated(mix):.2f} | True Peak: {true_peak(mix):.2f} dBTP")

if __name__ == "__main__":
    main()
