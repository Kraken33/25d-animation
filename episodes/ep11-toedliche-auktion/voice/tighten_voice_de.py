#!/usr/bin/env python3
"""
Processes the German ElevenLabs voiceover (`source_de.mp3`) for ep11-toedliche-auktion:
- Applies mandatory channel studio vocal signature (exact ep04/ep05/ep09 chain):
    * Pitch/timbre shift -0.8 semitones (PITCH_FACTOR = 0.955, atempo = 1/0.955 so duration stays 1:1)
    * Broadcast EQ (+2.2dB @ 155Hz, -1.8dB @ 420Hz, +2.0dB @ 3.2kHz, HP 85Hz, LP 14.5kHz)
    * Dry-booth early reflections (aecho=0.92:0.90:16|29:0.05|0.025)
    * Gentle optical vocal compression + soft analog tape warmth (tanh(1.15))
- Tightens inter-phrase pauses into crisp ~114s Shorts/TikTok cadence (0.04s zero-dead-air hook)
- Preserves the exact 0.46s pre-VERKAUFT tension drop over subtle heartbeat bed + 0.65s loop tail
- Emits millisecond-accurate German subtitle word timings (`words.json`) and all
  `B11` narrative beat anchors (`timeline.json`).
"""
import json
import os
import re
import subprocess
import sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
EP_DIR = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(EP_DIR))
sys.path.insert(0, os.path.join(ROOT, "scripts", "audio"))
from dsp import SR, write_wav

SRC_MP3 = os.path.join(HERE, "source_de.mp3")
HOOK_MP3 = os.path.join(HERE, "hook_de.mp3")

# Mandatory channel studio vocal signature (exact ep04/ep05/ep09 chain!)
# Crisp Shorts cadence keeps exact -0.8st pitch while landing "und verliert ALLES!" by ~6.0s!
PITCH_FACTOR = 0.955
SPEED_MULT = 1.07
HOOK_SPEED_MULT = 1.12


def make_vocal_chain(speed_mult: float) -> str:
    tempo_restore = (1.0 / PITCH_FACTOR) * speed_mult
    return (
        f"aresample={SR},"
        f"asetrate={int(round(SR * PITCH_FACTOR))},"
        f"aresample={SR},"
        f"atempo={tempo_restore:.6f},"
        "highpass=f=85,"
        "equalizer=f=155:width_type=q:width=1.1:g=2.2,"
        "equalizer=f=420:width_type=q:width=1.4:g=-1.8,"
        "equalizer=f=3200:width_type=q:width=1.2:g=2.0,"
        "lowpass=f=14500,"
        "aecho=0.92:0.90:16|29:0.05|0.025,"
        "acompressor=threshold=-18dB:ratio=2.6:attack=12:release=110:makeup=2.2"
    )


# Exact measured speech spans from hook_de.mp3 (12.591s) — Formula 1 Ep05-grade paradox hook!
# (orig_s, orig_e, clean_de_subtitle_text, pause_after_s, beat_tag_or_None)
HOOK_SEGMENTS = [
    ( 0.040,  1.960, "Vor dir liegt eine MILLIARDE Dollar –", 0.05, "hook_1b"),
    ( 2.180,  4.060, "und du kannst sie für 1 DOLLAR holen,", 0.06, "hook_1d"),
    ( 4.320,  5.540, "verlierst aber fast sicher", 0.03, "hook_paradox"),
    ( 5.680,  6.140, "ALLES.", 0.12, None),
    ( 6.550,  9.080, "50 der gierigsten Milliardäre eingesperrt.", 0.10, "hook_crowd"),
    ( 9.420, 10.360, "Die einzige Regel:", 0.07, "rule_second_trap"),
    (10.720, 12.400, "Auch der ZWEITE zahlt sein Gebot.", 0.14, "rule_second_pay"),
]

