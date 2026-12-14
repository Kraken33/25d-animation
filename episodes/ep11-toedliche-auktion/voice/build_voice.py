#!/usr/bin/env python3
"""
Synthesizes Russian male preview narration locally via Piper TTS (ru_RU-dmitri-medium)
for ep11-toedliche-auktion ("Die tödlichste Auktion der Welt: 1 Milliarde ab 1 Dollar"),
while keeping 100% German subtitles (`words.json`) and beat anchors (`timeline.json`)
ready for the final German ElevenLabs swap (`tighten_voice_de.py`).

Applies mandatory channel studio vocal signature chain:
  - Pitch/timbre shift -0.8 semitones (PITCH_FACTOR = 0.955, atempo = 1/0.955)
  - Broadcast EQ (+2.2dB @ 155Hz, -1.8dB @ 420Hz, +2.0dB @ 3.2kHz, HP 85Hz, LP 14.5kHz)
  - Dry-booth early reflections + optical compression + soft analog tape warmth (tanh(1.15))

Enforces Nullpunkt benchmarks:
  - Zero-dead-air 0.04s hook onset
  - 0.46s crisp pre-twist tension drop before VERKAUFT! (over heartbeat bed, never -180dB)
  - 0.65s seamless loop tail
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

# Mandatory channel studio vocal signature (exact ep04/ep05/ep09/ep10 chain):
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

# (beat_tag, ru_spoken_text, de_subtitle_text, length_scale, pause_after_s)
SEGMENTS = [
    # === ACT 1 — HOOK & BRUTAL AUCTION RULES (0–18s) ===
    ("hook_1b",
     "Перед тобой один миллиард долларов — и его продают на аукционе.",
     "Vor dir liegt eine MILLIARDE Dollar – und sie wird versteigert.",
     0.92, 0.12),
    ("hook_1d",
     "Стартовая цена — всего один доллар!",
     "Startgebot: nur 1 DOLLAR!",
     0.90, 0.22),
    ("rules_intro",
     "Правила жёсткие. Кто предложит больше всех — забирает миллиард.",
     "Die Regeln sind BRUTAL. Wer am meisten bietet, gewinnt die Milliarde.",
     0.92, 0.14),
    ("rule_nodeals",
     "Договариваться между собой запрещено.",
     "Absprachen sind VERBOTEN.",
     0.93, 0.16),
    ("rule_second_trap",
     "Но есть смертельная ловушка: второй тоже платит свою ставку — и не получает ничего.",
     "Doch es gibt eine tödliche Falle: Auch der ZWEITE muss zahlen – und kriegt NICHTS.",
     0.93, 0.24),

    # === ACT 2 — WAR OF EGOS: $1 -> $999M (18–40s) ===
    ("crowd_laugh",
     "Пятьдесят богачей смеются — каждый хочет задавить остальных деньгами.",
     "50 Superreiche lachen – jeder will die anderen mit Geld erschrecken.",
     0.92, 0.14),
    ("bids_explode",
     "Ставки взлетают: десять миллионов… двести… пятьсот!",
     "Die Gebote explodieren: 10 Millionen… 200… 500!",
     0.91, 0.14),
    ("crowd_bails",
     "Из страха стать вторым выходят все.",
     "Aus Angst vor Platz 2 steigen ALLE aus.",
     0.92, 0.18),
    ("two_rivals",
     "Остаются двое заклятых врагов: миллиардер Маркус против магната Генриха.",
     "Nur 2 Erzfeinde bleiben: Milliardär Markus gegen Ölmagnat Heinrich.",
     0.92, 0.16),
    ("bid_800",
     "Маркус ухмыляется: восемьсот миллионов.",
     "Markus grinst: „800 Millionen.“",
     0.93, 0.12),
    ("bid_900",
     "Генрих бьёт в ответ: девятьсот!",
     "Heinrich kontert: „900!“",
     0.91, 0.12),
    ("bid_999",
     "Маркус шипит сквозь зубы: девятьсот девяносто девять миллионов!",
     "Markus zischt: „999 MILLIONEN!“",
     0.92, 0.16),
    ("hall_freezes",
     "Зал замирает. Давать больше миллиарда — чистое безумие.",
     "Der Saal erstarrt. Mehr als 1 Milliarde zu bieten wäre WAHNSINN.",
     0.95, 0.24),

    # === ACT 3 — TWIST 1: $1,000,000,001 MATH TRAP (40–60s) ===
    ("gavel_count",
     "Молоток поднимается: три… два…",
     "Der Hammer hebt sich: 3… 2…",
     0.96, 0.14),
    ("bid_1b_plus_1",
     "Вдруг Генрих орёт: один миллиард — и один доллар!",
     "Da brüllt Heinrich: „1 MILLIARDE – UND 1 DOLLAR!“",
     0.90, 0.22),
    ("crowd_shock",
     "Все в шоке. Но посмотри на математику!",
     "Alle starren ihn geschockt an. Doch schau auf die MATHE!",
     0.93, 0.16),
    ("math_h_quit",
     "Выйдет Генрих на девятистах миллионах — потеряет девятьсот миллионов в пустоту.",
     "Steigt Heinrich bei 900 Mio aus, verliert er 900 Millionen für NICHTS.",
     0.94, 0.16),
    ("math_h_win",
     "А выиграет за миллиард и доллар — вернёт миллиард и потеряет лишь один доллар!",
     "Gewinnt er für 1 Mrd und 1 Dollar, verliert er nur 1 DOLLAR!",
     0.93, 0.20),
    ("math_m_trap",
     "В ту же секунду капкан захлопывается для Маркуса.",
     "Sofort schnappt die Falle für Markus zu.",
     0.93, 0.14),
    ("math_m_calc",
     "Остановиться — минус девятьсот девяносто девять миллионов. Поставить миллиард сто — минус всего сто.",
     "Aufhören kostet 999 Mio. Bietet er 1,1 Mrd, verliert er nur 100 Mio.",
     0.94, 0.22),

    # === ACT 4 — DEATH SPIRAL TO $5.0B SOLD (60–78s) ===
    ("spiral_start",
     "Начинается смертельная спираль! Никто уже не хочет выиграть — оба спасают себя от краха.",
     "Die Todesspirale beginnt! Keiner kämpft um Gewinn – nur um weniger Verlust.",
     0.91, 0.14),
    ("spiral_bids",
     "Полтора миллиарда! Три! Четыре и девять!",
     "1,5 Milliarden! 3! 4,9!",
     0.89, 0.12),
    ("bid_5b",
     "Маркус срывает голос: пять миллиардов!",
     "Markus brüllt heiser: „5 MILLIARDEN!“",
     0.90, 0.16),
    ("limit_hit",
     "Генрих тянется к табличке — но экран мигает красным: кредитный лимит исчерпан!",
     "Heinrich greift zum Schild – sein Display blinkt rot: KREDITLIMIT ERREICHT!",
     0.92, 0.46),  # <--- 0.46s pre-climax tension drop over heartbeat bed!
    ("sold_slam",
     "Продано!",
     "VERKAUFT!",
     0.90, 0.26),
    ("dead_silence",
     "Тишина. Маркус отдал пять миллиардов за один — минус четыре миллиарда.",
     "Totenstille. Markus zahlt 5 Mrd für 1 – 4 MILLIARDEN Verlust.",
     0.95, 0.14),
    ("heinrich_loss",
     "Генрих отдал четыре и девять миллиарда — за пустоту.",
     "Heinrich zahlt 4,9 Milliarden – für NICHTS.",
     0.96, 0.22),

    # === ACT 5 — TWIST 2: PROP MONEY & +$8.9B KNOCKOUT + CTA (78–99s) ===
    ("stare_host",
     "Оба смотрят на двадцатилетнего организатора.",
     "Beide starren auf den 20-jährigen Veranstalter.",
     0.94, 0.14),
    ("open_case",
     "Он спокойно открывает куб, достаёт купюру и переворачивает её.",
     "Ruhig öffnet er den Glaskasten, zieht einen Schein heraus und dreht ihn um.",
     0.94, 0.16),
    ("stamp_prop",
     "Красный штамп: реквизит!",
     "Roter Stempel: SPIELGELD!",
     0.91, 0.22),
    ("host_zero",
     "Он улыбается: утром на моём счёте был ноль.",
     "Er lächelt: „Heute Morgen hatte ich 0 DOLLAR.“",
     0.94, 0.14),
    ("host_deduct",
     "Ваш настоящий миллиард я просто вычту из пяти, что вы мне должны.",
     "„Ihre echte Milliarde ziehe ich einfach von den 5 Milliarden ab.“",
     0.93, 0.20),
    ("profit_89",
     "Восемь целых девять десятых миллиарда чистой прибыли за десять минут — без цента вложений!",
     "8,9 MILLIARDEN Reingewinn in 10 Minuten – ohne 1 Cent Einsatz!",
     0.92, 0.20),
    ("cta_end",
     "На что бы ты потратил эти деньги в первую очередь? Пиши в комментариях!",
     "Was würdest DU als ERSTES mit dem Geld machen? Schreib es in die Kommentare!",
     0.92, 0.65),  # 0.65s seamless loop tail
]

ACCENT_WORDS = {
    "MILLIARDE", "1", "DOLLAR!", "BRUTAL.", "VERBOTEN.", "ZWEITE", "NICHTS.",
    "50", "10", "200…", "500!", "ALLE", "2", "800", "900!", "999", "MILLIONEN!“",
    "WAHNSINN.", "3…", "2…", "„1", "DOLLAR!“", "MATHE!", "900", "100", "1,1",
    "Todesspirale", "1,5", "3!", "4,9!", "„5", "MILLIARDEN!“", "KREDITLIMIT",
    "ERREICHT!", "VERKAUFT!", "5", "4", "MILLIARDEN", "4,9", "20-jährigen",
    "SPIELGELD!", "0", "DOLLAR.“", "8,9", "DU", "ERSTES", "Kommentare!",
}


def trim_silence(x: np.ndarray, thr: float = 0.012) -> np.ndarray:
    idx = np.where(np.abs(x) > thr)[0]
    if len(idx) == 0:
        return x
    pad = int(0.014 * SR)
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
    if w in ("1", "2", "3", "4", "5", "0", "50", "10", "900", "999", "8,9", "4,9", "1,5", "1,1"):
        return 2.6
    clean = re.sub(r"[^a-zA-ZäöüÄÖÜß0-9]", "", w)
    vowels = len(re.findall(r"[aeiouyäöüAEIOUYÄÖÜ]", clean))
    return max(1.1, vowels * 1.15 + len(clean) * 0.14)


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

    cur_t = 0.04
    chunks.append(np.zeros(int(cur_t * SR), dtype=np.float32))

    for tag, spoken, sub_text, lscale, pause_after in SEGMENTS:
        syn_cfg = SynthesisConfig(
            length_scale=lscale * 0.88,
            noise_scale=0.62,
            noise_w_scale=0.78,
            sentence_silence=0.05,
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

        if tag == "limit_hit":
            beats["tension_drop_start"] = round(pause_start, 3)
            beats["tension_drop_end"] = round(cur_t, 3)

    raw_full = np.concatenate(chunks)
    full_audio = apply_studio_vocal_chain(raw_full)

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
