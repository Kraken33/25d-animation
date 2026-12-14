#!/usr/bin/env python3
"""
Synthesizes fast local preview male narration via Piper TTS (ru_RU-dmitri-medium)
for ep12-experiment-stille ("Experiment Stille: Sag kein einziges Wort!"),
while keeping 100% German subtitles (`words.json`) and exact 37-shot beat anchors
(`timeline.json`) ready for the final German ElevenLabs swap (`tighten_voice_de.py`).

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

# Mandatory channel studio vocal signature (exact ep04/ep05/ep09/ep10/ep11 chain):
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

# 1:1 aligned to P_fRjfJi3aY (37 shots across 5 Acts, ~91–94 s)
# (beat_tag, spoken_ru_preview, subtitle_de, length_scale, pause_after_s)
SEGMENTS = [
    # === ACT 1 — DIE HALLE & DIE TÖDLICHE REGEL (Shots #01–#05) ===
    ("s01_lock_in",
     "Тебя запирают в огромном зале со ста незнакомцами.",
     "Du wirst in einer riesigen Halle eingesperrt – mit 100 Fremden.",
     0.86, 0.10),
    ("s02_prize",
     "Приз — пятьсот тысяч долларов.",
     "Der Preis: 500.000 Dollar.",
     0.90, 0.14),
    ("s02_rule",
     "Но есть одно правило: произнесёшь хоть слово —",
     "Doch es gibt eine Regel: Sagst du auch nur ein Wort –",
     0.88, 0.08),
    ("s03_out",
     "немедленно вылетишь.",
     "fliegst du sofort RAUS.",
     0.88, 0.16),
    ("s04_mics",
     "Микрофоны слышат всё, даже самый тихий шёпот.",
     "Die Mikrofone hören ALLES – selbst das leiseste Flüstern.",
     0.88, 0.14),
    ("s04_one_winner",
     "Деньги получит только один.",
     "Das Geld kriegt nur EINER.",
     0.90, 0.16),
    ("s04_24h",
     "А если через двадцать четыре часа молчать будут хотя бы двое —",
     "Und wenn nach 24 Stunden noch mindestens zwei schweigen –",
     0.86, 0.08),
    ("s05_burn",
     "полмиллиона просто сгорит.",
     "verbrennt die halbe Million einfach.",
     0.94, 0.45),

    # === ACT 2 — DER PSYCHOKRIEG (Shots #06–#12) ===
    ("s06_war",
     "Начинается настоящая психологическая война.",
     "Ein echter Psychokrieg beginnt.",
     0.90, 0.14),
    ("s06_fighter",
     "В первый час огромный боец пытается запугать остальных.",
     "In der ersten Stunde will ein riesiger Kämpfer alle einschüchtern.",
     0.88, 0.12),
    ("s07_no_flinch",
     "Никто даже не вздрагивает.",
     "Niemand zuckt auch nur zusammen.",
     0.90, 0.16),
    ("s08_cry",
     "Женщина начинает плакать, пытаясь вызвать жалость.",
     "Eine Frau fängt an zu weinen, um Mitleid zu wecken.",
     0.88, 0.12),
    ("s09_turn_away",
     "Все отворачиваются.",
     "Alle drehen sich einfach weg.",
     0.92, 0.18),
    ("s10_phone",
     "Бизнесмен достаёт телефон и показывает сообщение:",
     "Ein Geschäftsmann holt sein Handy raus und zeigt eine Nachricht:",
     0.88, 0.12),
    ("s11_bribe",
     "Скажи хоть слово — дам миллион!",
     "„Sag nur ein Wort – ich geb dir EINE MILLION!“",
     0.90, 0.16),
    ("s12_no_bite",
     "Но никто не ведётся.",
     "Doch niemand fällt drauf rein.",
     0.92, 0.20),

    # === ACT 3 — 18 STUNDEN SPÄTER & LUKAS FINDET DIE LÜCKE (Shots #13–#21) ===
    ("s13_18h",
     "Проходит восемнадцать часов.",
     "18 Stunden vergehen.",
     0.90, 0.14),
    ("s14_31_left",
     "Из ста одного участника осталось всего тридцать один.",
     "Von 101 Teilnehmern sind nur noch 31 übrig.",
     0.88, 0.16),
    ("s15_waiting",
     "Каждый ждёт, когда кто-нибудь другой не выдержит.",
     "Jeder wartet darauf, dass ein anderer aufgibt.",
     0.88, 0.16),
    ("s16_lukas_intro",
     "Но в самом углу сидит двадцатитрёхлетний Лукас. Он не пытается никого напугать.",
     "Doch ganz in der Ecke sitzt der 23-jährige Lukas. Er versucht niemanden einzuschüchtern.",
     0.86, 0.14),
    ("s17_reread",
     "Вместо этого снова перечитывает правила.",
     "Stattdessen liest er noch einmal die Regeln.",
     0.90, 0.14),
    ("s18_detail",
     "И вдруг замечает одну деталь.",
     "Und plötzlich fällt ihm ein Detail auf.",
     0.90, 0.14),
    ("s19_written",
     "Там написано:",
     "Da steht:",
     0.92, 0.12),
    ("s20_rule_quote",
     "Выбывает тот, кто произнесёт слово.",
     "„Raus fliegt, wer ein Wort AUSSPRICHT.“",
     0.90, 0.14),
    ("s21_distinction",
     "Не тот, кто решит заговорить. А тот, кто просто ПРОИЗНЕСЁТ слово!",
     "Nicht wer sich entscheidet zu reden. Sondern wer einfach ein Wort AUSSPRICHT!",
     0.88, 0.18),

    # === ACT 4 — DIE ERKENNTNIS & DER GANG INS ZENTRUM (Shots #22–#30) ===
    ("s22_realize_head",
     "И Лукас понимает:",
     "Und Lukas begreift:",
     0.90, 0.08),
    ("s23_not_convince",
     "не нужно убеждать людей говорить.",
     "Man muss niemanden überzeugen zu reden.",
     0.90, 0.14),
    ("s24_cant_stay_silent",
     "Нужно сделать так, чтобы они не смогли промолчать.",
     "Man muss dafür sorgen, dass sie nicht schweigen können.",
     0.88, 0.24),
    ("s25_10min",
     "До конца остаётся десять минут.",
     "Noch 10 Minuten bis zum Ende.",
     0.92, 0.35),
    ("s25_stand_up",
     "Лукас встаёт и медленно идёт",
     "Lukas steht auf und geht langsam",
     0.90, 0.06),
    ("s26_walk_center",
     "в центр зала.",
     "in die Mitte der Halle.",
     0.92, 0.18),
    ("s27_3min",
     "Три минуты.",
     "3 Minuten.",
     0.95, 0.42),
    ("s28_paper",
     "Он достаёт лист бумаги,",
     "Er holt ein Blatt Papier heraus,",
     0.92, 0.20),
    ("s29_write",
     "пишет всего одну строчку",
     "schreibt nur eine einzige Zeile –",
     0.92, 0.35),
    ("s30_raise",
     "и поднимает её над головой.",
     "und hält es hoch über seinen Kopf.",
     0.92, 0.35),

    # === ACT 5 — DIE 12-MANN-FALLE & DAS RÄTSEL-ENDE (Shots #31–#37) ===
    ("s31_read",
     "Двенадцать человек читают написанное.",
     "12 Menschen lesen, was darauf steht.",
     0.90, 0.16),
    ("s32_freeze",
     "На секунду весь зал замирает.",
     "Für eine Sekunde erstarrt die ganze Halle.",
     0.90, 0.42),  # Crisp pre-outburst tension drop!
    ("s33_shout",
     "А потом все двенадцать одновременно выкрикивают по одному слову!",
     "Und dann schreien alle 12 gleichzeitig ein einziges WORT!",
     0.88, 0.65),
    ("s35_mics_red",
     "Микрофоны загораются красным.",
     "Die Mikrofone leuchten ROT auf.",
     0.92, 0.32),
    ("s35_12_out",
     "Двенадцать участников выбывают.",
     "12 Teilnehmer fliegen RAUS.",
     0.92, 0.45),
    ("s36_no_sound",
     "Но самое странное — Лукас не произнёс ни звука.",
     "Doch das Verrückteste: Lukas hat keinen einzigen Laut von sich gegeben.",
     0.90, 0.42),
    ("s37_riddle",
     "Но что же было написано на листе?",
     "Aber was stand eigentlich auf diesem BLATT?",
     0.94, 1.35),  # Dramatic lingering riddle tail
]

ACCENT_WORDS = {
    "100", "500.000", "RAUS.", "ALLES", "EINER.", "24", "Psychokrieg",
    "EINE", "MILLION!“", "18", "101", "31", "23-jährige", "Lukas.",
    "AUSSPRICHT.“", "AUSSPRICHT!", "10", "3", "12", "WORT!", "ROT", "BLATT?",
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
    if w in ("100", "500.000", "24", "18", "101", "31", "23-jährige", "10", "3", "12"):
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
            length_scale=lscale * 0.97,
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

        if tag == "s32_freeze":
            beats["tension_drop_start"] = round(cur_t, 3)
        pause_n = int(round(pause_after * SR))
        chunks.append(np.zeros(pause_n, dtype=np.float32))
        cur_t += pause_n / SR
        if tag == "s32_freeze":
            beats["tension_drop_end"] = round(cur_t, 3)

    beats["total_dur"] = round(cur_t, 3)
    full = np.concatenate(chunks)
    styled = apply_studio_vocal_chain(full)

    # Normalize voice cleanly before mix
    rms = float(np.sqrt(np.mean(styled ** 2)) + 1e-9)
    styled = styled * (0.14 / rms)
    styled = np.clip(styled, -0.95, 0.95)

    out_wav = os.path.join(HERE, "voice.wav")
    write_wav(out_wav, np.vstack([styled, styled]))

    with open(os.path.join(HERE, "words.json"), "w", encoding="utf-8") as f:
        json.dump(words_out, f, ensure_ascii=False, indent=2)
    with open(os.path.join(HERE, "timeline.json"), "w", encoding="utf-8") as f:
        json.dump(beats, f, ensure_ascii=False, indent=2)

    print(f"Wrote {out_wav} ({beats['total_dur']:.2f}s, {len(words_out)} words, {len(beats)} beats)")
    for k in [
        "s01_lock_in", "s02_prize", "s03_out", "s04_mics", "s05_burn",
        "s06_war", "s08_cry", "s10_phone", "s13_18h", "s16_lukas_intro",
        "s19_written", "s22_realize_head", "s25_10min", "s27_3min",
        "s29_write", "s31_read", "s32_freeze", "s33_shout", "s35_mics_red",
        "s36_no_sound", "s37_riddle", "total_dur",
    ]:
        print(f"  {k:20s}: {beats[k]:6.2f}s (@{int(round(beats[k]*30))})")


if __name__ == "__main__":
    main()
