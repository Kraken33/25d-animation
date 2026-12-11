#!/usr/bin/env python3
"""
Synthesizes expressive Russian male neural narration locally via Piper TTS (ru_RU-dmitri-medium)
for ep07-die-zahl-eins ("Цифра «1» над головой"), then applies the mandatory channel studio
vocal signature chain (-0.8 semitones pitch/timbre shift with 1:1 tempo restore, broadcast EQ,
subtle dry-booth early reflections, optical compression, soft analog tape saturation).

Emits:
  - episodes/ep07-die-zahl-eins/voice/voice.wav
  - episodes/ep07-die-zahl-eins/voice/words.json
  - episodes/ep07-die-zahl-eins/voice/timeline.json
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

# Mandatory channel studio vocal signature (exact ep04/ep05 chain):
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

# (beat_tag, spoken_text, subtitle_text, length_scale, pause_after_s)
SEGMENTS = [
    # === ACT 1 — HOOK, WORLD RULE & LONELINESS (0–21s) ===
    ("hook_one",
     "Над каждой головой парит число — над твоей стоит единица.",
     "Над каждой головой парит число – над твоей ЕДИНИЦА.",
     0.78, 0.13),
    ("rule_life",
     "Оно показывает, сколько людей отдали бы за тебя жизнь.",
     "Оно показывает, сколько людей отдали бы за тебя ЖИЗНЬ.",
     0.79, 0.14),
    ("mia_38",
     "У твоей девушки Мии — тридцать восемь.",
     "У твоей девушки Мии – 38.",
     0.80, 0.13),
    ("tim_14",
     "У твоего лучшего друга Тима — четырнадцать.",
     "У лучшего друга Тима – 14.",
     0.80, 0.13),
    ("baker_5",
     "Даже у угрюмого пекаря на углу — пятёрка.",
     "Даже у угрюмого пекаря на углу – 5.",
     0.81, 0.15),
    ("your_pale_one",
     "А над тобой? Только эта бледная, одинокая единица.",
     "А над тобой? Только эта бледная, одинокая ЕДИНИЦА.",
     0.83, 0.16),
    ("invisible_crowd",
     "Сначала это больно. Ты идёшь среди чужих золотых чисел и чувствуешь себя невидимкой.",
     "Сначала это больно. Среди чужих золотых чисел ты чувствуешь себя невидимкой.",
     0.82, 0.15),
    ("then_smile",
     "Но потом ты улыбаешься — по крайней мере, ты точно знаешь, кто эта единственная душа.",
     "Но потом ты улыбаешься – ты точно знаешь, кто эта ЕДИНСТВЕННАЯ душа.",
     0.82, 0.18),

    # === ACT 2 — CAFE WARMTH & FIRST CRACK (21–37s) ===
    ("cafe_mia",
     "В уютном кафе Мия сжимает твою руку и смеётся: ради тебя я пройду сквозь огонь!",
     "В кафе Мия сжимает твою руку: «Ради тебя пройду сквозь ОГОНЬ!»",
     0.81, 0.15),
    ("cafe_tim",
     "Тим уверенно хлопает тебя по плечу: брат, мы двое против всего мира!",
     "Тим хлопает по плечу: «Брат, мы ДВОЕ против всего мира!»",
     0.81, 0.18),
    ("smile_fades",
     "И вдруг твоя улыбка медленно гаснет.",
     "И вдруг твоя улыбка медленно ГАСНЕТ.",
     0.86, 0.20),
    ("why_not_two",
     "Погоди… если оба говорят так уверенно — почему над тобой не двойка?",
     "Погоди… если оба так уверены – почему над тобой НЕ ДВОЙКА?",
     0.85, 0.22),

    # === ACT 3 — MID-ANOMALY: RAINY INTERSECTION & BLAZING WHITE "1" (37–55s) ===
    ("rain_crosswalk",
     "Через пять минут хлынул ливень. Вы втроём стоите у перекрёстка.",
     "Через 5 минут хлынул ЛИВЕНЬ. Вы втроём у перекрёстка.",
     0.79, 0.13),
    ("green_step",
     "Светофор щёлкает на зелёный. Ты делаешь шаг на мокрый асфальт —",
     "Светофор щёлкает на ЗЕЛЁНЫЙ. Ты делаешь шаг на мокрый асфальт –",
     0.78, 0.11),
    ("truck_red",
     "И вдруг на красный вылетает огромный грузовик!",
     "И вдруг на КРАСНЫЙ вылетает огромный ГРУЗОВИК!",
     0.76, 0.11),
    ("brakes_lights",
     "Визг тормозов! Ослепительные фары несутся прямо на тебя!",
     "Визг тормозов! Ослепительные фары несутся ПРЯМО НА ТЕБЯ!",
     0.76, 0.12),
    ("mia_tim_flee",
     "Мия вырывает руку и отпрыгивает назад! Тим каменеет на тротуаре!",
     "Мия вырывает руку и отпрыгивает! Тим КАМЕНЕЕТ на тротуаре!",
     0.77, 0.13),
    ("reflection_stays",
     "Никто в толпе не шевелится… но в мокрой витрине твоя единица не гаснет!",
     "Никто не шевелится… но в мокрой витрине твоя ЕДИНИЦА НЕ ГАСНЕТ!",
     0.79, 0.14),
    ("one_blazes",
     "Наоборот — она вспыхивает ослепительно белым светом!",
     "Наоборот – она вспыхивает ОСЛЕПИТЕЛЬНО БЕЛЫМ!",
     0.79, 0.16),

    # === ACT 4 — IMPACT, RESCUE & STRANGER'S FACE (55–74s) ===
    ("hands_shove",
     "Две сильные руки с размаху толкают тебя обратно на тротуар!",
     "Две сильные руки с размаху ТОЛКАЮТ тебя на тротуар!",
     0.77, 0.14),
    ("crash_rain",
     "Грохот металла. Визг шин. Ливень хлещет стеной.",
     "Грохот металла. Визг шин. Ливень хлещет стеной.",
     0.83, 0.18),
    ("crawl_puddles",
     "Дрожа, ты ползёшь по лужам к человеку, который только что спас тебя.",
     "Дрожа, ты ползёшь по лужам к человеку, который тебя СПАС.",
     0.82, 0.15),
    ("mia_tim_frozen",
     "Мия и Тим застыли в стороне, не в силах сделать шаг.",
     "Мия и Тим застыли в стороне, не в силах сделать шаг.",
     0.83, 0.16),
    ("turn_savior",
     "Ты бережно переворачиваешь спасителя — и твоё сердце замирает.",
     "Ты бережно переворачиваешь спасителя – и сердце ЗАМИРАЕТ.",
     0.84, 0.18),
    ("never_seen",
     "Этого человека ты не видел никогда в жизни.",
     "Этого человека ты не видел НИКОГДА в жизни.",
     0.84, 0.16),
    ("tired_stranger",
     "Обычный усталый незнакомец в старой зелёной куртке.",
     "Обычный усталый незнакомец в старой зелёной куртке.",
     0.84, 0.18),
    ("whisper_why",
     "Ты шепчешь сквозь слёзы: зачем?! Мы ведь даже не знакомы!",
     "Ты шепчешь сквозь слёзы: «ЗАЧЕМ?! Мы ведь даже не знакомы!»",
     0.85, 1.05),  # <-- 1.0s OF TOTAL SILENCE DROP BEFORE ACT 5!

    # === ACT 5 — 1.0s SILENCE, COLD "0", FLASHBACK & GOLDEN MIRACLE (75–107s) ===
    ("look_up",
     "Медленно ты поднимаешь взгляд над его головой.",
     "Медленно ты поднимаешь взгляд над его головой.",
     0.88, 0.18),
    ("cold_zero",
     "Там, в холодном дожде, парит пустой, ледяной ноль. Никто в мире не спас бы его.",
     "Там, в холодном дожде, парит ледяной НОЛЬ. Никто в мире не спас бы его.",
     0.86, 0.22),
    ("weak_smile",
     "Но незнакомец слабо улыбается и тихо шепчет:",
     "Но незнакомец слабо улыбается и тихо шепчет:",
     0.86, 0.18),
    ("bridge_5yr",
     "Пять лет назад… на мосту под дождём. Я стоял у самых перил.",
     "«5 лет назад… на мосту под дождём. Я стоял у самых перил».",
     0.86, 0.18),
    ("hot_coffee",
     "Ты остановился, отдал мне свой горячий кофе — и просто спросил: с тобой всё в порядке?",
     "«Ты отдал мне горячий КОФЕ – и спросил: „С тобой всё в порядке?“»",
     0.85, 0.18),
    ("you_saved_me",
     "Никто другой тогда не остановился. В тот день ты спас мою жизнь.",
     "«Никто другой не остановился. В тот день ТЫ СПАС мою жизнь».",
     0.86, 0.24),
    ("clouds_part",
     "Внезапно тёмные тучи над вами расходятся, и золотой луч солнца заливает мокрый асфальт.",
     "Внезапно тучи расходятся – и ЗОЛОТОЙ ЛУЧ солнца заливает асфальт.",
     0.85, 0.18),
    ("zero_to_one",
     "А над головой незнакомца холодный ноль… превращается в сияющую золотую единицу.",
     "А над незнакомцем холодный НОЛЬ… превращается в ЗОЛОТУЮ ЕДИНИЦУ.",
     0.88, 2.05),  # <-- 2.05s visual tail: «КАКОЕ ЧИСЛО СТОИТ НАД ТОБОЙ?»
]

ACCENT_WORDS = {
    "ЕДИНИЦА.", "ЖИЗНЬ.", "38.", "14.", "5.", "ЕДИНСТВЕННАЯ", "ОГОНЬ!»",
    "ДВОЕ", "ГАСНЕТ.", "НЕ", "ДВОЙКА?", "5", "ЛИВЕНЬ.", "ЗЕЛЁНЫЙ.",
    "КРАСНЫЙ", "ГРУЗОВИК!", "ПРЯМО", "НА", "ТЕБЯ!", "КАМЕНЕЕТ",
    "ЕДИНИЦА", "ГАСНЕТ!", "ОСЛЕПИТЕЛЬНО", "БЕЛЫМ!", "ТОЛКАЮТ", "СПАС.",
    "ЗАМИРАЕТ.", "НИКОГДА", "«ЗАЧЕМ?!", "НОЛЬ.", "КОФЕ", "ТЫ", "СПАС",
    "ЗОЛОТОЙ", "ЛУЧ", "НОЛЬ…", "ЗОЛОТУЮ", "ЕДИНИЦУ.",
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
    if w in ("38.", "14."):
        return 4.2
    if w in ("5.", "5", "«5"):
        return 2.0
    clean = re.sub(r"[^а-яА-ЯёЁa-zA-Z0-9]", "", w)
    vowels = len(re.findall(r"[аеёиоуыэюяАЕЁИОУЫЭЮЯaeiouy]", clean))
    return max(1.2, vowels * 1.15 + len(clean) * 0.14)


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
    # Match exact length to preserve millisecond beat alignment
    if len(y) > len(audio_f32):
        y = y[: len(audio_f32)]
    elif len(y) < len(audio_f32):
        y = np.pad(y, (0, len(audio_f32) - len(y)))
    # Soft analog tape harmonic warmth (exact ep04/ep05 signature)
    y = np.tanh(y * 1.15) / np.tanh(1.15)
    return y.astype(np.float32)


def main():
    voice = PiperVoice.load(MODEL_PATH)
    chunks = []
    words_out = []
    beats = {}
    silence_mask_ranges = []

    # 0.04s start -> zero dead air hook onset (0.00-0.10s benchmark)
    cur_t = 0.04
    chunks.append(np.zeros(int(cur_t * SR), dtype=np.float32))

    for tag, spoken, sub_text, lscale, pause_after in SEGMENTS:
        syn_cfg = SynthesisConfig(
            length_scale=lscale * 0.92,
            noise_scale=0.62,
            noise_w_scale=0.78,
            sentence_silence=0.08,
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

        pause_start = cur_t
        pause_n = int(round(pause_after * SR))
        chunks.append(np.zeros(pause_n, dtype=np.float32))
        cur_t += pause_n / SR

        # Keep the 1.0s dramatic silence drop before Act 5 100% pure silence after aecho
        if tag == "whisper_why":
            beats["silence_drop_start"] = round(pause_start, 3)
            beats["silence_drop_end"] = round(cur_t, 3)
            silence_mask_ranges.append((pause_start + 0.04, cur_t - 0.02))

    raw_full = np.concatenate(chunks)
    full_audio = apply_studio_vocal_chain(raw_full)

    # Guarantee zero echo bleed inside the 1.0s total silence drop
    for s_t, e_t in silence_mask_ranges:
        i0 = max(0, int(s_t * SR))
        i1 = min(len(full_audio), int(e_t * SR))
        fn = min(int(0.015 * SR), (i1 - i0) // 4)
        if i1 > i0:
            full_audio[i0:i1] = 0.0
            if i0 >= fn and fn > 1:
                ramp = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fn))
                full_audio[i0 - fn : i0] *= ramp[::-1]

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

    print(
        f"Wrote {out_wav} | dur={total_dur:.2f}s ({beats['total_frames']}f) | "
        f"words={len(words_out)} ({len(words_out)/(total_dur/60):.0f} wpm)"
    )
    for k, v in beats.items():
        if k not in ("total_dur", "total_frames"):
            print(f"  {k:22s}: {v:6.2f}s (@{int(round(v*30)):4d})")


if __name__ == "__main__":
    main()
