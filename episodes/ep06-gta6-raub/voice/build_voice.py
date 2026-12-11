#!/usr/bin/env python3
"""
Synthesizes expressive Russian male neural narration locally via Piper TTS (ru_RU-dmitri-medium)
for ep06-gta6-raub (Russian first review pass before German ElevenLabs swap via tighten_voice_de.py).
Emits:
  - episodes/ep06-gta6-raub/voice/voice.wav
  - episodes/ep06-gta6-raub/voice/words.json
  - episodes/ep06-gta6-raub/voice/timeline.json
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
SEGMENTS = [
    # === ACT 1: NEON COUNTDOWN HOOK & VANISHING CITY (~0–22s) ===
    ("hook_midnight",
     "Ровно в ноль-ноль выходит Джи-Ти-Эй шесть.",
     "Ровно в 00:00 выходит GTA 6.",
     0.85, 0.14),
    ("hook_police_gone",
     "И ровно за три минуты из твоего города исчезает вся полиция.",
     "И за 3 МИНУТЫ из города исчезает ВСЯ полиция.",
     0.86, 0.16),
    ("hook_catastrophe",
     "Сначала ты думаешь, что случилась катастрофа.",
     "Сначала ты думаешь, что случилась катастрофа.",
     0.87, 0.18),
    ("details_pivot",
     "Но потом замечаешь детали.",
     "Но потом замечаешь детали.",
     0.88, 0.14),
    ("spati_shutter",
     "Круглосуточный магазин опускает роллету — на картонке надпись: извините, Джи-Ти-Эй шесть.",
     "Магазин 24/7 опускает роллету: «Извините, GTA 6».",
     0.87, 0.18),
    ("delivery_cancel",
     "Все сервисы доставки отменяют заказы: ни одного курьера в радиусе двенадцати километров.",
     "Доставка ОТМЕНЯЕТ заказы: 0 курьеров в радиусе 12 км.",
     0.86, 0.16),
    ("tram_stop",
     "Даже трамвай просто встаёт посреди остановки — на табло светится: ушёл играть!",
     "Даже трамвай встаёт — на табло: «УШЁЛ ИГРАТЬ!»",
     0.87, 0.22),
    ("windows_neon",
     "И тут всё сходится. Каждое окно в городе мигает неоново-розовым.",
     "И тут всё сходится. Каждое окно мигает НЕОНОВО-РОЗОВЫМ.",
     0.88, 0.16),
    ("all_playing",
     "Весь город играет в Джи-Ти-Эй шесть.",
     "Весь город играет в GTA 6.",
     0.88, 0.20),

    # === ACT 2: BROKEN CONSOLE, HEIST PLAN & GHOST CITY (~22–42s) ===
    ("except_you",
     "Все — кроме тебя. Твоя приставка сгорела три недели назад.",
     "Все – КРОМЕ ТЕБЯ. Твоя приставка сгорела 3 недели назад.",
     0.90, 0.20),
    ("genius_idea",
     "Но вдруг в голове вспыхивает гениальная идея.",
     "Но вдруг вспыхивает ГЕНИАЛЬНАЯ идея.",
     0.87, 0.16),
    ("plan_math",
     "Полиции нет. Улицы пустые. А до магазина электроники — ровно двести метров.",
     "Полиции НЕТ. Улицы пустые. До «Тех-Арены» – 200 метров.",
     0.86, 0.20),
    ("gear_up",
     "Чёрная балаклава, ломик — и ты выходишь в город-призрак.",
     "Чёрная балаклава, ломик – ты выходишь в город-призрак.",
     0.86, 0.16),
    ("ghost_streets",
     "Ни одной машины. Ни одного прохожего.",
     "Ни одной машины. Ни одного прохожего.",
     0.88, 0.16),
    ("abandoned_cruiser",
     "Посреди перекрёстка мигает брошенная патрульная машина — кофе на крыше всё ещё дымится.",
     "На перекрёстке мигает брошенная патрульная – кофе на крыше ещё дымится.",
     0.87, 0.22),

    # === ACT 3: MID-ANOMALY — STICKY NOTE, EMPTY STORE & GUNFIRE (~42–59s) ===
    ("pry_backdoor",
     "В тёмном переулке ты отжимаешь ломиком заднюю стальную дверь Тех-Арены и ждёшь сирену.",
     "В переулке ты вскрываешь стальную дверь «Тех-Арены» и ждёшь сирену.",
     0.85, 0.24),
    ("nothing_alarm",
     "Тишина.",
     "ТИШИНА.",
     0.94, 0.22),
    ("sticky_note",
     "На красной панели сигнализации приклеен стикер: сигнализация выключена, не мешать.",
     "На панели сигнализации стикер: «СИГНАЛИЗАЦИЯ ВЫКЛ – НЕ МЕШАТЬ».",
     0.87, 0.18),
    ("empty_showroom",
     "Ты пробираешься к витринам с консолями — там абсолютно пусто.",
     "Ты подходишь к витринам с консолями – ПУСТО.",
     0.86, 0.16),
    ("empty_warehouse",
     "Бежишь на склад — тоже пусто!",
     "Бежишь на склад – ТОЖЕ ПУСТО!",
     0.85, 0.22),
    ("sudden_gunfire",
     "И вдруг за стальной дверью комнаты персонала гремят выстрелы и вой сирен.",
     "И вдруг за дверью «ПЕРСОНАЛ» гремят ВЫСТРЕЛЫ и сирены!",
     0.85, 0.28),

    # === ACT 4: BACKROOM TWIST & 0.9s DRAMATIC SILENCE (~59–81s) ===
    ("open_door",
     "Ты медленно нажимаешь на ручку — и замираешь.",
     "Ты медленно открываешь дверь – и ЗАМИРАЕШЬ.",
     0.90, 0.24),
    ("reveal_sofa",
     "На огромном диване сидят директор, два продавца, охранник… и трое полицейских в форме!",
     "На диване сидят директор, 2 продавца, охранник… и ТРОЕ полицейских!",
     0.88, 0.20),
    ("reveal_projector",
     "Перед ними — гигантский экран с Джи-Ти-Эй шесть.",
     "Перед ними – гигантский экран с GTA 6.",
     0.88, 0.34),
    # 0.9s dramatic silence drop happens across the tail of reveal_projector + cop_turn!
    ("cop_turn",
     "Один полицейский медленно поворачивается к тебе.",
     "Один полицейский медленно поворачивается к тебе.",
     0.92, 0.28),
    ("cop_inspect",
     "Смотрит на твою маску, на ломик… и спокойно говорит:",
     "Смотрит на маску, на ломик… и спокойно говорит:",
     0.92, 0.42),
    ("cop_line",
     "Брат, приходи завтра. У нас сейчас ограбление банка.",
     "«Брат, приходи завтра. У нас сейчас ограбление банка».",
     0.94, 0.34),

    # === ACT 5: CONTROLLER TOSS, CO-OP PAYOFF & VIRAL COMMENT HOOK (~81–101s) ===
    ("turn_leave",
     "Ты уже разворачиваешься уходить — как охранник кидает тебе светящийся геймпад.",
     "Ты уже уходишь – как охранник кидает тебе ГЕЙМПАД!",
     0.88, 0.18),
    ("guard_line",
     "Садись! Наш четвёртый вылетел — ты ведёшь машину для побега!",
     "«Садись! Наш 4-й вылетел – ты ведёшь машину для побега!»",
     0.88, 0.22),
    ("five_min_later",
     "Через пять минут ты уже грабишь магазин электроники — правда, теперь внутри Джи-Ти-Эй.",
     "Через 5 минут ты уже грабишь магазин – только внутри GTA 6!",
     0.88, 0.22),
    ("outside_irony",
     "А снаружи в ночном ветре качается взломанная дверь — директор этого даже не заметил.",
     "А снаружи качается взломанная дверь – директор этого даже НЕ ЗАМЕТИЛ.",
     0.90, 0.30),
    ("final_question",
     "Честно: ты бы украл приставку — или остался играть? Пиши в комментариях!",
     "Честно: ты бы УКРАЛ приставку или ОСТАЛСЯ играть? Пиши в комментариях!",
     0.91, 1.75),
]

ACCENT_WORDS = {
    "00:00", "GTA", "6.", "3", "МИНУТЫ", "ВСЯ", "24/7", "ОТМЕНЯЕТ", "0", "12",
    "«УШЁЛ", "ИГРАТЬ!»", "НЕОНОВО-РОЗОВЫМ.", "КРОМЕ", "ТЕБЯ.", "ГЕНИАЛЬНАЯ",
    "НЕТ.", "200", "ТИШИНА.", "«СИГНАЛИЗАЦИЯ", "ВЫКЛ", "ПУСТО.", "ТОЖЕ", "ПУСТО!",
    "ВЫСТРЕЛЫ", "ЗАМИРАЕШЬ.", "ТРОЕ", "банка».", "ГЕЙМПАД!", "4-й", "5", "6!",
    "НЕ", "ЗАМЕТИЛ.", "УКРАЛ", "ОСТАЛСЯ", "комментариях!",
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
    if w in ("00:00", "GTA", "24/7", "200", "12"):
        return 4.2
    if w in ("6.", "6!", "3", "0", "4-й", "5", "2"):
        return 2.2
    clean = re.sub(r"[^а-яА-ЯёЁa-zA-Z0-9]", "", w)
    vowels = len(re.findall(r"[аеёиоуыэюяАЕЁИОУЫЭЮЯaeiouy]", clean))
    return max(1.2, vowels * 1.15 + len(clean) * 0.14)


def broadcast_eq(x: np.ndarray) -> np.ndarray:
    sos_hp = signal.butter(2, 75.0 / (SR * 0.5), btype="high", output="sos")
    y = signal.sosfilt(sos_hp, x)
    b_pk, a_pk = signal.iirpeak(2800.0 / (SR * 0.5), Q=1.4)
    y = y + 0.14 * signal.lfilter(b_pk, a_pk, y)
    return y.astype(np.float32)


def main():
    voice = PiperVoice.load(MODEL_PATH)
    chunks = []
    words_out = []
    beats = {}

    # 0.04s start -> speech kicks in immediately at frame 1 (Top-10 pattern: 0.00-0.10s onset!)
    cur_t = 0.04
    chunks.append(np.zeros(int(cur_t * SR), dtype=np.float32))

    for tag, spoken, sub_text, lscale, pause_after in SEGMENTS:
        syn_cfg = SynthesisConfig(
            length_scale=lscale,
            noise_scale=0.62,
            noise_w_scale=0.78,
            sentence_silence=0.10,
        )
        parts = []
        src_sr = 22050
        for ch in voice.synthesize(spoken, syn_config=syn_cfg):
            src_sr = ch.sample_rate
            parts.append(ch.audio_float_array)
        raw = np.concatenate(parts) if parts else np.zeros(src_sr // 4, dtype=np.float32)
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
    beats["total_frames"] = int(np.ceil(total_dur * 30.0))

    out_wav = os.path.join(HERE, "voice.wav")
    write_wav(out_wav, full_audio[None, :])

    with open(os.path.join(HERE, "words.json"), "w", encoding="utf-8") as f:
        json.dump(words_out, f, ensure_ascii=False, indent=2)
    with open(os.path.join(HERE, "timeline.json"), "w", encoding="utf-8") as f:
        json.dump(beats, f, ensure_ascii=False, indent=2)

    print(f"Wrote {out_wav} | dur={total_dur:.2f}s ({beats['total_frames']}f) | words={len(words_out)} ({len(words_out)/(total_dur/60):.0f} wpm)")
    for k, v in beats.items():
        if k not in ("total_dur", "total_frames"):
            print(f"  {k:22s}: {v:6.2f}s (@{int(round(v*30)):4d})")


if __name__ == "__main__":
    main()