# Remaining acts from source_de.mp3 (123.794s), starting cleanly at Act 2 ("50 Superreiche lachen"):
ORIG_SEGMENTS = [
    # === ACT 2 — WAR OF EGOS ($1 -> $999M) ===
    ( 16.700,  18.420, "50 Superreiche lachen –", 0.08, "crowd_laugh"),
    ( 18.670,  20.600, "jeder will die anderen mit Geld erschrecken.", 0.10, None),
    ( 20.870,  22.110, "Die Gebote explodieren:", 0.08, "bids_explode"),
    ( 22.350,  23.050, "10 Millionen…", 0.08, None),
    ( 23.250,  23.830, "200…", 0.08, None),
    ( 24.030,  24.770, "500!", 0.12, None),
    ( 25.080,  27.370, "Aus Angst vor Platz 2 steigen ALLE aus.", 0.12, "crowd_bails"),
    ( 27.620,  29.210, "Nur 2 Erzfeinde bleiben:", 0.09, "two_rivals"),
    ( 29.530,  32.050, "Milliardär Markus gegen Ölmagnat Heinrich.", 0.12, "two_rivals_names"),
    ( 32.370,  33.330, "Markus grinst:", 0.08, "bid_800"),
    ( 33.580,  34.640, "„800 Millionen.“", 0.10, None),
    ( 35.020,  35.810, "Heinrich kontert:", 0.07, "bid_900"),
    ( 35.970,  36.740, "„900!“", 0.10, None),
    ( 37.030,  37.870, "Markus zischt:", 0.08, "bid_999"),
    ( 38.110,  39.960, "„999 MILLIONEN!“", 0.12, None),
    ( 40.370,  41.370, "Der Saal erstarrt.", 0.10, "hall_freezes"),
    ( 41.700,  44.260, "Mehr als 1 Milliarde zu bieten wäre WAHNSINN.", 0.16, None),

    # === ACT 3 — TWIST 1: $1,000,000,001 MATH TRAP ===
    ( 44.600,  45.640, "Der Hammer hebt sich:", 0.10, "gavel_count"),
    ( 45.940,  46.290, "3…", 0.18, None),
    ( 46.700,  47.150, "2…", 0.14, None),
    ( 47.510,  48.440, "Da brüllt Heinrich:", 0.07, "bid_1b_plus_1"),
    ( 48.690,  49.600, "„1 MILLIARDE –", 0.07, None),
    ( 49.740,  50.700, "UND 1 DOLLAR!“", 0.14, None),
    ( 51.080,  52.620, "Alle starren ihn geschockt an.", 0.10, "crowd_shock"),
    ( 52.930,  53.940, "Doch schau auf die MATHE!", 0.12, None),
    ( 54.320,  58.810, "Steigt Heinrich bei 900 Millionen aus, verliert er 900 Millionen für NICHTS.", 0.10, "math_h_quit"),
    ( 59.050,  62.770, "Gewinnt er für 1 Milliarde und 1 Dollar, kriegt er die Milliarde zurück –", 0.08, "math_h_win"),
    ( 63.080,  64.410, "und verliert nur 1 DOLLAR!", 0.14, "math_h_punch"),
    ( 64.750,  66.700, "Sofort schnappt die Falle für Markus zu.", 0.10, "math_m_trap"),
    ( 66.980,  69.830, "Aufhören kostet ihn 999 Millionen.", 0.10, "math_m_calc"),
    ( 70.130,  73.480, "Bietet er 1,1 Milliarden, verliert er nur 100 Millionen.", 0.14, "math_m_win"),

    # === ACT 4 — CRIMSON DEATH SPIRAL TO $5.0B SOLD ===
    ( 73.780,  75.180, "Die Todesspirale beginnt!", 0.09, "spiral_start"),
    ( 75.460,  76.730, "Keiner kämpft mehr um Gewinn –", 0.07, None),
    ( 76.900,  78.280, "nur noch um weniger Verlust.", 0.10, None),
    ( 78.490,  79.920, "1,5 Milliarden!", 0.08, "spiral_bids"),
    ( 80.160,  80.550, "3!", 0.08, "spiral_3b"),
    ( 80.800,  81.640, "4,9!", 0.12, "spiral_49b"),
    ( 82.050,  83.130, "Markus brüllt heiser:", 0.07, "bid_5b"),
    ( 83.310,  84.340, "„5 MILLIARDEN!“", 0.12, None),
    ( 84.670,  85.880, "Heinrich greift zum Schild –", 0.07, "limit_hit"),
    ( 86.090,  87.270, "sein Display blinkt rot:", 0.07, None),
    ( 87.490,  88.690, "KREDITLIMIT ERREICHT!", 0.46, "limit_alert"),  # <-- 0.46s pre-VERKAUFT tension drop!
    ( 88.990,  89.700, "VERKAUFT!", 0.22, "sold_slam"),
    ( 90.050,  90.850, "Totenstille.", 0.12, "dead_silence"),
    ( 91.280,  93.490, "Markus zahlt 5 Milliarden für 1 –", 0.08, "markus_loss"),
    ( 93.760,  95.050, "4 MILLIARDEN Verlust.", 0.12, None),
    ( 95.370,  97.500, "Heinrich zahlt 4,9 Milliarden –", 0.08, "heinrich_loss"),
    ( 97.790,  98.540, "für NICHTS.", 0.14, None),

    # === ACT 5 — TWIST 2: SPIELGELD & +$8.9B KNOCKOUT + CTA ===
    ( 98.900, 101.360, "Beide starren auf den 20-jährigen Veranstalter.", 0.12, "stare_host"),
    (101.760, 105.590, "Ruhig öffnet er den Glaskasten, zieht einen Schein heraus und dreht ihn um.", 0.10, "open_case"),
    (105.930, 106.760, "Roter Stempel:", 0.08, "stamp_prop"),
    (107.030, 107.770, "SPIELGELD!", 0.16, "stamp_word"),
    (108.120, 108.600, "Er lächelt:", 0.09, "host_zero"),
    (108.990, 110.650, "„Heute Morgen hatte ich 0 DOLLAR.“", 0.10, None),
    (110.940, 114.880, "„Ihre echte Milliarde ziehe ich einfach von den 5 Milliarden ab, die Sie mir schulden.“", 0.14, "host_deduct"),
    (115.200, 118.140, "8,9 MILLIARDEN Reingewinn in 10 Minuten –", 0.07, "profit_89"),
    (118.290, 119.870, "ohne einen Cent Einsatz!", 0.12, None),
    (120.090, 122.220, "Was würdest DU als ERSTES mit dem Geld machen?", 0.10, "cta_end"),
    (122.440, 123.590, "Schreib es in die Kommentare!", 0.65, None),  # 0.65s seamless loop tail
]

