#!/usr/bin/env python3
"""
Synthesizes frame-locked preview voiceover via Piper TTS (ru_RU-dmitri-medium)
for ep13-hacker-geist ("Der Geist im FBI"), locked 1:1 to every single one of
the 62 hard-cut shots of TWEeVM-y1jE (106.09s @ 30fps), while emitting 100%
German subtitles (`words.json`) and exact 62-shot beat anchors (`timeline.json`)
ready for final German ElevenLabs voice swap (`tighten_voice_de.py`).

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

MODEL_PATH = os.path.expanduser("~/.local/share/piper-voices/ru_RU-dmitri-medium.onnx")

# Mandatory channel studio vocal signature (exact ep04/ep12 chain):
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

# Exact 62 shot start timestamps from ref.mp4 (106.09s @ 30fps) so every act
# compares 1:1 frame-by-frame with the original reference!
SHOT_TIMES = {
    "s01": 0.000,   # @0
    "s02": 2.333,   # @70
    "s03": 6.000,   # @180
    "s04": 8.467,   # @254
    "s05": 10.400,  # @312
    "s06": 11.533,  # @346
    "s07": 12.267,  # @368
    "s08": 13.067,  # @392
    "s09": 13.900,  # @417
    "s10": 15.933,  # @478
    "s11": 17.700,  # @531
    "s12": 18.767,  # @563
    "s13": 20.000,  # @600
    "s14": 20.567,  # @617
    "s15": 22.233,  # @667
    "s16": 23.167,  # @695
    "s17": 24.933,  # @748
    "s18": 26.067,  # @782
    "s19": 27.667,  # @830
    "s20": 29.200,  # @876
    "s21": 31.067,  # @932
    "s22": 33.267,  # @998
    "s23": 36.267,  # @1088
    "s24": 38.433,  # @1153
    "s25": 40.100,  # @1203
    "s26": 41.000,  # @1230
    "s27": 42.267,  # @1268
    "s28": 44.100,  # @1323
    "s29": 45.233,  # @1357
    "s30": 46.433,  # @1393
    "s31": 47.100,  # @1413
    "s32": 48.967,  # @1469
    "s33": 50.267,  # @1508
    "s34": 52.767,  # @1583
    "s35": 54.667,  # @1640
    "s36": 56.200,  # @1686
    "s37": 57.333,  # @1720
    "s38": 58.700,  # @1761
    "s39": 60.600,  # @1818
    "s40": 62.167,  # @1865
    "s41": 64.100,  # @1923
    "s42": 65.233,  # @1957
    "s43": 66.200,  # @1986
    "s44": 67.633,  # @2029
    "s45": 69.333,  # @2080
    "s46": 71.967,  # @2159
    "s47": 75.167,  # @2255
    "s48": 79.933,  # @2398
    "s49": 81.067,  # @2432
    "s50": 81.800,  # @2454
    "s51": 84.367,  # @2531
    "s52": 86.500,  # @2595
    "s53": 88.333,  # @2650
    "s54": 88.733,  # @2662
    "s55": 90.167,  # @2705
    "s56": 91.533,  # @2746
    "s57": 94.033,  # @2821
    "s58": 94.633,  # @2839
    "s59": 96.033,  # @2881
    "s60": 98.333,  # @2950
    "s61": 101.633, # @3049
    "s62": 103.100, # @3093
    "total_dur": 106.090,
}

# Spoken phrases mapped to exact target [start_s, end_s] windows matching the reference!
# (start_s, end_s, spoken_ru_preview, subtitle_de)
PHRASES = [
    # === ACT 1 (0.00–26.07s) ===
    (0.05, 2.25, "ФБР поставило тебя перед выбором:", "Das FBI stellt dich vor eine Wahl:"),
    (2.35, 5.85, "десять лет тюрьмы или поймать самого опасного хакера в мире.", "10 Jahre Knast – oder den gefährlichsten Hacker der Welt schnappen."),
    (6.05, 8.35, "Проблема в том, что этот хакер — ты.", "Das Problem ist nur: Dieser Hacker bist DU."),
    (8.50, 10.25, "В сети тебя знают как Призрака.", "Im Netz kennen sie dich als „Geist“."),
    (10.42, 13.75, "Ты взламывал банки, биржи и правительственные серверы.", "Du hast Banken gehackt, Börsen und Regierungsserver."),
    (13.95, 15.85, "Но однажды прокололся на полной ерунде —", "Doch eines Tages hast du einen dummen Fehler gemacht –"),
    (15.95, 18.70, "взломал сайт доставки ради бесплатной пиццы.", "du hast eine Lieferseite gehackt, für kostenlose Pizza."),
    (18.80, 20.50, "ФБР нашло адрес заказа.", "Das FBI hat die Lieferadresse gefunden."),
    (20.60, 23.10, "Агенты решили, что поймали обычного мелкого мошенника,", "Die Agenten dachten, sie hätten einen kleinen Betrüger erwischt –"),
    (23.20, 24.80, "и предложили сделку.", "und machten dir einen Deal."),
    (24.98, 26.02, "Теперь у тебя пропуск,", "Jetzt hast du einen Ausweis,"),

    # === ACT 2 (26.07–47.10s) ===
    (26.10, 27.60, "зарплата и напарница —", "Gehalt und eine Partnerin –"),
    (27.70, 30.95, "агент Нора, которая восемь лет охотится за Призраком.", "Agentin Nora, die seit 8 Jahren den Geist jagt."),
    (31.12, 33.18, "На стене её кабинета — все твои взломы.", "An ihrer Bürowand hängen alle deine Hacks."),
    (33.32, 36.05, "А посередине — силуэт со знаком вопроса.", "Und in der Mitte – eine Silhouette mit Fragezeichen."),
    (36.32, 38.32, "Первую неделю ты водишь ФБР за нос.", "Die erste Woche führst du das FBI an der Nase herum."),
    (38.48, 40.92, "Подбрасываешь ложные следы в Канаде и Корее,", "Du legst falsche Spuren in Kanada und Korea –"),
    (41.05, 43.95, "а ночью от имени Призрака издеваешься над агентами.", "und nachts verspottest du die Agenten als Geist."),
    (44.15, 45.18, "Начальство довольно.", "Die Chefs sind begeistert."),
    (45.28, 46.98, "Тебе даже выписывают премию.", "Sie zahlen dir sogar eine Prämie."),

    # === ACT 3 (47.10–64.10s) ===
    (47.15, 50.15, "Но однажды Нора показывает тебе новую улику из Канады.", "Doch eines Tages zeigt Nora dir eine neue Spur aus Kanada."),
    (50.32, 52.68, "Ты машинально говоришь: это подделка.", "Du sagst automatisch: „Das ist eine Fälschung.“"),
    (52.82, 54.55, "Она медленно поднимает глаза.", "Sie hebt langsam den Blick."),
    (54.72, 56.05, "Откуда ты знаешь?", "„Woher weißt du das?“"),
    (56.25, 57.25, "Ты замираешь.", "Du erstarrst."),
    (57.40, 58.55, "Интуиция.", "„Intuition.“"),
    (58.78, 60.50, "Нора несколько секунд смотрит на тебя.", "Nora starrt dich ein paar Sekunden an."),
    (60.65, 62.08, "Потом молча закрывает папку.", "Dann klappt sie wortlos die Akte zu."),
    (62.22, 63.95, "Ты уверен, что выкрутился.", "Du bist sicher, du hast dich rausgeredet."),

    # === ACT 4 (64.10–79.93s) ===
    (64.18, 66.10, "В пятницу Нора вручает тебе конверт.", "Am Freitag reicht Nora dir einen Umschlag."),
    (66.25, 67.55, "Завтра секретный рейд.", "„Morgen geheimer Zugriff."),
    (67.68, 69.20, "Адрес никому не сообщать.", "Die Adresse niemandem verraten.“"),
    (69.40, 71.70, "Внутри написано: Сеул.", "Drinnen steht: „Seoul“."),
    (72.05, 75.02, "Вечером ты решаешь снова посмеяться над ФБР.", "Abends beschließt du, das FBI noch einmal auszulachen."),
    (75.25, 79.65, "От имени Призрака отправляешь сообщение: Удачи в Сеуле. Меня там не будет.", "Als Geist schickst du eine Nachricht: „Viel Glück in Seoul. Ich bin nicht dort.“"),

    # === ACT 5 (79.93–106.09s) ===
    (80.00, 81.72, "А утром Нора вызывает тебя в кабинет.", "Doch am Morgen ruft Nora dich in ihr Büro."),
    (81.88, 84.22, "На столе лежат сорок конвертов.", "Auf dem Tisch liegen 40 Umschläge."),
    (84.42, 86.42, "Вчера я каждому сотруднику дала разный адрес.", "„Gestern habe ich jedem Mitarbeiter eine andere Adresse gegeben."),
    (86.58, 88.20, "Все они были выдуманными.", "Alle waren erfunden.“"),
    (88.36, 90.08, "Она открывает сообщение Призрака.", "Sie öffnet die Nachricht des Geistes."),
    (90.22, 92.60, "Сеул был только в твоём конверте.", "„Seoul stand nur in DEINEM Umschlag.“"),
    (93.10, 94.55, "Ты медленно смотришь на дверь.", "Du blickst langsam zur Tür."),
    (94.68, 95.88, "Щёлкает замок.", "Das Schloss klickt."),
    (96.10, 98.25, "Нора поворачивает доску расследования к тебе.", "Nora dreht die Ermittlungstafel zu dir um."),
    (98.40, 101.50, "Вместо знака вопроса теперь висит твоя фотография.", "Statt des Fragezeichens hängt dort jetzt dein Foto."),
    (101.70, 102.98, "Она улыбается.", "Sie lächelt."),
    (103.18, 105.65, "Поздравляю. Ты всё-таки поймал Призрака.", "„Glückwunsch. Du hast den Geist doch noch gefangen.“"),
]

ACCENT_WORDS = {
    "FBI", "10", "Knast", "Hacker", "DU.", "„Geist“.", "Banken", "Börsen",
    "Regierungsserver.", "Pizza.", "Deal.", "Ausweis,", "Nora,", "8", "Geist",
    "Fragezeichen.", "Kanada", "Korea", "Prämie.", "Fälschung.“", "weißt",
    "erstarrst.", "„Intuition.“", "Umschlag.", "„Seoul“.", "Seoul.", "40",
    "Umschläge.", "erfunden.“", "DEINEM", "Schloss", "klickt.", "Foto.",
    "„Glückwunsch.", "gefangen.“",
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
    if w in ("10", "8", "40", "FBI", "DU."):
        return 2.3
    clean = re.sub(r"[^a-zA-ZäöüÄÖÜß0-9]", "", w)
    vowels = len(re.findall(r"[aeiouyäöüAEIOUYÄÖÜ]", clean))
    return max(1.1, vowels * 1.15 + len(clean) * 0.14)


def time_stretch_ffmpeg(audio_f32: np.ndarray, factor: float) -> np.ndarray:
    """Adjust speed via ffmpeg atempo so phrase fits inside target window cleanly."""
    factor = max(0.70, min(1.45, factor))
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
    """Applies mandatory channel studio vocal signature via ffmpeg + soft tanh tape warmth."""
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
    voice = PiperVoice.load(MODEL_PATH)
    total_dur = SHOT_TIMES["total_dur"]
    total_n = int(round(total_dur * SR))
    full = np.zeros(total_n, dtype=np.float32)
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
        for ch in voice.synthesize(spoken, syn_config=syn_cfg):
            src_sr = ch.sample_rate
            parts.append(ch.audio_float_array)
        raw = np.concatenate(parts) if parts else np.zeros(src_sr // 4, dtype=np.float32)
        arr = signal.resample_poly(raw, SR, src_sr).astype(np.float32)
        trimmed = trim_silence(arr)
        raw_dur = len(trimmed) / SR

        # Gentle speed fit only if spoken exceeds window (never distort short lines)
        if raw_dur > win_dur * 0.98:
            trimmed = time_stretch_ffmpeg(trimmed, raw_dur / (win_dur * 0.96))
        elif raw_dur < win_dur * 0.62 and len(spoken) > 14:
            trimmed = time_stretch_ffmpeg(trimmed, max(0.84, raw_dur / (win_dur * 0.78)))

        seg_dur = len(trimmed) / SR
        i0 = int(round(s0 * SR))
        n = min(len(trimmed), total_n - i0)
        if n > 0:
            # Tiny 4ms fade edges
            fade = min(int(0.004 * SR), n // 4)
            clip = trimmed[:n].copy()
            if fade > 0:
                clip[:fade] *= np.linspace(0, 1, fade, dtype=np.float32)
                clip[-fade:] *= np.linspace(1, 0, fade, dtype=np.float32)
            full[i0 : i0 + n] += clip

        # Emit German subtitle words aligned cleanly across [s0, s0 + seg_dur]
        tokens = sub_text.split()
        ws = [syllable_weight(tok) for tok in tokens]
        tw = sum(ws)
        wt = s0
        disp_dur = max(seg_dur, min(win_dur * 0.94, seg_dur + 0.14))
        for tok, wgt in zip(tokens, ws):
            wdur = disp_dur * (wgt / tw)
            words_out.append({
                "w": tok,
                "s": round(wt, 3),
                "e": round(wt + wdur, 3),
                "accent": tok in ACCENT_WORDS,
            })
            wt += wdur

    styled = apply_studio_vocal_chain(full)
    # Normalize speech RMS cleanly
    speech_mask = np.abs(styled) > 0.006
    rms = float(np.sqrt(np.mean(styled[speech_mask] ** 2)) + 1e-9) if np.any(speech_mask) else 0.1
    styled = np.clip(styled * (0.145 / rms), -0.95, 0.95)

    out_wav = os.path.join(HERE, "voice.wav")
    write_wav(out_wav, np.vstack([styled, styled]))

    with open(os.path.join(HERE, "words.json"), "w", encoding="utf-8") as f:
        json.dump(words_out, f, ensure_ascii=False, indent=2)
    with open(os.path.join(HERE, "timeline.json"), "w", encoding="utf-8") as f:
        json.dump(SHOT_TIMES, f, ensure_ascii=False, indent=2)

    print(f"Wrote {out_wav} ({total_dur:.2f}s, {len(words_out)} words, {len(SHOT_TIMES)} beats)")


if __name__ == "__main__":
    main()
