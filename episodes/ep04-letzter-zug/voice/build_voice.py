#!/usr/bin/env python3
"""
Synthesizes expressive Russian male neural narration locally via Piper TTS (ru_RU-dmitri-medium)
with per-beat tempo control + Ep01-style tight inter-sentence silence trimming,
and emits:
  - episodes/ep04-letzter-zug/voice/voice.wav   (48 kHz mono 24-bit)
  - episodes/ep04-letzter-zug/voice/words.json  (exact word timings + accents)
  - episodes/ep04-letzter-zug/voice/timeline.json (exact beat markers)
"""
import json
import os
import re
import sys
import numpy as np
from scipy import signal
from piper_tts import PiperVoice, SynthesisConfig

HERE = os.path.dirname(os.path.abspath(__file__))
EP_DIR = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(EP_DIR))
sys.path.insert(0, os.path.join(ROOT, "scripts", "audio"))
from dsp import SR, write_wav

MODEL_PATH = "/Users/vanluv/.gemini/antigravity/brain/686476ec-98b5-4d96-b510-329d38fc808b/scratch/piper_voices/ru_RU-dmitri-medium.onnx"

# (beat_tag, spoken_text, subtitle_text, length_scale, pause_after_s)
# Lower length_scale = faster/punchier; higher = slower/chilling
SEGMENTS = [
    ("hook_train",
     "Представь: ты едешь на последнем поезде метро — но он пролетает мимо твоей станции.",
     "Представь: ты едешь на последнем поезде метро – но он пролетает мимо твоей станции.",
     0.88, 0.16),
    ("faster",
     "Всё быстрее.",
     "Всё быстрее.",
     0.92, 0.22),
    ("doors_locked",
     "Двери заблокированы. Над головой мигает табло: без остановок.",
     "Двери заблокированы. Над головой мигает табло: БЕЗ ОСТАНОВОК.",
     0.90, 0.20),
    ("empty_cab",
     "Ты бежишь к кабине машиниста — а там никого нет. Кабина пуста.",
     "Ты бежишь к кабине машиниста – а там никого нет. Кабина пуста.",
     0.90, 0.20),
    ("brake_jammed",
     "Ты изо всех сил дёргаешь стоп-кран — но рычаг заклинило.",
     "Ты изо всех сил дёргаешь стоп-кран – но рычаг заклинило.",
     0.89, 0.24),
    ("passengers_turn",
     "Ты оборачиваешься. В вагоне сидят ещё шесть человек. Но никто не кричит. Никто даже не поднимает глаз.",
     "Ты оборачиваешься. В вагоне сидят ещё 6 человек. Но никто не кричит. Никто даже не поднимает глаз.",
     0.93, 0.20),
    ("wave_woman",
     "Все спокойно смотрят в телефоны, будто ничего не происходит. Ты машешь женщине прямо перед лицом — она даже не моргает.",
     "Все спокойно смотрят в телефоны, будто ничего не происходит. Ты машешь женщине прямо перед лицом – она даже не моргает.",
     0.92, 0.26),
    ("window_freeze",
     "И вдруг ты замираешь. Ты смотришь в тёмное стекло вагона.",
     "И вдруг ты замираешь. Ты смотришь в тёмное стекло вагона.",
     0.97, 0.24),
    ("no_reflection",
     "В отражении сидят все шестеро. Кроме тебя. Ты поднимаешь руку — в стекле пусто.",
     "В отражении сидят все шестеро. Кроме тебя. Ты поднимаешь руку – в стекле ПУСТО.",
     1.00, 0.34),
    ("phone_news",
     "Твой взгляд падает на экран телефона рядом. Срочная новость: двадцать три четырнадцать — обвал в тоннеле. Семь погибших.",
     "Твой взгляд падает на экран телефона рядом. Срочная новость: 23:14 – обвал в тоннеле. 7 погибших.",
     0.92, 0.22),
    ("clock_2312",
     "Ты вскидываешь глаза на часы над дверью. Двадцать три двенадцать. Осталось ровно две минуты.",
     "Ты вскидываешь глаза на часы над дверью. 23:12. Осталось ровно 2 минуты.",
     0.89, 0.22),
    ("epiphany_smash",
     "И тут до тебя доходит: ты их единственный шанс! Ты разбиваешь стекло аварийной разблокировки и всем весом наваливаешься на рычаг.",
     "И тут до тебя доходит: ты их единственный шанс! Ты разбиваешь стекло аварийной разблокировки и всем весом наваливаешься на рычаг.",
     0.86, 0.18),
    ("sparks_scream",
     "Летят искры. Тормоза визжат. Двадцать три тринадцать…",
     "Летят искры. Тормоза визжат. 23:13…",
     0.88, 0.22),
    ("count_5", "Пять.", "5.", 0.96, 0.32),
    ("count_4", "Четыре.", "4.", 0.96, 0.32),
    ("count_3", "Три.", "3.", 0.98, 0.44),
    ("train_stops",
     "Поезд замирает — в двух метрах от рухнувшего тоннеля.",
     "Поезд замирает – в 2 метрах от рухнувшего тоннеля.",
     0.96, 0.24),
    ("doors_escape",
     "Двери с шипением открываются. Шестеро пассажиров приходят в себя и живыми выбегают на перрон.",
     "Двери с шипением открываются. 6 пассажиров приходят в себя и живыми выбегают на перрон.",
     0.91, 0.18),
    ("doors_shut",
     "Ты шагаешь за ними — но двери захлопываются прямо перед твоим лицом.",
     "Ты шагаешь за ними – но двери захлопываются прямо перед твоим лицом.",
     0.92, 0.46),
    ("platform_monitor",
     "Снаружи на огромном табло станции новость вдруг меняется прямо на глазах. Из семи погибших — шесть выживших.",
     "Снаружи на огромном табло станции новость вдруг меняется прямо на глазах. Из 7 погибших – 6 выживших.",
     0.96, 0.24),
    ("one_victim",
     "И лишь одна жертва — неизвестный у стоп-крана.",
     "И лишь 1 жертва – неизвестный у стоп-крана.",
     1.02, 0.36),
    ("final_window",
     "Ты снова смотришь в тёмное стекло. И наконец понимаешь, почему у тебя не было отражения.",
     "Ты снова смотришь в тёмное стекло. И наконец понимаешь, почему у тебя не было отражения.",
     1.02, 0.36),
    ("final_question",
     "А ты бы всё равно дёрнул стоп-кран?",
     "А ты бы всё равно дёрнул стоп-кран?",
     1.02, 0.80),
]

