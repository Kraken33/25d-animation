#!/usr/bin/env python3
"""
Generates crisp German deadpan voiceover for ep16-der-schatten ("Der Schatten")
using Microsoft Neural German TTS (`edge-tts`, voice `de-DE-KillianNeural`),
applies the mandatory channel studio vocal signature chain (-0.8 semitones,
broadcast EQ, dry booth echo, optical compression, soft analog tape warmth),
and emits exact per-word subtitle timestamps (`words.json`) plus all 10 hard-cut
shot anchors (`timeline.json`).
"""
import asyncio
import json
import os
import re
import subprocess
import sys
import tempfile
import numpy as np
import edge_tts

HERE = os.path.dirname(os.path.abspath(__file__))
EP_DIR = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(EP_DIR))
sys.path.insert(0, os.path.join(ROOT, "scripts", "audio"))
from dsp import SR, read_wav, write_wav

VOICE_NARRATOR = "de-DE-KillianNeural"
VOICE_COP = "de-DE-ConradNeural"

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

# Phrases mapped directly to the 10 hard-cut shots of @outofthisworld_9 ("Shadow")!
# (key, voice, rate, pitch_offset, spoken_text, subtitle_text, pause_after_s)
LINES = [
    ("p01", VOICE_NARRATOR, "+12%", "+0Hz", "Dieser Mann sah nach unten.", "Dieser Mann sah nach unten.", 0.14),
    ("p02", VOICE_NARRATOR, "+12%", "+0Hz", "Auf dem Boden lag eine Leiche.", "Auf dem Boden lag eine Leiche.", 0.12),
    ("p03", VOICE_NARRATOR, "+10%", "-4Hz", "Das war Mord.", "Das war Mord.", 0.22),
    ("p04", VOICE_NARRATOR, "+15%", "+0Hz", "Also rief er die Polizei.", "Also rief er die Polizei.", 0.16),
    ("p05", VOICE_COP,      "+6%",  "-6Hz", "Sir.", "„Sir.", 0.12),
    ("p06", VOICE_COP,      "+12%", "-6Hz", "Sie stehen auf dem Opfer.", "Sie stehen auf dem Opfer.“", 0.72),
    ("p07", VOICE_NARRATOR, "+14%", "+0Hz", "Er machte einen Schritt zurück.", "Er machte einen Schritt zurück.", 0.12),
    ("p08", VOICE_NARRATOR, "+14%", "+0Hz", "Die Leiche bewegte sich.", "Die Leiche bewegte sich.", 0.10),
    ("p09", VOICE_COP,      "+18%", "+8Hz", "Heilige Scheiße, er lebt!", "„Heilige Scheiße, er lebt!“", 0.14),
    ("p10", VOICE_NARRATOR, "+16%", "+2Hz", "Sie rasten mit ihm ins Krankenhaus.", "Sie rasten mit ihm ins Krankenhaus.", 0.16),
    ("p11", VOICE_NARRATOR, "+12%", "-2Hz", "Der Chirurg schaltete das Licht ein.", "Der Chirurg schaltete das Licht ein.", 0.34),
    ("p12", VOICE_NARRATOR, "+2%",  "-6Hz", "Sie haben ihn verloren.", "Sie haben ihn verloren.", 1.15),
]

ACCENT_WORDS = {
    "Leiche.", "Mord.", "Polizei.", "Opfer.“", "zurück.", "bewegte",
    "Scheiße,", "lebt!“", "Krankenhaus.", "Licht", "verloren.",
}


async def synth_line(text: str, voice: str, rate: str, pitch: str, out_mp3: str):
    comm = edge_tts.Communicate(text=text, voice=voice, rate=rate, pitch=pitch)
    await comm.save(out_mp3)


def decode_and_trim(mp3_path: str) -> np.ndarray:
    """Decode mp3 to 48kHz mono float32 and trim leading/trailing dead silence."""
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
        tmp_wav = tf.name
    try:
        subprocess.run(
            ["ffmpeg", "-y", "-i", mp3_path, "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", tmp_wav, "-loglevel", "error"],
            check=True,
        )
        wav, _ = read_wav(tmp_wav)
        if wav.ndim == 2:
            wav = wav.mean(axis=0)
        # Trim silence below -44 dB
        env = np.abs(wav)
        thresh = 0.006
        idx = np.where(env > thresh)[0]
        if len(idx) > 0:
            s0 = max(0, int(idx[0]) - int(0.025 * SR))
            s1 = min(len(wav), int(idx[-1]) + int(0.045 * SR))
            wav = wav[s0:s1]
        return wav.astype(np.float32)
    finally:
        if os.path.exists(tmp_wav):
            os.remove(tmp_wav)


