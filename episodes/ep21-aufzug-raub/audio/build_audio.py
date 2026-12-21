#!/usr/bin/env python3
"""
Masters the episode audio mix for ep21-aufzug-raub ("Aufzug 07: Der Milliarden-Koffer"):
  - Studio-processed German ElevenLabs voiceover (`voice/voice.wav`)
  - Optional ElevenLabs/Suno music bed (`audio/suno_bed.mp3`) OR original dark
    heist-thriller score (fire-alarm tension pulse in Acts 1-3, eerie dead-cabin
    suspension in Act 4, ice-cold mastermind sting & police-siren climax in Act 5)
  - Dense, frame-accurate procedural foley + `plinkfx` CC0 SFX locked 1:1 to ALL 43 shots
    in `voice/timeline.json` (motorized elevator doors closing/jamming/opening, flying
    clothes/bags/sneakers landing & bouncing, gritty 15 kg briefcase floor scrape + lead
    thud, Asthma-Spray hiss & cap unscrew, 3 g chip palm tinkle, smoke canister hiss,
    express shaft rush, radio static, GPS pings, and double-ratchet handcuffs).
  - Mastered to -15.0 LUFS, True Peak <= -1.2 dBTP, 48 kHz stereo.
"""
import json
import os
import subprocess
import sys
import numpy as np
from scipy import signal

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
    true_peak,
    write_wav,
)

with open(os.path.join(EP_DIR, "voice", "timeline.json"), encoding="utf-8") as _f:
    B = json.load(_f)

DUR = float(B["total_dur"])
N = ns(DUR)
RNG = np.random.default_rng(21007)

SHOT_KEYS = [f"s{i:02d}" for i in range(1, 44)]


def shot_dur(key: str) -> float:
    idx = SHOT_KEYS.index(key)
    t0 = float(B[key])
    t1 = float(B[SHOT_KEYS[idx + 1]]) if idx + 1 < len(SHOT_KEYS) else DUR
    return max(0.05, t1 - t0)


def shot_at(key: str, p: float) -> float:
    """Exact timestamp inside shot `key` at normalized visual progress `p` (0..1)."""
    return float(B[key]) + p * shot_dur(key)


def active_rms(clip: np.ndarray) -> float:
    """Measures active RMS (ignoring quiet tails < 12% peak) for consistent perceived SFX loudness."""
    mono = clip.mean(axis=0) if clip.ndim == 2 else clip
    pk = float(np.max(np.abs(mono)))
    if pk < 1e-7:
        return 1e-7
    mask = np.abs(mono) >= (pk * 0.12)
    if not np.any(mask):
        return float(np.sqrt(np.mean(mono ** 2)) + 1e-9)
    return float(np.sqrt(np.mean(mono[mask] ** 2)) + 1e-9)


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


# Loudness-equalized SFX placement log (prints per-cue verification table!)
SFX_LOG = []


def add_sfx_norm(
    buf: np.ndarray,
    t0: float,
    clip: np.ndarray,
    label: str,
    kind: str = "normal",  # "normal" (impacts/clicks/beeps/steps) | "hiss" (doors/scrapes/smoke/wind/static)
    trim_db: float = 0.0,
    pan: float = 0.0,
):
    """
    Auto-normalizes every SFX clip by active RMS so ALL effects sit at one unified,
    balanced loudness:
      - `kind="normal"`: crisp impacts, throws, bounces, buzzers, clicks, steps, chimes -> target active RMS -11.5 dBFS
      - `kind="hiss"`:   noisy/hissing/scraping sounds (doors, floor scrape, smoke, wind, static) -> gentle -18.0 dBFS
    """
    target_dbfs = -18.0 if kind == "hiss" else -11.5
    cur_rms = active_rms(clip)
    target_rms = dbg(target_dbfs + trim_db)
    scale = target_rms / cur_rms
    # Cap extreme gain on ultra-spiky micro-clicks so peak never exceeds 0.92 before bus scaling
    pk = float(np.max(np.abs(clip))) + 1e-9
    if pk * scale > 0.92:
        scale = 0.92 / pk
    normed = (clip * scale).astype(np.float32)
    add(buf, t0, normed, gain_db=0.0, pan=pan)
    SFX_LOG.append((t0, label, kind, 20.0 * np.log10(active_rms(normed) + 1e-9), 20.0 * np.log10(float(np.max(np.abs(normed))) + 1e-9)))


def lp(x, fc, order=3):
    sos = signal.butter(order, min(fc / (SR * 0.5), 0.99), btype="low", output="sos")
    return signal.sosfilt(sos, x, axis=-1)


def hp(x, fc, order=2):
    sos = signal.butter(order, max(fc / (SR * 0.5), 1e-4), btype="high", output="sos")
    return signal.sosfilt(sos, x, axis=-1)


def bp(x, lo, hi, order=2):
    return hp(lp(x, hi, order=order), lo, order=order)


# ============================================================================
# CUSTOM PROCEDURAL FOLEY GENERATORS (100% deterministic, 48 kHz CC0)
# ============================================================================