ACCENT_WORDS = {
    "метро", "быстрее.", "БЕЗ", "ОСТАНОВОК.", "пуста.", "заклинило.",
    "6", "моргает.", "Кроме", "тебя.", "ПУСТО.", "23:14", "7", "погибших.",
    "23:12.", "2", "минуты.", "шанс!", "искры.", "23:13…", "5.", "4.", "3.",
    "живыми", "захлопываются", "выживших.", "1", "жертва",
    "отражения.", "стоп-кран?",
}


def trim_silence(x: np.ndarray, thresh: float = 0.014, pad_s: float = 0.025) -> np.ndarray:
    amp = np.abs(x)
    idx = np.where(amp > thresh)[0]
    if len(idx) == 0:
        return x
    pad = int(pad_s * SR)
    i0 = max(0, int(idx[0]) - pad)
    i1 = min(len(x), int(idx[-1]) + pad)
    seg = x[i0:i1].copy()
    fn = min(int(0.010 * SR), len(seg) // 4)
    if fn > 1:
        ramp = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fn))
        seg[:fn] *= ramp
        seg[-fn:] *= ramp[::-1]
    return seg


def syllable_weight(w: str) -> float:
    if w in ("23:14", "23:12.", "23:13…"):
        return 6.5
    if w in ("6", "7", "2", "5.", "4.", "3.", "1"):
        return 2.4
    clean = re.sub(r"[^а-яА-ЯёЁa-zA-Z0-9]", "", w)
    vowels = len(re.findall(r"[аеёиоуыэюяАЕЁИОУЫЭЮЯaeiouy]", clean))
    return max(1.2, vowels * 1.15 + len(clean) * 0.14)


def broadcast_eq(x: np.ndarray) -> np.ndarray:
    # Clean 75Hz rumble HPF + slight warm low-mid presence for narrative thriller feel
    sos_hp = signal.butter(2, 75.0 / (SR * 0.5), btype="high", output="sos")
    y = signal.sosfilt(sos_hp, x)
    # Subtle broadcast presence boost around 2.8 kHz
    b_pk, a_pk = signal.iirpeak(2800.0 / (SR * 0.5), Q=1.4)
    y = y + 0.14 * signal.lfilter(b_pk, a_pk, y)
    return y.astype(np.float32)


def main():
    voice = PiperVoice.load(MODEL_PATH)
    chunks = []
    words_out = []
    beats = {}

    # Tight 0.08s lead-in so hook hits IMMEDIATELY!
    cur_t = 0.08
    chunks.append(np.zeros(int(cur_t * SR), dtype=np.float32))

    for tag, spoken, sub_text, lscale, pause_after in SEGMENTS:
        syn_cfg = SynthesisConfig(
            length_scale=lscale,
            noise_scale=0.62,
            noise_w_scale=0.78,
            sentence_silence=0.14,
        )
        parts = []
        src_sr = 22050
        for ch in voice.synthesize(spoken, syn_config=syn_cfg):
            src_sr = ch.sample_rate
            parts.append(ch.audio_float_array)
        raw = np.concatenate(parts) if parts else np.zeros(src_sr // 4, dtype=np.float32)
        # Resample cleanly to 48 kHz
        n_out = int(round(len(raw) * SR / src_sr))
        arr = signal.resample_poly(raw, SR, src_sr).astype(np.float32)
        if len(arr) > n_out:
            arr = arr[:n_out]

        trimmed = trim_silence(arr)
        seg_dur = len(trimmed) / SR
        beats[tag] = round(cur_t, 3)

        tokens = sub_text.split()
        ws = [syllable_weight(tok) for tok in tokens]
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

        chunks.append(trimmed)
        cur_t += seg_dur

        pause_n = int(round(pause_after * SR))
        chunks.append(np.zeros(pause_n, dtype=np.float32))
        cur_t += pause_n / SR

    full_audio = broadcast_eq(np.concatenate(chunks))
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

    print(f"Generated Russian voiceover: {wav_path}")
    print(f"Duration: {total_dur:.2f}s ({beats['total_frames']} frames @ 30fps) | Words: {len(words_out)} ({len(words_out)/total_dur:.2f} w/s)")
    for k, v in beats.items():
        print(f"  {k:20s}: {v}")


if __name__ == "__main__":
    main()
