#!/usr/bin/env python3
"""
Masters the 100% Content-ID-free episode audio mix for ep23-wagen-13
("Steig NIE in den leeren ICE-Wagen 13!"):
  - Studio-processed Russian preview voiceover (`voice/voice.wav`) — seamless 1-step
    swap later when German ElevenLabs VO (`tighten_voice_de.py`) replaces `voice.wav`.
  - Original procedural ICE night-train rail ambience (low tunnel rumble + rhythmic
    wheel-joint clatter that slams dead silent during the `s19` blackout!).
  - Original 5-act dark thriller score (icy pulse in Act 1, strobe dread bass in Act 2,
    hollow tension + blackout heartbeat in Act 3, lock-rattle surge in Act 4, brief warm
    false-relief swell at `s31–s32` crushed by dissonant sting + sparks countdown in Act 5).
  - Frame-locked `plinkfx` CC0 SFX on every story beat, including the exact repeating
    signature knock (`Klopf. Klopf. Rumms.`) at BOTH `s12` (Herr Brandt) and `s35` (Weber)!
  - Mastered strictly to -15.0 LUFS, True Peak <= -1.2 dBTP, 48 kHz stereo.
"""
import json
import os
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
RNG = np.random.default_rng(23013)
SHOT_KEYS = [f"s{i:02d}" for i in range(1, 41)]
SFX_LOG = []


def shot_dur(key: str) -> float:
    idx = SHOT_KEYS.index(key)
    t0 = float(B[key])
    t1 = float(B[SHOT_KEYS[idx + 1]]) if idx + 1 < len(SHOT_KEYS) else DUR
    return max(0.05, t1 - t0)


def shot_at(key: str, p: float) -> float:
    return float(B[key]) + p * shot_dur(key)


def active_rms(clip: np.ndarray) -> float:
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
    if n > 0:
        buf[:, i0 : i0 + n] += c[:, :n].astype(np.float32) * dbg(gain_db)


def add_sfx(buf: np.ndarray, t0: float, clip: np.ndarray, label: str, trim_db: float = 0.0, pan: float = 0.0):
    rms = active_rms(clip)
    target = 0.145 * dbg(trim_db)
    norm_clip = np.clip(clip * (target / max(rms, 1e-6)), -0.95, 0.95)
    add(buf, t0, norm_clip, gain_db=0.0, pan=pan)
    SFX_LOG.append((round(t0, 2), label))


def build_ambience() -> np.ndarray:
    """Procedural ICE night-train tunnel roar + rhythmic wheel-joint clatter (cuts dead in s19 blackout)."""
    t = np.arange(N, dtype=np.float32) / SR
    noise_l = colored(N, RNG, -1.6)
    noise_r = colored(N, RNG, -1.6)
    sos_low = signal.butter(4, [42.0, 210.0], btype="bandpass", fs=SR, output="sos")
    sos_air = signal.butter(2, [420.0, 1400.0], btype="bandpass", fs=SR, output="sos")
    bed_l = signal.sosfilt(sos_low, noise_l) * 0.72 + signal.sosfilt(sos_air, noise_l) * 0.16
    bed_r = signal.sosfilt(sos_low, noise_r) * 0.72 + signal.sosfilt(sos_air, noise_r) * 0.16

    # Subtle rhythmic tunnel-rib Doppler pulse (~2.4 Hz)
    rib = 0.85 + 0.15 * np.sin(2.0 * np.pi * 2.4 * t)
    amb = np.vstack([bed_l * rib, bed_r * rib]).astype(np.float32)

    # Classic ICE wheel-joint clatter (double-tap every ~1.25s)
    thump_n = int(0.055 * SR)
    thump_t = np.arange(thump_n, dtype=np.float32) / SR
    clack = (np.sin(2.0 * np.pi * 78.0 * thump_t) * np.exp(-thump_t * 58.0)).astype(np.float32)
    kt = 0.45
    while kt < DUR - 0.3:
        if not (B["s19"] - 0.04 <= kt <= B["s20"] + 0.04):
            add(amb, kt, clack, gain_db=-10.0, pan=-0.15)
            add(amb, kt + 0.11, clack * 0.82, gain_db=-11.5, pan=0.15)
        kt += 1.24 + (0.04 * np.sin(kt))

    # Drop ambience brutally during s19 pitch-black smash cut!
    b0 = ns(B["s19"])
    b1 = ns(B["s20"])
    if b1 > b0:
        amb[:, b0:b1] *= 0.08
    return amb


