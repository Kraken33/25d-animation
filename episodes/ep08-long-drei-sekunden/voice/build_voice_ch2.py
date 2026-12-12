#!/usr/bin/env python3
"""
Synthesizes expressive Russian male neural narration locally via Piper TTS (ru_RU-dmitri-medium)
for ep08-long-drei-sekunden Chapter 2 ("Глава 2 · Три правила Зазеркалья", 16:9),
then applies the mandatory channel studio vocal signature chain (-0.8 semitones pitch/timbre shift
with 1:1 tempo restore, broadcast EQ, dry-booth reflections, optical compression, soft tape warmth).

Emits:
  - episodes/ep08-long-drei-sekunden/voice/voice_ch2.wav
  - episodes/ep08-long-drei-sekunden/voice/words_ch2.json
  - episodes/ep08-long-drei-sekunden/voice/timeline_ch2.json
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
    # === ACT 2A: MIRROR WORLD CORRIDOR, PUPPETS & MARA ===
    ("c2_corridor",
     "Ты поднимаешься с холодного синего кафеля и в ужасе оглядываешь бесконечный коридор зеркал.",
     "Ты поднимаешься с синего кафеля и оглядываешь коридор зеркал.",
     0.85, 0.24),
    ("c2_puppets",
     "По ту сторону каждого стекла идут люди — а здесь, рядом с тобой, их отражения шагают словно заводные куклы, отставая ровно на три секунды.",
     "Отражения шагают словно заводные куклы – отставая ровно на 3 СЕКУНДЫ.",
     0.84, 0.28),
    ("c2_mara_story",
     "Мара щёлкает пальцами, и её голубой браслет вспыхивает в темноте: Два года назад мой человек разбил моё зеркало. Я успела прыгнуть в хромированную ручку двери.",
     "«Два года назад мой человек разбил зеркало. Я прыгнула в ручку двери.»",
     0.85, 0.24),
    ("c2_shadowwalker",
     "Теперь я свободна — прыгаю между витринами, лужами и экранами. Но выйти наружу нельзя.",
     "«Я прыгаю между витринами, лужами и экранами. Но выйти наружу НЕЛЬЗЯ.»",
     0.85, 0.26),
    ("c2_refuse",
     "Ты сжимаешь кулаки: Ерунда! Он просто испугался. Если я докажу ему, что я живой — он сам меня выпустит!",
     "«Ерунда! Если я докажу, что я ЖИВОЙ – он сам меня выпустит!»",
     0.83, 0.34),

    # === ACT 2B: LOOPHOLE #1 — STEAM MESSAGE & TRASH BAG BLACKOUT ===
    ("c2_l1_intro",
     "Попытка номер один — поговорить с ним напрямую. Мара открывает серебряный портал в твою же квартиру.",
     "Попытка №1 – поговорить напрямую. Портал в твою квартиру.",
     0.84, 0.24),
    ("c2_l1_steam",
     "Ты прижимаешь палец к запотевшему зеркалу в прихожей и выводишь огромные буквы задом наперёд: Я ЖИВОЙ. НЕ БЕЙ.",
     "Ты пишешь на запотевшем стекле: «Я ЖИВОЙ. НЕ БЕЙ».",
     0.85, 0.26),
    ("c2_l1_backfire",
     "В коридоре появляется настоящий ты. Но из-за проклятой задержки буквы проступают на стекле за три секунды до того, как двинется твоя рука!",
     "Настоящий ты видит буквы за 3 секунды ДО движения твоей руки!",
     0.83, 0.24),
    ("c2_l1_panic",
     "Он бледнеет, роняет ключи — и в животной панике хватает рулон чёрных мешков и скотч!",
     "Он в панике хватает чёрные мешки и скотч!",
     0.82, 0.22),
    ("c2_l1_blackout",
     "Хлопок! Первое зеркало гаснет. Второе. Третье! Один за другим твои окна в реальный мир схлопываются в кромешную тьму.",
     "Первое зеркало гаснет. Второе. Третье! Мир схлопывается во ТЬМУ.",
     0.83, 0.38),

    # === ACT 2C: LOOPHOLE #2 — STEPPING OUT WHILE HE SLEEPS ===
    ("c2_l2_idea",
     "Мара тихо выдыхает в темноте: Поздравляю. Теперь ты для него монстр. Запомни первое правило: никогда не пугай своего хозяина.",
     "«Правило №1: никогда не пугай своего хозяина.»",
     0.86, 0.28),
    ("c2_l2_phone",
     "Тогда я выйду ночью, пока он спит! — ты бросаешься к последнему голубому огоньку. Экран его смартфона на тумбочке у кровати.",
     "«Тогда я выйду, пока он СПИТ!» Последний огонёк – экран смартфона.",
     0.83, 0.24),
    ("c2_l2_slam",
     "За стеклом он крепко спит. Ты с разбегу бьёшь плечом в экран — и отлетаешь назад, будто врезался в гранитную стену!",
     "Ты бьёшь плечом в экран – и отлетаешь, как от ГРАНИТНОЙ стены!",
     0.82, 0.24),
    ("c2_l2_rule2",
     "По стеклу пробегает красная рябь: Минус три секунды. Заблокировано. Мара качает головой: Второе правило — стекло твёрже стали, пока между вами есть хоть доля секунды разрыва.",
     "«Правило №2: стекло твёрже стали, пока нет синхронизации 0.00.»",
     0.85, 0.36),

    # === ACT 2D: LOOPHOLE #3 — DOUBLE-MIRROR ELEVATOR & ANOMALY #47 ===
    ("c2_l3_idea",
     "И вдруг тебя осеняет безумная идея: А если встать между двумя зеркалами?! Три секунды… шесть… девять… сложить задержку и обогнать его!",
     "«А если встать между ДВУМЯ зеркалами?! −3… −6… −9… сложить задержку!»",
     0.82, 0.24),
    ("c2_l3_warn",
     "Впервые на лице Мары появляется настоящий страх. Она хватает тебя за рукав: Стой! Третье правило — никогда не заходи в двойное зеркало!",
     "«СТОЙ! Правило №3 – НИКОГДА не заходи в двойное зеркало!»",
     0.83, 0.20),
    ("c2_l3_enter",
     "Но ты вырываешься и ныряешь в серебряный лифт с двумя зеркалами напротив друг друга.",
     "Ты вырываешься и ныряешь в зеркальный лифт!",
     0.82, 0.24),
    ("c2_l3_tunnel",
     "Перед тобой открывается головокружительный бесконечный коридор из сотен твоих копий. Ты делаешь шаг — и волна движений катится вглубь: минус три… минус шесть… минус двенадцать…",
     "Бесконечный коридор из сотен твоих копий: −3с… −6с… −12с…",
     0.84, 0.26),
    ("c2_l3_anomaly",
     "Вдруг лампы лифта начинают бешено мигать! Далеко в глубине, на сорок седьмом отражении, одна из копий… перестаёт повторять за тобой.",
     "На 47-м отражении одна из копий… ПЕРЕСТАЁТ повторять за тобой.",
     0.85, 1.15),  # <-- 1.15s HARD TOTAL SILENCE DROP!

    ("c2_l3_47",
     "Сорок седьмой медленно поднимает голову. Над его правой бровью — свежий шрам. В руке — тяжёлый молоток.",
     "№47 поднимает голову. Шрам над ДРУГОЙ бровью. В руке – МОЛОТОК.",
     0.88, 0.26),
    ("c2_l3_charge",
     "Он срывается с места и бежит прямо на тебя сквозь бесконечный коридор, крича без звука: Я иду за своим местом!",
     "Он несётся прямо на тебя: «Я ИДУ ЗА СВОИМ МЕСТОМ!»",
     0.81, 0.22),
    ("c2_l3_yank",
     "За долю секунды до удара Мара вырывает тебя обратно в синий коридор — и стекло лифта с грохотом захлопывается!",
     "Мара вырывает тебя за секунду до удара – лифт захлопывается!",
     0.82, 0.34),
    ("c2_outro",
     "Тяжело дыша на полу, ты шепчешь: Кто это был?! Мара смотрит на погасший портал: Тот, чьё место ты занял год назад. И теперь у нас есть ровно один способ выбраться — Нулевой обмен.",
     "«Тот, чьё место ты занял год назад. Наш единственный шанс – НУЛЕВОЙ ОБМЕН.»",
     0.88, 2.45),  # <-- 2.45s cinematic tail + "ДАЛЕЕ В ГЛАВЕ 3" card
]

ACCENT_WORDS = {
    "3", "СЕКУНДЫ.", "НЕЛЬЗЯ.»", "ЖИВОЙ", "ДО", "ТЬМУ.", "СПИТ!»",
    "ГРАНИТНОЙ", "0.00.»", "ДВУМЯ", "«СТОЙ!", "НИКОГДА", "47-м",
    "ПЕРЕСТАЁТ", "№47", "ДРУГОЙ", "МОЛОТОК.", "МЕСТОМ!»", "НУЛЕВОЙ", "ОБМЕН.»",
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
    clean = re.sub(r"[^а-яА-ЯёЁa-zA-Z0-9]", "", w)
    vowels = len(re.findall(r"[аеёиоуыэюяАЕЁИОУЫЭЮЯaeiouy]", clean))
    return max(1.2, vowels * 1.15 + len(clean) * 0.14)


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
    voice = PiperVoice.load(MODEL_PATH)
    chunks = []
    words_out = []
    beats = {}
    silence_mask_ranges = []

    # 2.20s Chapter 2 Title Card ("ГЛАВА 2 · ТРИ ПРАВИЛА ЗАЗЕРКАЛЬЯ")
    beats["ch2_card_start"] = 0.0
    beats["ch2_card_end"] = 2.20
    cur_t = 2.20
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

        if tag == "c2_l3_anomaly":
            beats["silence_drop_start"] = round(pause_start, 3)
            beats["silence_drop_end"] = round(cur_t, 3)
            silence_mask_ranges.append((pause_start + 0.04, cur_t - 0.02))

    raw_full = np.concatenate(chunks)
    full_audio = apply_studio_vocal_chain(raw_full)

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

    out_wav = os.path.join(HERE, "voice_ch2.wav")
    write_wav(out_wav, full_audio[None, :])

    with open(os.path.join(HERE, "words_ch2.json"), "w", encoding="utf-8") as f:
        json.dump(words_out, f, ensure_ascii=False, indent=2)
    with open(os.path.join(HERE, "timeline_ch2.json"), "w", encoding="utf-8") as f:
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
