#!/usr/bin/env python3
"""
Synthesizes frame-locked preview voiceover via Piper TTS for ep15-speer-und-schild
("Der Speer und der Schild"), locked 1:1 to every single one of the 47 hard-cut shots
of wBjro0wrHpI (88.63s @ 30fps), while emitting 100% German subtitles (`words.json`)
and exact 47-shot beat anchors (`timeline.json`) ready for final German ElevenLabs
voice swap (`tighten_voice_de.py`).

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

# Mandatory channel studio vocal signature (exact ep04/ep14 chain):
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

# Exact 47 shot start timestamps from reference wBjro0wrHpI (88.63s @ 30fps)
SHOT_TIMES = {
    "s01": 0.000,   # @0
    "s02": 1.000,   # @30
    "s03": 2.067,   # @62
    "s04": 3.267,   # @98
    "s05": 4.200,   # @126
    "s06": 5.267,   # @158
    "s07": 6.333,   # @190
    "s08": 8.400,   # @252
    "s09": 9.967,   # @299
    "s10": 12.333,  # @370
    "s11": 15.067,  # @452
    "s12": 17.767,  # @533
    "s13": 20.200,  # @606
    "s14": 20.833,  # @625
    "s15": 21.500,  # @645
    "s16": 25.333,  # @760
    "s17": 26.667,  # @800
    "s18": 27.800,  # @834
    "s19": 29.867,  # @896
    "s20": 31.933,  # @958
    "s21": 33.233,  # @997
    "s22": 33.967,  # @1019
    "s23": 39.067,  # @1172
    "s24": 39.867,  # @1196
    "s25": 42.333,  # @1270
    "s26": 43.667,  # @1310
    "s27": 45.000,  # @1350
    "s28": 46.400,  # @1392
    "s29": 56.600,  # @1698
    "s30": 58.267,  # @1748
    "s31": 60.867,  # @1826
    "s32": 63.867,  # @1916
    "s33": 64.933,  # @1948
    "s34": 66.200,  # @1986
    "s35": 67.133,  # @2014
    "s36": 67.733,  # @2032
    "s37": 68.133,  # @2044
    "s38": 70.400,  # @2112
    "s39": 71.333,  # @2140
    "s40": 72.133,  # @2164
    "s41": 73.200,  # @2196
    "s42": 76.267,  # @2288
    "s43": 79.533,  # @2386
    "s44": 80.667,  # @2420
    "s45": 82.800,  # @2484
    "s46": 84.400,  # @2532
    "s47": 86.200,  # @2586
    "total_dur": 88.633,
    "total_frames": 2659,
}

# (start_s, end_s, spoken_ru_preview, subtitle_de)
PHRASES = [
    # === ACT 1 (0.00–17.77s) ===
    (0.06, 2.02, "Один кузнец продал королю копьё,", "Ein Schmied verkaufte einem König einen Speer,"),
    (2.08, 3.22, "которое пробивает что угодно.", "der absolut alles durchbohrt."),
    (3.30, 4.16, "А его заклятому врагу —", "Und seinem Erzfeind –"),
    (4.22, 6.26, "щит, который невозможно пробить.", "einen Schild, den nichts durchdringen kann."),
    (6.38, 8.34, "Два королевства воевали уже сто лет.", "Zwei Königreiche führten schon seit 100 Jahren Krieg."),
    (8.44, 9.92, "И теперь каждый правитель был уверен,", "Und jetzt war jeder Herrscher überzeugt,"),
    (10.02, 12.24, "что именно он положит конец войне.", "dass genau ER diesen Krieg beendet."),
    (12.38, 15.00, "На рассвете десять тысяч солдат сошлись на одном поле.", "Bei Sonnenaufgang trafen 10.000 Soldaten auf einem Feld aufeinander."),
    (15.12, 17.70, "Первый король поднял копьё и приказал наступать.", "Der erste König hob den Speer und befahl den Angriff."),

    # === ACT 2 (17.77–33.23s) ===
    (17.82, 20.12, "Второй выставил щит и шагнул навстречу.", "Der zweite stellte den Schild vor sich und trat ihm entgegen."),
    (20.22, 21.46, "Казалось, ещё секунда — и всё решится.", "Noch eine Sekunde – und alles wäre entschieden."),
    (21.56, 25.24, "Но первый король внезапно остановил наступление.", "Doch plötzlich stoppte der erste König den Angriff."),
    (25.38, 27.72, "А что, если щит действительно невозможно пробить?", "Was, wenn man den Schild wirklich nicht durchbohren kann?"),
    (27.86, 29.78, "Второй тоже замер.", "Auch der zweite erstarrte."),
    (29.92, 33.16, "А вдруг копьё пронзает даже самый прочный металл?", "Was, wenn der Speer selbst das härteste Metall durchbohrt?"),

    # === ACT 3 (33.23–46.40s) ===
    (33.28, 35.22, "Прошёл день. Потом три.", "Ein Tag verging. Dann drei."),
    (35.34, 38.26, "А на седьмой день солдаты уже начали возмущаться.", "Und am siebten Tag begannen die Soldaten zu murren."),
    (38.36, 40.90, "Либо сражайтесь, либо отпустите нас домой!", "„Kämpft endlich – oder lasst uns nach Hause!“"),
    (41.15, 43.60, "Короли понимали: так больше продолжаться не может.", "Die Könige wussten: So kann es nicht weitergehen."),
    (43.72, 46.32, "Но каждый боялся первым проверить своё оружие.", "Doch jeder hatte Angst, seine Waffe als Erster zu testen."),

    # === ACT 4 (46.40–63.87s) ===
    (46.46, 50.70, "И тогда оба тайно отправили гонцов к одному человеку. К кузнецу.", "Also schickten beide heimlich Boten zu einem Mann: zum Schmied."),
    (50.86, 54.90, "Каждый задал одинаковый вопрос: что сильнее — копьё или щит?", "Jeder stellte dieselbe Frage: Was ist stärker – Speer oder Schild?"),
    (55.08, 56.54, "Кузнец даже не задумался.", "Der Schmied überlegte keine Sekunde."),
    (56.66, 58.20, "И передал обоим один ответ:", "Und gab beiden genau dieselbe Antwort:"),
    (58.36, 60.50, "Нападайте — и узнаете.", "„Greift an – und findet es heraus.“"),
    (60.94, 63.78, "На следующее утро короли снова встретились перед своими армиями.", "Am nächsten Morgen trafen die Könige wieder vor ihren Armeen aufeinander."),

    # === ACT 5 (63.87–88.63s) ===
    (63.92, 64.88, "Один поднял копьё,", "Der eine hob den Speer,"),
    (64.98, 66.14, "другой закрылся щитом.", "der andere deckte sich mit dem Schild."),
    (66.24, 68.06, "Один шаг. Второй.", "Ein Schritt. Ein zweiter."),
    (68.20, 70.32, "Между ними оставалось совсем немного…", "Zwischen ihnen blieb kaum noch Platz…"),
    (70.44, 73.12, "но ни один так и не решился нанести удар!", "doch keiner von beiden wagte es, zuzuschlagen!"),
    (73.28, 76.20, "А всё потому, что кузнец знал то, чего не знали короли:", "Und das alles nur, weil der Schmied etwas wusste, was die Könige nicht wussten:"),
    (76.34, 79.46, "И копьё, и щит он изготовил из самого обычного железа!", "Sowohl den Speer als auch den Schild schmiedete er aus ganz gewöhnlichem Eisen!"),
    (79.60, 80.62, "Никакой магии.", "Keine Magie."),
    (80.74, 82.72, "Никакого непобедимого оружия.", "Keine unbesiegbare Waffe."),
    (82.88, 86.10, "Он просто заставил каждого короля поверить, что у противника есть оружие,", "Er hat einfach jeden König glauben lassen, dass sein Gegner eine Waffe besitzt,"),
    (86.26, 88.35, "способное его уничтожить.", "die ihn vernichten kann."),
]

ACCENT_WORDS = {
    "Speer,", "Speer", "Schild,", "Schild", "100", "ER", "10.000", "Angriff.",
    "Sekunde", "stoppte", "erstarrte.", "siebten", "„Kämpft", "Hause!“",
    "Angst,", "Schmied.", "stärker", "„Greift", "heraus.“", "zuzuschlagen!",
    "Eisen!", "Magie.", "unbesiegbare", "Waffe", "vernichten",
}


def syllable_weight(word: str) -> float:
    clean = re.sub(r"[^a-zA-ZäöüÄÖÜß0-9]", "", word)
    vowels = re.findall(r"[aeiouyäöüAEIOUYÄÖÜ]+", clean)
    w = max(1.0, float(len(vowels)) * 1.15 + len(clean) * 0.14)
    if word.endswith((".", "!", "?", ":")):
        w += 0.9
    elif word.endswith((",", "–", "—", "…")):
        w += 0.45
    return w


def trim_silence(arr: np.ndarray, thresh: float = 0.008) -> np.ndarray:
    idx = np.where(np.abs(arr) > thresh)[0]
    if len(idx) == 0:
        return arr
    pad = int(0.015 * SR)
    return arr[max(0, idx[0] - pad) : min(len(arr), idx[-1] + pad)]


def time_stretch_ffmpeg(audio_f32: np.ndarray, factor: float) -> np.ndarray:
    factor = max(0.70, min(1.55, factor))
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
    total_dur = SHOT_TIMES["total_dur"]
    total_n = int(round(total_dur * SR))
    full_narr = np.zeros(total_n, dtype=np.float32)
    words_out = []

    for s0, s1, spoken, sub_text in PHRASES:
        win_dur = max(0.45, s1 - s0)
        syn_cfg = SynthesisConfig(
            length_scale=0.88,
            noise_scale=0.62,
            noise_w_scale=0.78,
            sentence_silence=0.04,
        )
        parts = []
        src_sr = 22050
        for ch in voice_m.synthesize(spoken, syn_config=syn_cfg):
            src_sr = ch.sample_rate
            parts.append(ch.audio_float_array)
        raw = np.concatenate(parts) if parts else np.zeros(src_sr // 4, dtype=np.float32)
        arr = signal.resample_poly(raw, SR, src_sr).astype(np.float32)
        trimmed = trim_silence(arr)
        raw_dur = len(trimmed) / SR

        if raw_dur > win_dur * 0.98:
            trimmed = time_stretch_ffmpeg(trimmed, raw_dur / (win_dur * 0.95))
        elif raw_dur < win_dur * 0.62 and len(spoken) > 14:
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
            full_narr[i0 : i0 + n] += clip

        tokens = sub_text.split()
        ws = [syllable_weight(tok) for tok in tokens]
        tw = sum(ws)
        wt = s0
        disp_dur = max(seg_dur, min(win_dur * 0.96, seg_dur + 0.14))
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
    speech_mask = np.abs(styled_narr) > 0.006
    rms = float(np.sqrt(np.mean(styled_narr[speech_mask] ** 2)) + 1e-9) if np.any(speech_mask) else 0.1
    combined = np.clip(styled_narr * (0.145 / rms), -0.95, 0.95)

    out_wav = os.path.join(HERE, "voice.wav")
    write_wav(out_wav, np.vstack([combined, combined]))

    with open(os.path.join(HERE, "words.json"), "w", encoding="utf-8") as f:
        json.dump(words_out, f, ensure_ascii=False, indent=2)
    with open(os.path.join(HERE, "timeline.json"), "w", encoding="utf-8") as f:
        json.dump(SHOT_TIMES, f, ensure_ascii=False, indent=2)

    print(f"Wrote {out_wav} ({total_dur:.2f}s, {len(words_out)} words, {len(SHOT_TIMES)} beats)")


if __name__ == "__main__":
    main()
