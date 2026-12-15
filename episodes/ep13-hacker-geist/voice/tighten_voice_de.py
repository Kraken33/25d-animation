#!/usr/bin/env python3
"""
Processes the German ElevenLabs voiceover (`source_de.mp3`) for ep13-hacker-geist
("Der Geist im FBI"):
  - Applies mandatory channel studio vocal signature (exact ep04/ep12 chain):
      * Pitch/timbre shift -0.8 semitones (PITCH_FACTOR = 0.955, atempo = 1/0.955 -> 1:1 speed)
      * Broadcast EQ (+2.2dB @ 155Hz, -1.8dB @ 420Hz, +2.0dB @ 3.2kHz, HP 85Hz, LP 14.5kHz)
      * Dry-booth early reflections (aecho=0.92:0.90:16|29:0.05|0.025)
      * Optical compression (threshold=-18dB, ratio=2.6, attack=12, release=110, makeup=2.2)
      * Soft analog tape warmth (np.tanh(y * 1.15) / np.tanh(1.15))
  - Tightens inter-phrase dead air into crisp ~106 s Shorts cadence (fitting cleanly inside
    the 108.01 s Suno spy-heist music bed with zero looping)
  - Preserves continuous un-sliced multi-clause spans (zero mid-sentence splice artifacts)
  - Emits exact German subtitle word timings (`words.json`) and all 62 hard-cut shot
    timestamps (`s01`..`s62` + `total_dur`) in `timeline.json`.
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

# Mandatory channel studio vocal signature (exact ep04 chain: -0.8 semitones, 1:1 duration)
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

# Measured speech spans from source_de.mp3 (114.756 s).
# Format: (orig_s, orig_e, [(clause_orig_s, clause_orig_e, subtitle_de, shot_tag_or_None), ...], pause_after_s)
SPANS = [
    # === ACT 1 — DER DEAL & DIE PIZZA-PANNE (s01..s17) ===
    (0.065, 1.855, [
        (0.065, 1.855, "Das FBI stellt dich vor eine Wahl:", "s01"),
    ], 0.12),
    (1.955, 5.895, [
        (1.955, 3.560, "10 Jahre Gefängnis –", "s02"),
        (3.560, 5.895, "oder den gefährlichsten Hacker der Welt schnappen.", None),
    ], 0.22),
    (6.305, 7.325, [
        (6.305, 7.325, "Das Problem ist nur:", "s03"),
    ], 0.14),
    (7.585, 9.135, [
        (7.585, 9.135, "Dieser Hacker bist DU.", None),
    ], 0.20),
    (9.415, 14.675, [
        (9.415, 11.380, "Im Netz kennen sie dich als den Geist.", "s04"),
        (11.380, 12.820, "Du hast Banken geknackt,", "s05"),
        (12.820, 13.560, "Börsen", "s06"),
        (13.560, 14.675, "und Regierungsserver.", "s07"),
    ], 0.16),
    (14.865, 20.035, [
        (14.865, 15.760, "Doch eines Tages", "s08"),
        (15.760, 18.220, "bist du über eine völlige Kleinigkeit gestolpert –", "s09"),
        (18.220, 20.035, "du hast eine Lieferseite gehackt,", "s10"),
    ], 0.12),
    (20.225, 21.635, [
        (20.225, 21.635, "für kostenlose Pizza.", "s11"),
    ], 0.20),
    (22.135, 24.405, [
        (22.135, 23.480, "Das FBI hat die Lieferadresse", "s12"),
        (23.480, 24.405, "gefunden.", "s13"),
    ], 0.14),
    (24.525, 28.615, [
        (24.525, 26.280, "Die Agenten dachten, sie hätten nur", "s14"),
        (26.280, 27.360, "einen kleinen Betrüger erwischt –", "s15"),
        (27.360, 28.615, "und machten dir einen Deal.", "s16"),
    ], 0.20),
    (29.035, 31.055, [
        (29.035, 30.260, "Jetzt hast du einen Ausweis,", "s17"),
        (30.260, 31.055, "Gehalt", "s18"),
    ], 0.09),
    (31.155, 32.175, [
        (31.155, 32.175, "und eine Partnerin:", None),
    ], 0.14),

    # === ACT 2 — AGENTIN NORA & DAS KATZ-UND-MAUS-SPIEL (s19..s30) ===
    (32.355, 35.505, [
        (32.355, 33.480, "Agentin Nora,", "s19"),
        (33.480, 35.505, "die seit 8 Jahren den Geist jagt.", "s20"),
    ], 0.18),
    (35.895, 38.135, [
        (35.895, 38.135, "An ihrer Bürowand hängen alle deine Hacks.", "s21"),
    ], 0.14),
    (38.295, 39.085, [
        (38.295, 39.085, "Und in der Mitte –", "s22"),
    ], 0.14),
    (39.335, 41.085, [
        (39.335, 41.085, "eine Silhouette mit Fragezeichen.", None),
    ], 0.20),
    (41.385, 50.295, [
        (41.385, 44.240, "Die erste Woche führst du das FBI an der Nase herum.", "s23"),
        (44.240, 45.820, "Du legst falsche Spuren in Kanada", "s24"),
        (45.820, 46.980, "und Korea –", "s25"),
        (46.980, 48.100, "und nachts verspottest du", "s26"),
        (48.100, 50.295, "die Agenten im Namen des Geistes.", "s27"),
    ], 0.20),
    (50.685, 53.685, [
        (50.685, 52.080, "Die Chefs sind begeistert.", "s28"),
        (52.080, 53.020, "Sie zahlen dir sogar", "s29"),
        (53.020, 53.685, "eine Prämie.", "s30"),
    ], 0.30),

    # === ACT 3 — DER VERSPRECHER: „INTUITION“ (s31..s40) ===
    (54.165, 57.265, [
        (54.165, 55.860, "Doch eines Tages zeigt Nora dir", "s31"),
        (55.860, 57.265, "eine neue Spur aus Kanada.", "s32"),
    ], 0.18),
    (57.605, 58.715, [
        (57.605, 58.715, "Du sagst automatisch:", "s33"),
    ], 0.14),
    (59.025, 60.065, [
        (59.025, 60.065, "„Das ist eine Fälschung.“", None),
    ], 0.24),
    (60.525, 61.905, [
        (60.525, 61.905, "Sie hebt langsam den Blick.", "s34"),
    ], 0.24),
    (62.405, 63.335, [
        (62.405, 63.335, "„Woher weißt du das?“", "s35"),
    ], 0.28),
    (63.865, 64.655, [
        (63.865, 64.655, "Du erstarrst.", "s36"),
    ], 0.24),
    (65.045, 65.835, [
        (65.045, 65.835, "„Intuition.“", "s37"),
    ], 0.24),
    (66.275, 68.175, [
        (66.275, 68.175, "Nora starrt dich ein paar Sekunden an.", "s38"),
    ], 0.20),
    (68.525, 70.345, [
        (68.525, 70.345, "Dann klappt sie wortlos die Akte zu.", "s39"),
    ], 0.20),
    (70.795, 72.535, [
        (70.795, 72.535, "Du bist sicher, du hast dich rausgeredet.", "s40"),
    ], 0.26),

    # === ACT 4 — DER GEHEIME UMSCHLAG & DIE FALLE (s41..s47) ===
    (73.015, 75.045, [
        (73.015, 74.160, "Am Freitag reicht Nora dir", "s41"),
        (74.160, 75.045, "einen Umschlag.", "s42"),
    ], 0.16),
    (75.325, 78.605, [
        (75.325, 76.800, "„Morgen geheimer Zugriff.", "s43"),
        (76.800, 78.605, "Die Adresse niemandem verraten.“", "s44"),
    ], 0.18),
    (79.005, 79.705, [
        (79.005, 79.705, "Drinnen steht:", "s45"),
    ], 0.14),
    (79.905, 80.475, [
        (79.905, 80.475, "„Seoul“.", None),
    ], 0.22),
    (80.835, 85.945, [
        (80.835, 83.620, "Abends beschließt du, das FBI noch einmal auszulachen.", "s46"),
        (83.620, 85.945, "Im Namen des Geistes schickst du eine Nachricht:", "s47"),
    ], 0.16),
    (86.245, 87.405, [
        (86.245, 87.405, "„Viel Glück in Seoul.", None),
    ], 0.10),
    (87.565, 88.555, [
        (87.565, 88.555, "Ich bin nicht dort.“", None),
    ], 0.24),

    # === ACT 5 — VIERZIG UMSCHLÄGE & DAS FINALE (s48..s62) ===
    (89.035, 90.975, [
        (89.035, 90.060, "Doch am Morgen ruft Nora", "s48"),
        (90.060, 90.975, "dich in ihr Büro.", "s49"),
    ], 0.18),
    (91.285, 93.295, [
        (91.285, 93.295, "Auf dem Tisch liegen 40 Umschläge.", "s50"),
    ], 0.24),
    (93.805, 96.775, [
        (93.805, 96.775, "„Gestern habe ich jedem Mitarbeiter eine andere Adresse gegeben.", "s51"),
    ], 0.14),
    (96.935, 97.985, [
        (96.935, 97.985, "Alle waren erfunden.“", "s52"),
    ], 0.20),
    (98.415, 100.035, [
        (98.415, 99.120, "Sie öffnet die Nachricht", "s53"),
        (99.120, 100.035, "des Geistes.", "s54"),
    ], 0.20),
    (100.385, 102.395, [
        (100.385, 101.620, "„Seoul stand nur in DEINEM", "s55"),
        (101.620, 102.395, "Umschlag.“", "s56"),
    ], 0.42),
    (102.875, 104.175, [
        (102.875, 104.175, "Du blickst langsam zur Tür.", "s57"),
    ], 0.22),
    (104.515, 105.475, [
        (104.515, 105.475, "Das Schloss klickt.", "s58"),
    ], 0.26),
    (105.845, 107.805, [
        (105.845, 107.805, "Nora dreht die Ermittlungstafel zu dir um.", "s59"),
    ], 0.20),
    (108.095, 110.735, [
        (108.095, 110.735, "Statt des Fragezeichens hängt dort jetzt dein Foto.", "s60"),
    ], 0.24),
    (111.145, 111.795, [
        (111.145, 111.795, "Sie lächelt.", "s61"),
    ], 0.24),
    (112.175, 112.795, [
        (112.175, 112.795, "„Glückwunsch.", "s62"),
    ], 0.16),
    (113.025, 114.645, [
        (113.025, 114.645, "Du hast den Geist doch noch gefangen.“", None),
    ], 0.65),  # Crisp checkmate hold tail
]

ACCENT_WORDS = {
    "FBI", "10", "Gefängnis", "Hacker", "DU.", "Geist.", "Banken", "Börsen",
    "Regierungsserver.", "Pizza.", "Deal.", "Ausweis,", "Nora,", "8", "Geist",
    "Fragezeichen.", "Kanada", "Korea", "Prämie.", "Fälschung.“", "weißt",
    "erstarrst.", "„Intuition.“", "Umschlag.", "„Seoul“.", "Seoul.", "40",
    "Umschläge.", "erfunden.“", "DEINEM", "Schloss", "klickt.", "Foto.",
    "„Glückwunsch.", "gefangen.“",
}

SPOKEN_WEIGHT = {
    "FBI": 2.4, "10": 1.6, "8": 1.4, "40": 2.3, "DU.": 2.0,
}


def syllable_weight(w: str) -> float:
    if w in SPOKEN_WEIGHT:
        return SPOKEN_WEIGHT[w]
    clean = re.sub(r"[^a-zA-ZäöüÄÖÜß0-9]", "", w)
    vowels = len(re.findall(r"[aeiouyäöüAEIOUYÄÖÜ]+", clean))
    return max(1.1, vowels * 1.15 + len(clean) * 0.14)


def decode_with_studio_chain(mp3_path: str) -> np.ndarray:
    """Decodes MP3 at 48 kHz mono and applies mandatory -0.8st studio vocal signature + tape warmth."""
    raw = subprocess.check_output(
        [
            "ffmpeg", "-i", mp3_path,
            "-af", FFMPEG_VOCAL_CHAIN,
            "-f", "f32le", "-ac", "1", "-ar", str(SR), "-",
            "-loglevel", "error",
        ]
    )
    y = np.frombuffer(raw, dtype=np.float32).copy()
    # Mandatory soft analog tape warmth (exact ep04 chain)
    return (np.tanh(y * 1.15) / np.tanh(1.15)).astype(np.float32)


def main():
    src = decode_with_studio_chain(SRC_MP3)
    src_dur = len(src) / SR
    print(f"Decoded & styled source_de.mp3: {src_dur:.3f}s ({len(src)} samples @ {SR} Hz)")

    chunks = []
    words_out = []
    shots = {}

    cur_t = 0.04  # Zero-dead-air hook start
    chunks.append(np.zeros(int(round(cur_t * SR)), dtype=np.float32))

    fade_n = int(0.010 * SR)
    ramp = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fade_n))

    for idx, (s0, s1, clauses, pause_after) in enumerate(SPANS):
        i0 = max(0, int(round(s0 * SR)))
        i1 = min(len(src), int(round(s1 * SR)))
        seg = src[i0:i1].copy()
        if len(seg) > 2 * fade_n:
            seg[:fade_n] *= ramp
            seg[-fade_n:] *= ramp[::-1]

        span_out_start = cur_t
        chunks.append(seg)
        cur_t += len(seg) / SR

        for c_idx, (cs, ce, text, shot_tag) in enumerate(clauses):
            c_out_s = span_out_start + (cs - s0)
            c_out_e = span_out_start + (ce - s0)
            if shot_tag is not None:
                # Shot s01 starts cleanly at 0.000; subsequent shots snap cleanly to exact clause start
                shots[shot_tag] = 0.0 if shot_tag == "s01" else round(c_out_s, 3)

            tokens = text.split()
            weights = [syllable_weight(w) for w in tokens]
            w_sum = sum(weights)
            w_t = c_out_s
            span_d = max(0.08, c_out_e - c_out_s)
            for w, wt in zip(tokens, weights):
                wd = span_d * (wt / w_sum)
                words_out.append({
                    "w": w,
                    "s": round(w_t, 3),
                    "e": round(w_t + wd, 3),
                    "accent": w in ACCENT_WORDS,
                })
                w_t += wd

        if pause_after > 0:
            # Slightly tighten standard breath gaps (~0.84x) so total lands ~107.4s inside 108.01s Suno bed!
            eff_pause = pause_after if idx == len(SPANS) - 1 else round(pause_after * 0.84, 3)
            chunks.append(np.zeros(int(round(eff_pause * SR)), dtype=np.float32))
            cur_t += eff_pause

    out_mono = np.concatenate(chunks)
    total_dur = len(out_mono) / SR

    # Verify all 62 shots exist and are strictly ordered
    expected = [f"s{i:02d}" for i in range(1, 63)]
    missing = [k for k in expected if k not in shots]
    assert not missing, f"Missing shots: {missing}"
    timeline = {}
    prev_t = -1.0
    for k in expected:
        t = shots[k]
        assert t > prev_t, f"Non-monotonic shot {k}: {t} <= {prev_t}"
        timeline[k] = t
        prev_t = t
    timeline["total_dur"] = round(total_dur, 3)

    # Peak safety normalize to -1.5 dBFS before mix
    peak = float(np.max(np.abs(out_mono)))
    if peak > 0:
        out_mono = out_mono * (0.84 / peak)

    out_stereo = np.stack([out_mono, out_mono], axis=0)
    voice_wav = os.path.join(HERE, "voice.wav")
    write_wav(voice_wav, out_stereo)

    words_path = os.path.join(HERE, "words.json")
    with open(words_path, "w", encoding="utf-8") as f:
        json.dump(words_out, f, ensure_ascii=False, indent=2)

    timeline_path = os.path.join(HERE, "timeline.json")
    with open(timeline_path, "w", encoding="utf-8") as f:
        json.dump(timeline, f, ensure_ascii=False, indent=2)

    print(f"Wrote {voice_wav}: {total_dur:.3f}s ({len(words_out)} words, 62 shots)")
    # Print shortest shots to verify pacing sanity
    durs = []
    for i, k in enumerate(expected):
        nxt = timeline[expected[i + 1]] if i + 1 < len(expected) else total_dur
        durs.append((nxt - timeline[k], k, timeline[k], nxt))
    durs.sort()
    print("Shortest 5 shots:")
    for d, k, a, b in durs[:5]:
        print(f"  {k}: {d:.3f}s ({a:.2f} -> {b:.2f})")


if __name__ == "__main__":
    main()
