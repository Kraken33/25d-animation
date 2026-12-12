#!/usr/bin/env python3
"""
Synthesizes expressive Russian male neural narration locally via Piper TTS (ru_RU-dmitri-medium)
for ep09-bunker-remake ("50 мест, 51 человек — Ремейк"), then applies the mandatory channel
studio vocal signature chain (-0.8 semitones pitch/timbre shift with 1:1 tempo restore,
broadcast EQ, subtle dry-booth early reflections, optical compression, soft analog tape warmth).

Emits:
  - episodes/ep09-bunker-remake/voice/voice.wav
  - episodes/ep09-bunker-remake/voice/words.json
  - episodes/ep09-bunker-remake/voice/timeline.json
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
    # === ACT 1 — STOP-SCROLL HOOK & RED ALARM (0–11s) ===
    ("hook_50_51",
     "Пятьдесят мест в бункере — но монитор показывает пятьдесят один.",
     "50 МЕСТ в бункере – но монитор показывает 51.",
     0.88, 0.14),
    ("door_last_sec",
     "Ты последним вбегаешь за стальную дверь. Снаружи воют сирены.",
     "Ты ПОСЛЕДНИМ вбегаешь за стальную дверь. Снаружи воют сирены.",
     0.90, 0.16),
    ("alarm_red",
     "Свет мгновенно становится красным: через десять минут лишний должен выйти.",
     "Свет становится КРАСНЫМ: через 10 МИНУТ лишний должен выйти.",
     0.91, 0.24),

    # === ACT 2 — ACCUSATION & BIOMETRIC SCAN (11–38s) ===
    ("all_stare",
     "Все взгляды тут же упираются в тебя. Ты ведь зашёл последним.",
     "Все взгляды тут же упираются в ТЕБЯ. Ты зашёл последним.",
     0.92, 0.16),
    ("show_pass",
     "Ты поднимаешь свой пропуск — он настоящий! Но толпа уже начинает шептаться.",
     "Ты поднимаешь пропуск – он НАСТОЯЩИЙ! Но толпа уже шепчется.",
     0.92, 0.22),
    ("commander_order",
     "Командир блокирует выход и приказывает проверить каждого в зале.",
     "Командир блокирует выход и приказывает проверить КАЖДОГО.",
     0.86, 0.14),
    ("control_window",
     "Высоко над залом темнеет глухое стекло диспетчерской — там тишина.",
     "Высоко над залом темнеет стекло диспетчерской – там ТИШИНА.",
     0.88, 0.16),
    ("guards_scan",
     "Двое охранников проходят между рядами и сканируют каждый браслет.",
     "Охранники идут по залу и сканируют каждый БРАСЛЕТ.",
     0.86, 0.14),
    ("scan_50_valid",
     "Все пятьдесят пропусков горят зелёным. Никто не понимает, откуда взялся лишний.",
     "Все 50 пропусков горят ЗЕЛЁНЫМ. Никто не понимает, откуда лишний.",
     0.87, 0.14),
    ("timer_5min",
     "А на огромном таймере под потолком остаётся ровно пять минут.",
     "На таймере остаётся ровно 5 МИНУТ.",
     0.86, 0.18),

    # === ACT 3 — MID-ANOMALY RECOUNT & ACCESS DENIED (38–55s) ===
    ("propose_count",
     "Ты кричишь: давайте пересчитаем всех вручную!",
     "Ты кричишь: «Давайте пересчитаем ВРУЧНУЮ!»",
     0.86, 0.14),
    ("manual_count",
     "Раз, два, три — и так ровно до пятидесяти.",
     "1, 2, 3 – и так ровно до 50.",
     0.88, 0.14),
    ("realize_50",
     "Ты замираешь от шока: в зале ровно пятьдесят человек. Ни одним больше!",
     "Ты замираешь: в зале ровно 50 ЧЕЛОВЕК. Ни одним больше!",
     0.89, 0.18),
    ("stubborn_51",
     "Но экран над вами упрямо мигает: пятьдесят один.",
     "Но экран упрямо мигает: 51.",
     0.90, 0.18),
    ("cmd_terminal",
     "Командир бросается к терминалу, чтобы открыть системные данные.",
     "Командир бросается к терминалу открыть системные данные.",
     0.89, 0.16),
    ("access_denied",
     "На мониторе вспыхивает красная надпись: доступ запрещён.",
     "На экране вспыхивает красным: ДОСТУП ЗАПРЕЩЁН.",
     0.92, 0.28),

    # === ACT 4 — PANIC, AIRLOCK & 1.05s SILENCE DROP (55–74s) ===
    ("timer_2min",
     "Осталось две минуты! В зале начинается настоящая паника.",
     "Осталось 2 МИНУТЫ! В зале начинается ПАНИКА.",
     0.86, 0.14),
    ("crowd_yell",
     "Кто-то орёт: выкиньте последнего! Ты кричишь, что это ошибка компьютера.",
     "Кто-то орёт: «Выкиньте ПОСЛЕДНЕГО!» Ты кричишь про ошибку!",
     0.86, 0.14),
    ("guards_drag",
     "Но двое охранников хватают тебя за руки и швыряют в шлюз.",
     "Двое охранников хватают тебя и швыряют в ШЛЮЗ.",
     0.87, 0.20),
    ("glass_cold",
     "За толстым стеклом стоят десятки людей. Никто не двигается с места.",
     "За стеклом десятки людей. НИКТО тебе не помогает.",
     0.91, 0.18),
    ("oxygen_10",
     "Голос объявляет: десять секунд до отключения кислорода.",
     "Голос объявляет: 10 СЕКУНД до отключения кислорода.",
     0.89, 0.14),
    ("fist_bang",
     "Ты изо всех сил бьёшь кулаками в стекло. Пять. Четыре. Три.",
     "Ты бьёшь кулаками в стекло. 5. 4. 3.",
     0.88, 0.22),
    ("outer_hiss",
     "Внешняя дверь с шипением открывается. Ты крепко зажмуриваешь глаза и ждёшь конца.",
     "Внешняя дверь открывается. Ты зажмуриваешь глаза и ждёшь КОНЦА.",
     0.93, 1.05),  # <-- 1.05s HARD TOTAL SILENCE DROP before paradigm-shift twist!

    # === ACT 5 — PARADIGM-SHIFT TWIST, OBSERVATION LAB & LOOP TAIL (75–104s) ===
    ("nothing_happens",
     "Но не происходит ничего.",
     "Но не происходит НИЧЕГО.",
     0.98, 0.34),
    ("open_eyes_sky",
     "Ты медленно открываешь глаза. Над тобой голубое небо и яркое солнце.",
     "Ты открываешь глаза. Голубое НЕБО и яркое СОЛНЦЕ.",
     0.96, 0.22),
    ("normal_street",
     "По улице спокойно едут машины. Никакой катастрофы никогда не было.",
     "По улице спокойно едут машины. Никакой КАТАСТРОФЫ нет.",
     0.96, 0.28),
    ("dark_window_lab",
     "А за тёмным стеклом высоко над залом сидят люди в белых халатах и смотрят на экраны.",
     "А за тёмным стеклом над залом сидят люди в БЕЛЫХ ХАЛАТАХ.",
     0.94, 0.22),
    ("sci_note",
     "Один спокойно записывает в бланк: испытуемый один исключён через девять минут.",
     "Один записывает: «Испытуемый 1 исключён через 9 МИНУТ».",
     0.94, 0.24),
    ("red_button",
     "Другой нажимает красную кнопку.",
     "Другой нажимает КРАСНУЮ КНОПКУ.",
     0.92, 0.26),
    ("bunker_loop",
     "И в бункере снова воет сирена: внимание, обнаружен лишний человек!",
     "И в бункере снова воет сирена: «ОБНАРУЖЕН ЛИШНИЙ!»",
     0.90, 0.22),
    ("screen_49_50",
     "Только теперь на экране горит: мест — сорок девять. Людей — пятьдесят.",
     "Теперь на экране: МЕСТ – 49. ЛЮДЕЙ – 50.",
     0.96, 0.42),
    ("final_question",
     "Как думаешь, кто в итоге останется один?",
     "Как думаешь: КТО останется один?",
     0.98, 2.05),  # <-- 2.05s silent visual tail hold on 49/50 screen + panicked crowd!
]

ACCENT_WORDS = {
    "50", "МЕСТ", "51.", "ПОСЛЕДНИМ", "КРАСНЫМ:", "10", "МИНУТ", "ТЕБЯ.",
    "НАСТОЯЩИЙ!", "КАЖДОГО.", "ТИШИНА.", "БРАСЛЕТ.", "ЗЕЛЁНЫМ.", "5", "МИНУТ.",
    "ВРУЧНУЮ!»", "ЧЕЛОВЕК.", "ДОСТУП", "ЗАПРЕЩЁН.", "2", "МИНУТЫ!",
    "ПАНИКА.", "ПОСЛЕДНЕГО!»", "ШЛЮЗ.", "НИКТО", "СЕКУНД", "КОНЦА.",
    "НИЧЕГО.", "НЕБО", "СОЛНЦЕ.", "КАТАСТРОФЫ", "БЕЛЫХ", "ХАЛАТАХ.",
    "КРАСНУЮ", "КНОПКУ.", "«ОБНАРУЖЕН", "ЛИШНИЙ!»", "49.", "50.", "КТО",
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
    if w in ("51.", "50", "50.", "49."):
        return 3.8
    if w in ("10", "5", "5.", "4.", "3.", "2", "1,"):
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

    # 0.04s start -> zero dead air hook onset (0.00-0.10s benchmark)
    cur_t = 0.04
    chunks.append(np.zeros(int(cur_t * SR), dtype=np.float32))

    for tag, spoken, sub_text, lscale, pause_after in SEGMENTS:
        syn_cfg = SynthesisConfig(
            length_scale=lscale * 0.83,
            noise_scale=0.62,
            noise_w_scale=0.78,
            sentence_silence=0.07,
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
        if tag == "outer_hiss":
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

    w_10s = sum(1 for w in words_out if w["s"] < 10.0)
    w_3s = sum(1 for w in words_out if w["s"] < 3.0)
    print(
        f"Wrote {out_wav} | dur={total_dur:.2f}s ({beats['total_frames']}f) | "
        f"words={len(words_out)} ({len(words_out)/(total_dur/60):.0f} wpm) | "
        f"0-3s={w_3s}w | 0-10s={w_10s}w"
    )
    for k, v in beats.items():
        if k not in ("total_dur", "total_frames"):
            print(f"  {k:22s}: {v:6.2f}s (@{int(round(v*30)):4d})")


if __name__ == "__main__":
    main()
