#!/usr/bin/env python3
"""
Synthesizes frame-locked Russian preview voiceover via Piper TTS for ep23-wagen-13
("Steig NIE in den leeren ICE-Wagen 13!"), locked 1:1 to all 40 hard-cut shots
(97.50s @ 30fps = 2925 frames), while emitting 100% German subtitles (`words.json`)
and exact shot beat anchors (`timeline.json`) ready for final German ElevenLabs
voice swap (`tighten_voice_de.py`).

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

# Exact 40-shot timeline (97.50s @ 30fps = 2925 frames)
SHOT_TIMES = {
    # === ACT 1: Die Falle & Regel 1 (0.00–25.20s, 10 shots) ===
    "s01": 0.000,   # @0    Low-angle 3/4 Wagen 13: Glastür slams shut, red GESPERRT
    "s02": 2.400,   # @72   Macro overhead LED Zuguhr: 02:14 [subTop]
    "s03": 4.300,   # @129  Oblique side window: midnight tunnel rushing cyan/black
    "s04": 7.300,   # @219  Macro phone overlay: NACHTZUG-CHAT PLATZ 41 [subTop]
    "s05": 9.800,   # @294  Rule Card HUD: REGEL 1: KEIN WORT LAUT [subTop]
    "s06": 12.400,  # @372  OTS Jonas -> Clara across aisle (olive parka)
    "s07": 14.800,  # @444  Macro Clara's tablet: live CCTV of empty Übergang [subTop]
    "s08": 17.300,  # @519  Tight 3/4 CU Felix yelling panicked (red backpack)
    "s09": 20.400,  # @612  Ceiling strip light flickers crimson! Wide aisle shudder
    "s10": 21.800,  # @654  Frosted glass door CU: outside echo wave repeats Felix

    # === ACT 2: Regel 2 — Die Uhr & Der Takt (25.20–42.00s, 6 shots) ===
    "s11": 25.200,  # @756  Rule Card HUD: REGEL 2: NUR AUF DIE UHR [subTop]
    "s12": 28.600,  # @858  Strobe blast across Übergang! Brandt knocks Klopf. Klopf. Rumms.
    "s13": 31.100,  # @933  Tight glass view: Herr Brandt shouting ("Hilfe! Es brennt!")
    "s14": 33.600,  # @1008 Macro Brandt's phone pressed to glass: 02:14 [subTop]
    "s15": 36.200,  # @1086 Tight push-in Jonas staring down, refusing eye contact
    "s16": 38.800,  # @1164 Tilt-up macro LED Zuguhr: 02:14 -> 02:15 [subTop]

    # === ACT 3: Regel 3 — Einer fehlt! (42.00–57.20s, 7 shots) ===
    "s17": 42.000,  # @1260 Rule Card HUD: REGEL 3: MENSCHEN ZÄHLEN [subTop]
    "s18": 45.800,  # @1374 Wide diagonal aisle: 3 glowing brackets (Jonas, Clara, Felix)
    "s19": 48.200,  # @1446 1.6s pitch-black smash cut blackout!
    "s20": 49.800,  # @1494 Light snaps on! LED Zuguhr: 02:16 [subTop]
    "s21": 51.800,  # @1554 High-corner aisle view: 2/3 left (Jonas & Clara)
    "s22": 53.600,  # @1608 Push-in on Felix's empty seat: only slumped red backpack
    "s23": 55.700,  # @1671 Razor-tight CU Clara pressing lips tight in dread

    # === ACT 4: Regel 4 — Der rote Riegel (57.20–71.20s, 6 shots) ===
    "s24": 57.200,  # @1716 Rule Card HUD: REGEL 4: RIEGEL HÜTEN [subTop]
    "s25": 60.200,  # @1806 Tight 3/4 view red bolt + card reader (NUR DIENSTKARTE)
    "s26": 62.900,  # @1887 Macro rattling door handle!
    "s27": 65.100,  # @1953 Status LED flips red -> pulsing amber/yellow
    "s28": 67.000,  # @2010 Profile action: Clara lunges & throws red bolt up
    "s29": 69.500,  # @2085 Tight bolt macro: KLICK! Solid red lock restored

    # === ACT 5: Regel 5 — Der falsche Retter & Dilemma (71.20–97.50s, 11 shots) ===
    "s30": 71.200,  # @2136 Rule Card HUD: REGEL 5: UHR PRÜFEN [subTop]
    "s31": 74.800,  # @2244 Green Dienstkarte taps reader -> PIEP! Emerald GREEN!
    "s32": 77.400,  # @2322 Sliding Glastür glides open into warm amber light!
    "s33": 79.200,  # @2376 Hero reveal Zugbegleiterin Weber waving ("Raus! 10 Sek!")
    "s34": 82.100,  # @2463 Bright orange sparks bursting past open doorframe
    "s35": 83.900,  # @2517 Tight 3/4 Weber knocks doorframe: Klopf. Klopf. Rumms.
    "s36": 86.000,  # @2580 Full-screen tablet macro: 02:14 [subTop]
    "s37": 88.200,  # @2646 Snap cut LED Zuguhr: 02:19 + 00:10 countdown [subTop]
    "s38": 90.200,  # @2706 Tight dread CU Jonas glancing between Weber & Clara
    "s39": 92.200,  # @2766 Dramatic split framing: Weber (A) vs Clara at bolt (B)
    "s40": 94.400,  # @2832 Final choice cards overlay (A vs B) holding over slow dolly
    "total_dur": 97.500,
    "total_frames": 2925,
}

# (start_s, end_s, spoken_ru_preview, subtitle_de)
PHRASES = [
    # === ACT 1 (0.00–25.20s) ===
    (0.08, 2.34, "Стеклянная дверь захлопывается! Красным мигает: заблокировано!", "Die Glastür knallt zu. Rot blinkt auf: GESPERRT."),
    (2.46, 4.22, "Часы в поезде: два четырнадцать.", "Zuguhr: 02:14."),
    (4.36, 7.22, "Твой последний ночной айс-экспресс несётся в темноту.", "Dein letzter Nacht-ICE rast ins Dunkel."),
    (7.36, 9.72, "Телефон вибрирует: чат поезда с места сорок один.", "Dein Handy brummt: Nachtzug-Chat von Platz 41."),
    (9.86, 12.32, "Правило один: не произноси ни слова вслух.", "Regel 1: Sprich kein Wort laut."),
    (12.46, 14.72, "Напротив сидит Клара.", "Gegenüber sitzt Clara."),
    (14.86, 17.22, "Молча показывает камеру у двери на своём планшете.", "Stumm zeigt sie die Türkamera auf ihrem Tablet."),
    (17.36, 20.32, "Позади в панике кричит Феликс: Алло! Нас кто-нибудь слышит?", "Hinter dir ruft Felix panisch: „Hallo? Hört uns jemand?“"),
    (20.46, 21.74, "Свет дёргается красным.", "Das Licht zuckt rot."),
    (21.86, 25.10, "Через три секунды снаружи отвечает его же голос: Алло! Нас кто-нибудь слышит?", "3 Sekunden später antwortet Felix’ eigene Stimme von draußen: „Hallo? Hört uns jemand?“"),

    # === ACT 2 (25.20–42.00s) ===
    (25.28, 28.52, "Правило два: не смотри в лицо тому, кто снаружи. Только на часы.", "Regel 2: Schau draußen nie ins Gesicht, nur auf die Uhr."),
    (28.66, 31.02, "Стробоскоп! Господин Брандт колотит в стекло: тук, тук, бам!", "Stroboskoplicht. Herr Brandt hämmert ans Glas. Klopf. Klopf. Rumms."),
    (31.16, 33.52, "Помогите! Пожар!", "„Hilfe! Es brennt!“"),
    (33.66, 36.12, "Ты упорно смотришь на его экран: два четырнадцать.", "Du starrst stur auf sein Display: 02:14."),
    (36.26, 38.72, "А прямо над ним часы в вагоне", "Über ihm springt die Zuguhr"),
    (38.86, 41.88, "перескакивают на два пятнадцать.", "auf 02:15."),

    # === ACT 3 (42.00–57.20s) ===
    (42.08, 45.72, "Правило три: считай людей. Кого-то нет — держись подальше от окна, держи засов!", "Regel 3: Zähl die Menschen. Fehlt einer, bleib weg vom Fenster – halt den Riegel fest!"),
    (45.86, 48.12, "Ты, Клара, Феликс — трое.", "Du, Clara, Felix – 3."),
    (48.26, 49.72, "Секунда кромешной тьмы.", "Eine Sekunde stockdunkel."),
    (49.86, 51.72, "Свет загорается. Два шестнадцать.", "Licht an. Zuguhr: 02:16."),
    (51.86, 53.52, "Вас осталось двое.", "Nur noch 2."),
    (53.66, 55.62, "На сиденье Феликса лежит лишь красный рюкзак.", "Auf Felix’ Sitz liegt bloß noch sein roter Rucksack."),
    (55.76, 57.12, "Клара сжимает губы.", "Clara presst die Lippen zusammen."),

    # === ACT 4 (57.20–71.20s) ===
    (57.28, 60.12, "Правило четыре: не спускай глаз с красного засова.", "Regel 4: Verlier den roten Türriegel nie aus den Augen."),
    (60.26, 62.82, "Без настоящей служебной карты он не откроется.", "Ohne echte Dienstkarte bleibt er zu."),
    (62.96, 65.02, "Ручка бешено дёргается.", "Die Klinke ruckelt wild."),
    (65.16, 66.92, "Замок мигает жёлтым.", "Das Schloss flackert gelb."),
    (67.06, 69.42, "Клара бросается вперёд и дёргает засов вверх.", "Clara stürzt vor und reißt den Bolzen hoch."),
    (69.56, 71.10, "Щелчок. Снова красный.", "Klick. Wieder rot."),

    # === ACT 5 (71.20–97.50s) ===
    (71.28, 74.72, "Правило пять: если кто-то считает до нуля — проверь часы, прежде чем идти!", "Regel 5: Zählt jemand bis null, prüf die Uhr, bevor du gehst!"),
    (74.86, 77.32, "Пип! Зелёная карта открывает стеклянную дверь!", "Piep! Eine grüne Karte entriegelt die Glastür."),
    (77.46, 79.12, "Настоящая карта!", "Eine echte Karte!"),
    (79.26, 82.02, "Проводница Вебер кричит: Выходите! Отцепка через десять секунд!", "Weber ruft: „Raus! Abkopplung in 10 Sekunden!“"),
    (82.16, 83.82, "Сыплются искры!", "Funken sprühen."),
    (83.96, 85.92, "Тук, тук, бам! Тот же самый ритм!", "Klopf. Klopf. Rumms. Derselbe Takt."),
    (86.06, 88.12, "Её планшет показывает: два четырнадцать.", "Ihr Tablet zeigt: 02:14."),
    (88.26, 90.12, "Часы в вагоне: два девятнадцать!", "Die Zuguhr: 02:19."),
    (90.26, 92.12, "Что ты сделаешь?", "Was tust du?"),
    (92.26, 94.32, "А: выйти с Вебер, пока вагон не отцепился.", "A: Mit Weber raus, bevor Wagen 13 abkoppelt."),
    (94.46, 97.10, "Или Б: остаться с Кларой, потому что часы Вебер стоят.", "Oder B: Bei Clara bleiben, weil Webers Uhr steht."),
]

ACCENT_WORDS = {
    "GESPERRT.", "02:14.", "02:15.", "02:16.", "02:19.",
    "Regel", "1:", "2:", "3:", "4:", "5:",
    "Klopf.", "Rumms.", "„Hilfe!", "brennt!“",
    "Rucksack.", "Klick.", "Piep!", "„Raus!", "10",
    "Takt.", "A:", "B:", "Weber", "Clara", "steht.",
}


def syllable_weight(word: str) -> float:
    clean = re.sub(r"[^A-Za-zÄÖÜäöüß0-9]", "", word)
    if not clean:
        return 0.4
    if any(ch.isdigit() for ch in clean):
        return max(1.6, len(clean) * 0.6)
    v = len(re.findall(r"[aeiouyäöüAEIOUYÄÖÜ]+", clean))
    return max(0.8, float(v) + 0.15 * len(clean))


def trim_silence(arr: np.ndarray, thresh: float = 0.008) -> np.ndarray:
    idx = np.where(np.abs(arr) > thresh)[0]
    if len(idx) == 0:
        return arr
    pad = int(0.015 * SR)
    return arr[max(0, idx[0] - pad) : min(len(arr), idx[-1] + pad)]


def time_stretch_ffmpeg(audio_f32: np.ndarray, factor: float) -> np.ndarray:
    factor = max(0.70, min(1.65, factor))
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
