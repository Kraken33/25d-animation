#!/usr/bin/env python3
"""
Synthesizes expressive Russian male neural narration locally via Piper TTS (ru_RU-dmitri-medium)
for ep08-drei-sekunden ("3 секунды вперёд"), then applies the mandatory channel studio
vocal signature chain (-0.8 semitones pitch/timbre shift with 1:1 tempo restore, broadcast EQ,
subtle dry-booth early reflections, optical compression, soft analog tape saturation).

Emits:
  - episodes/ep08-drei-sekunden/voice/voice.wav
  - episodes/ep08-drei-sekunden/voice/words.json
  - episodes/ep08-drei-sekunden/voice/timeline.json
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

# Mandatory channel studio vocal signature (exact ep04/ep05/ep07 chain):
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
    # === ACT 1 — STOP-SCROLL HOOK & BATHROOM ANOMALY (0–12s) ===
    ("hook_mirror",
     "Твоё отражение сегодня опережает тебя ровно на три секунды.",
     "Твоё отражение опережает тебя ровно на 3 СЕКУНДЫ.",
     0.80, 0.14),
    ("bath_freeze",
     "Утром в ванной ты замираешь перед зеркалом.",
     "Утром в ванной ты замираешь перед зеркалом.",
     0.82, 0.14),
    ("mug_reach",
     "В стекле ты тянешься за кружкой — три, два, один — и только потом двигается твоя рука.",
     "В стекле ты берёшь кружку – 3, 2, 1 – и только потом двигается ТВОЯ рука.",
     0.83, 0.16),
    ("late_smile",
     "Ты моргаешь от шока. А твоё отражение уже спокойно улыбается.",
     "Ты моргаешь от шока. А отражение УЖЕ улыбается.",
     0.84, 0.22),

    # === ACT 2 — SUPERPOWER: CAFE COFFEE & CROSSWALK TRUCK (12–38s) ===
    ("illusion_thought",
     "Сначала ты думаешь, что тебе просто показалось от недосыпа.",
     "Сначала ты думаешь, что это просто недосып.",
     0.83, 0.14),
    ("future_flash",
     "Но на улице тебя бьёт как током: ты видишь будущее ровно на три секунды вперёд!",
     "Но на улице тебя осеняет: ты видишь БУДУЩЕЕ на 3 секунды вперёд!",
     0.82, 0.18),
    ("cafe_window",
     "У кофейни твоё отражение в витрине вдруг резко отпрыгивает назад.",
     "У кофейни твоё отражение в витрине резко ОТПРЫГИВАЕТ назад.",
     0.82, 0.14),
    ("cafe_coffee",
     "Ты отпрыгиваешь следом — три, два, один — и кипящий кофе с грохотом разбивается прямо у твоих ног!",
     "Ты прыгаешь следом – 3, 2, 1 – и кипящий КОФЕ бьётся у твоих ног!",
     0.81, 0.18),
    ("bus_crosswalk",
     "На переходе твоё отражение в стекле автобуса в ужасе дёргается на тротуар.",
     "На переходе отражение в стекле автобуса в ужасе дёргается назад.",
     0.81, 0.14),
    ("truck_red",
     "Ты делаешь шаг назад — и через три секунды на красный проносится огромный грузовик!",
     "Ты отскакиваешь – и через 3 секунды на КРАСНЫЙ проносится ГРУЗОВИК!",
     0.80, 0.16),
    ("euphoria_laugh",
     "Сердце колотится. Ты громко смеёшься: меня невозможно остановить!",
     "Сердце колотится. Ты смеёшься: «Меня НЕВОЗМОЖНО остановить!»",
     0.83, 0.24),

    # === ACT 3 — MID-ANOMALY: BREAKING THE RULE AT NIGHT (38–56s) ===
    ("night_bath",
     "Вечером в ванной тебя накрывает азарт: а что, если сломать это правило?",
     "Вечером в ванной ты решаешь СЛОМАТЬ это правило.",
     0.83, 0.16),
    ("raise_hand",
     "В зеркале твоё отражение медленно поднимает правую руку.",
     "В зеркале твоё отражение медленно поднимает ПРАВУЮ руку.",
     0.84, 0.15),
    ("clench_fists",
     "Ты изо всех сил сжимаешь кулаки и не шевелишься.",
     "Ты сжимаешь кулаки и НЕ ШЕВЕЛИШЬСЯ.",
     0.82, 0.14),
    ("countdown_zero",
     "Три. Два. Один. Ноль! Твоя рука остаётся внизу!",
     "3. 2. 1. НОЛЬ! Твоя рука остаётся внизу!",
     0.85, 0.18),
    ("reflection_panic",
     "Но отражение не подстраивается под новое будущее.",
     "Но отражение НЕ подстраивается под новое будущее.",
     0.84, 0.15),
    ("turns_pale",
     "Оно мгновенно становится белым как мел — и в животном ужасе пялится прямо на тебя!",
     "Оно становится белым как мел – и в УЖАСЕ смотрит прямо на тебя!",
     0.81, 0.18),

    # === ACT 4 — CRISIS, HAMMER & WALL CLOCK SILENCE DROP (56–76s) ===
    ("grabs_hammer",
     "Оно отшатывается от раковины, дрожащей рукой срывает с полки тяжёлый молоток —",
     "Оно отшатывается и дрожащей рукой хватает тяжёлый МОЛОТОК –",
     0.80, 0.12),
    ("silent_scream",
     "И беззвучно кричит по ту сторону стекла: что ты такое?!",
     "И беззвучно кричит за стеклом: «ЧТО ТЫ ТАКОЕ?!»",
     0.82, 0.16),
    ("hands_glass",
     "Ты в панике прижимаешь ладони к зеркалу: стой! Это же я!",
     "Ты прижимаешь ладони к стеклу: «СТОЙ! Это же я!»",
     0.81, 0.14),
    ("hammer_swing",
     "Но отражение замахивается со всей силы, чтобы разбить стекло.",
     "Но отражение ЗАМАХИВАЕТСЯ, чтобы разбить стекло.",
     0.81, 0.16),
    ("spin_door",
     "В ужасе ты резко оборачиваешься к двери, чтобы выбежать наружу —",
     "В ужасе ты оборачиваешься к двери, чтобы убежать –",
     0.81, 0.14),
    ("wall_clock",
     "И замираешь, глядя на красные электронные часы у себя на стене.",
     "И замираешь перед красными ЧАСАМИ у себя на стене.",
     0.86, 1.05),  # <-- 1.05s HARD TOTAL SILENCE DROP BEFORE ACT 5!

    # === ACT 5 — PARADIGM-SHIFT TWIST, SHATTER & LOOP TAIL (76–104s) ===
    ("all_reversed",
     "Каждая цифра на них перевёрнута задом наперёд.",
     "Каждая цифра на них ПЕРЕВЁРНУТА задом наперёд.",
     0.90, 0.22),
    ("clues_flash",
     "Буквы на твоём свитере. Вывеска у кофейни. Знак стоп на переходе. Утренние часы.",
     "Твой свитер. Вывеска кафе. Знак СТОП. Утренние часы.",
     0.86, 0.18),
    ("always_mirrored",
     "Всё вокруг было отзеркалено с самой первой секунды.",
     "ВСЁ вокруг было отзеркалено с самой первой секунды.",
     0.88, 0.22),
    ("mirror_normal",
     "Ты медленно оборачиваешься к зеркалу. Там, за стеклом, часы чётко показывают двадцать один ноль четыре.",
     "Ты смотришь в зеркало. Там часы чётко показывают 21:04.",
     0.87, 0.22),
    ("twist_reveal",
     "Отражение никогда не опережало тебя на три секунды…",
     "Отражение НИКОГДА не опережало тебя на 3 секунды…",
     0.89, 0.24),
    ("you_are_late",
     "Это ты отстаёшь на три секунды. Потому что настоящий человек стоит снаружи.",
     "Это ТЫ отстаёшь на 3 секунды. Настоящий человек стоит СНАРУЖИ.",
     0.89, 0.22),
    ("hammer_crash",
     "Удар молотка! Чёрные трещины мгновенно разрывают весь твой мир на осколки!",
     "УДАР МОЛОТКА! Чёрные трещины разрывают ВЕСЬ ТВОЙ МИР!",
     0.80, 0.34),
    ("loop_whisper",
     "Когда сегодня посмотришь в зеркало — лучше проверь, точно ли твоё отражение моргает одновременно с тобой.",
     "Посмотри сегодня в зеркало… оно точно моргает ОДНОВРЕМЕННО с тобой?",
     0.91, 2.05),  # <-- 2.05s visual tail: delayed eye-blink inside cracked dark shard!
]

ACCENT_WORDS = {
    "3", "СЕКУНДЫ.", "ТВОЯ", "УЖЕ", "БУДУЩЕЕ", "ОТПРЫГИВАЕТ", "КОФЕ",
    "КРАСНЫЙ", "ГРУЗОВИК!", "НЕВОЗМОЖНО", "СЛОМАТЬ", "ПРАВУЮ", "НЕ",
    "ШЕВЕЛИШЬСЯ.", "НОЛЬ!", "УЖАСЕ", "МОЛОТОК", "«ЧТО", "ТЫ", "ТАКОЕ?!»",
    "«СТОЙ!", "ЗАМАХИВАЕТСЯ,", "ЧАСАМИ", "ПЕРЕВЁРНУТА", "СТОП.", "ВСЁ",
    "21:04.", "НИКОГДА", "СНАРУЖИ.", "УДАР", "МОЛОТКА!", "ВЕСЬ", "ТВОЙ",
    "МИР!", "ОДНОВРЕМЕННО",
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
    if w in ("21:04.",):
        return 6.0
    if w in ("3", "3.", "3,", "2.", "2,", "1.", "1"):
        return 1.8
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
    if len(y) > len(audio_f32):
        y = y[: len(audio_f32)]
    elif len(y) < len(audio_f32):
        y = np.pad(y, (0, len(audio_f32) - len(y)))
    # Soft analog tape harmonic warmth (exact ep04/ep05/ep07 signature)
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
            length_scale=lscale * 0.90,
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

        # Keep the 1.05s dramatic silence drop before Act 5 100% pure silence after aecho
        if tag == "wall_clock":
            beats["silence_drop_start"] = round(pause_start, 3)
            beats["silence_drop_end"] = round(cur_t, 3)
            silence_mask_ranges.append((pause_start + 0.04, cur_t - 0.02))

    raw_full = np.concatenate(chunks)
    full_audio = apply_studio_vocal_chain(raw_full)

    # Guarantee zero echo bleed inside the 1.05s total silence drop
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
