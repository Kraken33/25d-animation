#!/usr/bin/env python3
"""
Processes the German ElevenLabs voiceover (`source_de.mp3`) for ep16-der-schatten ("Der Schatten"):
  - Applies mandatory channel studio vocal signature (exact ep04/ep14 chain):
      * Pitch/timbre shift -0.8 semitones (PITCH_FACTOR = 0.955, atempo = 1/0.955 -> 1:1 speed)
      * Broadcast EQ (+2.2dB @ 155Hz, -1.8dB @ 420Hz, +2.0dB @ 3.2kHz, HP 85Hz, LP 14.5kHz)
      * Dry-booth early reflections (aecho=0.92:0.90:16|29:0.05|0.025)
      * Optical compression (threshold=-18dB, ratio=2.6, attack=12, release=110, makeup=2.2)
      * Soft analog tape warmth (np.tanh(y * 1.15) / np.tanh(1.15))
  - Tightens inter-phrase dead air so every spoken punchline & visual beat locks
    directly to the musical hits in `audio/bgm.mp4` (`22.02s`).
  - Emits `voice.wav`, `words.json` ({w, s, e, accent}), and `timeline.json`.
"""
import json
import os
import re
import subprocess
import sys
import tempfile
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
EP_DIR = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(EP_DIR))
sys.path.insert(0, os.path.join(ROOT, "scripts", "audio"))
from dsp import SR, read_wav, write_wav

SRC_MP3 = os.path.join(HERE, "source_de.mp3")

# Mandatory channel studio vocal signature (exact ep04/ep14 chain: -0.8 semitones, 1:1 duration)
PITCH_FACTOR = 0.955
TEMPO_RESTORE = 1.0 / PITCH_FACTOR
FFMPEG_VOCAL_CHAIN = (
    f"aresample={SR},"
    f"asetrate={int(round(SR * PITCH_FACTOR))},"
    f"aresample={SR},"
    f"atempo={TEMPO_RESTORE:.6f},"
    "highpass=f=85,"
    "equalizer=f=155:width_type=q:width=1.1:g=2.2,"
    "equalizer=f=420:width_type=q:width=1.4:g=-1.8,"
    "equalizer=f=3200:width_type=q:width=1.2:g=2.0,"
    "lowpass=f=14500,"
    "aecho=0.92:0.90:16|29:0.05|0.025,"
    "acompressor=threshold=-18dB:ratio=2.6:attack=12:release=110:makeup=2.2"
)

# Measured clean speech spans from source_de.mp3 (20.92s) -> locked tightly to bgm.mp4 stings!
# (key, orig_s, orig_e, subtitle_de, pause_after_s)
SPANS = [
    ("p01",  0.10,  1.46, "Dieser Mann sah nach unten.",        0.16),
    ("p02",  1.94,  3.56, "Auf dem Boden lag eine Leiche.",     0.18),
    ("p03",  3.84,  4.98, "Das war Mord.",                      0.26),  # lands right on 3.5s BGM sting!
    ("p04",  5.38,  6.76, "Also rief er die Polizei.",          0.22),
    ("p05",  7.14,  7.66, "„Sir.",                              0.18),
    ("p06",  7.98,  9.26, "Sie stehen auf dem Opfer.“",         0.72),  # crisp 0.72s beat for feet->face whip-tilt!
    ("p07",  9.86, 11.10, "Er machte einen Schritt zurück.",    0.18),
    ("p08", 11.56, 12.98, "Die Leiche bewegte sich.",           0.14),  # rides 11.0s BGM panic riser!
    ("p09", 13.16, 14.86, "„Heilige Scheiße, er lebt!“",        0.18),  # explodes over BGM driving toms!
    ("p10", 15.24, 16.82, "Sie rasten mit ihm ins Krankenhaus.", 0.16), # charges through NOTAUFNAHME!
    ("p11", 17.20, 18.90, "Der Chirurg schaltete das Licht ein.", 0.56),# ends right on 16.6s BGM climax -> lamp CLICK!
    ("p12", 19.76, 20.76, "Sie haben ihn verloren.",            1.45),  # tragic hold for shoulder pat & cello resolve!
]

ACCENT_WORDS = {
    "Leiche.", "Mord.", "Polizei.", "Opfer.“", "zurück.", "bewegte",
    "Scheiße,", "lebt!“", "Krankenhaus.", "Licht", "verloren.",
}


def syllable_weight(word: str) -> float:
    clean = re.sub(r"[^a-zA-ZäöüÄÖÜß0-9]", "", word)
    vowels = len(re.findall(r"[aeiouyäöüAEIOUYÄÖÜ]+", clean))
    return max(1.0, float(vowels) + 0.35 * len(clean) / 5.0)


def process_source_vocal() -> np.ndarray:
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
        tmp_wav = tf.name
    try:
        subprocess.run(
            [
                "ffmpeg", "-y", "-i", SRC_MP3,
                "-af", FFMPEG_VOCAL_CHAIN,
                "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le",
                tmp_wav, "-loglevel", "error",
            ],
            check=True,
        )
        y, _ = read_wav(tmp_wav)
        if y.ndim == 2:
            y = y.mean(axis=0)
        # Soft analog tape warmth (exact channel standard)
        y = (np.tanh(y * 1.15) / np.tanh(1.15)).astype(np.float32)
        return y
    finally:
        if os.path.exists(tmp_wav):
            os.remove(tmp_wav)