def synth_music_bed() -> np.ndarray:
    """Original 5-act procedural dark electronic thriller score (zero copyrighted stems)."""
    t = np.arange(N, dtype=np.float32) / SR
    left = np.zeros(N, dtype=np.float32)
    right = np.zeros(N, dtype=np.float32)

    # Continuous dark D-minor/phrygian sub drone with subtle detune
    f_d1 = 36.71  # D1
    f_eb1 = 38.89  # Eb1 (phrygian dread)
    f_a1 = 55.00
    f_d2 = 73.42

    # Smooth act intensity envelope
    env = np.zeros(N, dtype=np.float32)
    env += 0.34 * np.clip((t - 0.0) / 1.0, 0, 1) * (t < B["s11"])
    env += 0.48 * ((t >= B["s11"]) & (t < B["s17"]))
    env += 0.40 * ((t >= B["s17"]) & (t < B["s19"]))
    env += 0.05 * ((t >= B["s19"]) & (t < B["s20"]))  # Hollow silence during blackout!
    env += 0.50 * ((t >= B["s20"]) & (t < B["s24"]))
    env += 0.62 * ((t >= B["s24"]) & (t < B["s31"]))
    env += 0.16 * ((t >= B["s31"]) & (t < B["s33"]))  # Brief false-relief dip!
    env += 0.72 * ((t >= B["s33"]) & (t < B["s36"]))
    env += 0.85 * (t >= B["s36"])  # Peak climax dread!

    k = np.ones(int(0.18 * SR), dtype=np.float32) / int(0.18 * SR)
    env = np.convolve(env, k, mode="same").astype(np.float32)

    # Harmonic base drone
    freq_mod = np.where((t >= B["s35"]), f_eb1, f_d1)
    drone_l = (
        0.55 * np.sin(2.0 * np.pi * freq_mod * t)
        + 0.25 * np.sin(2.0 * np.pi * (f_a1 + 0.35) * t)
        + 0.18 * np.sin(2.0 * np.pi * (f_d2 - 0.40) * t)
    )
    drone_r = (
        0.55 * np.sin(2.0 * np.pi * (freq_mod + 0.25) * t)
        + 0.25 * np.sin(2.0 * np.pi * (f_a1 - 0.35) * t)
        + 0.18 * np.sin(2.0 * np.pi * (f_d2 + 0.45) * t)
    )
    left += drone_l * env * 0.42
    right += drone_r * env * 0.42

    # Subtle false-relief warm major-ish chord during s31..s33 (green card unlock!)
    r0, r1 = ns(B["s31"]), ns(B["s33"] + 0.3)
    if r1 > r0:
        rt = np.arange(r1 - r0, dtype=np.float32) / SR
        renv = np.sin(np.pi * np.clip(rt / max(0.1, (r1 - r0) / SR), 0, 1))
        chord = (
            np.sin(2.0 * np.pi * 146.83 * rt)
            + 0.7 * np.sin(2.0 * np.pi * 220.00 * rt)
            + 0.55 * np.sin(2.0 * np.pi * 293.66 * rt)
            + 0.45 * np.sin(2.0 * np.pi * 369.99 * rt)  # F# major glint
        ) * 0.11 * renv
        left[r0:r1] += chord
        right[r0:r1] += chord * 0.96

    # Rhythmic tense synth pulse (accelerates slightly in Acts 2, 4 & 5)
    pulse_t = 0.20
    beat_idx = 0
    while pulse_t < DUR - 0.4:
        if B["s19"] <= pulse_t <= B["s20"] or B["s31"] <= pulse_t <= B["s32"] + 0.7:
            pulse_t += 0.50
            continue
        is_fast = pulse_t >= B["s35"] or (B["s24"] <= pulse_t < B["s30"])
        step = 0.25 if is_fast else 0.50
        p_len = int(0.16 * SR)
        pt = np.arange(p_len, dtype=np.float32) / SR
        pf = 110.0 if (beat_idx % 4 != 3) else (103.8 if pulse_t >= B["s35"] else 116.5)
        sig = (np.sin(2.0 * np.pi * pf * pt) + 0.35 * np.sin(2.0 * np.pi * pf * 2.0 * pt)) * np.exp(-pt * 19.0)
        amp = 0.14 if is_fast else 0.09
        pan = -0.25 if beat_idx % 2 == 0 else 0.25
        add_buf = np.vstack([left, right])
        i0 = ns(pulse_t)
        n = min(p_len, N - i0)
        if n > 0:
            left[i0 : i0 + n] += sig[:n] * amp * (1.0 - pan * 0.5)
            right[i0 : i0 + n] += sig[:n] * amp * (1.0 + pan * 0.5)
        beat_idx += 1
        pulse_t += step

    sos_lp = signal.butter(3, 1850.0, btype="lowpass", fs=SR, output="sos")
    return np.vstack([signal.sosfilt(sos_lp, left), signal.sosfilt(sos_lp, right)]).astype(np.float32)


