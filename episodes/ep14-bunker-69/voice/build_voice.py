#!/usr/bin/env python3
"""
Synthesizes frame-locked preview voiceover via Piper TTS (ru_RU-dmitri-medium +
ru_RU-irina-medium intercom voice) for ep14-bunker-69 ("Bunker 69: 99 Frauen, 1 Mann"),
locked 1:1 to every single one of the 42 hard-cut shots of dScLKybLUtA (81.92s @ 30fps),
while emitting 100% German subtitles (`words.json`) and exact 42-shot beat anchors
(`timeline.json`) ready for final German ElevenLabs voice swap (`tighten_voice_de.py`).

Applies mandatory channel studio vocal signature chain:
  - Pitch/timbre shift -0.8 semitones (PITCH_FACTOR = 0.955, atempo = 1/0.955)
  - Broadcast EQ (+2.2dB @ 155Hz, -1.8dB @ 420Hz, +2.0dB @ 3.2kHz, HP 85Hz, LP 14.5kHz)
  - Dry-booth early reflections + optical compression + soft analog tape warmth (tanh(1.15))
"""
import json
import os
import re
import subprocess
import sys
import numpy as np
from scipy import signal
from piper_tts import PiperVoice, SynthesisConfig

HERE = os.path.dirname(os.path.abspath(__file__))
EP_DIR = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(EP_DIR))
sys.path.insert(0, os.path.join(ROOT, "scripts", "audio"))
from dsp import SR, write_wav

MODEL_MALE = os.path.expanduser("~/.local/share/piper-voices/ru_RU-dmitri-medium.onnx")
MODEL_FEMALE = os.path.expanduser("~/.local/share/piper-voices/ru_RU-irina-medium.onnx")

# Mandatory channel studio vocal signature (exact ep04/ep13 chain):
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

# Exact 42 shot start timestamps from reference.mp4 (81.92s @ 30fps) so every act
# compares 1:1 frame-by-frame with the original reference!
SHOT_TIMES = {
    "s01": 0.000,   # @0
    "s02": 2.933,   # @88
    "s03": 3.767,   # @113
    "s04": 5.333,   # @160
    "s05": 6.700,   # @201
    "s06": 8.333,   # @250
    "s07": 10.267,  # @308
    "s08": 12.267,  # @368
    "s09": 13.467,  # @404
    "s10": 14.500,  # @435
    "s11": 19.167,  # @575
    "s12": 21.267,  # @638
    "s13": 23.000,  # @690
    "s14": 25.067,  # @752
    "s15": 27.400,  # @822
    "s16": 30.133,  # @904
    "s17": 31.933,  # @958
    "s18": 33.133,  # @994
    "s19": 34.467,  # @1034
    "s20": 36.433,  # @1093
    "s21": 37.833,  # @1135
    "s22": 40.167,  # @1205
    "s23": 42.333,  # @1270
    "s24": 46.800,  # @1404
    "s25": 50.667,  # @1520
    "s26": 52.067,  # @1562
    "s27": 53.733,  # @1612
    "s28": 55.067,  # @1652
    "s29": 55.600,  # @1668
    "s30": 57.600,  # @1728
    "s31": 60.333,  # @1810
    "s32": 61.667,  # @1850
    "s33": 63.400,  # @1902
    "s34": 66.133,  # @1984
    "s35": 68.267,  # @2048
    "s36": 70.000,  # @2100
    "s37": 70.667,  # @2120
    "s38": 71.200,  # @2136
    "s39": 72.000,  # @2160
    "s40": 76.867,  # @2306
    "s41": 79.200,  # @2376
    "s42": 81.000,  # @2430
    "total_dur": 81.920,
    "total_frames": 2458,
}