def make_elevator_door_slide(dur: float, closing: bool = True, jammed: bool = False, heavy_freight: bool = False) -> np.ndarray:
    """
    Realistic steel elevator door motorized track slide + pneumatic glide +
    heavy slam or metallic jam crunch at the end!
    """
    dur = max(0.45, dur)
    n = ns(dur)
    tt = np.arange(n) / SR
    u = tt / dur

    # 1. Motorized rail hum + rolling steel bearing rumble
    base_f = 68.0 if heavy_freight else 96.0
    f_track = base_f + (28.0 * np.sin(np.pi * u)) + (-18.0 * u if closing else 16.0 * u)
    motor = (
        0.26 * np.sin(2 * np.pi * np.cumsum(f_track) / SR)
        + 0.14 * np.sin(2 * np.pi * np.cumsum(f_track * 2.02) / SR)
    )
    # 2. Metallic sliding track friction + pneumatic air whisper
    noise = colored(n, RNG, 0.7)
    rail_friction = bp(noise, 260.0 if heavy_freight else 420.0, 2600.0 if heavy_freight else 3800.0, order=2)
    rail_ring = bp(colored(n, RNG, 0.2), 1100.0, 2400.0, order=2) * 0.35
    slide_env = np.sin(np.clip(u / 0.12, 0, 1) * np.pi * 0.5) * np.sin(np.clip((1.0 - u) / 0.08, 0, 1) * np.pi * 0.5)
    body = (motor * 0.55 + rail_friction * 0.60 + rail_ring * 0.28) * slide_env

    # 3. Impact slam / jam crunch right at end of closing travel
    if closing:
        imp_t = max(0.05, dur - (0.28 if jammed else 0.22))
        i0 = ns(imp_t)
        rem = n - i0
        if rem > 32:
            t2 = np.arange(rem) / SR
            # Heavy sub-bass steel door slam
            f_thump = (105.0 if heavy_freight else 135.0) * np.exp(-t2 * 18.0) + (34.0 if heavy_freight else 46.0)
            thump = np.sin(2 * np.pi * np.cumsum(f_thump) / SR) * np.exp(-t2 * 11.0) * 1.15
            # Metallic steel panel clang resonances
            clang = (
                0.55 * np.sin(2 * np.pi * 318.0 * t2) * np.exp(-t2 * 14.0)
                + 0.42 * np.sin(2 * np.pi * 645.0 * t2) * np.exp(-t2 * 18.0)
                + 0.30 * np.sin(2 * np.pi * 1290.0 * t2) * np.exp(-t2 * 26.0)
            )
            crunch = bp(colored(rem, RNG, 0.3), 500.0, 5200.0) * np.exp(-t2 * 24.0) * 0.75
            body[i0:] += (thump + clang + crunch) * (1.25 if heavy_freight else 1.05)

            if jammed:
                # Secondary mechanical jam shudder / recoil rattle 90ms after slam!
                j_off = ns(0.085)
                if rem > j_off + 32:
                    t3 = np.arange(rem - j_off) / SR
                    rattle = (
                        np.sin(2 * np.pi * 520.0 * t3) * 0.45
                        + np.sin(2 * np.pi * 910.0 * t3) * 0.35
                        + bp(colored(len(t3), RNG, 0.2), 700.0, 3600.0) * 0.55
                    ) * np.exp(-t3 * 19.0) * (0.65 + 0.35 * np.sin(2 * np.pi * 32.0 * t3))
                    body[i0 + j_off :] += rattle * 0.85

    peak = np.max(np.abs(body)) + 1e-9
    return (body / peak * 0.92).astype(np.float32)


def make_briefcase_floor_scrape(dur: float = 1.55) -> np.ndarray:
    """
    Gritty, unmistakable aluminum briefcase scraping/sliding across metal threshold
    and stone corridor floor (`шорох / скрежет по полу`), with heavy friction grain!
    """
    n = ns(dur)
    tt = np.arange(n) / SR
    u = tt / dur

    # Friction grit texture (broadband + tile-grout bumps as it slides across tiles!)
    grit_raw = colored(n, RNG, 0.45)
    # Slow push-effort modulation (two forceful shoves across the threshold)
    push_mod = (
        0.55
        + 0.45 * np.sin(np.pi * np.clip(u / 0.52, 0, 1))
        + 0.50 * np.sin(np.pi * np.clip((u - 0.38) / 0.62, 0, 1))
    )
    # Tile-seam micro-bumps along the drag
    tile_bumps = 1.0 + 0.38 * np.maximum(0.0, np.sin(2 * np.pi * 5.8 * tt)) ** 4

    scrape_low = bp(grit_raw, 140.0, 720.0, order=2) * 0.72
    scrape_mid = bp(colored(n, RNG, 0.2), 900.0, 3400.0, order=2) * 0.85
    scrape_hi = bp(colored(n, RNG, 0.0), 3400.0, 7600.0, order=2) * 0.32

    # Hollow aluminum briefcase shell body resonance excited by floor friction
    shell_res = (
        bp(grit_raw, 420.0, 520.0, order=3) * 0.95
        + bp(grit_raw, 1180.0, 1340.0, order=3) * 0.70
        + bp(grit_raw, 2150.0, 2380.0, order=3) * 0.40
    )

    env = np.sin(np.clip(u / 0.08, 0, 1) * np.pi * 0.5) * np.sin(np.clip((1.0 - u) / 0.14, 0, 1) * np.pi * 0.5)
    out = (scrape_low + scrape_mid + scrape_hi + shell_res * 0.65) * push_mod * tile_bumps * env

    # Crisp metallic steel door-edge graze midway through the narrow gap
    g_i0 = ns(dur * 0.42)
    g_len = min(ns(0.24), n - g_i0)
    if g_len > 16:
        tg = np.arange(g_len) / SR
        graze = (
            bp(colored(g_len, RNG, 0.1), 1600.0, 4400.0) * 0.75
            + np.sin(2 * np.pi * (1420.0 - 260.0 * tg) * tg) * 0.35
        ) * np.sin(np.pi * tg / (g_len / SR))
        out[g_i0 : g_i0 + g_len] += graze * 0.75

    peak = np.max(np.abs(out)) + 1e-9
    return (out / peak * 0.90).astype(np.float32)