def build_sfx() -> np.ndarray:
    sfx = np.zeros((2, N), dtype=np.float32)

    # === ACT 1 ===
    # s01: Sliding glass door slams shut + locked rattle!
    add_sfx(sfx, shot_at("s01", 0.05), plinkfx_sfx("door-heavy", variant=0, pitch=+1.0), "s01 door slam", trim_db=+1.5)
    add_sfx(sfx, shot_at("s01", 0.45), plinkfx_sfx("locked", variant=0), "s01 red lock engage", trim_db=-0.5)
    # s02: Overhead LED clock 02:14 ping
    add_sfx(sfx, shot_at("s02", 0.12), plinkfx_sfx("radar-ping", variant=0, pitch=+2.0), "s02 clock 02:14", trim_db=-2.0)
    # s04: Phone buzz / Nachtzug-Chat notification!
    add_sfx(sfx, shot_at("s04", 0.08), plinkfx_sfx("message", variant=0, pitch=+1.5), "s04 chat notify", trim_db=+0.5)
    add_sfx(sfx, shot_at("s04", 0.28), plinkfx_sfx("pop", variant=0), "s04 chat card pop", trim_db=-2.5)
    # s05: Rule 1 card
    add_sfx(sfx, shot_at("s05", 0.05), plinkfx_sfx("warning", variant=0, pitch=-1.0), "s05 rule 1 alert", trim_db=-1.5)
    # s07: Tablet CCTV feed chime
    add_sfx(sfx, shot_at("s07", 0.10), plinkfx_sfx("click-soft", variant=1, pitch=+2.0), "s07 tablet click", trim_db=-3.0)
    # s09: Crimson flicker electrical static burst!
    add_sfx(sfx, shot_at("s09", 0.06), plinkfx_sfx("static-burst", variant=0, pitch=-1.0), "s09 crimson flicker", trim_db=-0.5)
    # s10: Eerie echo whisper ripple outside glass
    add_sfx(sfx, shot_at("s10", 0.12), plinkfx_sfx("whisper", variant=0, pitch=-1.5), "s10 eerie echo", trim_db=-1.0)
    add_sfx(sfx, shot_at("s10", 0.45), plinkfx_sfx("horror-sting", variant=0, pitch=-3.0), "s10 voice clone sting", trim_db=-2.0)

    # === ACT 2 ===
    # s11: Rule 2 card
    add_sfx(sfx, shot_at("s11", 0.05), plinkfx_sfx("warning", variant=1, pitch=-1.0), "s11 rule 2 alert", trim_db=-1.5)
    # s12: SIGNATURE KNOCK — Klopf. Klopf. Rumms.! (Brandt)
    add_sfx(sfx, shot_at("s12", 0.08), plinkfx_sfx("static-burst", variant=1, pitch=+1.0), "s12 strobe flash", trim_db=-2.5)
    add_sfx(sfx, shot_at("s12", 0.28), plinkfx_sfx("hit-light", variant=0, pitch=-2.0), "s12 knock 1", trim_db=+1.0, pan=-0.1)
    add_sfx(sfx, shot_at("s12", 0.50), plinkfx_sfx("hit-light", variant=1, pitch=-2.0), "s12 knock 2", trim_db=+1.0, pan=-0.1)
    add_sfx(sfx, shot_at("s12", 0.72), plinkfx_sfx("hit-heavy", variant=0, pitch=-2.0), "s12 RUMMS!", trim_db=+2.5)
    # s14: Brandt phone screen 02:14 glint
    add_sfx(sfx, shot_at("s14", 0.15), plinkfx_sfx("radar-ping", variant=1, pitch=+1.0), "s14 phone 02:14", trim_db=-2.0)
    # s16: Zuguhr snaps 02:14 -> 02:15!
    add_sfx(sfx, shot_at("s16", 0.35), plinkfx_sfx("click-hard", variant=0, pitch=+2.0), "s16 clock flip 02:15", trim_db=+0.5)
    add_sfx(sfx, shot_at("s16", 0.42), plinkfx_sfx("tick", variant=0, pitch=-1.0), "s16 tick", trim_db=-1.5)

    # === ACT 3 ===
    # s17: Rule 3 card
    add_sfx(sfx, shot_at("s17", 0.05), plinkfx_sfx("warning", variant=2, pitch=-1.5), "s17 rule 3 alert", trim_db=-1.5)
    # s18: 3 glowing passenger count pings
    add_sfx(sfx, shot_at("s18", 0.18), plinkfx_sfx("beep", variant=0, pitch=+2.0), "s18 count 1", trim_db=-3.0, pan=-0.2)
    add_sfx(sfx, shot_at("s18", 0.45), plinkfx_sfx("beep", variant=1, pitch=+4.0), "s18 count 2", trim_db=-3.0, pan=0.2)
    add_sfx(sfx, shot_at("s18", 0.72), plinkfx_sfx("beep", variant=2, pitch=+6.0), "s18 count 3", trim_db=-3.0)
    # s19: 1.6s PITCH BLACKOUT SMASH CUT!
    add_sfx(sfx, shot_at("s19", 0.02), plinkfx_sfx("hit-heavy", variant=1, pitch=-4.0), "s19 blackout snap", trim_db=+2.0)
    add_sfx(sfx, shot_at("s19", 0.38), plinkfx_sfx("heartbeat", variant=0, pitch=-1.0), "s19 dark heartbeat", trim_db=-0.5)
    # s20: Light snaps back -> 02:16!
    add_sfx(sfx, shot_at("s20", 0.04), plinkfx_sfx("click-hard", variant=1, pitch=+1.5), "s20 light on 02:16", trim_db=+1.0)
    # s22: Felix's empty seat backpack horror sting!
    add_sfx(sfx, shot_at("s22", 0.10), plinkfx_sfx("horror-sting", variant=1, pitch=-2.0), "s22 felix vanished!", trim_db=+0.5)
    # s23: Tense heartbeat under Clara
    add_sfx(sfx, shot_at("s23", 0.25), plinkfx_sfx("heartbeat", variant=1, pitch=0.0), "s23 clara dread beat", trim_db=-1.5)

    # === ACT 4 ===
    # s24: Rule 4 card
    add_sfx(sfx, shot_at("s24", 0.05), plinkfx_sfx("warning", variant=3, pitch=-1.5), "s24 rule 4 alert", trim_db=-1.5)
    # s26: Door handle rattling wildly!
    for k, frac in enumerate([0.10, 0.32, 0.54, 0.76]):
        add_sfx(sfx, shot_at("s26", frac), plinkfx_sfx("locked", variant=k % 4, pitch=-1.0 + k * 0.4), f"s26 rattle {k}", trim_db=-1.0)
    # s27: Amber lock warning buzz
    add_sfx(sfx, shot_at("s27", 0.10), plinkfx_sfx("error", variant=0, pitch=+1.0), "s27 yellow warning", trim_db=-1.0)
    # s28: Clara throws red bolt UP!
    add_sfx(sfx, shot_at("s28", 0.55), plinkfx_sfx("lever", variant=0, pitch=+1.0), "s28 bolt slammed up", trim_db=+1.5)
    # s29: KLICK! Solid red lock
    add_sfx(sfx, shot_at("s29", 0.18), plinkfx_sfx("click-hard", variant=2, pitch=-1.5), "s29 klick red lock", trim_db=+1.5)

    # === ACT 5 ===
    # s30: Rule 5 card
    add_sfx(sfx, shot_at("s30", 0.05), plinkfx_sfx("warning", variant=0, pitch=+1.0), "s30 rule 5 alert", trim_db=-1.0)
    # s31: PIEP! Green Dienstkarte unlocks lock!
    add_sfx(sfx, shot_at("s31", 0.18), plinkfx_sfx("ding-correct", variant=0, pitch=+1.0), "s31 green card PIEP", trim_db=+0.5)
    add_sfx(sfx, shot_at("s31", 0.52), plinkfx_sfx("lock-open", variant=0), "s31 lock clicks open", trim_db=+1.0)
    # s32: Glass door glides open
    add_sfx(sfx, shot_at("s32", 0.06), plinkfx_sfx("door-open", variant=0, pitch=+2.0), "s32 door slides open", trim_db=-1.0)
    # s34: Undercarriage sparks static burst!
    add_sfx(sfx, shot_at("s34", 0.08), plinkfx_sfx("static-burst", variant=2, pitch=+3.0), "s34 sparks burst", trim_db=+0.5)
    add_sfx(sfx, shot_at("s34", 0.42), plinkfx_sfx("static-burst", variant=3, pitch=+4.0), "s34 sparks 2", trim_db=-1.0)
    # s35: EXACT IDENTICAL SIGNATURE KNOCK — Klopf. Klopf. Rumms.! (Weber!)
    add_sfx(sfx, shot_at("s35", 0.18), plinkfx_sfx("hit-light", variant=0, pitch=-2.0), "s35 weber knock 1", trim_db=+1.2, pan=+0.1)
    add_sfx(sfx, shot_at("s35", 0.42), plinkfx_sfx("hit-light", variant=1, pitch=-2.0), "s35 weber knock 2", trim_db=+1.2, pan=+0.1)
    add_sfx(sfx, shot_at("s35", 0.66), plinkfx_sfx("hit-heavy", variant=0, pitch=-2.0), "s35 weber RUMMS!", trim_db=+2.5)
    # s36: Tablet macro 02:14 JUMPSCARE REVEAL!
    add_sfx(sfx, shot_at("s36", 0.08), plinkfx_sfx("horror-sting", variant=2, pitch=-1.0), "s36 tablet 02:14 REVEAL!", trim_db=+2.0)
    # s37: Zuguhr 02:19 + countdown!
    add_sfx(sfx, shot_at("s37", 0.10), plinkfx_sfx("countdown", variant=0, pitch=+1.5), "s37 02:19 countdown!", trim_db=+1.0)
    add_sfx(sfx, shot_at("s37", 0.62), plinkfx_sfx("tick", variant=2, pitch=+2.0), "s37 tick", trim_db=-1.0)
    # s38–s40: Climax heartbeat & final choice slam!
    add_sfx(sfx, shot_at("s38", 0.15), plinkfx_sfx("heartbeat", variant=2, pitch=+1.0), "s38 heartbeat 1", trim_db=-0.5)
    add_sfx(sfx, shot_at("s38", 0.62), plinkfx_sfx("heartbeat", variant=3, pitch=+1.0), "s38 heartbeat 2", trim_db=-0.5)
    add_sfx(sfx, shot_at("s39", 0.06), plinkfx_sfx("dread-drone", variant=0, pitch=-2.0), "s39 split dread", trim_db=-2.0)
    add_sfx(sfx, shot_at("s40", 0.10), plinkfx_sfx("heartbeat", variant=0, pitch=+1.5), "s40 final beat", trim_db=-0.5)
    add_sfx(sfx, shot_at("s40", 0.58), plinkfx_sfx("hit-heavy", variant=2, pitch=-3.5), "s40 choice slam", trim_db=-0.5)

    return sfx


