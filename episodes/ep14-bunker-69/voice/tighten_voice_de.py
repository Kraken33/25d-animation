#!/usr/bin/env python3
"""
Processes the German ElevenLabs voiceover (`source_de.mp3`, 105.40s) for ep14-bunker-69:
  - Applies mandatory channel studio vocal signature (exact ep04/ep13 chain):
      * Pitch/timbre shift -0.8 semitones (PITCH_FACTOR = 0.955, atempo = 1/0.955 -> 1:1 speed)
      * Broadcast EQ (+2.2dB @ 155Hz, -1.8dB @ 420Hz, +2.0dB @ 3.2kHz, HP 85Hz, LP 14.5kHz)
      * Dry-booth early reflections (aecho=0.92:0.90:16|29:0.05|0.025)
      * Optical compression (threshold=-18dB, ratio=2.6, attack=12, release=110, makeup=2.2)
      * Soft analog tape warmth (np.tanh(y * 1.15) / np.tanh(1.15))
  - Tightens inter-phrase dead air into crisp ~99s Shorts cadence (fitting cleanly inside
    the 104.85s Suno music bed with zero looping!)
  - Preserves continuous un-sliced multi-clause spans (zero mid-sentence splice artifacts)
  - Emits exact German subtitle word timings (`words.json`) and all 42 hard-cut shot
    timestamps (`s01`..`s42` + `total_dur` + `total_frames`) in `timeline.json`.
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

# Mandatory channel studio vocal signature (exact ep04/ep13 chain: -0.8 semitones, 1:1 duration)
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

# Measured speech spans from source_de.mp3 (105.404s).
# Format: (orig_s, orig_e, [(clause_orig_s, clause_orig_e, subtitle_de, shot_tag_or_None), ...], pause_after_s)
SPANS = [
    # === ACT 1 (s01..s10) ===
    (0.08, 4.06, [
        (0.08, 3.05, "Du bist der einzige Mann in einem Bunker,", "s01"),
        (3.05, 4.06, "in dem 99 Frauen leben.", "s02"),
    ], 0.14),
    (4.28, 6.66, [
        (4.28, 6.66, "Essen und Wasser reichen für 100 Jahre.", "s03"),
    ], 0.14),
    (6.82, 9.48, [
        (6.82, 9.48, "Es fühlt sich an, als wärst du im Paradies gelandet.", "s04"),
    ], 0.18),
    (9.80, 14.20, [
        (9.80, 11.95, "Am ersten Tag lernst du die Frauen kennen", "s05"),
        (11.95, 14.20, "und planst schon Dates für die ganze nächste Woche.", "s06"),
    ], 0.16),
    (14.50, 19.97, [
        (14.50, 16.95, "Am dritten Tag finden zwei Frauen heraus,", "s07"),
        (16.95, 18.65, "dass du beide zur exakt selben", "s08"),
        (18.65, 19.97, "Uhrzeit eingeladen hast.", "s09"),
    ], 0.16),
    (20.30, 26.12, [
        (20.30, 26.12, "Nach einer Woche sagst du zum ersten Mal Nein zu Sex – weil du angeblich Kopfschmerzen hast.", "s10"),
    ], 0.18),

    # === ACT 2 (s11..s18) ===
    (26.42, 31.38, [
        (26.42, 28.85, "Noch eine Woche später versteckst du dich im Lager,", "s11"),
        (28.85, 31.38, "um einfach mal in Ruhe am Computer zu spielen.", "s12"),
    ], 0.16),
    (31.68, 35.68, [
        (31.68, 33.95, "Übrigens: In der Küche kochen sie jeden Tag", "s13"),
        (33.95, 35.68, "200 Portionen Essen –", "s14"),
    ], 0.10),
    (35.85, 37.45, [
        (35.85, 37.45, "obwohl ihr nur 100 Leute seid.", None),
    ], 0.14),
    (37.62, 39.85, [
        (37.62, 39.85, "Aber gerade hast du ganz andere Sorgen.", "s15"),
    ], 0.18),
    (40.16, 44.10, [
        (40.16, 42.20, "Ein paar Frauen haben beschlossen,", "s16"),
        (42.20, 44.10, "für dich einen festen Date-Plan aufzustellen.", "s17"),
    ], 0.14),
    (44.28, 46.12, [
        (44.28, 46.12, "Andere regen sich sofort auf:", "s18"),
    ], 0.12),

    # === ACT 3 (s19..s24) ===
    (46.30, 48.50, [
        (46.30, 48.50, "„Ist er für euch ein Mensch oder ein Zuchtbulle?!“", "s19"),
    ], 0.14),
    (48.72, 50.60, [
        (48.72, 50.60, "Ein riesiger Skandal bricht los.", "s20"),
    ], 0.16),
    (50.88, 54.28, [
        (50.88, 54.28, "Du träumst inzwischen nur noch von einem einzigen freien Tag.", "s21"),
    ], 0.18),
    (54.64, 57.08, [
        (54.64, 57.08, "Doch dann bringt die Ärztin eine schlechte Nachricht.", "s22"),
    ], 0.14),
    (57.38, 62.73, [
        (57.38, 62.73, "Selbst wenn jede Frau ein Kind bekommt, wären alle Kinder Halbgeschwister durch denselben Vater.", "s23"),
    ], 0.14),
    (62.98, 66.94, [
        (62.98, 66.94, "Und die nächste Generation hätte massive Probleme, überhaupt zu überleben.", "s24"),
    ], 0.20),

    # === ACT 4 (s25..s33) ===
    (67.28, 73.08, [
        (67.28, 69.05, "Abends in der Küche fällt dir auf,", "s25"),
        (69.05, 70.55, "wie die Hälfte des gekochten Essens", "s26"),
        (70.55, 72.10, "auf einem Förderband", "s27"),
        (72.10, 73.08, "hinter die Wand gefahren wird.", "s28"),
    ], 0.14),
    (73.34, 75.64, [
        (73.34, 75.64, "Du willst herausfinden, wen sie dort füttern.", "s29"),
    ], 0.18),
    (75.98, 78.90, [
        (75.98, 78.90, "Am Ende des Technik-Korridors steht eine riesige Tür –", "s30"),
    ], 0.10),
    (79.06, 80.78, [
        (79.06, 80.78, "mit der Nummer 68.", "s31"),
    ], 0.14),
    (81.02, 84.13, [
        (81.02, 82.65, "Du drückst die Gegensprechanlage", "s32"),
        (82.65, 84.13, "und hörst eine Frauenstimme:", "s33"),
    ], 0.14),

    # === ACT 5 (s34..s42) ===
    (84.40, 87.52, [
        (84.40, 85.75, "„Hier sind 99 Männer –", None),
        (85.75, 87.52, "und ich bin die einzige Frau!", "s34"),
    ], 0.12),
    (87.74, 89.29, [
        (87.74, 89.29, "Habt ihr noch andere Frauen bei euch?“", "s35"),
    ], 0.14),
    (89.54, 91.66, [
        (89.54, 90.24, "Ihr öffnet", "s36"),
        (90.24, 90.88, "die Schleuse", "s37"),
        (90.88, 91.66, "von beiden Seiten.", "s38"),
    ], 0.16),
    (91.92, 95.47, [
        (91.92, 95.47, "Einer der Männer erfährt, wie du den ganzen letzten Monat gelebt hast.", "s39"),
    ], 0.12),
    (95.68, 98.22, [
        (95.68, 98.22, "„Bruder, du hast doch im Paradies gelebt!“", None),
    ], 0.24),
    (98.78, 102.38, [
        (98.78, 102.38, "Du legst ihm ruhig die Hand auf die Schulter und flüsterst ihm etwas ins Ohr…", "s40"),
    ], 0.16),
    (102.66, 105.28, [
        (102.66, 104.00, "Schreib in die Kommentare,", "s41"),
        (104.00, 105.28, "was du ihm zugeflüstert hast!", "s42"),
    ], 0.85),
]

ACCENT_WORDS = {
    "99", "Frauen", "100", "Jahre.", "Paradies", "Dates", "Woche.",
    "selben", "Nein", "Sex", "Kopfschmerzen", "Lager,", "spielen.",
    "200", "Portionen", "Date-Plan", "Zuchtbulle?!“", "Skandal",
    "freien", "Tag.", "Ärztin", "Halbgeschwister", "Vater.", "massive",
    "überleben.", "Förderband", "Wand", "68.", "Frauenstimme:", "Männer",
    "einzige", "Frau!", "Schleuse", "„Bruder,", "gelebt!“", "Ohr…",
    "Kommentare,", "zugeflüstert", "hast!",
}


def syllable_weight(w: str) -> float:
    if w in ("99", "100", "200", "68."):
        return 2.4
    clean = re.sub(r"[^a-zA-ZäöüÄÖÜß0-9]", "", w)
    vowels = len(re.findall(r"[aeiouyäöüAEIOUYÄÖÜ]", clean))
    return max(1.1, vowels * 1.15 + len(clean) * 0.14)


def load_source_styled() -> np.ndarray:
    """Loads source_de.mp3 at 48kHz mono and applies mandatory channel studio vocal chain."""
    proc = subprocess.run(
        [
            "ffmpeg", "-y", "-i", SRC_MP3,
            "-af", FFMPEG_VOCAL_CHAIN,
            "-f", "f32le", "-ar", str(SR), "-ac", "1", "pipe:1",
            "-loglevel", "error",
        ],
        stdout=subprocess.PIPE,
        check=True,
    )
    y = np.frombuffer(proc.stdout, dtype=np.float32).copy()
    # Soft analog tape warmth (mandatory channel signature)
    y = np.tanh(y * 1.15) / np.tanh(1.15)
    return y.astype(np.float32)


def main():
    src = load_source_styled()
    src_dur = len(src) / SR

    out_chunks = []
    words_out = []
    timeline = {}
    cur_t = 0.08  # Tiny clean 80ms head pad
    out_chunks.append(np.zeros(int(round(cur_t * SR)), dtype=np.float32))

    fade_n = int(0.008 * SR)

    for orig_s, orig_e, clauses, pause_after in SPANS:
        i0 = max(0, int(round(orig_s * SR)))
        i1 = min(len(src), int(round(orig_e * SR)))
        seg = src[i0:i1].copy()
        if len(seg) > fade_n * 2:
            seg[:fade_n] *= np.linspace(0, 1, fade_n, dtype=np.float32)
            seg[-fade_n:] *= np.linspace(1, 0, fade_n, dtype=np.float32)

        span_start_t = cur_t
        out_chunks.append(seg)
        cur_t += len(seg) / SR

        for c_s, c_e, sub_text, shot_tag in clauses:
            mapped_s = span_start_t + max(0.0, c_s - orig_s)
            mapped_e = span_start_t + max(0.05, c_e - orig_s)
            if shot_tag:
                timeline[shot_tag] = round(0.0 if shot_tag == "s01" else mapped_s, 3)

            tokens = sub_text.split()
            ws = [syllable_weight(tok) for tok in tokens]
            tw = sum(ws)
            wt = mapped_s
            cdur = max(0.15, mapped_e - mapped_s)
            for tok, wgt in zip(tokens, ws):
                wdur = cdur * (wgt / tw)
                words_out.append({
                    "w": tok,
                    "s": round(wt, 3),
                    "e": round(wt + wdur, 3),
                    "accent": tok in ACCENT_WORDS,
                })
                wt += wdur

        if pause_after > 0:
            p_n = int(round(pause_after * SR))
            out_chunks.append(np.zeros(p_n, dtype=np.float32))
            cur_t += p_n / SR

    full = np.concatenate(out_chunks)
    total_dur = len(full) / SR
    total_frames = int(round(total_dur * 30.0))

    # Normalize speech RMS cleanly
    speech_mask = np.abs(full) > 0.006
    rms = float(np.sqrt(np.mean(full[speech_mask] ** 2)) + 1e-9) if np.any(speech_mask) else 0.1
    full = np.clip(full * (0.145 / rms), -0.95, 0.95)

    timeline["total_dur"] = round(total_dur, 3)
    timeline["total_frames"] = total_frames

    out_wav = os.path.join(HERE, "voice.wav")
    write_wav(out_wav, np.vstack([full, full]))

    with open(os.path.join(HERE, "words.json"), "w", encoding="utf-8") as f:
        json.dump(words_out, f, ensure_ascii=False, indent=2)
    with open(os.path.join(HERE, "timeline.json"), "w", encoding="utf-8") as f:
        json.dump(timeline, f, ensure_ascii=False, indent=2)

    print(f"Tightened {SRC_MP3} ({src_dur:.2f}s) -> {out_wav} ({total_dur:.2f}s / {total_frames} frames, {len(words_out)} words, {len(timeline)-2} shots)")


if __name__ == "__main__":
    main()