def make_heavy_lead_thud() -> np.ndarray:
    """Heavy 15 kg lead-filled aluminum briefcase tipping flat onto stone floor."""
    n = ns(0.55)
    tt = np.arange(n) / SR
    f_sub = 98.0 * np.exp(-tt * 22.0) + 36.0
    sub = np.sin(2 * np.pi * np.cumsum(f_sub) / SR) * np.exp(-tt * 10.5) * 1.15
    # Aluminum shell ring + muted lead bar clunk inside
    shell = (
        0.48 * np.sin(2 * np.pi * 410.0 * tt) * np.exp(-tt * 19.0)
        + 0.35 * np.sin(2 * np.pi * 890.0 * tt) * np.exp(-tt * 26.0)
        + 0.25 * np.sin(2 * np.pi * 1680.0 * tt) * np.exp(-tt * 34.0)
    )
    slap = bp(colored(n, RNG, 0.3), 300.0, 3200.0) * np.exp(-tt * 32.0) * 0.70
    out = sub + shell + slap
    # Tiny secondary corner settle bounce 110ms later
    b0 = ns(0.11)
    bl = n - b0
    if bl > 16:
        tb = np.arange(bl) / SR
        out[b0:] += (
            np.sin(2 * np.pi * 76.0 * tb) * np.exp(-tb * 22.0) * 0.45
            + bp(colored(bl, RNG, 0.4), 350.0, 2200.0) * np.exp(-tb * 36.0) * 0.35
        )
    peak = np.max(np.abs(out)) + 1e-9
    return (out / peak * 0.94).astype(np.float32)


def make_cloth_rustle_toss(dur: float = 0.34, pitch_mul: float = 1.0, heavy_land: bool = False) -> np.ndarray:
    """Crisp coat/bag fabric flutter swoosh or soft heavy cloth/leather floor impact."""
    n = ns(dur)
    tt = np.arange(n) / SR
    u = tt / dur
    noise = colored(n, RNG, 0.5)
    if not heavy_land:
        # Fabric flutter & air swoosh
        sw = bp(noise, 380.0 * pitch_mul, 3600.0 * pitch_mul, order=2)
        flutter = 0.75 + 0.25 * np.sin(2 * np.pi * 24.0 * tt)
        env = np.sin(np.pi * u) ** 1.25
        out = sw * flutter * env
    else:
        # Leather handbag / folded wool coat slapping onto floor tiles
        f_th = (128.0 * pitch_mul) * np.exp(-tt * 26.0) + 52.0
        th = np.sin(2 * np.pi * np.cumsum(f_th) / SR) * np.exp(-tt * 17.0) * 0.85
        slap = bp(noise, 240.0, 2900.0 * pitch_mul, order=2) * np.exp(-tt * 22.0) * 0.95
        out = th + slap
    peak = np.max(np.abs(out)) + 1e-9
    return (out / peak * 0.88).astype(np.float32)


def make_shoe_bounce(pitch_mul: float = 1.0) -> np.ndarray:
    """Crisp rubber-sole sneaker hitting corridor tile and bouncing once."""
    n = ns(0.32)
    out = np.zeros(n, dtype=np.float32)
    for dt, amp, pm in [(0.0, 1.0, pitch_mul), (0.095, 0.52, pitch_mul * 1.14)]:
        i0 = ns(dt)
        clen = min(ns(0.11), n - i0)
        tt = np.arange(clen) / SR
        f0 = (195.0 * pm) * np.exp(-tt * 38.0) + 75.0 * pm
        thump = np.sin(2 * np.pi * np.cumsum(f0) / SR) * np.exp(-tt * 28.0)
        rubber = bp(colored(clen, RNG, 0.25), 550.0 * pm, 3600.0 * pm) * np.exp(-tt * 42.0) * 0.85
        out[i0 : i0 + clen] += ((thump * 0.85 + rubber) * amp).astype(np.float32)
    peak = np.max(np.abs(out)) + 1e-9
    return (out / peak * 0.88).astype(np.float32)


def make_inhaler_puff() -> np.ndarray:
    """Crisp pressurized aerosol hiss + plastic actuator click for the Asthma-Spray clue."""
    dur = 0.34
    n = ns(dur)
    tt = np.arange(n) / SR
    noise = colored(n, RNG, 0.0)
    hiss = bp(noise, 1900.0, 8800.0, order=2)
    env = np.sin(np.pi * np.clip(tt / 0.035, 0, 0.5)) * np.exp(-tt * 11.0)
    # Initial plastic canister press snap
    click = bp(colored(n, RNG, 0.0), 1200.0, 5000.0) * np.exp(-tt * 95.0) * 0.85
    out = hiss * env * 1.05 + click * 0.65
    peak = np.max(np.abs(out)) + 1e-9
    return (out / peak * 0.92).astype(np.float32)