# (start_s, end_s, spoken_ru_preview, subtitle_de, voice_mode)
# voice_mode: "narrator" | "intercom_f"
PHRASES = [
    # === ACT 1 (0.00–19.17s) ===
    (0.08, 3.68, "Ты единственный мужчина в бункере, где живут девяносто девять девушек.", "Du bist der einzige Mann in einem Bunker, in dem 99 Frauen leben.", "narrator"),
    (3.82, 5.26, "Еды и воды хватит на сто лет.", "Essen und Wasser reichen für 100 Jahre.", "narrator"),
    (5.38, 6.62, "Кажется, ты попал в рай.", "Es fühlt sich an wie das Paradies.", "narrator"),
    (6.76, 10.18, "В первый день ты знакомишься с девушками и планируешь свидания на неделю вперёд.", "Am ersten Tag lernst du sie kennen und planst Dates für die ganze Woche.", "narrator"),
    (10.34, 14.42, "На третий день две девушки узнают, что ты назначил им свидание на одно и то же время.", "Am dritten Tag merken zwei Frauen, dass du beide zur selben Zeit eingeladen hast.", "narrator"),
    (14.58, 19.04, "Через неделю ты впервые в жизни отказываешься от секса, потому что у тебя якобы болит голова.", "Nach einer Woche sagst du zum ersten Mal Nein zu Sex – wegen „Kopfschmerzen“.", "narrator"),

    # === ACT 2 (19.17–34.47s) ===
    (19.24, 22.90, "А ещё через неделю ты прячешься на складе, чтобы спокойно поиграть в компьютер.", "Noch eine Woche später versteckst du dich im Lager, um einfach mal in Ruhe zu zocken.", "narrator"),
    (23.08, 27.30, "Кстати, на кухне почему-то ежедневно готовят двести порций еды, хотя вас всего сто человек.", "Übrigens: In der Küche kochen sie jeden Tag 200 Portionen – obwohl ihr nur 100 Leute seid.", "narrator"),
    (27.52, 29.98, "Но сейчас тебя волнует совсем другое.", "Aber gerade hast du ganz andere Sorgen.", "narrator"),
    (30.20, 33.04, "Несколько девушек решили составить для тебя график свиданий.", "Ein paar Frauen erstellen für dich einen festen Date-Plan.", "narrator"),
    (33.20, 34.40, "Другие возмущаются.", "Die anderen regen sich auf:", "narrator"),

    # === ACT 3 (34.47–50.67s) ===
    (34.54, 36.34, "Он вам человек или племенной бык?", "„Ist er für euch ein Mensch oder ein Zuchtbulle?!“", "narrator"),
    (36.50, 37.76, "Начинается скандал.", "Ein handfester Skandal bricht los.", "narrator"),
    (37.90, 40.06, "Ты уже мечтаешь хотя бы об одном выходном.", "Du träumst nur noch von einem einzigen freien Tag.", "narrator"),
    (40.24, 42.24, "Но тут врач сообщает неприятную новость.", "Doch dann bringt die Ärztin eine schlechte Nachricht.", "narrator"),
    (42.40, 46.68, "Даже если у каждой девушки родится ребёнок, все они будут братьями и сёстрами по отцу.", "Selbst wenn jede Frau ein Kind bekommt – alle wären Geschwister durch denselben Vater.", "narrator"),
    (46.88, 50.52, "И у следующего поколения возникнут серьёзные проблемы с продолжением рода.", "Und die nächste Generation hätte massive genetische Probleme.", "narrator"),

    # === ACT 4 (50.67–66.13s) ===
    (50.74, 55.48, "Вечером на кухне ты замечаешь, как половину приготовленной еды отправляют по грузовому конвейеру за стену.", "Abends in der Küche merkst du, wie die Hälfte des Essens auf einem Förderband hinter die Wand fährt.", "narrator"),
    (55.66, 57.50, "Ты решаешь выяснить, кого там кормят.", "Du willst herausfinden, wen sie dort füttern.", "narrator"),
    (57.68, 61.54, "В конце технического коридора обнаруживается огромная дверь с номером шестьдесят восемь.", "Am Ende des Technik-Korridors steht eine riesige Tür – Nummer 68.", "narrator"),
    (61.74, 64.96, "Ты включаешь переговорное устройство и слышишь женский голос.", "Du drückst die Gegensprechanlage und hörst eine Frauenstimme:", "narrator"),
    (65.06, 66.08, "Здесь девяносто девять мужчин,", "„Hier sind 99 Männer –", "intercom_f"),

    # === ACT 5 (66.13–81.92s) ===
    (66.16, 68.18, "и я единственная девушка!", "und ich bin die einzige Frau!", "intercom_f"),
    (68.32, 69.92, "У вас есть другие женщины?", "Habt ihr noch andere Frauen?“", "intercom_f"),
    (70.06, 71.90, "Вы открываете шлюз с обеих сторон.", "Ihr öffnet die Schleuse von beiden Seiten.", "narrator"),
    (72.08, 74.98, "Один из мужчин узнаёт, в каких условиях ты прожил целый месяц.", "Einer der Männer erfährt, wie du den ganzen Monat gelebt hast.", "narrator"),
    (75.12, 76.78, "Брат, да ты же жил в раю!", "„Bruder, du hast doch im Paradies gelebt!“", "narrator"),
    (76.94, 79.16, "Ты кладёшь руку ему на плечо и что-то шепчешь ему на ухо.", "Du legst ihm die Hand auf die Schulter und flüsterst ihm etwas ins Ohr…", "narrator"),
    (79.24, 81.75, "Напиши в комментариях, что ты ему прошептал!", "Schreib in die Kommentare, was du ihm zugeflüstert hast!", "narrator"),
]