ACCENT_WORDS = {
    "MILLIARDE", "1", "DOLLAR!", "DOLLAR.", "DOLLAR", "BRUTAL.", "VERBOTEN.", "verboten.", "ZWEITE", "Zweiter", "ALLES!", "ALLES.", "NICHTS.", "eingesperrt.",
    "50", "10", "200…", "500!", "ALLE", "2", "„800", "„900!“", "„999", "MILLIONEN!“",
    "WAHNSINN.", "3…", "2…", "„1", "DOLLAR!“", "MATHE!", "900", "100", "1,1",
    "Todesspirale", "1,5", "3!", "4,9!", "„5", "MILLIARDEN!“", "KREDITLIMIT",
    "ERREICHT!", "VERKAUFT!", "5", "4", "MILLIARDEN", "4,9", "20-jährigen",
    "SPIELGELD!", "0", "DOLLAR.“", "8,9", "DU", "ERSTES", "Kommentare!",
}

SPOKEN_WEIGHT = {
    "1": 1.8, "„1": 1.8, "2": 1.8, "2…": 2.2, "3…": 2.2, "3!": 2.0,
    "4": 1.8, "5": 1.8, "„5": 1.8, "0": 1.8, "10": 2.0, "50": 2.6,
    "100": 2.6, "200…": 3.4, "500!": 3.4, "„800": 3.4, "„900!“": 3.4,
    "900": 3.4, "„999": 5.2, "999": 5.2, "1,1": 3.2, "1,5": 3.2,
    "4,9": 3.2, "4,9!": 3.2, "8,9": 3.2, "20-jährigen": 4.2,
}


def weight(word: str) -> float:
    if word in SPOKEN_WEIGHT:
        return SPOKEN_WEIGHT[word]
    clean = re.sub(r"[^a-zA-ZäöüÄÖÜß0-9]", "", word)
    vowels = len(re.findall(r"[aeiouyäöüAEIOUYÄÖÜ]+", clean))
    return max(1.15, vowels * 1.15 + len(clean) * 0.14)


def decode_with_chain(mp3_path: str, speed_mult: float) -> np.ndarray:
    raw = subprocess.check_output(
        [
            "ffmpeg", "-i", mp3_path,
            "-af", make_vocal_chain(speed_mult),
            "-f", "f32le", "-ac", "1", "-ar", str(SR), "-",
            "-loglevel", "error",
        ]
    )
    y = np.frombuffer(raw, dtype=np.float32).copy()
    # Mandatory soft analog tape warmth (exact ep04/ep05/ep09 chain!)
    return np.tanh(y * 1.15) / np.tanh(1.15)


