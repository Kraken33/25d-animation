#!/usr/bin/env python3
"""
Synthesizes expressive Russian male neural narration locally via Piper TTS (ru_RU-dmitri-medium)
for ep05-eine-milliarde (first review pass before German ElevenLabs swap).
Emits:
  - episodes/ep05-eine-milliarde/voice/voice.wav
  - episodes/ep05-eine-milliarde/voice/words.json
  - episodes/ep05-eine-milliarde/voice/timeline.json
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
    # === ACT 1: HOOK & RULES ===
    ("hook_billion",
     "Перед тобой миллиард долларов.",
     "Перед тобой МИЛЛИАРД долларов.",
     0.86, 0.14),
    ("hook_only_if",
     "Но забрать его можно, только если девяносто девять самых жадных людей планеты добровольно проголосуют за тебя.",
     "Но забрать его можно, только если 99 самых жадных людей планеты добровольно проголосуют за тебя.",
     0.86, 0.18),
    ("locked_24h",
     "Вас заперли в зале на двадцать четыре часа.",
     "Вас заперли в зале на 24 часа.",
     0.88, 0.14),
    ("glass_cube",
     "Деньги лежат в стеклянном кубе.",
     "Деньги лежат в стеклянном кубе.",
     0.88, 0.16),
    ("secret_vote",
     "Голосование тайное — на планшетах.",
     "Голосование тайное – на планшетах.",
     0.88, 0.15),
    ("no_self_vote",
     "За себя голосовать нельзя.",
     "За себя голосовать НЕЛЬЗЯ.",
     0.86, 0.16),
    ("need_99",
     "Для победы нужны все девяносто девять голосов.",
     "Для победы нужны ВСЕ 99 голосов.",
     0.88, 0.16),
    ("no_sharing",
     "Делиться призом запрещено. Отдашь кому-то хотя бы доллар — миллиард конфискуют.",
     "Делиться призом ЗАПРЕЩЕНО. Отдашь хотя бы $1 – миллиард конфискуют.",
     0.87, 0.18),
    ("flamethrower",
     "А если победителя не будет — огнемёт сожжёт все деньги!",
     "А если победителя не будет – огнемёт сожжёт все деньги!",
     0.86, 0.22),

    # === ACT 2: WAR OF GREED & IMPASSE ===
    ("war_greed",
     "Начинается война жадности.",
     "Начинается война жадности.",
     0.88, 0.14),
    ("fighter_threat",
     "Здоровенный боец угрожает участникам — но получает ноль голосов.",
     "Здоровенный боец угрожает участникам – но получает 0 голосов.",
     0.87, 0.16),
    ("woman_cries",
     "Женщина плачет и умоляет о жалости. Все отворачиваются.",
     "Женщина плачет и умоляет о жалости. Все отворачиваются.",
     0.88, 0.16),
    ("businessman_offer",
     "Бизнесмен обещает каждому десять миллионов. Но все понимают: он либо обманет их, либо нарушит запрет и потеряет весь приз.",
     "Бизнесмен обещает каждому $10 млн. Но все понимают: он либо обманет, либо нарушит запрет и потеряет весь приз.",
     0.86, 0.20),
    ("hours_18",
     "Проходит восемнадцать часов. Ни у кого нет даже трёх голосов.",
     "Проходит 18 часов. Ни у кого нет даже 3 голосов.",
     0.90, 0.18),
    ("let_it_burn",
     "Каждый думает: если не мне — пусть деньги сгорят!",
     "Каждый думает: если не мне – пусть деньги сгорят!",
     0.88, 0.24),

    # === ACT 3: MID RE-HOOK — LUKAS/KIRILL, LOOPHOLE & SMASH! ===
    ("hero_intro",
     "И только девятнадцатилетний Кирилл спокойно перечитывает правила.",
     "И только 19-летний Кирилл спокойно перечитывает правила.",
     0.90, 0.16),
    ("loophole",
     "Вдруг он замечает лазейку.",
     "Вдруг он замечает ЛАЗЕЙКУ.",
     0.88, 0.20),
    ("timer_10min",
     "До уничтожения миллиарда — десять минут.",
     "До уничтожения миллиарда – 10 минут.",
     0.88, 0.16),
    ("walk_to_cube",
     "Кирилл подходит к кубу, поднимает планшет…",
     "Кирилл подходит к кубу, поднимает планшет…",
     0.88, 0.12),
    ("tablet_smash",
     "И разбивает его об пол!",
     "И РАЗБИВАЕТ его об пол!",
     0.85, 0.24),
    ("crowd_idiot",
     "Толпа считает его идиотом. Кирилл даже не пытается оправдываться.",
     "Толпа считает его идиотом. Кирилл даже не оправдывается.",
     0.88, 0.20),

    # === ACT 4: GENIUS MATH REVEAL ===
    ("no_chance",
     "Но Кирилл только что лишил остальных шанса победить.",
     "Но Кирилл только что лишил остальных шанса победить.",
     0.90, 0.18),
    ("math_99",
     "Для выигрыша нужны девяносто девять чужих голосов.",
     "Для выигрыша нужны 99 чужих голосов.",
     0.90, 0.16),
    ("math_no_tablet",
     "А без своего планшета Кирилл больше ни за кого не проголосует.",
     "А без планшета Кирилл больше ни за кого не проголосует.",
     0.90, 0.16),
    ("math_98_vs_99",
     "Значит, остальные могут набрать максимум девяносто восемь голосов. И только Кирилл по-прежнему может получить все девяносто девять.",
     "Значит, остальные наберут максимум 98 голосов. И только Кирилл всё ещё может получить 99!",
     0.88, 0.24),

    # === ACT 5: CROWD FURY & MYSTERY LINE ===
    ("crowd_fury",
     "Толпа в ярости. Лучше пусть миллиард сгорит, чем достанется тебе!",
     "Толпа в ярости: лучше пусть миллиард сгорит, чем достанется ТЕБЕ!",
     0.86, 0.18),
    ("ready_burn",
     "И люди действительно готовы на это.",
     "И люди действительно готовы на это.",
     0.92, 0.18),
    ("timer_3min",
     "До огня остаётся три минуты.",
     "До огня остаётся 3 минуты.",
     0.89, 0.18),
    ("marker_write",
     "Кирилл берёт маркер и пишет на стеклянном кубе одну строчку.",
     "Кирилл берёт маркер и пишет на стеклянном кубе ОДНУ строчку.",
     0.89, 0.18),
    ("faces_change",
     "Люди читают её — и лица у них резко меняются.",
     "Люди читают её – и лица у них резко меняются.",
     0.88, 0.16),

    # === ACT 6: PAYOFF CASCADE & OPEN ENDING ===
    ("rush_vote",
     "И вдруг все бросаются голосовать за Кирилла!",
     "И вдруг все бросаются голосовать за Кирилла!",
     0.86, 0.16),
    ("count_50", "На экране: пятьдесят…", "На экране: 50…", 0.90, 0.24),
    ("count_80", "восемьдесят…", "80…", 0.90, 0.24),
    ("count_98", "девяносто восемь…", "98…", 0.92, 0.28),
    ("count_99", "девяносто девять!", "99!", 0.90, 0.34),
    ("won_billion",
     "Кирилл выиграл миллиард.",
     "Кирилл выиграл МИЛЛИАРД.",
     0.94, 0.28),
    ("final_mystery",
     "Но что же он написал на стекле? Свои версии пишите в комментариях!",
     "Но ЧТО он написал на стекле? Свои версии пишите в комментариях!",
     0.93, 0.85),
]

ACCENT_WORDS = {
    "МИЛЛИАРД", "99", "24", "НЕЛЬЗЯ.", "ВСЕ", "ЗАПРЕЩЕНО.", "$1", "конфискуют.",
    "огнемёт", "деньги!", "0", "$10", "18", "3", "сгорят!", "Кирилл", "ЛАЗЕЙКУ.",
    "10", "РАЗБИВАЕТ", "пол!", "идиотом.", "шанса", "98", "99!", "ТЕБЕ!",
    "ОДНУ", "меняются.", "Кирилла!", "50…", "80…", "98…", "МИЛЛИАРД.", "ЧТО", "комментариях!",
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
    if w in ("99", "99!", "98", "98…"):
        return 5.2
    if w in ("24", "18", "10", "$10", "50…", "80…"):
        return 3.8
    if w in ("$1", "0", "3"):
        return 2.4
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

    cur_t = 0.06
    chunks.append(np.zeros(int(cur_t * SR), dtype=np.float32))

    for tag, spoken, sub_text, lscale, pause_after in SEGMENTS:
        syn_cfg = SynthesisConfig(
            length_scale=lscale,
            noise_scale=0.62,
            noise_w_scale=0.78,
            sentence_silence=0.12,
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