ACCENT_WORDS = {
    "99", "Frauen", "100", "Jahre.", "Paradies.", "Dates", "Woche.",
    "selben", "Nein", "Sex", "„Kopfschmerzen“.", "Lager,", "zocken.",
    "200", "Portionen", "100", "Date-Plan.", "Zuchtbulle?!“", "Skandal",
    "freien", "Tag.", "Ärztin", "Geschwister", "Vater.", "genetische",
    "Probleme.", "Förderband", "Wand", "68.", "Frauenstimme:", "Männer",
    "einzige", "Frau!", "Schleuse", "Paradies", "gelebt!“", "Ohr…",
    "Kommentare,", "zugeflüstert", "hast!",
}


def trim_silence(arr: np.ndarray, thresh: float = 0.010, pad_ms: float = 16.0) -> np.ndarray:
    nz = np.where(np.abs(arr) > thresh)[0]
    if len(nz) == 0:
        return arr
    pad = int(SR * pad_ms / 1000.0)
    i0 = max(0, int(nz[0]) - pad)
    i1 = min(len(arr), int(nz[-1]) + pad)
    return arr[i0:i1]


def syllable_weight(w: str) -> float:
    if w in ("99", "100", "200", "68."):
        return 2.4
    clean = re.sub(r"[^a-zA-ZäöüÄÖÜß0-9]", "", w)
    vowels = len(re.findall(r"[aeiouyäöüAEIOUYÄÖÜ]", clean))
    return max(1.1, vowels * 1.15 + len(clean) * 0.14)


def time_stretch_ffmpeg(audio_f32: np.ndarray, factor: float) -> np.ndarray:
    factor = max(0.70, min(1.48, factor))
    proc = subprocess.run(
        [
            "ffmpeg", "-y",
            "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "pipe:0",
            "-af", f"atempo={factor:.6f}",
            "-f", "f32le", "-ar", str(SR), "-ac", "1", "pipe:1",
            "-loglevel", "error",
        ],
        input=audio_f32.astype(np.float32).tobytes(),
        stdout=subprocess.PIPE,
        check=True,
    )
    return np.frombuffer(proc.stdout, dtype=np.float32).copy()


def apply_intercom_filter(audio_f32: np.ndarray) -> np.ndarray:
    sos = signal.butter(3, [420.0 / (SR * 0.5), 3400.0 / (SR * 0.5)], btype="band", output="sos")
    y = signal.sosfilt(sos, audio_f32).astype(np.float32)
    y = np.tanh(y * 1.8) * 0.85
    return y.astype(np.float32)


def apply_studio_vocal_chain(audio_f32: np.ndarray) -> np.ndarray:
    proc = subprocess.run(
        [
            "ffmpeg", "-y",
            "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "pipe:0",
            "-af", FFMPEG_VOCAL_CHAIN,
            "-f", "f32le", "-ar", str(SR), "-ac", "1", "pipe:1",
            "-loglevel", "error",
        ],
        input=audio_f32.astype(np.float32).tobytes(),
        stdout=subprocess.PIPE,
        check=True,
    )
    y = np.frombuffer(proc.stdout, dtype=np.float32).copy()
    if len(y) > len(audio_f32):
        y = y[: len(audio_f32)]
    elif len(y) < len(audio_f32):
        y = np.pad(y, (0, len(audio_f32) - len(y)))
    y = np.tanh(y * 1.15) / np.tanh(1.15)
    return y.astype(np.float32)