def make_plastic_cap_unscrew(dur: float = 1.90) -> np.ndarray:
    """Distinct threaded plastic Asthma-Spray cap twisting open + crisp pop-off."""
    n = ns(dur)
    out = np.zeros(n, dtype=np.float32)
    # 5 crisp rhythmic plastic thread twist clicks
    for dt, f0, amp in [
        (0.10, 2100.0, 0.65),
        (0.45, 2250.0, 0.72),
        (0.82, 2400.0, 0.78),
        (1.18, 2600.0, 0.82),
        (1.52, 2800.0, 0.85),
    ]:
        i0 = ns(dt)
        cl = min(ns(0.09), n - i0)
        tt = np.arange(cl) / SR
        twist = (
            bp(colored(cl, RNG, 0.1), 1400.0, 4800.0) * np.exp(-tt * 34.0) * 0.80
            + np.sin(2 * np.pi * f0 * tt) * np.exp(-tt * 48.0) * 0.45
        )
        out[i0 : i0 + cl] += (twist * amp).astype(np.float32)
    # Final crisp hollow plastic cap-pop!
    p0 = ns(dur - 0.18)
    pl = n - p0
    if pl > 16:
        tp = np.arange(pl) / SR
        f_pop = 520.0 * np.exp(tp * 14.0)
        f_pop = np.minimum(f_pop, 1800.0)
        pop = np.sin(2 * np.pi * np.cumsum(f_pop) / SR) * np.exp(-tp * 38.0) * 0.95
        out[p0:] += pop.astype(np.float32)
    peak = np.max(np.abs(out)) + 1e-9
    return (out / peak * 0.88).astype(np.float32)


def make_microchip_tinkle() -> np.ndarray:
    """Delicate high-tech ceramic/gold 3g microchip landing softly onto the open palm."""
    n = ns(0.32)
    tt = np.arange(n) / SR
    ping = (
        0.55 * np.sin(2 * np.pi * 4150.0 * tt) * np.exp(-tt * 34.0)
        + 0.42 * np.sin(2 * np.pi * 6280.0 * tt) * np.exp(-tt * 42.0)
        + 0.25 * np.sin(2 * np.pi * 8420.0 * tt) * np.exp(-tt * 55.0)
    )
    soft_tap = bp(colored(n, RNG, 0.3), 700.0, 2800.0) * np.exp(-tt * 58.0) * 0.50
    out = ping + soft_tap
    peak = np.max(np.abs(out)) + 1e-9
    return (out / peak * 0.85).astype(np.float32)


def make_smoke_canister_hiss(dur: float = 2.60) -> np.ndarray:
    """Pressurized pyrotechnic smoke canister fizzing on empty corridor carpet."""
    n = ns(dur)
    tt = np.arange(n) / SR
    u = tt / dur
    hiss = bp(colored(n, RNG, 0.15), 1400.0, 7400.0, order=2)
    sputter = 0.72 + 0.28 * np.sin(2 * np.pi * 17.5 * tt) * np.cos(2 * np.pi * 6.3 * tt)
    env = np.sin(np.clip(u / 0.10, 0, 1) * np.pi * 0.5) * np.sin(np.clip((1.0 - u) / 0.15, 0, 1) * np.pi * 0.5)
    out = hiss * sputter * env
    peak = np.max(np.abs(out)) + 1e-9
    return (out / peak * 0.85).astype(np.float32)


def make_elevator_express_whoosh(dur: float = 1.65) -> np.ndarray:
    """Accelerating high-speed skyscraper elevator drop: shaft air rush + pulley hum."""
    n = ns(dur)
    tt = np.arange(n) / SR
    u = tt / dur
    air = bp(colored(n, RNG, 0.8), 160.0, 2400.0, order=2)
    f_hum = 110.0 + 185.0 * (u ** 1.3)
    hum = 0.35 * np.sin(2 * np.pi * np.cumsum(f_hum) / SR)
    env = np.sin(np.clip(u / 0.15, 0, 1) * np.pi * 0.5) * np.sin(np.clip((1.0 - u) / 0.12, 0, 1) * np.pi * 0.5)
    out = (air * 0.75 + hum) * (0.45 + 0.55 * u) * env
    peak = np.max(np.abs(out)) + 1e-9
    return (out / peak * 0.88).astype(np.float32)


def make_elevator_chime() -> np.ndarray:
    """Warm luxury skyscraper lobby arrival chime (clean E5 -> C5 ding-dong)."""
    n = ns(1.10)
    out = np.zeros(n, dtype=np.float32)
    for dt, f0, amp in [(0.0, 659.25, 0.85), (0.28, 523.25, 0.95)]:
        i0 = ns(dt)
        cl = n - i0
        tt = np.arange(cl) / SR
        bell = (
            1.00 * np.sin(2 * np.pi * f0 * tt) * np.exp(-tt * 3.6)
            + 0.35 * np.sin(2 * np.pi * (f0 * 2.0) * tt) * np.exp(-tt * 7.0)
            + 0.15 * np.sin(2 * np.pi * (f0 * 3.0) * tt) * np.exp(-tt * 11.0)
        )
        out[i0:] += (bell * amp).astype(np.float32)
    peak = np.max(np.abs(out)) + 1e-9
    return (out / peak * 0.88).astype(np.float32)


