#!/usr/bin/env python3
"""
Synthesizes frame-locked Russian preview voiceover via Piper TTS for ep22-ein-dollar-zu-viel
("Ein Dollar zu viel"), locked 1:1 to all 50 hard-cut shots (79.50s @ 30fps = 2385 frames),
while emitting 100% German subtitles (`words.json`) and exact shot beat anchors (`timeline.json`)
ready for final German ElevenLabs voice swap (`tighten_voice_de.py`).

Applies mandatory channel studio vocal signature chain (exact ep04 chain):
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

MODEL_MALE = os.path.expanduser("~/.local/share/piper-voices/ru_RU-dmitri-medium.onnx")

# Mandatory channel studio vocal signature (exact ep04 chain: -0.8 semitones, 1:1 duration)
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

# Exact 50-shot timeline (79.50s @ 30fps = 2385 frames)
SHOT_TIMES = {
    # === ACT 1: Die Million-Regel & der faire Vorschlag (0.00–14.20s, 7 shots) ===
    "s01": 0.000,   # @0    Macro Terminal 01 +1 -> $1.000.001 RED
    "s02": 2.700,   # @81   High-corner crane orbit over 10-podium circular arena
    "s03": 6.900,   # @207  Scoreboard Rule <= $1.000.000 bar crossing red limit
    "s04": 9.000,   # @270  Oblique two-shot #06 (orange) & #07 (white) shocked
    "s05": 10.500,  # @315  #01 Lukas proposing fair split
    "s06": 11.700,  # @351  Gold Scoreboard: JE $100.000 FÜR ALLE?
    "s07": 13.200,  # @396  #03 Clara, #04 Laura, #01 Lukas nodding in agreement

    # === ACT 2: Gier, Operation & Gruppendruck (14.20–37.80s, 16 shots) ===
    "s08": 14.200,  # @426  #02 Viktor predatory CU above plaque 02
    "s09": 15.900,  # @477  Macro Terminal 02 $100.000 -> $500.000 + OK
    "s10": 16.900,  # @507  Scoreboard $1.400.000 RED (02: 500.000)
    "s11": 17.900,  # @537  #02 Viktor arrogant talking CU ("keinen einzigen Dollar runter")
    "s12": 20.300,  # @609  #03 Clara anxious 3/4 portrait
    "s13": 22.200,  # @666  Macro Terminal 03 $100.000 -> $10.000 + OK
    "s14": 23.200,  # @696  OTS #03 Clara shoulder -> worried #01 Lukas across circle
    "s15": 25.300,  # @759  #02 Viktor grinning wider CU
    "s16": 27.000,  # @810  Macro Terminal 02 $500.000 -> $590.000 + OK
    "s17": 28.000,  # @840  Scoreboard $1.400.000 STILL RED (02: 590.000, 03: 10.000)
    "s18": 29.400,  # @882  #02 Viktor calculating smirk CU
    "s19": 31.300,  # @939  #01 Lukas tense jaws clenched CU
    "s20": 32.700,  # @981  Left-oblique OTS crowd #07/#09 arguing
    "s21": 34.200,  # @1026 Right-oblique OTS crowd #05/#04 yelling
    "s22": 35.300,  # @1059 Confrontation two-shot #04 pointing at #01 Lukas
    "s23": 36.900,  # @1107 Razor-tight #01 Lukas cold decision CU

    # === ACT 3: Der Gegenangriff: Eine Million! (37.80–53.50s, 11 shots) ===
    "s24": 37.800,  # @1134 Macro Terminal 01 $100.000 -> $1.000.000 + paw slams OK
    "s25": 39.700,  # @1191 Scoreboard $2.300.000 CRIMSON (01: 1.000.000)
    "s26": 40.600,  # @1218 Left-oblique #07 stunned & #02 Viktor exploding in fury
    "s27": 42.000,  # @1260 Tight furious CU #02 Viktor screaming
    "s28": 43.600,  # @1308 Ice-cold CU #01 Lukas unflinching
    "s29": 45.000,  # @1350 OTS #01 Lukas back looking up at $2.300.000 monolith
    "s30": 46.600,  # @1398 Medium arc #05 & #03 realizing
    "s31": 48.100,  # @1443 Right-oblique OTS #02 Viktor cornered by crowd
    "s32": 49.600,  # @1488 Tight profile CU #02 Viktor sweating nervously
    "s33": 50.500,  # @1515 High-angle CU #02 Viktor sulking & backing down
    "s34": 51.600,  # @1548 Scoreboard flips $1.810.000 RED -> $1.000.000 EMERALD GREEN!

    # === ACT 4: Sperre & Der Eine-Dollar-Verrat (53.50–66.50s, 8 shots) ===
    "s35": 53.500,  # @1605 High crane wide emerald arena; #03..#10 lock terminals
    "s36": 56.500,  # @1695 Extreme macro red timer 00:09 -> 00:08
    "s37": 58.000,  # @1740 High-contrast CU #02 Viktor devilish smirk
    "s38": 59.200,  # @1776 Macro Terminal 02 +1 -> $100.001 + OK (pill snaps RED)
    "s39": 60.800,  # @1824 Scoreboard snaps $1.000.001 BLOOD RED (02: 100.001, 03..10 LOCKED)
    "s40": 61.900,  # @1857 Quick whip-cut #03 Clara & #08 horrified recoil
    "s41": 62.600,  # @1878 Right-oblique #02 Viktor smirking beneath towering $1.000.001
    "s42": 64.100,  # @1923 Tight confrontational CU #01 Lukas red/blue split light

    # === ACT 5: Drei Sekunden: Das Ultimative Dilemma (66.50–79.50s, 8 shots) ===
    "s43": 66.500,  # @1995 Left-oblique two-shot #03 Clara pleading desperately -> #01 Lukas
    "s44": 68.900,  # @2067 Extreme macro blazing red timer 00:03
    "s45": 70.100,  # @2103 Macro Terminal 01 WENN DU NACHGIBST: $99.999, paw trembling over -1
    "s46": 72.000,  # @2160 Tight sweat CU #01 Lukas
    "s47": 72.700,  # @2181 Tight menacing smirk CU #02 Viktor
    "s48": 74.600,  # @2238 Tight tearful pleading CU #03 Clara
    "s49": 75.800,  # @2274 High crane wide: all 10 frozen under blood-red $1.000.001
    "s50": 76.600,  # @2298 Iconic final portrait #01 Lukas sweating ("Würdest DU...?")
    "total_dur": 79.500,
    "total_frames": 2385,
}

# (start_s, end_s, spoken_ru_preview, subtitle_de)
PHRASES = [
    # === ACT 1 (0.00–14.20s) ===
    (0.06, 2.62, "Один лишний доллар — и вы потеряете миллион!", "Ein einziger Dollar zu viel – und ihr verliert 1 Million!"),
    (2.76, 6.82, "Вас десять незнакомцев. Три минуты. Каждый вводит сумму, которую хочет забрать.", "Ihr seid 10 Fremde. 3 Minuten Zeit. Jeder tippt ein, wie viel er will."),
    (6.96, 8.92, "Если общая сумма превысит миллион,", "Kommt ihr zusammen über 1 Million,"),
    (9.06, 10.42, "никто не получит ни цента.", "bekommt niemand auch nur einen Cent."),
    (10.56, 11.62, "Ты предлагаешь:", "Du schlägst vor:"),
    (11.76, 13.12, "каждому по сто тысяч долларов.", "Jeder nimmt genau 100.000 Dollar."),
    (13.26, 14.12, "Все соглашаются —", "Alle stimmen zu –"),

    # === ACT 2 (14.20–37.80s) ===
    (14.26, 16.82, "но один мужчина вводит пятьсот тысяч.", "doch ein Mann tippt 500.000 ein."),
    (17.96, 20.22, "Он холодно усмехается: я не уступлю ни доллара.", "Er grinst eiskalt: „Ich gehe keinen einzigen Dollar runter.“"),
    (20.36, 22.95, "Одна женщина сдаётся — ей нужно всего десять тысяч.", "Eine Frau gibt nach – sie will nur 10.000."),
    (23.26, 25.22, "Именно столько стоит её операция.", "Genau so viel braucht sie für ihre Operation."),
    (25.36, 27.88, "Но мужчина тут же накидывает ещё девяносто тысяч!", "Doch sofort knallt der Mann 90.000 drauf!"),
    (28.06, 29.32, "Экран остаётся красным.", "Der Bildschirm bleibt tiefrot."),
    (29.46, 31.22, "Он знает: остальные боятся остаться ни с чем —", "Er weiß: Die anderen haben Angst, leer auszugehen –"),
    (31.36, 32.62, "и будут уступать дальше.", "und werden immer weiter nachgeben."),
    (32.76, 34.12, "Внезапно участники давят уже не на него —", "Plötzlich greifen die anderen nicht mehr ihn an –"),
    (34.26, 35.22, "они набрасываются друг на друга!", "sie gehen aufeinander los!"),
    (35.36, 36.85, "От тебя требуют вообще отказаться от денег.", "Sie fordern sogar, dass DU komplett verzichtest."),

    # === ACT 3 (37.80–53.50s) ===
    (37.86, 39.65, "И тогда ты вводишь целый миллион!", "Also tippst du eine volle MILLION ein!"),
    (40.66, 41.92, "Мужчина в ярости срывается —", "Der Mann rastet völlig aus –"),
    (42.06, 43.52, "он орёт, чтобы ты немедленно снизил сумму!", "er brüllt, du sollst sofort runtergehen!"),
    (43.66, 44.92, "Но ты ледяным тоном ставишь условие:", "Doch du bleibst eiskalt:"),
    (45.06, 46.52, "либо каждому по сто тысяч —", "„Entweder jeder kriegt 100.000 –"),
    (46.66, 48.02, "либо никто не получит ничего!", "oder NIEMAND bekommt etwas!“"),
    (48.16, 49.52, "Теперь уже все ополчились против него.", "Jetzt wenden sich ALLE gegen ihn."),
    (50.56, 51.52, "Наконец он уступает.", "Endlich gibt er nach."),
    (51.66, 53.42, "На экране ровно один миллион долларов!", "Auf dem Bildschirm: exakt 1.000.000 Dollar!"),

    # === ACT 4 (53.50–66.50s) ===
    (53.56, 56.42, "Остальные восемь тут же блокируют свои терминалы — открыты только вы двое.", "Sofort sperren die anderen 8 ihre Terminals – nur ihr 2 bleibt offen."),
    (56.56, 57.92, "Но за девять секунд до конца", "Doch 9 Sekunden vor Schluss"),
    (58.06, 60.68, "он тайком добавляет ровно один доллар!", "tippt er heimlich genau EINEN Dollar drauf!"),
    (60.86, 61.85, "Экран вспыхивает красным.", "Der Bildschirm springt auf Rot."),
    (62.66, 64.02, "Он смотрит на тебя и улыбается:", "Er sieht dich an und lächelt:"),
    (64.16, 66.40, "ты же не оставишь всех без денег из-за одного доллара?", "„Du lässt doch nicht alle leer ausgehen – wegen EINEM Dollar?“"),

    # === ACT 5 (66.50–79.50s) ===
    (66.56, 68.82, "Женщина, которой нужна операция, со слезами умоляет тебя.", "Die Frau mit der Operation fleht dich unter Tränen an."),
    (68.96, 70.02, "Остаётся три секунды!", "Noch 3 Sekunden!"),
    (70.16, 71.95, "Ты можешь уступить один доллар — и спасти всех.", "Du gehst 1 Dollar runter – und rettest alle."),
    (72.76, 74.52, "Или пойти до конца — и этот наглец уйдёт с нулём.", "Oder du ziehst durch – und dieser Mistkerl geht mit null nach Hause."),
    (74.66, 75.78, "Но вместе с ним проиграют и все остальные!", "Doch mit ihm verlieren auch alle anderen!"),
    (76.66, 78.85, "Ты бы уступил ему этот один доллар?", "Würdest DU ihm diesen einen Dollar schenken?"),
]

ACCENT_WORDS = {
    "Million!", "Million,", "100.000", "500.000", "10.000.", "90.000", "tiefrot.",
    "DU", "MILLION", "NIEMAND", "ALLE", "1.000.000", "EINEN", "Rot.", "EINEM",
    "Dollar?“", "3", "Sekunden!", "null", "anderen!", "schenken?",
}


def syllable_weight(word: str) -> float:
    clean = re.sub(r"[^a-zA-ZäöüÄÖÜß0-9]", "", word)
    vowels = re.findall(r"[aeiouyäöüAEIOUYÄÖÜ]+", clean)
    w = max(1.0, float(len(vowels)) * 1.15 + len(clean) * 0.14)
    if word.endswith((".", "!", "?", ":")):
        w += 0.9
    elif word.endswith((",", "–", "—", "…")):
        w += 0.45
    return w


def trim_silence(arr: np.ndarray, thresh: float = 0.008) -> np.ndarray:
    idx = np.where(np.abs(arr) > thresh)[0]
    if len(idx) == 0:
        return arr
    pad = int(0.015 * SR)
    return arr[max(0, idx[0] - pad) : min(len(arr), idx[-1] + pad)]


def time_stretch_ffmpeg(audio_f32: np.ndarray, factor: float) -> np.ndarray:
    factor = max(0.70, min(1.60, factor))
    proc = subprocess.run(
        [
            "ffmpeg", "-y",
            "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "pipe:0",
            "-af", f"atempo={factor:.6f}",
            "-f", "f32le", "-ar", str(SR), "-ac", "1", "pipe:1",
            "-loglevel", "error",
        ],
        input=audio_f32.astype(np.float32).tobytes(),
        stdout=subprocess.PIPE,
        check=True,
    )
    return np.frombuffer(proc.stdout, dtype=np.float32).copy()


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
    voice_m = PiperVoice.load(MODEL_MALE)
    total_dur = SHOT_TIMES["total_dur"]
    total_n = int(round(total_dur * SR))
    full_narr = np.zeros(total_n, dtype=np.float32)
    words_out = []

    for s0, s1, spoken, sub_text in PHRASES:
        win_dur = max(0.45, s1 - s0)
        syn_cfg = SynthesisConfig(
            length_scale=0.86,
            noise_scale=0.62,
            noise_w_scale=0.78,
            sentence_silence=0.04,
        )
        parts = []
        src_sr = 22050
        for ch in voice_m.synthesize(spoken, syn_config=syn_cfg):
            src_sr = ch.sample_rate
            parts.append(ch.audio_float_array)
        raw = np.concatenate(parts) if parts else np.zeros(src_sr // 4, dtype=np.float32)
        arr = signal.resample_poly(raw, SR, src_sr).astype(np.float32)
        trimmed = trim_silence(arr)
        raw_dur = len(trimmed) / SR

        if raw_dur > win_dur * 0.98:
            trimmed = time_stretch_ffmpeg(trimmed, raw_dur / (win_dur * 0.95))
        elif raw_dur < win_dur * 0.62 and len(spoken) > 14:
            trimmed = time_stretch_ffmpeg(trimmed, max(0.84, raw_dur / (win_dur * 0.78)))

        seg_dur = len(trimmed) / SR
        i0 = int(round(s0 * SR))
        n = min(len(trimmed), total_n - i0)
        if n > 0:
            fade = min(int(0.004 * SR), n // 4)
            clip = trimmed[:n].copy()
            if fade > 0:
                clip[:fade] *= np.linspace(0, 1, fade, dtype=np.float32)
                clip[-fade:] *= np.linspace(1, 0, fade, dtype=np.float32)
            full_narr[i0 : i0 + n] += clip

        tokens = sub_text.split()
        ws = [syllable_weight(tok) for tok in tokens]
        tw = sum(ws)
        wt = s0
        disp_dur = max(seg_dur, min(win_dur * 0.96, seg_dur + 0.14))
        for tok, wgt in zip(tokens, ws):
            wdur = disp_dur * (wgt / tw)
            words_out.append({
                "w": tok,
                "s": round(wt, 3),
                "e": round(wt + wdur, 3),
                "accent": tok in ACCENT_WORDS,
            })
            wt += wdur

    styled_narr = apply_studio_vocal_chain(full_narr)
    speech_mask = np.abs(styled_narr) > 0.006
    rms = float(np.sqrt(np.mean(styled_narr[speech_mask] ** 2)) + 1e-9) if np.any(speech_mask) else 0.1
    combined = np.clip(styled_narr * (0.145 / rms), -0.95, 0.95)

    out_wav = os.path.join(HERE, "voice.wav")
    write_wav(out_wav, np.vstack([combined, combined]))

    with open(os.path.join(HERE, "words.json"), "w", encoding="utf-8") as f:
        json.dump(words_out, f, ensure_ascii=False, indent=2)
    with open(os.path.join(HERE, "timeline.json"), "w", encoding="utf-8") as f:
        json.dump(SHOT_TIMES, f, ensure_ascii=False, indent=2)

    print(f"Wrote {out_wav} ({total_dur:.2f}s, {len(words_out)} words, {len(SHOT_TIMES)} beats)")


if __name__ == "__main__":
    main()