def main():
    voice_m = PiperVoice.load(MODEL_MALE)
    voice_f = PiperVoice.load(MODEL_FEMALE) if os.path.exists(MODEL_FEMALE) else voice_m
    total_dur = SHOT_TIMES["total_dur"]
    total_n = int(round(total_dur * SR))
    full_narr = np.zeros(total_n, dtype=np.float32)
    full_ic = np.zeros(total_n, dtype=np.float32)
    words_out = []

    for s0, s1, spoken, sub_text, mode in PHRASES:
        win_dur = max(0.45, s1 - s0)
        v = voice_f if mode == "intercom_f" else voice_m
        syn_cfg = SynthesisConfig(
            length_scale=0.88,
            noise_scale=0.62,
            noise_w_scale=0.78,
            sentence_silence=0.04,
        )
        parts = []
        src_sr = 22050
        for ch in v.synthesize(spoken, syn_config=syn_cfg):
            src_sr = ch.sample_rate
            parts.append(ch.audio_float_array)
        raw = np.concatenate(parts) if parts else np.zeros(src_sr // 4, dtype=np.float32)
        arr = signal.resample_poly(raw, SR, src_sr).astype(np.float32)
        trimmed = trim_silence(arr)
        raw_dur = len(trimmed) / SR

        if raw_dur > win_dur * 0.98:
            trimmed = time_stretch_ffmpeg(trimmed, raw_dur / (win_dur * 0.95))
        elif raw_dur < win_dur * 0.60 and len(spoken) > 14:
            trimmed = time_stretch_ffmpeg(trimmed, max(0.84, raw_dur / (win_dur * 0.78)))

        seg_dur = len(trimmed) / SR
        i0 = int(round(s0 * SR))
        n = min(len(trimmed), total_n - i0)
        if n > 0:
            fade = min(int(0.004 * SR), n // 4)
            clip = trimmed[:n].copy()
            if fade > 0:
                clip[:fade] *= np.linspace(0, 1, fade, dtype=np.float32)
                clip[-fade:] *= np.linspace(1, 0, fade, dtype=np.float32)
            if mode == "intercom_f":
                full_ic[i0 : i0 + n] += apply_intercom_filter(clip)
            else:
                full_narr[i0 : i0 + n] += clip

        tokens = sub_text.split()
        ws = [syllable_weight(tok) for tok in tokens]
        tw = sum(ws)
        wt = s0
        disp_dur = max(seg_dur, min(win_dur * 0.95, seg_dur + 0.14))
        for tok, wgt in zip(tokens, ws):
            wdur = disp_dur * (wgt / tw)
            words_out.append({
                "w": tok,
                "s": round(wt, 3),
                "e": round(wt + wdur, 3),
                "accent": tok in ACCENT_WORDS,
            })
            wt += wdur

    styled_narr = apply_studio_vocal_chain(full_narr)
    combined = styled_narr + full_ic * 0.88
    speech_mask = np.abs(combined) > 0.006
    rms = float(np.sqrt(np.mean(combined[speech_mask] ** 2)) + 1e-9) if np.any(speech_mask) else 0.1
    combined = np.clip(combined * (0.145 / rms), -0.95, 0.95)

    out_wav = os.path.join(HERE, "voice.wav")
    write_wav(out_wav, np.vstack([combined, combined]))

    with open(os.path.join(HERE, "words.json"), "w", encoding="utf-8") as f:
        json.dump(words_out, f, ensure_ascii=False, indent=2)
    with open(os.path.join(HERE, "timeline.json"), "w", encoding="utf-8") as f:
        json.dump(SHOT_TIMES, f, ensure_ascii=False, indent=2)

    print(f"Wrote {out_wav} ({total_dur:.2f}s, {len(words_out)} words, {len(SHOT_TIMES)} beats)")


if __name__ == "__main__":
    main()