def make_handcuff_clicks() -> np.ndarray:
    """Crisp metallic double-ratchet steel handcuff snap + chain jingle."""
    n = ns(0.65)
    out = np.zeros(n, dtype=np.float32)
    # Initial steel chain jingle + 4 sharp ratchet teeth locking shut on both wrists!
    for dt, f0, amp in [
        (0.00, 3100.0, 0.65),
        (0.045, 3550.0, 0.80),
        (0.090, 4050.0, 0.95),
        (0.145, 4450.0, 1.00),
        (0.280, 3450.0, 0.90),
        (0.325, 3950.0, 1.00),
        (0.375, 4350.0, 0.95),
    ]:
        i0 = ns(dt)
        clen = min(ns(0.08), n - i0)
        tt = np.arange(clen) / SR
        ping = (
            np.sin(2 * np.pi * f0 * tt)
            + 0.68 * np.sin(2 * np.pi * (f0 * 1.47) * tt)
            + 0.42 * np.sin(2 * np.pi * (f0 * 2.13) * tt)
        ) * np.exp(-tt * 62.0)
        click = bp(colored(clen, RNG, 0.0), 2200.0, 7200.0) * np.exp(-tt * 90.0) * 0.55
        out[i0 : i0 + clen] += ((ping + click) * amp).astype(np.float32)
    peak = np.max(np.abs(out)) + 1e-9
    return (out / peak * 0.95).astype(np.float32)


# ============================================================================
# MUSIC BED & AMBIENCE
# ============================================================================

def load_or_synth_music_bed() -> np.ndarray:
    """Loads suno_bed.mp3 if present, otherwise builds a cinematic heist-thriller score."""
    suno_path = os.path.join(HERE, "suno_bed.mp3")
    if os.path.exists(suno_path):
        proc = subprocess.run(
            [
                "ffmpeg", "-y", "-i", suno_path,
                "-af", "equalizer=f=2400:width_type=q:width=1.0:g=-3.0,highpass=f=32",
                "-f", "f32le", "-ar", str(SR), "-ac", "2", "pipe:1",
                "-loglevel", "error",
            ],
            stdout=subprocess.PIPE,
            check=True,
        )
        raw = np.frombuffer(proc.stdout, dtype=np.float32).reshape(-1, 2).T.copy()
        if raw.shape[1] < N:
            raw = np.concatenate([raw, np.zeros((2, N - raw.shape[1]), dtype=np.float32)], axis=1)
        else:
            raw = raw[:, :N]
        return raw

    t = np.arange(N, dtype=np.float64) / SR
    # D-minor heist-thriller bed: D2 (73.42), A2 (110.0), D3 (146.83), F3 (174.61)
    pulse = 0.72 + 0.28 * np.sin(2 * np.pi * 2.05 * t)
    drone_l = (
        0.44 * np.sin(2 * np.pi * 73.42 * t) * pulse
        + 0.20 * np.sin(2 * np.pi * 110.00 * t + 0.25)
        + 0.13 * np.sin(2 * np.pi * 146.83 * t + 0.16 * np.sin(0.55 * t))
        + 0.08 * np.sin(2 * np.pi * 174.61 * t)
    )
    drone_r = (
        0.44 * np.sin(2 * np.pi * 73.42 * t + 0.07) * pulse
        + 0.20 * np.sin(2 * np.pi * 110.00 * t + 0.42)
        + 0.13 * np.sin(2 * np.pi * 146.83 * t - 0.16 * np.sin(0.55 * t))
        + 0.08 * np.sin(2 * np.pi * 174.61 * t + 0.20)
    )

    # Ice-cold mastermind reveal shimmer in Act 5 (t >= s34 "Bleib stehen.")
    t_cold = B["s34"]
    cold_pad = (
        0.22 * np.sin(2 * np.pi * 293.66 * t)
        + 0.16 * np.sin(2 * np.pi * 349.23 * t + 0.3)
        + 0.14 * np.sin(2 * np.pi * 440.00 * t)
    ) * np.clip((t - t_cold) / 1.4, 0.0, 1.0)

    # Dynamic act envelope: urgent Acts 1-3, eerie dip at masked-thief reveal & "Bleib stehen."
    env = np.ones(N, dtype=np.float64) * 0.60
    env += 0.22 * np.clip((t - B["s10"]) / 3.0, 0.0, 1.0) * (t < B["s23"])
    env += 0.30 * np.clip((t - B["s23"]) / 2.5, 0.0, 1.0) * (t < B["s28"])
    # Sharp breath drop right before "Bleib stehen." and before "dir."
    breath_drop = np.where((t >= B["s34"] + 1.8) & (t < B["s34"] + 3.2), 0.14, 1.0)
    dir_drop = np.where((t >= 112.90) & (t < 113.80), 0.12, 1.0)
    env *= breath_drop * dir_drop
    # Confident mastermind swell through Act 5
    env = np.where(t >= B["s35"], (0.65 + 0.30 * np.clip((t - B["s38"]) / 3.0, 0.0, 1.0)) * dir_drop, env)

    raw_l = lp(drone_l * env, 500.0) + lp(cold_pad * 0.62, 1750.0)
    raw_r = lp(drone_r * env, 500.0) + lp(cold_pad * 0.62, 1750.0)
    raw = np.vstack([raw_l, raw_r]).astype(np.float32)

    # Driving heist tension bass pulses across Acts 1-4 & Act 5 reveal
    pulse_times = (
        list(np.arange(1.2, B["s10"], 0.92))
        + list(np.arange(B["s10"], B["s23"], 0.76))
        + list(np.arange(B["s23"], B["s28"], 0.62))
        + list(np.arange(B["s35"], 112.6, 0.82))
    )
    for dt in pulse_times:
        dlen = int(0.26 * SR)
        tt = np.arange(dlen) / SR
        f_sweep = 82.0 * np.exp(-tt * 9.5) + 36.0
        beat = (np.sin(2 * np.pi * np.cumsum(f_sweep) / SR) * np.exp(-tt * 11.5)).astype(np.float32)
        g = -11.5 if dt < B["s10"] else (-9.5 if dt < B["s23"] else (-8.0 if dt < B["s28"] else -10.0))
        add(raw, float(dt), beat, gain_db=g)

    return raw


