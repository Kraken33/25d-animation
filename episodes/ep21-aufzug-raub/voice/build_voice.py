#!/usr/bin/env python3
"""
Synthesizes frame-locked Russian preview voiceover via Piper TTS for ep21-aufzug-raub
("Aufzug 07: Der Milliarden-Koffer"), locked 1:1 to all 43 hard-cut shots
(100.50s @ 30fps = 3015 frames), while emitting 100% German subtitles (`words.json`)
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

# Exact 43-shot timeline (100.50s @ 30fps = 3015 frames)
SHOT_TIMES = {
    # === ACT 1: Feuer & Übergewicht (0.00–16.50s, 9 shots) ===
    "s01": 0.000,   # @0    40th-floor tech-summit corridor, fire alarm, smoke, crowd rushing Elevator 07
    "s02": 2.400,   # @72   Low angle jammed narrow door gap with thick smoke pouring through
    "s03": 4.500,   # @135  Inside smoky cabin: 7 trapped people sweep
    "s04": 6.400,   # @192  Hero push-in: richest man on Earth clutching heavy sealed silver briefcase
    "s05": 8.900,   # @267  Two-shot / OTS: Sicherheitschef right beside him (earpiece, calm protector)
    "s06": 10.900,  # @327  Overhead display flickers blood-red
    "s07": 12.200,  # @366  Giant crimson LED macro: LIMIT 600 KG · AKTUELL: 660 KG
    "s08": 14.200,  # @426  Tighter crimson LED macro: FAHRT GESPERRT + brass plaque AUFZUG 07
    "s09": 15.400,  # @462  Cabin panic recoil in pulsing crimson smoke

    # === ACT 2: Asthma-Spray & 20 Kilo zu viel (16.50–35.00s, 8 shots) ===
    "s10": 16.500,  # @495  Everyone coughing, ripping off coats, bags & shoes
    "s11": 18.600,  # @558  Low corridor shot: coats, bags & shoes flying out through narrow door gap
    "s12": 20.600,  # @618  CLUE C1: Billionaire pulls blue-white Asthma-Spray from trouser pocket & puffs!
    "s13": 23.800,  # @714  Giant crimson LED drops 660 -> 620 KG and locks red
    "s14": 26.200,  # @786  Wide cabin: bare floor, only sealed silver briefcase left
    "s15": 28.600,  # @858  CLUE C2: Billionaire clutches case: "Da ist mein Milliarden-Chip drin!"
    "s16": 31.200,  # @936  Woman passenger coughing furiously: "Was bringt uns dein Chip, wenn wir ersticken?!"
    "s17": 33.600,  # @1008 Crowd pressing inward through swirling smoke

    # === ACT 3: Koffer-Abwurf & Lastenaufzug (35.00–55.50s, 8 shots) ===
    "s18": 35.000,  # @1050 CLUE C3: Sicherheitschef braces shoulders trying to squeeze out narrow gap
    "s19": 37.800,  # @1134 Macro jammed steel gap: way too narrow for a human body
    "s20": 39.600,  # @1188 Floor-level door-gap shot: coughing billionaire shoves silver briefcase out
    "s21": 42.400,  # @1272 Harsh cut crimson LED: 605 KG · FAHRT GESPERRT
    "s22": 44.500,  # @1335 Stunned faces peering out through smoky door crack
    "s23": 46.200,  # @1386 MID-TWIST: Dark gas-masked figure emerges calmly from hallway smoke!
    "s24": 49.000,  # @1470 Low corridor track: steps over bags/coats, grabs ONLY the silver briefcase!
    "s25": 52.000,  # @1560 Wide corridor: masked thief enters neighboring LASTENAUFZUG, doors slam shut!

    # === ACT 4: 40 Sekunden & Fehlalarm (55.50–69.50s, 6 shots) ===
    "s26": 55.500,  # @1665 Claustrophobic cabin + 00:40 countdown ticking down while 605 KG stays dead
    "s27": 58.600,  # @1758 Violent mechanical jolt: jammed doors SLAM shut!
    "s28": 60.200,  # @1806 COLOR FLIP: LED snaps EMERALD GREEN 550 KG · FAHRT FREI!
    "s29": 62.600,  # @1878 Express descent: floor counter races 40 -> 01 in cool crisp light
    "s30": 64.600,  # @1938 Radio / speaker crackle: "Sofort knackt der Funk:"
    "s31": 66.500,  # @1995 Quick flash of harmless smoke canisters on floor 40 -> stunned passengers

    # === ACT 5: Asthma-Spray-Twist & Schachmatt (69.50–100.50s, 12 shots) ===
    "s32": 69.500,  # @2085 COLOR SHOCK: Doors open to grand glass Lobby at night; Sicherheitschef turns away
    "s33": 72.200,  # @2166 OTS Sicherheitschef walking toward exit: "Boss, ich sperre die Ausgänge!"
    "s34": 74.400,  # @2232 Ice-cold hero push-in: billionaire smirks: "Bleib stehen."
    "s35": 77.000,  # @2310 PAYOFF MACRO 1: Unscrewing the blue-white Asthma-Spray cap!
    "s36": 79.800,  # @2394 PAYOFF MACRO 2: Tiny glowing 3g microchip tumbles out into paw!
    "s37": 82.000,  # @2460 Billionaire CU holding glowing 3g chip: "Wiegt 3 Gramm. Wozu 15-Kilo-Koffer?"
    "s38": 85.400,  # @2562 Lobby glass front: blue/red police lights! Officers pin masked thief outside!
    "s39": 88.400,  # @2652 Frozen Sicherheitschef bathed in flashing blue/red strobes ("Maulwurf...")
    "s40": 90.800,  # @2724 PAYOFF MACRO 3: Open silver briefcase with stamped BLEI 15 KG bars + GPS blinker!
    "s41": 94.000,  # @2820 Tight confrontation two-shot: "Stark geschauspielert an der Tür..."
    "s42": 96.200,  # @2886 Razor-tight billionaire CU: "...dass der Chip im Silberkoffer liegt – dir."
    "s43": 98.200,  # @2946 2 POLIZEI officers step behind Sicherheitschef; steel handcuffs click shut!
    "total_dur": 100.500,
    "total_frames": 3015,
}

# (start_s, end_s, spoken_ru_preview, subtitle_de)
PHRASES = [
    # === ACT 1 (0.00–16.50s) ===
    (0.06, 2.32, "Пожар на сороковом этаже — но последний лифт на шестьдесят килограммов тяжелее нормы!", "Feuer im 40. Stock – doch der letzte Aufzug ist 60 Kilo zu schwer!"),
    (2.46, 4.42, "Густой дым валит сквозь узкую дверную щель.", "Dichter Rauch drückt durch den engen Türspalt."),
    (4.56, 6.32, "Семь человек в ловушке —", "7 Menschen stecken fest –"),
    (6.46, 8.82, "среди них богатейший человек планеты с тяжёлым серебряным кейсом.", "unter ihnen der reichste Mann der Welt mit einem schweren Silberkoffer."),
    (8.96, 10.82, "Прямо рядом стоит его начальник охраны.", "Direkt neben ihm steht sein Sicherheitschef."),
    (10.96, 12.12, "Дисплей вспыхивает красным.", "Das Display blitzt rot auf."),
    (12.26, 14.12, "Лимит шестьсот кило. Сейчас шестьсот шестьдесят.", "„LIMIT 600 KG · AKTUELL: 660 KG."),
    (14.26, 15.85, "Движение заблокировано.", "FAHRT GESPERRT.“"),

    # === ACT 2 (16.50–35.00s) ===
    (16.56, 20.48, "Все заходятся кашлем. Пальто, сумки и ботинки летят в коридор.", "Alle husten. Mäntel, Taschen und Schuhe fliegen raus in den Flur."),
    (20.66, 23.68, "Миллиардер судорожно достаёт из кармана брюк ингалятор от астмы и ловит воздух.", "Der Milliardär zieht hektisch ein Asthma-Spray aus der Hosentasche und ringt nach Luft."),
    (23.86, 26.08, "Цифры падают — и замирают на шестистах двадцати килограммах.", "Die Anzeige fällt – und bleibt bei 620 KG stehen."),
    (26.26, 28.48, "Всё выброшено, внутри остался только опечатанный серебряный кейс.", "Alles ist draußen, nur der versiegelte Silberkoffer ist noch drin."),
    (28.66, 31.08, "Он прижимает его к груди: там мой чип за миллиарды!", "Er presst ihn an sich: „Da ist mein Milliarden-Chip drin!“"),
    (31.26, 34.45, "Женщина хрипит: какой толк от твоего чипа, если мы тут задохнёмся?!", "Eine Frau keucht: „Was bringt uns dein Chip, wenn wir hier ersticken?!“"),

    # === ACT 3 (35.00–55.50s) ===
    (35.06, 37.68, "Начальник охраны упирается в узкую щель, пытается выйти сам —", "Sein Sicherheitschef stemmt sich gegen die schmale Öffnung, will selbst raus –"),
    (37.86, 39.48, "но проём слишком узок.", "doch die Lücke ist viel zu eng."),
    (39.66, 42.28, "Задыхаясь, миллиардер проталкивает кейс через дверь.", "Hustend schiebt der Milliardär den Koffer durch die Tür."),
    (42.46, 44.40, "Шестьсот пять кило — всё ещё заблокировано.", "605 KG – immer noch gesperrt."),
    (46.26, 48.88, "Из дыма спокойно выходит фигура в противогазе,", "Eine Gestalt mit Gasmaske tritt aus dem Qualm,"),
    (49.06, 51.88, "не трогает ни одну сумку, хватает ТОЛЬКО кейс —", "lässt jede Tasche liegen, greift NUR den Koffer –"),
    (52.06, 55.15, "и исчезает в грузовом лифте рядом.", "und verschwindet im Lastenaufzug nebenan."),

    # === ACT 4 (55.50–69.50s) ===
    (55.56, 58.48, "Сорок бесконечных секунд кабина остаётся мёртвой.", "40 endlose Sekunden bleibt die Kabine tot."),
    (58.66, 60.08, "Затем двери с грохотом захлопываются.", "Dann knallen die Türen zu."),
    (60.26, 62.48, "Зелёный свет: пятьсот пятьдесят килограммов!", "Grün: 550 KG!"),
    (62.66, 64.48, "Лифт стремительно несётся вниз.", "Der Aufzug schießt nach unten."),
    (64.66, 66.38, "Тут же щёлкает рация:", "Sofort knackt der Funk:"),
    (66.56, 69.25, "Ложная тревога на сороковом — пожара нет, только дымовые шашки!", "„Fehlalarm im 40. – kein Feuer, nur Rauchpatronen!“"),

    # === ACT 5 (69.50–100.50s) ===
    (69.56, 72.08, "В лобби начальник охраны поспешно отворачивается:", "In der Lobby dreht sich der Sicherheitschef hastig weg:"),
    (72.26, 74.28, "Босс, я перекрываю все выходы!", "„Boss, ich sperre die Ausgänge!“"),
    (74.46, 76.85, "Но миллиардер ледяно улыбается: стой на месте.", "Doch der Milliardär lächelt eiskalt: „Bleib stehen.“"),
    (77.06, 79.68, "Он спокойно откручивает колпачок своего ингалятора —", "Ruhig schraubt er die Kappe seines Asthma-Sprays auf –"),
    (79.86, 81.88, "и высыпает в ладонь крошечный чип.", "und kippt einen winzigen Chip in seine Hand."),
    (82.06, 85.25, "Настоящий прототип весит три грамма. Зачем ему пятнадцатикилограммовый кейс?", "„Der echte Prototyp wiegt 3 Gramm. Wozu braucht der einen 15-Kilo-Koffer?“"),
    (85.46, 88.28, "За стеклянным фасадом вспыхивают мигалки — полиция валит грабителя на землю.", "Vor der Glasfront blitzt Blaulicht auf – Beamte drücken den Maskierten zu Boden."),
    (88.46, 90.68, "Уже неделю я знаю, что у меня крот.", "„Seit einer Woche weiß ich von einem Maulwurf."),
    (90.86, 93.88, "Утром взломали весы лифта — поэтому я набил кейс свинцом и маячком.", "Heute Morgen wurde die Aufzugswaage manipuliert – also hab ich den Koffer mit Blei und einem Peilsender gefüllt.“"),
    (94.06, 96.08, "Отлично сыграл у двери. Но я рассказал только ОДНОМУ,", "„Stark geschauspielert an der Tür. Aber ich hab nur EINEM vorher erzählt,"),
    (96.26, 98.08, "что чип лежит в серебряном кейсе — тебе.", "dass der Chip im Silberkoffer liegt – dir.“"),
    (98.26, 100.28, "Двое полицейских встают за спиной начальника охраны. Щёлкают наручники.", "2 Beamte treten hinter den Sicherheitschef. Die Handschellen klicken."),
]

ACCENT_WORDS = {
    "Feuer", "40.", "60", "schwer!", "7", "Silberkoffer.", "Sicherheitschef.",
    "„LIMIT", "600", "660", "KG.", "FAHRT", "GESPERRT.“",
    "Asthma-Spray", "620", "KG", "Milliarden-Chip", "drin!“", "ersticken?!“",
    "eng.", "605", "Gasmaske", "NUR", "Lastenaufzug",
    "40", "550", "KG!", "Fehlalarm", "Rauchpatronen!“",
    "eiskalt:", "„Bleib", "stehen.“", "Asthma-Sprays", "Chip", "3", "Gramm.",
    "15-Kilo-Koffer?“", "Blaulicht", "Maulwurf.", "Blei", "Peilsender",
    "EINEM", "dir.“", "Handschellen", "klicken.",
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
    factor = max(0.70, min(1.55, factor))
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
            length_scale=0.88,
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