def main():
    src = decode_with_chain(SRC_MP3, SPEED_MULT)
    hook_src = decode_with_chain(HOOK_MP3, HOOK_SPEED_MULT)

    # Match active RMS between hook_de.mp3 and source_de.mp3 for a 100% seamless splice!
    rms_main = float(np.sqrt(np.mean(src[np.abs(src) > 0.02] ** 2)))
    rms_hook = float(np.sqrt(np.mean(hook_src[np.abs(hook_src) > 0.02] ** 2)))
    if rms_hook > 1e-6:
        hook_src = np.clip(hook_src * (rms_main / rms_hook), -0.98, 0.98)

    chunks = []
    words_out = []
    beats = {}

    cur_t = 0.04  # Zero-dead-air 0.00-0.10s hook onset!
    chunks.append(np.zeros(int(round(cur_t * SR)), dtype=np.float32))

    pad_edge = 0.018
    fade_n = int(0.010 * SR)
    ramp = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fade_n))

    def append_segments(audio_buf: np.ndarray, segments, speed_mult: float):
        nonlocal cur_t
        for orig_s, orig_e, text, pause_after, tag in segments:
            s_scaled = orig_s / speed_mult
            e_scaled = orig_e / speed_mult
            i0 = max(0, int(round((s_scaled - pad_edge) * SR)))
            i1 = min(len(audio_buf), int(round((e_scaled + pad_edge) * SR)))
            seg = audio_buf[i0:i1].copy()
            fn = min(fade_n, len(seg) // 4)
            if fn > 1:
                seg[:fn] *= ramp[:fn]
                seg[-fn:] *= ramp[:fn][::-1]

            seg_dur = len(seg) / SR
            if tag is not None:
                beats[tag] = round(cur_t, 3)
                if tag == "rule_second_trap":
                    beats["rules_intro"] = round(cur_t, 3)
                    beats["rule_nodeals"] = round(cur_t, 3)
                if tag == "rule_second_pay":
                    beats["rule_second_nothing"] = round(cur_t + seg_dur * 0.62, 3)
                if tag == "hook_1d":
                    beats["hook_auction"] = round(cur_t, 3)

            tokens = text.split()
            ws = [weight(tok) for tok in tokens]
            tw = sum(ws)
            wt = cur_t
            for tok, wgt in zip(tokens, ws):
                wdur = seg_dur * (wgt / tw)
                words_out.append({
                    "w": tok,
                    "s": round(wt, 3),
                    "e": round(wt + wdur, 3),
                    "accent": tok in ACCENT_WORDS,
                })
                wt += wdur

            chunks.append(seg)
            cur_t += seg_dur

            pause_start = cur_t
            pause_n = int(round(pause_after * SR))
            chunks.append(np.zeros(pause_n, dtype=np.float32))
            cur_t += pause_n / SR

            if tag == "limit_alert":
                beats["tension_drop_start"] = round(pause_start, 3)
                beats["tension_drop_end"] = round(cur_t, 3)

    append_segments(hook_src, HOOK_SEGMENTS, HOOK_SPEED_MULT)
    append_segments(src, ORIG_SEGMENTS, SPEED_MULT)

    full = np.concatenate(chunks)
    pk = float(np.max(np.abs(full)))
    if pk > 1e-6:
        full = full * (0.88 / pk)

    total_dur = len(full) / SR
    beats["total_dur"] = round(total_dur, 3)
    beats["total_frames"] = int(np.ceil(total_dur * 30.0))

    out_wav = os.path.join(HERE, "voice.wav")
    write_wav(out_wav, full[None, :])

    with open(os.path.join(HERE, "words.json"), "w", encoding="utf-8") as f:
        json.dump(words_out, f, ensure_ascii=False, indent=2)
    with open(os.path.join(HERE, "timeline.json"), "w", encoding="utf-8") as f:
        json.dump(beats, f, ensure_ascii=False, indent=2)

    w_3s = sum(1 for w in words_out if w["s"] < 3.0)
    w_10s = sum(1 for w in words_out if w["s"] < 10.0)
    print(
        f"Wrote {out_wav} | dur={total_dur:.2f}s ({beats['total_frames']}f) | "
        f"words={len(words_out)} ({len(words_out)/(total_dur/60):.0f} wpm) | "
        f"0-3s={w_3s}w | 0-10s={w_10s}w"
    )
    for k, v in beats.items():
        if k not in ("total_dur", "total_frames"):
            print(f"  {k:22s}: {v:6.2f}s (@{int(round(v*30)):4d})")


if __name__ == "__main__":
    main()
