#!/usr/bin/env python3
"""
Synthesizes 100% original (zero Content-ID) Vice-City neon synthwave + nocturnal heist suspense
score + bespoke SFX locked to ep06-gta6-raub timeline.json beats:
  - Digital rooftop countdown beeps + midnight neon bass drop
  - Police cruiser tire screech + dying wail siren + slamming car doors
  - Metal Späti shutter clatter, 4x delivery-app cancel buzzes, tram pneumatic hiss
  - Neon skyline swell, broken console zap/spark, lightbulb chime
  - Mask zip, crowbar metal clink, wet neon footsteps, idle police cruiser hum
  - Steel door crowbar pry + metallic pop, eerie silence cricket on sticky note
  - Muffled backroom gunfire + game police sirens through steel door
  - Heavy steel door latch + bright room swell -> 0.95s HARD DRAMATIC SILENCE DROP
  - Whoosh controller toss + console join chime ("SPIELER 4 ✓")
  - Playful arcade co-op heist gunshots & upbeat synth groove
  - Exterior midnight wind + creaking open steel door + closing choice chime
Masters to -14.5 LUFS (between our -15.0 floor and @Кадры404 -14.1 benchmark), TP <= -1.3 dBTP.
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
RNG = np.random.default_rng(6060)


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
def sfx_countdown_beep(freq=1320.0, dur=0.14):
    n = ns(dur)
    t = np.arange(n) / SR
    y = (np.sin(2 * np.pi * freq * t) + 0.25 * np.sin(4 * np.pi * freq * t)) * env_ad(n, 0.004, dur * 0.45)
    return fades(y, 0.003, 0.015)


def sfx_neon_drop():
    n = ns(1.3)
    t = np.arange(n) / SR
    f = 105.0 * np.exp(-t * 3.8) + 34.0
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.8)
    chord = (
        np.sin(2 * np.pi * 220 * t)
        + 0.7 * np.sin(2 * np.pi * 261.6 * t)
        + 0.6 * np.sin(2 * np.pi * 329.6 * t)
        + 0.5 * np.sin(2 * np.pi * 440 * t)
    ) * env_ad(n, 0.02, 0.45) * 0.22
    whoosh = bp(RNG.standard_normal(n), 300, 3200) * env_ad(n, 0.01, 0.28) * 0.35
    return fades(np.tanh((sub * 1.1 + chord + whoosh) * 1.3), 0.004, 0.15)


def sfx_police_screech_die():
    n = ns(1.7)
    t = np.arange(n) / SR
    # Tire screech (0..0.45s)
    screech = (np.sin(2 * np.pi * (1450 - 380 * t) * t) * 0.5 + bp(RNG.standard_normal(n), 1100, 2600) * 0.4)
    screech *= env_ad(n, 0.03, 0.16) * (t < 0.55)
    # German two-tone siren dying down ("Ta-tü" winding off)
    siren_f = np.where((t % 0.55) < 0.27, 580.0, 435.0) * np.exp(-np.maximum(0, t - 0.35) * 1.4)
    siren = np.sin(2 * np.pi * np.cumsum(siren_f) / SR) * env_ad(n, 0.05, 0.75) * 0.36
    # Car door slams
    slam = np.zeros(n)
    for dt in (0.75, 1.05):
        k = ns(dt)
        m = min(ns(0.18), n - k)
        if m > 0:
            tt = np.arange(m) / SR
            slam[k : k + m] += (np.sin(2 * np.pi * 78 * np.exp(-tt * 14) * tt) * 0.8 + lp(RNG.standard_normal(m), 600) * 0.5) * np.exp(-tt * 20)
    return fades(screech * 0.35 + siren + slam * 0.6, 0.01, 0.18)


def sfx_shutter_roll():
    n = ns(1.1)
    t = np.arange(n) / SR
    rattle = np.abs(np.sin(2 * np.pi * 16.0 * t)) * bp(RNG.standard_normal(n), 450, 2900)
    clang_i = ns(0.82)
    clang = np.zeros(n)
    m = n - clang_i
    tt = np.arange(m) / SR
    clang[clang_i:] = (np.sin(2 * np.pi * 145 * tt) + 0.5 * np.sin(2 * np.pi * 390 * tt) + lp(RNG.standard_normal(m), 900) * 0.6) * np.exp(-tt * 12)
    return fades(rattle * 0.38 * (t < 0.86) + clang * 0.7, 0.02, 0.1)


def sfx_app_cancel(pitch=1.0):
    n = ns(0.24)
    t = np.arange(n) / SR
    f = np.where(t < 0.10, 420.0 * pitch, 290.0 * pitch)
    y = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * env_ad(n, 0.005, 0.12)
    return fades(y, 0.003, 0.03)


def sfx_tram_brake():
    n = ns(1.2)
    t = np.arange(n) / SR
    hiss = bp(RNG.standard_normal(n), 1800, 6200) * env_ad(n, 0.05, 0.45) * 0.35
    bell_f = 920.0
    bell = (np.sin(2 * np.pi * bell_f * t) + 0.4 * np.sin(2 * np.pi * 1840 * t)) * env_ad(n, 0.005, 0.25) * 0.35
    return fades(hiss + bell, 0.01, 0.15)


def sfx_console_spark():
    n = ns(0.75)
    t = np.arange(n) / SR
    zap = bp(RNG.standard_normal(n), 1500, 7500) * (np.sin(2 * np.pi * 34 * t) > 0.3) * env_ad(n, 0.01, 0.25) * 0.55
    die = np.sin(2 * np.pi * np.cumsum(380 * np.exp(-t * 4.5)) / SR) * env_ad(n, 0.01, 0.35) * 0.45
    return fades(zap + die, 0.005, 0.1)


def sfx_idea_ding():
    n = ns(0.7)
    t = np.arange(n) / SR
    y = (np.sin(2 * np.pi * 880 * t) + 0.5 * np.sin(2 * np.pi * 1318.5 * t) + 0.3 * np.sin(2 * np.pi * 1760 * t)) * env_ad(n, 0.005, 0.35)
    return fades(y * 0.5, 0.003, 0.1)


def sfx_metal_clink():
    n = ns(0.32)
    t = np.arange(n) / SR
    y = (np.sin(2 * np.pi * 1650 * t) + 0.6 * np.sin(2 * np.pi * 2480 * t) + 0.4 * np.sin(2 * np.pi * 3820 * t)) * np.exp(-t * 18)
    return fades(y * 0.55, 0.002, 0.04)


def sfx_crowbar_pry():
    n = ns(1.35)
    t = np.arange(n) / SR
    # Strain creak 0..0.75s
    creak = bp(RNG.standard_normal(n), 280, 1200) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * t)) * env_ad(n, 0.06, 0.45) * (t < 0.8)
    # Metallic pop at 0.78s
    pop = np.zeros(n)
    k = ns(0.76)
    m = n - k
    tt = np.arange(m) / SR
    pop[k:] = (np.sin(2 * np.pi * 130 * np.exp(-tt * 10) * tt) + 0.7 * np.sin(2 * np.pi * 1180 * tt) * np.exp(-tt * 16) + lp(RNG.standard_normal(m), 1800) * 0.5 * np.exp(-tt * 18))
    return fades(creak * 0.45 + pop * 0.75, 0.01, 0.1)


def sfx_muffled_gunfire():
    n = ns(2.6)
    t = np.arange(n) / SR
    out = np.zeros(n)
    # Rapid muffled burst shots behind steel door
    for dt in (0.08, 0.22, 0.36, 0.68, 0.82, 1.35, 1.49, 1.63):
        k = ns(dt)
        m = min(ns(0.22), n - k)
        if m > 0:
            tt = np.arange(m) / SR
            shot = lp(RNG.standard_normal(m), 520) * np.exp(-tt * 22) + np.sin(2 * np.pi * 88 * np.exp(-tt * 14) * tt) * np.exp(-tt * 18)
            out[k : k + m] += shot * 0.75
    # Muffled game siren behind door
    sf = 520 + 180 * np.sin(2 * np.pi * 1.4 * t)
    siren = lp(np.sin(2 * np.pi * np.cumsum(sf) / SR), 700) * 0.22 * env_ad(n, 0.2, 1.8)
    return fades(out + siren, 0.02, 0.25)


def sfx_door_latch():
    n = ns(0.55)
    t = np.arange(n) / SR
    click = bp(RNG.standard_normal(n), 900, 3500) * np.exp(-t * 45) * 0.8
    creak = np.sin(2 * np.pi * (320 + 110 * t) * t) * env_ad(n, 0.08, 0.22) * 0.25
    return fades(click + creak, 0.004, 0.08)


def sfx_controller_toss_join():
    n = ns(1.3)
    t = np.arange(n) / SR
    whoosh = bp(RNG.standard_normal(n), 350, 2600) * np.exp(-((t - 0.22) / 0.11) ** 2) * 0.55
    # PlayStation/console ascending join chime at 0.52s
    chime = np.zeros(n)
    for idx, (dt, freq) in enumerate([(0.50, 523.25), (0.62, 659.25), (0.74, 783.99), (0.86, 1046.5)]):
        k = ns(dt)
        m = min(ns(0.35), n - k)
        if m > 0:
            tt = np.arange(m) / SR
            chime[k : k + m] += (np.sin(2 * np.pi * freq * tt) + 0.3 * np.sin(4 * np.pi * freq * tt)) * env_ad(m, 0.006, 0.16) * 0.36
    return fades(whoosh + chime, 0.01, 0.12)


def sfx_arcade_heist():
    n = ns(3.0)
    out = np.zeros(n)
    for dt in (0.2, 0.45, 0.72, 1.35, 1.58, 2.15):
        k = ns(dt)
        m = min(ns(0.16), n - k)
        if m > 0:
            tt = np.arange(m) / SR
            out[k : k + m] += (bp(RNG.standard_normal(m), 600, 3200) * 0.45 + np.sin(2 * np.pi * 120 * np.exp(-tt * 16) * tt) * 0.5) * np.exp(-tt * 24)
    return fades(out * 0.55, 0.02, 0.2)


def sfx_wind_creak():
    n = ns(4.2)
    t = np.arange(n) / SR
    wind = bp(RNG.standard_normal(n), 180, 620) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.35 * t)) * 0.26
    creak = np.sin(2 * np.pi * (240 + 45 * np.sin(2 * np.pi * 0.8 * t)) * t) * np.exp(-((t - 1.2) / 0.35) ** 2) * 0.18
    return fades(wind + creak, 0.15, 0.4)


# ================================================================ Original Synthwave / Heist Score
def build_music():
    t = np.arange(N) / SR
    bpm = 114.0
    beat = 60.0 / bpm  # ~0.526s

    # Chord progression: Am -> F -> C -> G (Vice-City nocturnal synthwave vibe!)
    roots = [110.0, 87.31, 130.81, 98.0]  # A2, F2, C3, G2
    bar_dur = beat * 4.0
    bar_idx = (t // bar_dur).astype(int) % 4
    root_hz = np.array(roots)[bar_idx]

    # Phase-based arrangement:
    # Phase 1 (0..38s): Neon Vice-City synthwave pulse
    # Phase 2 (38..67s): Stealth heist bass + ticking tension (filters down)
    # Phase 3 (67..76.4s): Warm vibrant room / game hype
    # HARD DRAMATIC SILENCE DROP: 76.4s .. 85.4s (dead silent for cop turn + deadpan line!)
    # Phase 4 (85.6..97.5s): Upbeat playful synthwave co-op victory groove
    # Phase 5 (97.5..end): Cool ironic night breeze + sparse synth chord

    t_stealth = B["gear_up"]
    t_reveal = B["open_door"]
    t_silence_in = B["cop_turn"] - 0.35
    t_silence_out = B["turn_leave"] - 0.15
    t_irony = B["outside_irony"]

    # 1. Warm analog synthwave pad (detuned saws low-passed)
    ph1 = 2 * np.pi * np.cumsum(root_hz * 2.0) / SR
    ph2 = 2 * np.pi * np.cumsum(root_hz * 2.008) / SR
    ph3 = 2 * np.pi * np.cumsum(root_hz * 3.0) / SR
    pad_l = lp(0.45 * np.sin(ph1) + 0.35 * np.sin(ph2) + 0.25 * np.sin(ph3), 1100)
    pad_r = lp(0.45 * np.sin(ph2) + 0.35 * np.sin(ph1 + 0.6) + 0.25 * np.sin(ph3 + 0.3), 1100)

    # 2. Driving 8th-note synth bass pulse
    sub_step = (t % (beat * 0.5)) / (beat * 0.5)
    bass_env = np.exp(-sub_step * 5.2)
    bass = np.tanh(1.6 * np.sin(2 * np.pi * np.cumsum(root_hz * 0.5) / SR)) * bass_env * 0.55

    # 3. Retro arpeggio sparkle (active in Act 1, Act 2 idea, and Act 5 co-op!)
    arp_notes = np.array([1.0, 1.5, 2.0, 2.5, 2.0, 1.5, 1.25, 1.5])
    arp_idx = (t // (beat * 0.25)).astype(int) % len(arp_notes)
    arp_f = root_hz * 2.0 * arp_notes[arp_idx]
    arp_step = (t % (beat * 0.25)) / (beat * 0.25)
    arp = np.sin(2 * np.pi * np.cumsum(arp_f) / SR) * np.exp(-arp_step * 7.5) * 0.22

    # 4. Crisp electronic kick on beat + subtle snare on 2 & 4
    b_pos = t % beat
    kick = np.sin(2 * np.pi * (95 * np.exp(-b_pos * 24) + 38) * b_pos) * np.exp(-b_pos * 18) * 0.42
    sn_pos = (t + beat) % (beat * 2.0)
    snare = bp(RNG.standard_normal(N), 900, 4200) * np.exp(-sn_pos * 26) * 0.16

    # Envelope gates per section
    def gate(t0, t1, fade=0.35):
        return np.clip((t - t0) / fade, 0, 1) * np.clip((t1 - t) / fade, 0, 1)

    g_act1 = gate(-1.0, t_stealth, 0.4)
    g_stealth = gate(t_stealth, t_reveal, 0.4)
    g_reveal = gate(t_reveal, t_silence_in, 0.25)
    g_coop = gate(t_silence_out, t_irony, 0.3)
    g_outro = gate(t_irony, DUR + 1.0, 0.4)

    # Mix channels by dramatic phase (notice: total drop to ~0 during cop_turn..cop_line!)
    l = (
        g_act1 * (pad_l * 0.48 + bass * 0.65 + arp * 0.55 + kick * 0.55 + snare * 0.45)
        + g_stealth * (pad_l * 0.22 + bass * 0.72 + kick * 0.35)
        + g_reveal * (pad_l * 0.55 + bass * 0.55 + arp * 0.45 + kick * 0.45)
        + g_coop * (pad_l * 0.52 + bass * 0.70 + arp * 0.75 + kick * 0.65 + snare * 0.55)
        + g_outro * (pad_l * 0.36 + arp * 0.25)
    )
    r = (
        g_act1 * (pad_r * 0.48 + bass * 0.65 + arp * 0.50 + kick * 0.55 + snare * 0.45)
        + g_stealth * (pad_r * 0.22 + bass * 0.72 + kick * 0.35)
        + g_reveal * (pad_r * 0.55 + bass * 0.55 + arp * 0.50 + kick * 0.45)
        + g_coop * (pad_r * 0.52 + bass * 0.70 + arp * 0.70 + kick * 0.65 + snare * 0.55)
        + g_outro * (pad_r * 0.36 + arp * 0.22)
    )

    mus = np.vstack([l, r])
    return fades(mus, 0.05, 0.6)


def build_sfx():
    buf = np.zeros((2, N), dtype=np.float64)

    # Act 1: Midnight countdown + neon boom + vanishing police + city signs
    add(buf, 0.02, sfx_countdown_beep(1180, 0.12), -3.0)
    add(buf, 0.52, sfx_countdown_beep(1180, 0.12), -2.5)
    add(buf, 1.02, sfx_countdown_beep(1760, 0.22), -1.0)
    add(buf, 1.05, sfx_neon_drop(), -1.5)
    add(buf, B["hook_police_gone"] + 0.15, sfx_police_screech_die(), -2.0, pan=0.15)
    add(buf, B["spati_shutter"] + 0.25, sfx_shutter_roll(), -2.5, pan=-0.2)
    for k, dt in enumerate([0.15, 0.65, 1.15, 1.65]):
        add(buf, B["delivery_cancel"] + dt, sfx_app_cancel(1.0 - k * 0.06), -3.5, pan=0.1 * (k - 1.5))
    add(buf, B["tram_stop"] + 0.20, sfx_tram_brake(), -2.5, pan=0.25)
    add(buf, B["windows_neon"] + 0.10, sfx_neon_drop(), -4.0)

    # Act 2: Broken console zap + idea ding + gear clink
    add(buf, B["except_you"] + 1.10, sfx_console_spark(), -2.0)
    add(buf, B["genius_idea"] + 0.45, sfx_idea_ding(), -2.5)
    add(buf, B["gear_up"] + 0.30, sfx_metal_clink(), -2.5, pan=-0.15)
    add(buf, B["abandoned_cruiser"] + 0.30, sfx_countdown_beep(660, 0.10), -10.0)

    # Act 3: Crowbar pry + sticky note silence + sudden backroom gunfire!
    add(buf, B["pry_backdoor"] + 0.40, sfx_crowbar_pry(), -1.5, pan=0.1)
    add(buf, B["empty_warehouse"] + 0.10, sfx_metal_clink(), -6.0)
    add(buf, B["sudden_gunfire"] + 0.15, sfx_muffled_gunfire(), -1.0, pan=0.05)

    # Act 4: Door latch + backroom arcade noise (stops cleanly before cop_turn silence drop!)
    add(buf, B["open_door"] + 0.15, sfx_door_latch(), -1.5)
    add(buf, B["reveal_projector"] + 0.10, sfx_arcade_heist()[: ns(1.8)], -5.0)

    # Act 5: Controller toss + join chime + playful co-op heist + exterior wind & creak
    add(buf, B["turn_leave"] + 1.10, sfx_controller_toss_join(), -1.5, pan=-0.15)
    add(buf, B["five_min_later"] + 0.20, sfx_arcade_heist(), -3.0)
    add(buf, B["outside_irony"] + 0.05, sfx_wind_creak(), -2.5)
    add(buf, B["final_question"] + 0.05, sfx_idea_ding(), -5.0)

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
    voice *= dbg(-15.5 - integrated(voice))

    with open(os.path.join(EP_DIR, "voice", "words.json"), encoding="utf-8") as f:
        words = json.load(f)

    duck = build_duck_envelope(words)
    music = build_music() * dbg(-10.5) * duck
    sfx = build_sfx() * dbg(-5.0) * (0.72 + 0.28 * duck)

    mix = voice + music + sfx
    mix *= dbg(-14.5 - integrated(mix))
    mix = soft_limit(mix, -1.4)

    out_mix = os.path.join(HERE, "mix.wav")
    write_wav(out_mix, mix)

    pub_mix = os.path.join(ROOT, "public", "episodes", "ep06-gta6-raub", "mix.wav")
    os.makedirs(os.path.dirname(pub_mix), exist_ok=True)
    shutil.copy2(out_mix, pub_mix)

    print(f"Wrote {out_mix} ({DUR:.2f}s) | LUFS: {integrated(mix):.2f} | True Peak: {true_peak(mix):.2f} dBTP")


if __name__ == "__main__":
    main()