def duck_envelope(voice_mono: np.ndarray) -> np.ndarray:
    env = np.abs(voice_mono)
    win = int(0.18 * SR)
    kernel = np.ones(win, dtype=np.float32) / win
    smooth = np.convolve(env, kernel, mode="same")
    active = np.clip((smooth - 0.006) / 0.028, 0.0, 1.0)
    return (1.0 - active * 0.45).astype(np.float32)


def main():
    voice_path = os.path.join(EP_DIR, "voice", "voice.wav")
    voice, _ = read_wav(voice_path)
    if voice.shape[1] < N:
        voice = np.concatenate([voice, np.zeros((2, N - voice.shape[1]), dtype=np.float32)], axis=1)
    else:
        voice = voice[:, :N]

    music = synth_music_bed()
    amb = build_ambience()
    sfx = build_sfx()

    duck = duck_envelope(0.5 * (voice[0] + voice[1]))

    mix = (
        voice * dbg(0.0)
        + music * dbg(-16.5) * duck[None, :]
        + amb * dbg(-22.0)
        + sfx * dbg(-6.0)
    )
    mix = fades(mix, 0.04, 0.35)

    # Master to -15.0 LUFS, True Peak strictly <= -1.2 dBTP
    cur_lufs = integrated(mix)
    mix = mix * dbg(-15.0 - cur_lufs)

    lim = dbg(-1.75)
    mix = np.where(
        np.abs(mix) > lim,
        np.sign(mix) * (lim + (1.0 - lim) * np.tanh((np.abs(mix) - lim) / 0.14) * 0.09),
        mix,
    )
    mix = np.clip(mix, -dbg(-1.45), dbg(-1.45)).astype(np.float32)

    post_lufs = integrated(mix)
    if abs(post_lufs + 15.0) > 0.08:
        mix = np.clip(mix * dbg(-15.0 - post_lufs), -dbg(-1.40), dbg(-1.40)).astype(np.float32)

    out_wav = os.path.join(HERE, "mix.wav")
    write_wav(out_wav, mix)

    final_lufs = integrated(mix)
    final_tp = true_peak(mix)
    final_lra = lra(mix)
    print(f"Wrote {out_wav} | {DUR:.2f}s | {final_lufs:.2f} LUFS | TP {final_tp:.2f} dBTP | LRA {final_lra:.2f} LU | SFX cues: {len(SFX_LOG)}")


if __name__ == "__main__":
    main()