def apply_channel_vocal_chain(mono: np.ndarray) -> np.ndarray:
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f_in, \
         tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f_out:
        p_in, p_out = f_in.name, f_out.name
    try:
        write_wav(p_in, mono)
        subprocess.run(
            ["ffmpeg", "-y", "-i", p_in, "-af", FFMPEG_VOCAL_CHAIN, "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", p_out, "-loglevel", "error"],
            check=True,
        )
        y, _ = read_wav(p_out)
        if y.ndim == 2:
            y = y.mean(axis=0)
        # Soft analog tape warmth (exact ep04/ep14 formula!)
        y = (np.tanh(y * 1.15) / np.tanh(1.15)).astype(np.float32)
        return y
    finally:
        for p in (p_in, p_out):
            if os.path.exists(p):
                os.remove(p)


def syllable_weight(word: str) -> float:
    clean = re.sub(r"[^a-zA-ZäöüÄÖÜß0-9]", "", word)
    vowels = len(re.findall(r"[aeiouyäöüAEIOUYÄÖÜ]+", clean))
    return max(1.0, float(vowels) + 0.35 * len(clean) / 5.0)


async def main():
    segments = []
    words_out = []
    anchors = {}
    t_cursor = 0.12  # slight crisp start pad

    with tempfile.TemporaryDirectory() as tmpdir:
        for key, voice, rate, pitch, spoken, sub_text, pause_after in LINES:
            mp3_path = os.path.join(tmpdir, f"{key}.mp3")
            await synth_line(spoken, voice, rate, pitch, mp3_path)
            raw = decode_and_trim(mp3_path)
            proc = apply_channel_vocal_chain(raw)
            dur = len(proc) / SR

            t0 = t_cursor
            t1 = t0 + dur
            anchors[key] = {"start": round(t0, 3), "end": round(t1, 3)}
            segments.append((t0, proc))

            # Distribute per-word subtitle timestamps by German syllable weight
            toks = sub_text.split()
            weights = [syllable_weight(w) for w in toks]
            total_w = sum(weights)
            wt = t0
            for tok, w in zip(toks, weights):
                wd = dur * (w / total_w)
                words_out.append({
                    "word": tok,
                    "start": round(wt, 3),
                    "end": round(wt + wd, 3),
                    "accent": tok in ACCENT_WORDS,
                })
                wt += wd

            t_cursor = t1 + pause_after

    total_dur = round(t_cursor, 3)
    total_frames = int(round(total_dur * 30.0))

    # Assemble master voice buffer
    buf = np.zeros(int(round(total_dur * SR)), dtype=np.float32)
    for t0, clip in segments:
        i0 = int(round(t0 * SR))
        n = min(len(clip), len(buf) - i0)
        buf[i0 : i0 + n] += clip[:n]

    # Normalize voice track peak cleanly to -3 dBFS before final mix
    pk = float(np.max(np.abs(buf)) + 1e-9)
    buf = buf * (0.70 / pk)
    out_wav = os.path.join(HERE, "voice.wav")
    write_wav(out_wav, buf)

    # Map the 10 hard-cut shots directly onto our exact German speech anchors!
    s01 = 0.000
    s02 = round(anchors["p03"]["end"] + 0.14, 3)                     # "Also rief er die Polizei."
    s03 = round(anchors["p04"]["end"] + 0.10, 3)                     # "Sir." (crime scene + chalk outline!)
    s04 = round(anchors["p05"]["end"] + 0.04, 3)                     # "Sie stehen auf dem Opfer." (Cop CU!)
    s05 = round(anchors["p06"]["end"] - 0.18, 3)                     # Whip-tilt feet -> shocked Dietrich!
    s06 = round(anchors["p07"]["start"] - 0.08, 3)                   # "Er machte einen Schritt zurück."
    s07 = round(anchors["p08"]["start"] - 0.06, 3)                   # "Die Leiche bewegte sich." -> "Heilige Scheiße, er lebt!" -> gurney!
    s08 = round(anchors["p10"]["start"] + 0.45, 3)                   # Burst into "NOTAUFNAHME" hospital corridor!
    s09 = round(anchors["p11"]["start"] - 0.06, 3)                   # "Der Chirurg schaltete das Licht ein."
    s10 = round(anchors["p11"]["end"] + 0.06, 3)                     # *CLICK!* Light on -> shadow gone -> flatline -> "Sie haben ihn verloren."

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
        "p09_start": anchors["p09"]["start"],
        "p10_start": anchors["p10"]["start"],
        "p12_start": anchors["p12"]["start"],
        "total_dur": total_dur,
        "total_frames": total_frames,
    }

    with open(os.path.join(HERE, "words.json"), "w", encoding="utf-8") as f:
        json.dump(words_out, f, ensure_ascii=False, indent=2)
    with open(os.path.join(HERE, "timeline.json"), "w", encoding="utf-8") as f:
        json.dump(timeline, f, ensure_ascii=False, indent=2)

    print(f"Generated voice.wav ({total_dur:.2f}s / {total_frames} frames @ 30fps)")
    for k, v in timeline.items():
        if k.startswith("s"):
            print(f"  {k}: {v:.3f}s (@{int(round(v * 30))})")


if __name__ == "__main__":
    asyncio.run(main())
