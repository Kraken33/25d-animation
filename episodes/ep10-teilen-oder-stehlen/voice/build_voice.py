#!/usr/bin/env python3
"""
Synthesizes Russian male test narration locally via Piper TTS (ru_RU-dmitri-medium)
for ep10-teilen-oder-stehlen ("100 Millionen: Teilen oder Stehlen"), while keeping
100% German subtitles (`words.json`) and beat anchors (`timeline.json`) ready for
the final German ElevenLabs swap (`tighten_voice_de.py`).

Applies mandatory channel studio vocal signature chain:
  - Pitch/timbre shift -0.8 semitones (PITCH_FACTOR = 0.955, atempo = 1/0.955)
  - Broadcast EQ (+2.2dB @ 155Hz, -1.8dB @ 420Hz, +2.0dB @ 3.2kHz, HP 85Hz, LP 14.5kHz)
  - Dry-booth early reflections + optical compression + soft analog tape warmth (tanh(1.15))

Enforces ep10+ Nullpunkt benchmarks:
  - Zero-dead-air 0.04s hook onset
  - 0.45s crisp pre-twist tension drop (over subtle heartbeat bed in build_audio.py, never -180dB)
  - 0.65s seamless loop tail (never 2.0+s silent cliff)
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

# Mandatory channel studio vocal signature (exact ep04/ep05/ep07/ep08/ep09 chain):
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
    # === ACT 1 — EXACT EP05 $1B SERIES SIGNATURE HOOK + FAST GAME REVEAL (0–9.2s) ===
    ("hook_100m",
     "Перед тобой миллиард долларов!",
     "Vor dir liegt eine MILLIARDE Dollar –",
     0.94, 0.10),
    ("two_strangers",
     "Но он станет твоим только в самой жестокой игре мира: поделиться или украсть.",
     "doch sie gehört dir nur beim brutalsten Spiel der Welt: TEILEN oder STEHLEN.",
     0.90, 0.14),
    ("one_button",
     "Двое незнакомцев, три минуты. Деньги — в стеклянном кубе.",
     "Zwei Fremde, 3 MINUTEN Zeit. Das Geld: in einem Glaswürfel.",
     0.93, 0.22),

    # === ACT 2a — BRUTAL RULES, FLAMETHROWER & CHEKHOV CLUE (9.2–24s) ===
    ("rules_intro",
     "Правила до жути жестокие.",
     "Die Regeln sind BRUTAL.",
     0.96, 0.14),
    ("rule_green",
     "Оба жмут зелёную — каждый забирает по пятьсот миллионов.",
     "Beide drücken GRÜN – jeder kriegt 500 MILLIONEN.",
     0.94, 0.14),
    ("rule_red_steal",
     "Только один жмёт красную — и он забирает весь миллиард себе.",
     "Nur einer drückt ROT – er stiehlt ALLES.",
     0.93, 0.16),
    ("rule_double_red",
     "Жмут красную оба — огнемёт сжигает деньги, а оба теряют всё своё личное состояние.",
     "Drücken BEIDE ROT, verbrennt ein Flammenwerfer das Geld… und beide verlieren ihr KOMPLETTES eigenes Vermögen.",
     0.95, 0.16),
    ("rule_no_share",
     "Делиться после игры строго запрещено.",
     "Teilen danach ist STRENG VERBOTEN.",
     0.95, 0.22),

    # === ACT 2b — FAST 3-PAIR FAIL MONTAGE (24–38s) ===
    ("greed_wins",
     "Жадность побеждает каждый раз.",
     "Die Gier siegt JEDES MAL.",
     0.93, 0.12),
    ("pair1_cry",
     "Первая пара плачет — двойная красная, всё горит.",
     "Paar 1 weint – Doppel-Rot, alles BRENNT.",
     0.90, 0.14),
    ("pair2_shake",
     "Вторая жмёт руки — один предаёт и крадёт миллиард.",
     "Paar 2 schüttelt Hände – einer verrät und stiehlt die MILLIARDE.",
     0.90, 0.14),
    ("pair3_bully",
     "Вышибала угрожает — снова пепел.",
     "Ein Schläger droht – wieder ASCHE.",
     0.91, 0.14),
    ("zero_percent",
     "Итог жёсткий: ноль процентов смогли поделиться.",
     "Bilanz: 0 % haben geteilt.",
     0.98, 0.22),

    # === ACT 3 — FINALE VIKTOR ($20B) vs JONAS ($0) & WTF CHAIR SMASH (38–57s) ===
    ("finale_viktor",
     "Теперь финал: Виктор — ледяной миллиардер с состоянием двадцать миллиардов долларов.",
     "Jetzt das Finale: Viktor – ein eiskalter Milliardär mit 20 MILLIARDEN Vermögen.",
     0.94, 0.14),
    ("finale_jonas",
     "Против двадцатилетнего студента Йонаса. На его счету ноль долларов.",
     "Gegen den 20-jährigen Studenten Jonas. Kontostand: 0 DOLLAR.",
     0.94, 0.16),
    ("viktor_taunt",
     "Виктор ухмыляется: мне этот миллиард не нужен. Я нажму красную — просто чтобы сломать тебя.",
     "Viktor grinst: „Ich brauch die Milliarde nicht. Ich drücke ROT – nur um dich brechen zu sehen.“",
     0.93, 0.18),
    ("one_minute",
     "Осталась одна минута. Йонас не говорит ни слова.",
     "Noch 1 MINUTE. Jonas sagt kein Wort.",
     0.95, 0.14),
    ("chair_smash",
     "Он хватает свой металлический стул — и вдребезги разбивает свою зелёную кнопку!",
     "Er packt seinen Metallstuhl – und ZERTRÜMMERT seinen eigenen grünen Teilen-Knopf!",
     0.92, 0.22),

    # === ACT 4 — TWIST 1 LOCK-IN + TWIST 2 VIKTOR UNO-REVERSE ($0 ON HIS NAME!) (57–83s) ===
    ("sparks_lock",
     "Летят искры. Йонас жмёт красную — выбор заблокирован!",
     "Funken sprühen. Jonas drückt ROT – sofort EINGELOGGT!",
     0.92, 0.16),
    ("viktor_yells",
     "Виктор орёт: ты что, совсем с ума сошёл?!",
     "Viktor brüllt: „Bist du WAHNSINNIG?!“",
     0.93, 0.14),
    ("jonas_points",
     "Йонас показывает на стену с правилами.",
     "Jonas zeigt auf die Regel-Wand:",
     0.95, 0.12),
    ("proof_jonas",
     "У него ноль долларов — его риск равен нулю.",
     "Er besitzt 0 Dollar – sein Risiko ist NULL.",
     0.94, 0.14),
    ("proof_viktor_red",
     "А если Виктор нажмёт красную — он потеряет двадцать миллиардов!",
     "Drückt Viktor ROT, verliert er 20 MILLIARDEN!",
     0.95, 0.22),
    ("proof_viktor_green",
     "Но вдруг Виктор ледяно смеётся: хитрый трюк, малый — но все мои деньги записаны на жену. На моём имени ноль долларов! Зал замирает. Оба ничем не рискуют — миллиард сгорит!",
     "Doch plötzlich lacht Viktor eiskalt: „Netter Trick, Kleiner – aber mein Vermögen läuft auf meine FRAU. Auf MEINEM Namen stehen 0 Dollar!“ Das Publikum erstarrt. Beide riskieren nichts – die Milliarde wird verbrennen!",
     0.91, 0.22),

    # === ACT 5 — TWIST 2B LIVE FINANZAMT CHECKMATE, 0.45s DROP, GOLD EXPLOSION & SPEND CTA (83–104s) ===
    ("ten_seconds",
     "Десять секунд. Красная тревога. Йонас улыбается и показывает в камеру: это шоу идёт в прямом эфире — и налоговая всё смотрит!",
     "Noch 10 SEKUNDEN. Rotes Alarmlicht. Jonas lächelt und zeigt in die Kamera: „Diese Show läuft LIVE – und das FINANZAMT schaut zu!“",
     0.91, 0.18),
    ("hand_trembles",
     "Лицо Виктора становится белым как мел. Три… два… один…",
     "Viktors Gesicht wird kreidebleich. 3… 2… 1…",
     1.00, 0.45),  # <-- Crisp 0.45s tension drop over subtle heartbeat bed (never 1.0s -180dB!)
    ("viktor_breaks",
     "В панике миллиардер со всей силы бьёт по зелёной!",
     "In Panik hämmert der Milliardär auf GRÜN!",
     0.90, 0.16),
    ("gold_explosion",
     "Арена взрывается золотым светом: Йонас забирает один миллиард долларов!",
     "Die Arena explodiert in goldenem Licht: Jonas holt 1 MILLIARDE Dollar!",
     0.93, 0.20),
    ("final_debate",
     "С нуля до одного миллиарда долларов. Что бы ты сделал с этими деньгами в первую очередь? Пиши в комментариях!",
     "Von 0 auf 1 MILLIARDE Dollar. Was würdest DU als ERSTES mit dem Geld machen? Schreib es in die Kommentare!",
     0.94, 0.65),  # <-- Tight 0.65s seamless loop tail (0.4-0.9s benchmark!)
]

ACCENT_WORDS = {
    "MILLIARDE", "TEILEN", "STEHLEN.", "3", "MINUTEN", "Glaswürfel.", "BRUTAL.",
    "GRÜN", "500", "MILLIONEN.", "ROT", "ALLES.", "BEIDE", "ROT,", "Flammenwerfer",
    "KOMPLETTES", "STRENG", "VERBOTEN.", "JEDES", "MAL.", "BRENNT.", "1", "MILLIARDE.",
    "ASCHE.", "0", "%", "20", "MILLIARDEN", "DOLLAR.", "MINUTE.",
    "ZERTRÜMMERT", "EINGELOGGT!", "WAHNSINNIG?!“", "NULL.", "MILLIARDEN!", "FRAU.",
    "MEINEM", "verbrennen!", "10", "SEKUNDEN.", "LIVE", "FINANZAMT",
    "3…", "2…", "1…", "GRÜN!", "DU", "ERSTES", "Kommentare!",
}


def trim_silence(x: np.ndarray, thresh: float = 0.014, pad_s: float = 0.024) -> np.ndarray:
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
    if w in ("100", "50", "0", "2", "10", "3"):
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

    # 0.04s start -> zero dead air hook onset (0.00-0.10s benchmark)
    cur_t = 0.04
    chunks.append(np.zeros(int(cur_t * SR), dtype=np.float32))

    for tag, spoken, sub_text, lscale, pause_after in SEGMENTS:
        syn_cfg = SynthesisConfig(
            length_scale=lscale * 0.895,
            noise_scale=0.62,
            noise_w_scale=0.78,
            sentence_silence=0.06,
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

        if tag == "hand_trembles":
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