def main():
    full_vocal = process_source_vocal()
    fade_n = int(0.012 * SR)

    segments = []
    words_out = []
    anchors = {}
    t_cursor = 0.10

    for key, orig_s, orig_e, sub_text, pause_after in SPANS:
        i0 = max(0, int(round(orig_s * SR)))
        i1 = min(len(full_vocal), int(round(orig_e * SR)))
        clip = full_vocal[i0:i1].copy()
        if len(clip) > 2 * fade_n:
            clip[:fade_n] *= np.linspace(0, 1, fade_n, dtype=np.float32)
            clip[-fade_n:] *= np.linspace(1, 0, fade_n, dtype=np.float32)
        dur = len(clip) / SR
        t0 = t_cursor
        t1 = t0 + dur
        anchors[key] = {"start": round(t0, 3), "end": round(t1, 3)}
        segments.append((t0, clip))

        toks = sub_text.split()
        weights = [syllable_weight(w) for w in toks]
        total_w = sum(weights)
        wt = t0
        for tok, w in zip(toks, weights):
            wd = dur * (w / total_w)
            words_out.append({
                "w": tok,
                "s": round(wt, 3),
                "e": round(wt + wd, 3),
                "accent": tok in ACCENT_WORDS,
            })
            wt += wd

        t_cursor = t1 + pause_after

    total_dur = round(t_cursor, 3)
    total_frames = int(round(total_dur * 30.0))

    buf = np.zeros(int(round(total_dur * SR)), dtype=np.float32)
    for t0, clip in segments:
        i0 = int(round(t0 * SR))
        n = min(len(clip), len(buf) - i0)
        buf[i0 : i0 + n] += clip[:n]

    pk = float(np.max(np.abs(buf)) + 1e-9)
    buf = buf * (0.72 / pk)
    write_wav(os.path.join(HERE, "voice.wav"), buf)

    # Exact dynamic shot & beat anchors synced to the ElevenLabs performance!
    s01 = 0.000
    s02 = round(anchors["p03"]["end"] + 0.14, 3)
    s03 = round(anchors["p04"]["end"] + 0.14, 3)  # CUT #1 -> Crime Scene
    s04 = round(anchors["p05"]["end"] + 0.04, 3)  # Swoop to Cop Bernd
    s05 = round(anchors["p06"]["end"] - 0.06, 3)  # Whip-tilt down to shoes -> up to Dietrich face
    s06 = round(anchors["p07"]["start"] - 0.10, 3)# Orbit-pull-out right -> step back
    s07 = round(anchors["p08"]["start"] - 0.08, 3)# Crane-rocket top-down -> cops shock -> gurney whip
    s08 = round(anchors["p10"]["start"] + 0.42, 3)# CUT #2 -> ER Corridor "NOTAUFNAHME"
    s09 = round(anchors["p11"]["start"] - 0.08, 3)# CUT #3 -> Operating Room
    s10 = round(anchors["p11"]["end"] + 0.06, 3)  # Lamp CLICK -> shadow VANISHES -> flatline!

    timeline = {
        "s01": s01,
        "s02": s02,
        "s03": s03,
        "s04": s04,
        "s05": s05,
        "s06": s06,
        "s07": s07,
        "s08": s08,
        "s09": s09,
        "s10": s10,
        "p01_end": anchors["p01"]["end"],
        "p02_end": anchors["p02"]["end"],
        "p03_start": anchors["p03"]["start"],
        "p03_end": anchors["p03"]["end"],
        "p06_end": anchors["p06"]["end"],
        "p07_start": anchors["p07"]["start"],
        "p07_end": anchors["p07"]["end"],
        "p08_start": anchors["p08"]["start"],
        "p09_start": anchors["p09"]["start"],
        "p09_end": anchors["p09"]["end"],
        "p10_start": anchors["p10"]["start"],
        "p11_end": anchors["p11"]["end"],
        "p12_start": anchors["p12"]["start"],
        "total_dur": total_dur,
        "total_frames": total_frames,
    }

    with open(os.path.join(HERE, "words.json"), "w", encoding="utf-8") as f:
        json.dump(words_out, f, ensure_ascii=False, indent=2)
    with open(os.path.join(HERE, "timeline.json"), "w", encoding="utf-8") as f:
        json.dump(timeline, f, ensure_ascii=False, indent=2)

    print(f"Processed ElevenLabs source_de.mp3 -> voice.wav ({total_dur:.2f}s / {total_frames} frames @ 30fps)")
    for k in ["s01", "s02", "s03", "s04", "s05", "s06", "s07", "s08", "s09", "s10", "p03_start", "p09_start", "p12_start"]:
        print(f"  {k:10s}: {timeline[k]:6.3f}s (@{int(round(timeline[k]*30))})")


if __name__ == "__main__":
    main()