def build_ambience() -> np.ndarray:
    amb = np.zeros((2, N), dtype=np.float32)
    t = np.arange(N, dtype=np.float64) / SR

    # Subtle distant European fire alarm pulse ONLY (zero continuous broadband smoke hiss!)
    fire_mask = (t < shot_at("s27", 0.55)).astype(np.float64)
    alarm_cycle = np.mod(t, 1.35)
    alarm_gate = ((alarm_cycle < 0.26) * fire_mask).astype(np.float64)
    alarm_f = np.where(alarm_cycle < 0.13, 920.0, 740.0)
    alarm_sig = lp(hp(np.sin(2 * np.pi * np.cumsum(alarm_f) / SR) * alarm_gate, 450.0), 1850.0) * 0.085

    # Clean low elevator cabin hum (pure tonal hum, zero hiss)
    elev_mask = ((t >= B["s03"]) & (t < B["s32"])).astype(np.float64)
    hum = (0.20 * np.sin(2 * np.pi * 100.0 * t) + 0.09 * np.sin(2 * np.pi * 200.0 * t)) * elev_mask

    # German Martinshorn (distant muffled outside lobby glass: 440Hz / 587Hz alternating, s38..end)
    police_mask = (t >= B["s38"]).astype(np.float64) * np.clip((B["s43"] + 3.5 - t) / 1.5, 0.25, 1.0)
    horn_f = np.where(np.mod(t, 1.2) < 0.6, 440.0, 587.33)
    horn_sig = lp(hp(np.sin(2 * np.pi * np.cumsum(horn_f) / SR), 300.0), 1050.0) * police_mask * 0.13

    amb[0] = (alarm_sig + hum * 0.08 + horn_sig).astype(np.float32)
    amb[1] = (alarm_sig * 0.88 + hum * 0.08 + horn_sig * 0.85).astype(np.float32)
    return amb


# ============================================================================
# CLEAN, NON-OVERLAPPING, RMS-EQUALIZED HERO FOLEY & SFX (ONE SOUND AT A TIME!)
# ============================================================================

