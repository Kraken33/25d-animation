#!/usr/bin/env python3
"""
Synthesizes expressive Russian male neural narration locally via Piper TTS (ru_RU-dmitri-medium)
for ep08-long-drei-sekunden ("3 секунды вперёд: За стеклом" — Cold Open + Chapter 1, 16:9),
then applies the mandatory channel studio vocal signature chain (-0.8 semitones pitch/timbre shift
with 1:1 tempo restore, broadcast EQ, subtle dry-booth early reflections, optical compression,
soft analog tape saturation).

Emits:
  - episodes/ep08-long-drei-sekunden/voice/voice.wav
  - episodes/ep08-long-drei-sekunden/voice/words.json
  - episodes/ep08-long-drei-sekunden/voice/timeline.json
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

# Mandatory channel studio vocal signature (exact ep04/ep05/ep07/ep08 chain):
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
    # === COLD OPEN — IN MEDIA RES: HAMMER OVER CRACKING GLASS (0–22s) ===
    ("co_hammer",
     "Через три секунды незнакомец разобьёт весь твой мир на осколки.",
     "Через 3 секунды незнакомец разобьёт весь твой мир на осколки.",
     0.82, 0.22),
    ("co_face",
     "Самое страшное — у этого незнакомца твоё лицо.",
     "Самое страшное – у этого незнакомца ТВОЁ лицо.",
     0.85, 0.26),
    ("co_palms",
     "Ты бьёшь ладонями по стеклу, кричишь во всё горло — но по ту сторону не слышно ни звука.",
     "Ты бьёшь ладонями по стеклу, кричишь – но по ту сторону НИ ЗВУКА.",
     0.83, 0.22),
    ("co_clock",
     "Сзади на стене горят красные цифры часов. Перевёрнутые.",
     "Сзади на стене горят красные цифры часов. Перевёрнутые.",
     0.86, 0.30),
    ("co_rewind",
     "А ведь ещё четырнадцать часов назад ты думал, что получил суперсилу.",
     "А ведь 14 часов назад ты думал, что получил суперсилу…",
     0.85, 2.25),  # <-- 2.25s Rewind flash + Chapter 1 Title Card ("14 ЧАСОВ РАНЕЕ · ГЛАВА 1")

    # === CHAPTER 1A — MORNING BATHROOM, HAIRLINE CRACK (CLUE #3) & 3s DELAY ===
    ("ch1_morning",
     "Семь утра. Обычная ванная. В нижнем углу зеркала — старая тонкая трещина, которую ты давно не замечаешь.",
     "07:08. Обычная ванная. В углу зеркала – старая тонкая трещина.",
     0.86, 0.26),
    ("ch1_freeze",
     "И вдруг ты каменеешь. Твоё отражение опережает тебя ровно на три секунды.",
     "И вдруг ты каменеешь. Отражение опережает тебя ровно на 3 СЕКУНДЫ.",
     0.84, 0.22),
    ("ch1_mug",
     "В стекле ты тянешься за кружкой — три, два, один — и только потом двигается твоя рука.",
     "В стекле ты берёшь кружку – 3, 2, 1 – и только потом двигается ТВОЯ рука.",
     0.84, 0.24),
    ("ch1_smile",
     "Ты моргаешь от шока. А отражение уже спокойно улыбается тебе из глубины зеркала.",
     "Ты моргаешь от шока. А отражение УЖЕ спокойно улыбается.",
     0.86, 0.35),

    # === CHAPTER 1B — GOLDEN STREET SUPERPOWER & MARA IN BUS WINDOW (CLUE #2) ===
    ("ch1_eureka",
     "На улице тебя бьёт как током: это не галлюцинация. Ты видишь будущее на три секунды вперёд!",
     "На улице тебя осеняет: ты видишь БУДУЩЕЕ на 3 секунды вперёд!",
     0.83, 0.24),
    ("ch1_cafe_refl",
     "У кофейни твоё отражение в витрине резко отпрыгивает назад.",
     "У кофейни твоё отражение в витрине резко отпрыгивает назад.",
     0.83, 0.18),
    ("ch1_cafe_smash",
     "Ты прыгаешь следом — три, два, один — и кипящий кофе с грохотом разбивается прямо у твоих ног!",
     "Ты прыгаешь следом – 3, 2, 1 – и кипящий КОФЕ бьётся прямо у твоих ног!",
     0.82, 0.28),
    ("ch1_bus_refl",
     "На переходе отражение в стекле автобуса в ужасе дёргается на тротуар.",
     "На переходе отражение в стекле автобуса в ужасе дёргается назад.",
     0.83, 0.22),
    ("ch1_mara_clue",
     "И лишь на долю секунды позади себя в стекле ты замечаешь девушку — её отражение стоит неподвижно и прижимает палец к губам.",
     "Позади тебя в стекле замирает незнакомка – её отражение прижимает палец к губам.",
     0.85, 0.26),
    ("ch1_truck",
     "Ты отскакиваешь — и через три секунды на красный проносится огромный грузовик! Ты смеёшься в голос: теперь тебя никто не остановит.",
     "Ты отскакиваешь – и на КРАСНЫЙ проносится грузовик! «Теперь меня никто не остановит!»",
     0.83, 0.42),

    # === CHAPTER 1C — NIGHT RULE-BREAK, HAMMER, 1.15s SILENCE & TWIST #1 ===
    ("ch1_night",
     "Вечером в ванной азарт берёт верх. Ты решаешь сломать правило.",
     "Вечером в ванной азарт берёт верх. Ты решаешь сломать правило.",
     0.85, 0.22),
    ("ch1_raise",
     "В зеркале ты медленно поднимаешь правую руку.",
     "В зеркале ты медленно поднимаешь ПРАВУЮ руку.",
     0.86, 0.20),
    ("ch1_clench",
     "Ты сжимаешь кулаки у пояса. Три. Два. Один. Ноль — твоя рука остаётся внизу!",
     "Ты сжимаешь кулаки. 3. 2. 1. НОЛЬ – твоя рука остаётся внизу!",
     0.84, 0.28),
    ("ch1_panic",
     "Но отражение не подстраивается под тебя. Оно белеет как мел — и в животном ужасе отступает назад.",
     "Отражение не подстраивается. Оно белеет как мел – и в ужасе отступает.",
     0.84, 0.22),
    ("ch1_hammer",
     "Дрожащей рукой оно хватает тяжёлый молоток и беззвучно кричит: Что ты такое?!",
     "Дрожащей рукой оно хватает МОЛОТОК и беззвучно кричит: «Что ты такое?!»",
     0.83, 0.26),
    ("ch1_spin",
     "В панике ты оборачиваешься к двери — и замираешь перед красными часами на стене.",
     "В панике ты оборачиваешься – и замираешь перед красными часами на стене.",
     0.84, 1.18),  # <-- 1.18s HARD TOTAL SILENCE DROP!

    ("ch1_reversed",
     "Каждая цифра на них перевёрнута задом наперёд.",
     "Каждая цифра на них ПЕРЕВЁРНУТА задом наперёд.",
     0.89, 0.26),
    ("ch1_clues",
     "Твой свитер. Вывеска у кафе. Дорожный знак. Утренние часы. Весь твой мир был отзеркален с самого начала.",
     "Твой свитер. Вывеска кафе. Знак СТОП. Утренние часы. Весь мир был отзеркален.",
     0.86, 0.30),
    ("ch1_truth",
     "В стекле чётко горит: двадцать один ноль четыре. Оно никогда не опережало тебя. Это ты отстаёшь на три секунды. Настоящий человек стоит снаружи.",
     "В стекле горит 21:04. Это ТЫ отстаёшь на 3 секунды. Настоящий человек – снаружи.",
     0.88, 0.36),

    # === CHAPTER 1D — BRAND-NEW CLIMAX: SHATTER, FAUCET RESCUE & MARA ===
    ("ch1_crash",
     "Молоток обрушивается на стекло! Чёрные трещины рвут пол у тебя под ногами, затягивая в ледяную пустоту!",
     "МОЛОТОК бьёт по стеклу! Чёрные трещины затягивают тебя в пустоту!",
     0.82, 0.24),
    ("ch1_faucet_grab",
     "За секунду до падения из хромированного крана раковины вырывается чужая рука, хватает тебя за воротник — и рывком втягивает в серебряный блеск металла!",
     "Из хромированного крана вырывается чужая рука – и втягивает тебя в металл!",
     0.82, 0.32),
    ("ch1_mirror_land",
     "Ты с грохотом падаешь на холодный синий кафель. Над тобой склоняется та самая девушка из стекла автобуса.",
     "Ты падаешь на синий кафель. Над тобой – та самая девушка из стекла автобуса.",
     0.85, 0.28),
    ("ch1_mara_line",
     "Она тихо усмехается: Добро пожаловать по ту сторону зеркала. Если хочешь выжить — не верь ни одному своему шагу.",
     "«Добро пожаловать по ту сторону зеркала. Не верь ни одному своему шагу.»",
     0.89, 2.40),  # <-- 2.40s cinematic tail + "ДАЛЕЕ В ГЛАВЕ 2" card
]

ACCENT_WORDS = {
    "3", "ТВОЁ", "НИ", "ЗВУКА.", "СЕКУНДЫ.", "ТВОЯ", "УЖЕ", "БУДУЩЕЕ",
    "КОФЕ", "КРАСНЫЙ", "ПРАВУЮ", "НОЛЬ", "МОЛОТОК", "ПЕРЕВЁРНУТА",
    "СТОП.", "21:04.", "ТЫ", "МОЛОТОК", "зеркала.",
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
    if w in ("21:04.", "07:08."):
        return 6.0
    if w in ("3", "3.", "3,", "2.", "2,", "1.", "1", "14"):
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
    y = np.tanh(y * 1.15) / np.tanh(1.15)
    return y.astype(np.float32)


def main():
    voice = PiperVoice.load(MODEL_PATH)
    chunks = []
    words_out = []
    beats = {}
    silence_mask_ranges = []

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

        if tag == "co_rewind":
            beats["ch1_card_start"] = round(pause_start, 3)
            beats["ch1_card_end"] = round(cur_t, 3)
        elif tag == "ch1_spin":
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
