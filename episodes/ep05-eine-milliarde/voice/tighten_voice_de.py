#!/usr/bin/env python3
"""
Processes the German ElevenLabs voiceover for ep05-eine-milliarde:
- Clean broadcast studio polish (highpass, gentle warmth/presence EQ, optical compression)
- Tightens inter-sentence pauses for punchy viral YouTube Shorts / TikTok DE pacing
- Emits millisecond-accurate German subtitle word timings (`words.json`) and
  exact 37 narrative beat anchors (`timeline.json`) so every visual cut & SFX locks 1:1.

Outputs:
  - episodes/ep05-eine-milliarde/voice/voice.wav     (48 kHz mono 24-bit, processed DE)
  - episodes/ep05-eine-milliarde/voice/words.json    (exact German word timings + accents)
  - episodes/ep05-eine-milliarde/voice/timeline.json (exact 37 beat markers)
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

# Mandatory channel studio vocal signature (identical to ep04!):
#  - Pitch/timbre down -0.8 semitones (factor 0.955) with tempo restored (1/0.955 = 1.04712)
#  - Broadcast EQ (warm chest +2.2dB @ 155Hz, clear mid -1.8dB @ 420Hz, presence +2.0dB @ 3.2kHz)
#  - Subtle dry-booth early reflection (16ms/29ms @ 5%/2.5% — natural room life, zero echo)
#  - Gentle optical vocal compression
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

# Exact measured speech spans from source_de.mp3 (97.724s):
# (orig_s, orig_e, clean_subtitle_text, tight_pause_after_s, beat_tag_or_None)
ORIG_SEGMENTS = [
    (0.05, 1.91, "Vor dir liegt eine MILLIARDE Dollar –", 0.16, "hook_billion"),
    (2.16, 6.81, "doch sie gehört dir nur, wenn 99 der gierigsten Menschen der Welt freiwillig für dich stimmen.", 0.24, "hook_only_if"),
    (7.22, 8.98, "24 Stunden eingesperrt.", 0.18, "locked_24h"),
    (9.23, 10.96, "Das Geld: in einem Glaswürfel.", 0.22, "glass_cube"),
    (11.26, 13.20, "Die Wahl ist geheim – auf Tablets.", 0.16, "secret_vote"),
    (13.37, 15.12, "Für sich selbst stimmen ist verboten.", 0.22, "no_self_vote"),
    (15.44, 17.86, "Zum Sieg brauchst du ALLE 99 Stimmen.", 0.22, "need_99"),
    (18.13, 19.42, "Teilen ist verboten.", 0.18, "no_sharing"),
    (19.68, 22.00, "Schon bei 1 Dollar wird alles beschlagnahmt.", 0.22, None),
    (22.27, 22.95, "Kein Sieger?", 0.18, "flamethrower"),
    (23.19, 24.95, "Ein Flammenwerfer verbrennt das Geld.", 0.24, None),
    (25.24, 26.71, "Der Krieg der Gier beginnt.", 0.20, "war_greed"),
    (27.00, 27.95, "Ein Schläger droht –", 0.14, "fighter_threat"),
    (28.12, 28.89, "0 Stimmen.", 0.22, None),
    (29.15, 30.62, "Eine Frau weint um Mitleid.", 0.20, "woman_cries"),
    (30.94, 31.70, "Alle schauen weg.", 0.24, None),
    (32.12, 34.51, "Ein Geschäftsmann bietet jedem 10 Millionen.", 0.18, "businessman_offer"),
    (34.74, 35.54, "Doch alle wissen:", 0.16, None),
    (35.80, 36.86, "Entweder lügt er –", 0.12, None),
    (37.00, 38.16, "oder der Preis ist weg.", 0.24, None),
    (38.45, 41.33, "18 Stunden später hat niemand auch nur 3 Stimmen.", 0.24, "hours_18"),
    (41.71, 42.35, "Jeder denkt:", 0.16, "let_it_burn"),
    (42.66, 43.31, "Wenn nicht ich –", 0.12, None),
    (43.47, 44.45, "soll alles brennen!", 0.26, None),
    (44.74, 47.55, "Nur der 19-jährige Lukas liest ruhig die Regeln.", 0.22, "hero_intro"),
    (47.87, 49.20, "Plötzlich sieht er eine Lücke.", 0.22, "loophole"),
    (49.47, 51.08, "Noch 10 Minuten bis zum Feuer.", 0.20, "timer_10min"),
    (51.33, 53.52, "Lukas geht zum Würfel, hebt sein Tablet –", 0.12, "walk_to_cube"),
    (53.67, 55.15, "und SCHMETTERT es auf den Boden!", 0.22, "tablet_smash"),
    (55.39, 56.75, "Alle halten ihn für verrückt.", 0.22, "crowd_idiot"),
    (57.09, 58.18, "Lukas lächelt nur.", 0.22, None),
    (58.44, 60.73, "Denn er hat allen anderen die Siegchance genommen.", 0.24, "no_chance"),
    (61.09, 63.13, "Man braucht 99 fremde Stimmen.", 0.22, "math_99"),
    (63.48, 65.20, "Ohne Tablet kann Lukas nicht wählen.", 0.20, "math_no_tablet"),
    (65.47, 67.40, "Andere schaffen höchstens 98.", 0.24, "math_98_vs_99"),
    (67.79, 69.92, "Nur Lukas kann noch 99 holen.", 0.24, None),
    (70.18, 71.17, "Die Menge tobt:", 0.16, "crowd_fury"),
    (71.36, 73.93, "Lieber verbrennt die Milliarde, als dass DU gewinnst!", 0.22, None),
    (74.19, 75.31, "Und sie meinen es ernst.", 0.20, "ready_burn"),
    (75.56, 76.57, "Noch 3 Minuten.", 0.22, "timer_3min"),
    (76.88, 78.17, "Lukas nimmt einen Marker –", 0.12, "marker_write"),
    (78.33, 80.25, "und schreibt EINE Zeile aufs Glas.", 0.22, None),
    (80.52, 81.37, "Alle lesen sie –", 0.18, "faces_change"),
    (81.63, 83.52, "ihre Gesichter verändern sich sofort.", 0.22, None),
    (83.76, 85.53, "Plötzlich stimmen alle für Lukas!", 0.18, "rush_vote"),
    (85.76, 86.56, "Auf dem Bildschirm:", 0.18, "count_50"),
    (86.87, 87.49, "50…", 0.22, None),
    (87.84, 88.41, "80…", 0.18, "count_80"),
    (88.63, 89.62, "98…", 0.20, "count_98"),
    (89.89, 91.10, "99!", 0.28, "count_99"),
    (91.43, 92.99, "Lukas gewinnt die Milliarde.", 0.34, "won_billion"),
    (93.46, 95.26, "Doch was hat er aufs Glas geschrieben?", 0.30, "final_mystery"),
    (95.70, 97.50, "Schreib deine Theorie in die Kommentare!", 0.90, None),
]

ACCENT_WORDS = {
    "MILLIARDE", "99", "24", "Glaswürfel.", "geheim", "verboten.", "ALLE",
    "1", "beschlagnahmt.", "Flammenwerfer", "verbrennt", "0", "10", "Millionen.",
    "weg.", "18", "3", "brennen!", "19-jährige", "Lukas", "Lücke.", "Feuer.",
    "SCHMETTERT", "verrückt.", "Siegchance", "98.", "tobt:", "DU", "Marker",
    "EINE", "sofort.", "Lukas!", "50…", "80…", "98…", "99!", "Milliarde.",
    "geschrieben?", "Kommentare!",
}

SPOKEN_WEIGHT = {
    "99": 4.8, "99!": 5.4, "98.": 4.6, "98…": 4.8, "80…": 3.4, "50…": 3.4,
    "24": 4.4, "19-jährige": 5.2, "18": 3.2, "10": 2.4, "3": 2.2, "1": 2.4, "0": 2.2,
}


def weight(word: str) -> float:
    if word in SPOKEN_WEIGHT:
        return SPOKEN_WEIGHT[word]
    clean = re.sub(r"[^a-zA-ZäöüÄÖÜß0-9]", "", word)
    vowels = len(re.findall(r"[aeiouyäöüAEIOUYÄÖÜ]+", clean))
    return max(1.2, vowels * 1.15 + len(clean) * 0.14)


def main():
    raw = subprocess.check_output(
        [
            "ffmpeg", "-i", SRC_MP3,
            "-af", FFMPEG_VOCAL_CHAIN,
            "-f", "f32le", "-ac", "1", "-ar", str(SR), "-",
            "-loglevel", "error",
        ]
    )
    src = np.frombuffer(raw, dtype=np.float32)

    # Gentle analog tape harmonic warmth (exact ep04 studio signature!)
    src = np.tanh(src * 1.15) / np.tanh(1.15)

    chunks = []
    words_out = []
    beats = {}

    cur_t = 0.05
    chunks.append(np.zeros(int(cur_t * SR), dtype=np.float32))

    pad_edge = 0.032
    fade_n = int(0.012 * SR)
    ramp = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fade_n))

    for orig_s, orig_e, text, pause_after, tag in ORIG_SEGMENTS:
        i0 = max(0, int((orig_s - pad_edge) * SR))
        i1 = min(len(src), int((orig_e + pad_edge) * SR))
        seg = src[i0:i1].copy()
        if len(seg) > fade_n * 2:
            seg[:fade_n] *= ramp
            seg[-fade_n:] *= ramp[::-1]

        seg_dur = len(seg) / SR
        if tag:
            beats[tag] = round(cur_t, 3)

        tokens = text.split()
        ws = [weight(tok) for tok in tokens]
        tw = sum(ws)
        wt = cur_t + pad_edge * 0.35
        speech_dur = max(0.15, seg_dur - pad_edge * 0.7)
        for tok, wgt in zip(tokens, ws):
            wdur = speech_dur * (wgt / tw)
            words_out.append({
                "w": tok,
                "s": round(wt, 3),
                "e": round(wt + wdur, 3),
                "accent": tok in ACCENT_WORDS,
            })
            wt += wdur

        chunks.append(seg)
        cur_t += seg_dur

        pn = int(round(pause_after * SR))
        chunks.append(np.zeros(pn, dtype=np.float32))
        cur_t += pn / SR

    full_audio = np.concatenate(chunks)
    pk = float(np.max(np.abs(full_audio)))
    if pk > 1e-6:
        full_audio = full_audio * (0.88 / pk)

    total_dur = len(full_audio) / SR
    beats["total_dur"] = round(total_dur, 3)
    beats["total_frames"] = int(round(total_dur * 30))

    wav_path = os.path.join(HERE, "voice.wav")
    write_wav(wav_path, full_audio)

    with open(os.path.join(HERE, "words.json"), "w", encoding="utf-8") as f:
        json.dump(words_out, f, ensure_ascii=False, indent=2)

    with open(os.path.join(HERE, "timeline.json"), "w", encoding="utf-8") as f:
        json.dump(beats, f, ensure_ascii=False, indent=2)

    print(f"Wrote processed German voiceover: {wav_path}")
    print(f"Duration: {total_dur:.2f}s ({beats['total_frames']} frames @ 30fps) | Words: {len(words_out)} ({len(words_out)/total_dur:.2f} w/s)")
    for k, v in beats.items():
        print(f"  {k:20s}: {v}")


if __name__ == "__main__":
    main()