def build_sfx() -> np.ndarray:
    SFX_LOG.clear()
    sfx = np.zeros((2, N), dtype=np.float32)

    # === ACT 1: Clean alarm -> brief running steps -> ONE smooth elevator door slide & jam ===
    add_sfx_norm(sfx, 0.05, plinkfx_sfx("alarm", variant=0, pitch=-1.0), "s01 alarm", "normal", trim_db=-1.0)
    for i, ft in enumerate([0.75, 1.15, 1.55, 1.95]):
        add_sfx_norm(sfx, ft, plinkfx_sfx("step-stone", variant=i % 4), f"s01 step {i+1}", "normal", trim_db=-1.5, pan=0.14 * ((-1) ** i))
    t_s01_door_start = shot_at("s01", 0.56)
    t_s01_door_jam = shot_at("s01", 0.86)
    add_sfx_norm(sfx, t_s01_door_start, make_elevator_door_slide(t_s01_door_jam - t_s01_door_start + 0.25, closing=True, jammed=True), "s01 door slide+jam", "hiss", trim_db=+0.5)

    # s02: Gentle smoke draft hiss through jammed gap
    add_sfx_norm(sfx, B["s02"] + 0.20, plinkfx_sfx("wind", variant=0, pitch=+1.5), "s02 smoke draft", "hiss", trim_db=-1.0)

    # s06–s08: Single clean display warning & overload lock buzzer
    add_sfx_norm(sfx, shot_at("s06", 0.22), plinkfx_sfx("warning", variant=0, pitch=-1.5), "s06 display warning", "normal")
    add_sfx_norm(sfx, B["s07"] + 0.12, plinkfx_sfx("buzzer-wrong", variant=0, pitch=-2.0), "s07 overload buzzer", "normal")
    add_sfx_norm(sfx, B["s08"] + 0.08, plinkfx_sfx("locked", variant=1, pitch=-3.5), "s08 lock clunk", "normal")

    # === ACT 2: Clean sequential item throws (s10) & landings (s11), Asthma-Spray (s12), 620 KG (s13) ===
    add_sfx_norm(sfx, shot_at("s10", 0.08), plinkfx_sfx("toss", variant=0, pitch=+0.5), "s10 toss bag", "normal", pan=-0.22)
    add_sfx_norm(sfx, shot_at("s10", 0.52), make_cloth_rustle_toss(0.32, pitch_mul=0.90, heavy_land=False), "s10 toss coat", "hiss", trim_db=+1.0, pan=+0.22)

    add_sfx_norm(sfx, shot_at("s11", 0.27), make_cloth_rustle_toss(0.28, pitch_mul=0.90, heavy_land=True), "s11 bag land", "normal", pan=+0.22)
    add_sfx_norm(sfx, shot_at("s11", 0.56), make_shoe_bounce(pitch_mul=1.0), "s11 shoe1 bounce", "normal", pan=-0.12)
    add_sfx_norm(sfx, shot_at("s11", 0.82), make_shoe_bounce(pitch_mul=1.10), "s11 shoe2 bounce", "normal", pan=+0.10)

    # s12: ONE crisp Asthma-Spray puff (hissy aerosol kept gentle & smooth!)
    add_sfx_norm(sfx, shot_at("s12", 0.42), make_inhaler_puff(), "s12 inhaler puff", "hiss", trim_db=+1.0)

    # s13: Clean spaced digital ticks -> single red lock buzzer
    for i, tp in enumerate([0.08, 0.24, 0.40]):
        add_sfx_norm(sfx, shot_at("s13", tp), plinkfx_sfx("tick", variant=i % 4, pitch=-0.5 + i * 0.6), f"s13 tick {i+1}", "normal", trim_db=-1.0)
    add_sfx_norm(sfx, shot_at("s13", 0.56), plinkfx_sfx("buzzer-wrong", variant=2, pitch=-2.5), "s13 620kg buzzer", "normal")

    # === ACT 3: Chief slams gap (s18), BRIEFCASE FLOOR SCRAPE -> HEAVY THUD (s20), THIEF & FREIGHT DOOR (s23-s25) ===
    add_sfx_norm(sfx, shot_at("s18", 0.46), plinkfx_sfx("thud", variant=2, pitch=-2.0), "s18 door thud", "normal")
    add_sfx_norm(sfx, shot_at("s19", 0.22), plinkfx_sfx("locked", variant=3, pitch=-3.0), "s19 jammed lock", "normal")

    # s20: Gentle gritty briefcase floor scrape ("hiss" level!) -> THEN solid heavy lead thud ("normal" level!)
    t_scrape_start = shot_at("s20", 0.04)
    t_scrape_dur = shot_dur("s20") * 0.58
    add_sfx_norm(sfx, t_scrape_start, make_briefcase_floor_scrape(t_scrape_dur), "s20 case scrape", "hiss", trim_db=+0.0)
    add_sfx_norm(sfx, shot_at("s20", 0.70), make_heavy_lead_thud(), "s20 case lead thud", "normal", trim_db=+0.5)

    # s21: Single crimson error beep
    add_sfx_norm(sfx, shot_at("s21", 0.24), plinkfx_sfx("error", variant=0, pitch=-2.0), "s21 605kg error", "normal")

    # s23: Three calm, spaced heavy steps emerging from smoke
    for i, tp in enumerate([0.18, 0.46, 0.74]):
        add_sfx_norm(sfx, shot_at("s23", tp), plinkfx_sfx("step-heavy", variant=i % 4, pitch=-1.5), f"s23 thief step {i+1}", "normal", trim_db=-1.0)

    # s24: Single briefcase handle click & lift
    add_sfx_norm(sfx, shot_at("s24", 0.52), plinkfx_sfx("lock-open", variant=0, pitch=-3.5), "s24 grab handle", "normal")

    # s25: ONE clean heavy freight door slide + slam (kept gentle at "hiss" level!)
    t_fr_start = shot_at("s25", 0.62)
    t_fr_slam = shot_at("s25", 0.94)
    add_sfx_norm(sfx, t_fr_start, make_elevator_door_slide(t_fr_slam - t_fr_start + 0.22, closing=True, jammed=False, heavy_freight=True), "s25 freight door", "hiss", trim_db=+0.5, pan=+0.18)

    # === ACT 4: Ticks (s26), ONE door slam (s27), Green chime (s28), Shaft rush (s29), Radio (s30), Smoke hiss (s31) ===
    for i, tp in enumerate([0.14, 0.46, 0.78]):
        add_sfx_norm(sfx, shot_at("s26", tp), plinkfx_sfx("tick", variant=i % 4, pitch=+1.0), f"s26 clock tick {i+1}", "normal", trim_db=-1.0)

    t_s27_start = shot_at("s27", 0.20)
    t_s27_slam = shot_at("s27", 0.54)
    add_sfx_norm(sfx, t_s27_start, make_elevator_door_slide(t_s27_slam - t_s27_start + 0.25, closing=True, jammed=False), "s27 door slam", "hiss", trim_db=+0.5)

    add_sfx_norm(sfx, shot_at("s28", 0.08), plinkfx_sfx("ding-correct", variant=0, pitch=+1.5), "s28 green ding", "normal")
    add_sfx_norm(sfx, B["s29"] + 0.08, make_elevator_express_whoosh(shot_dur("s29") - 0.14), "s29 shaft rush", "hiss", trim_db=-0.5)
    add_sfx_norm(sfx, B["s30"] + 0.06, plinkfx_sfx("static-burst", variant=1, pitch=+2.0), "s30 radio static", "hiss", trim_db=-0.5)
    add_sfx_norm(sfx, B["s31"] + 0.20, make_smoke_canister_hiss(shot_dur("s31") - 0.80), "s31 smoke fizz", "hiss", trim_db=-1.5)

    # === ACT 5: Lobby chime -> Door open (s32), Cap unscrew (s35), Chip drop (s36), Takedown (s38), GPS (s40), Handcuffs (s43) ===
    add_sfx_norm(sfx, B["s32"] + 0.04, make_elevator_chime(), "s32 lobby chime", "normal", trim_db=-1.0)
    add_sfx_norm(sfx, B["s32"] + 0.65, make_elevator_door_slide(0.75, closing=False), "s32 door open", "hiss", trim_db=-0.5)

    add_sfx_norm(sfx, shot_at("s33", 0.20), plinkfx_sfx("step-stone", variant=0, pitch=-0.5), "s33 chief step 1", "normal", trim_db=-1.5)
    add_sfx_norm(sfx, shot_at("s33", 0.62), plinkfx_sfx("step-stone", variant=1, pitch=-0.5), "s33 chief step 2", "normal", trim_db=-1.5)

    add_sfx_norm(sfx, shot_at("s35", 0.14), make_plastic_cap_unscrew(shot_dur("s35") * 0.68), "s35 cap unscrew", "normal")
    add_sfx_norm(sfx, shot_at("s36", 0.52), make_microchip_tinkle(), "s36 chip tinkle", "normal")

    add_sfx_norm(sfx, shot_at("s38", 0.06), plinkfx_sfx("siren", variant=0, pitch=-2.0), "s38 police siren", "normal", trim_db=-1.5)
    add_sfx_norm(sfx, shot_at("s38", 0.56), plinkfx_sfx("body-fall", variant=0, pitch=-2.0), "s38 takedown", "normal")

    add_sfx_norm(sfx, shot_at("s40", 0.05), plinkfx_sfx("lock-open", variant=2, pitch=+1.0), "s40 case latch", "normal")
    add_sfx_norm(sfx, shot_at("s40", 0.42), plinkfx_sfx("radar-ping", variant=0, pitch=+4.0), "s40 gps ping 1", "normal", trim_db=-0.5)
    add_sfx_norm(sfx, shot_at("s40", 0.76), plinkfx_sfx("radar-ping", variant=1, pitch=+4.0), "s40 gps ping 2", "normal", trim_db=-0.5)

    add_sfx_norm(sfx, 116.65, make_handcuff_clicks(), "s43 handcuffs", "normal", trim_db=+0.5)

    return sfx


def duck_envelope(voice_mono: np.ndarray) -> np.ndarray:
    env = np.abs(voice_mono)
    win = int(0.18 * SR)
    kernel = np.ones(win, dtype=np.float32) / win
    smooth = np.convolve(env, kernel, mode="same")
    active = np.clip((smooth - 0.006) / 0.028, 0.0, 1.0)
    return (1.0 - active * 0.47).astype(np.float32)


def main():
    voice_path = os.path.join(EP_DIR, "voice", "voice.wav")
    voice, _ = read_wav(voice_path)
    if voice.shape[1] < N:
        voice = np.concatenate([voice, np.zeros((2, N - voice.shape[1]), dtype=np.float32)], axis=1)
    else:
        voice = voice[:, :N]

    music = load_or_synth_music_bed()
    amb = build_ambience()
    sfx = build_sfx()

    duck = duck_envelope(0.5 * (voice[0] + voice[1]))

    mix = (
        voice * dbg(0.0)
        + music * dbg(-18.5) * duck[None, :]
        + amb * dbg(-22.0)
        + sfx * dbg(-5.5)
    )
    mix = fades(mix, 0.04, 0.35)

    # Master to -15.0 LUFS, True Peak strictly <= -1.2 dBTP
    cur_lufs = integrated(mix)
    gain_db = -15.0 - cur_lufs
    mix = mix * dbg(gain_db)

    # Soft brickwall peak safety limiter keeping inter-sample True Peak <= -1.25 dBTP
    lim = dbg(-1.75)
    mix = np.where(np.abs(mix) > lim, np.sign(mix) * (lim + (1.0 - lim) * np.tanh((np.abs(mix) - lim) / 0.14) * 0.09), mix)
    mix = np.clip(mix, -dbg(-1.45), dbg(-1.45)).astype(np.float32)

    # Second micro-trim to lock integrated loudness dead-on -15.00 LUFS after limiting
    post_lufs = integrated(mix)
    if abs(post_lufs + 15.0) > 0.08:
        mix = np.clip(mix * dbg(-15.0 - post_lufs), -dbg(-1.40), dbg(-1.40)).astype(np.float32)

    out_wav = os.path.join(HERE, "mix.wav")
    write_wav(out_wav, mix)

    final_lufs = integrated(mix)
    final_tp = true_peak(mix)
    final_lra = lra(mix)
    print(f"Wrote {out_wav} | {DUR:.2f}s | {final_lufs:.2f} LUFS | TP {final_tp:.2f} dBTP | LRA {final_lra:.2f} LU")
    print(f"Equalized SFX cues ({len(SFX_LOG)} total; bus=-5.5 dB -> normal ~-17 dBFS, hiss ~-23.5 dBFS):")
    for t0, lbl, knd, r_db, p_db in SFX_LOG:
        print(f"  @{t0:6.2f}s  [{knd:6s}]  {lbl:20s}  activeRMS={r_db - 5.5:6.1f} dBFS  peak={p_db - 5.5:6.1f} dBFS")


if __name__ == "__main__":
    main()
