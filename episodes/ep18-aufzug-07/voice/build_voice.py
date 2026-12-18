#!/usr/bin/env python3
"""
Synthesizes frame-locked Russian preview voiceover via Piper TTS for ep18-aufzug-07
("Aufzug 07: Übergewicht" — Part 1 of the standalone-first 3-part AUFZUG 07 trilogy),
locked 1:1 to all 52 hard-cut shots (103.50s @ 30fps = 3105 frames), while emitting
100% German subtitles (`words.json`) and exact 52-shot beat anchors (`timeline.json`)
ready for final German ElevenLabs voice swap (`tighten_voice_de.py`).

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

MODEL_MALE = os.path.expanduser("~/.local/share/piper-voices/ru_RU-dmitri-medium.onnx")

# Mandatory channel studio vocal signature (exact ep04/ep14/ep15 chain):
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

# Exact 52-shot timeline (103.50s @ 30fps = 3105 frames) modeled on #01 Oh-ChyvMdpI funnel cadence
SHOT_TIMES = {
    # === ACT 1: Hook & Übergewicht (0.00–16.00s, 10 shots = 37.5 cuts/min) ===
    "s01": 0.000,   # @0    Corridor Floor 40 oblique sprint toward Elevator 07
    "s02": 1.800,   # @54   Doorway leap; steel doors slam shut behind Lukas
    "s03": 3.500,   # @105  Inside warm amber cabin: 9 strangers packed around you
    "s04": 5.300,   # @159  Macro brass plaque + green LED: AUFZUG 07 · MAX. 600 KG
    "s05": 7.300,   # @219  Ceiling light flickers + violent brake jolt
    "s06": 8.800,   # @264  Alarm beacon spins red; cabin flips blood-red
    "s07": 10.100,  # @303  Giant crimson LED: ÜBERGEWICHT 680 KG · 10:00
    "s08": 12.000,  # @360  Tight Lukas shock close-up (crimson rim)
    "s09": 13.800,  # @414  Over-the-shoulder past Clara & Weber up at ticking brake warning

    # === ACT 2: Logical Plan Fails (16.00–36.50s, 11 shots = 32.2 cuts/min) ===
    "s10": 16.000,  # @480  All 9 strangers snap heads toward Lukas
    "s11": 18.000,  # @540  Tight Lukas nervous close-up ("Du warst der Letzte")
    "s12": 19.800,  # @594  Lukas drops crossbody bag toward hatch (unmarked black keycard peeks!)
    "s13": 22.000,  # @660  Low hatch macro: bag tumbles into dark shaft
    "s14": 24.000,  # @720  Brandt, Hannah & Laura toss coats and bags
    "s15": 26.000,  # @780  Markus heaves heavy steel toolbox down the hatch
    "s16": 28.200,  # @846  Upward wide shot: 10 hopeful faces looking up
    "s17": 30.200,  # @906  Giant crimson LED: 680 KG frozen (0g drop!)
    "s18": 32.200,  # @966  Tight bewildered reaction: Lukas, Clara & Weber
    "s19": 34.200,  # @1026 Macro crimson timer: 05:00

    # === ACT 3: Mid-Video Anomaly (36.50–53.00s, 10 shots = 36.4 cuts/min) ===
    "s20": 36.500,  # @1095 Lukas steps forward urgently gesturing
    "s21": 38.500,  # @1155 Quick pan across commuters calling out weights
    "s22": 40.300,  # @1209 Tight Lukas stunned freeze
    "s23": 42.000,  # @1260 Cabin wide + clean diegetic HUD math: 10 PERSONEN = 580 KG < 600 KG
    "s24": 44.200,  # @1326 Tight Lukas shouting upward ("Ihr seid UNTER dem Limit!")
    "s25": 45.800,  # @1374 Harsh cut to stubborn crimson display: 680 KG
    "s26": 47.400,  # @1422 Herr Weber reaches wall panel and presses NOTRUF
    "s27": 49.300,  # @1479 Giant crimson intercom flash: VERBINDUNG BLOCKIERT
    "s28": 51.200,  # @1536 Giant timer 02:00 + panic erupts across cabin

    # === ACT 4: Crisis, Betrayal & Drop (53.00–75.50s, 11 shots = 29 -> 22 cuts/min) ===
    "s29": 53.000,  # @1590 Low-angle Herr Brandt furious shout pointing at Lukas
    "s30": 55.600,  # @1668 Lukas pleading back against steel wall
    "s31": 57.600,  # @1728 Brandt & Markus lunge and grab Lukas's arms
    "s32": 59.800,  # @1794 Floor hatch rips open; Lukas shoved onto dark I-beam in shaft
    "s33": 62.200,  # @1866 Dramatic low-angle POV looking UP through grate at 9 faces
    "s34": 64.600,  # @1938 Tight focus on Clara & Herr Weber hesitating in horror (Ep 2 duo!)
    "s35": 67.200,  # @2016 Crimson shaft beacon & LED: BREMSEN 00:10
    "s36": 69.000,  # @2070 Floor hatch SLAMS shut overhead; Lukas's grip slips
    "s37": 71.000,  # @2130 Rapid countdown: 00:05 -> terrified eyes -> slipping hands ("5. 4. 3.")
    "s38": 72.800,  # @2184 Lukas drops into pitch blackness, eyes squeezed shut
    "s39": 74.300,  # @2229 1.2s silence vacuum + blinding white flash ("...doch es passiert NICHTS.")

    # === ACT 5: Color-Shock Paradigm Shift & Etage -1 Lore Door (75.50–103.50s, 13 shots) ===
    "s40": 75.500,  # @2265 Soft bounce onto thick blue safety mat 2m below cabin
    "s41": 78.000,  # @2340 COLOR SHOCK: Giant warehouse floodlights ignite (sterile cyan/daylight!)
    "s42": 80.600,  # @2418 Wide reveal: AUFZUG 07 suspended on hydraulic rig inside ground-floor hall
    "s43": 83.000,  # @2490 Lukas stares up at elevated tinted-glass observation booth
    "s44": 85.400,  # @2562 Inside clinical lab: Dr. Kästner & Dr. Voigt watching CCTV bank
    "s45": 87.600,  # @2628 Macro clipboard: TEST 07 · PHASE 1 — ERSTES OPFER: 08:00 ✓
    "s46": 90.400,  # @2712 Lukas slams fists against glass — freezes looking at Monitor 2
    "s47": 92.600,  # @2778 Monitor 2 close-up: cabin LED flips GREEN: 599 KG — DANKE
    "s48": 95.200,  # @2856 Doors stay locked — passengers' relief turns to dread as floor hits -1
    "s49": 97.600,  # @2928 Cold smirk Dr. Voigt pressing glowing crimson start button
    "s50": 99.600,  # @2988 Chilling close-up Dr. Kästner ("Phase 1 war nur der Filter.")
    "s51": 101.200, # @3036 AUFZUG 07 descends beneath ground floor into dark shaft
    "s52": 102.700, # @3081 Final CCTV sneak-peek: white ETAGE -1 hall with 8 chairs (9 GÄSTE · 8 STÜHLE)
    "total_dur": 105.000,
    "total_frames": 3150,
}

# (start_s, end_s, spoken_ru_preview, subtitle_de)
PHRASES = [
    # === ACT 1 (0.00–16.00s) ===
    (0.06, 2.25, "Ты запрыгиваешь в последний лифт на сороковом этаже,", "Du springst im 40. Stock in den letzten Aufzug –"),
    (2.30, 3.45, "за секунду до закрытия дверей.", "1 Sekunde bevor die Türen zugehen."),
    (3.55, 5.20, "Внутри уже стоят девять незнакомцев.", "Drinnen stehen 9 Fremde."),
    (5.35, 7.22, "Над дверью табличка: лифт семь — максимум шестьсот килограммов.", "Über der Tür steht: AUFZUG 07 – MAX. 600 KG."),
    (7.35, 8.72, "Внезапно мигает свет. Кабина резко встаёт.", "Plötzlich flackert das Licht. Die Kabine stoppt."),
    (8.85, 10.02, "Экран становится кроваво-красным.", "Der Bildschirm wird blutrot."),
    (10.15, 13.65, "Перегруз: шестьсот восемьдесят килограммов. Через десять минут тормоза отключатся.", "„Übergewicht: 680 kg. In 10 Minuten lösen sich die Bremsen.“"),
    (13.85, 15.88, "Если вес не опустится ниже шестисот.", "„…außer das Gewicht sinkt unter 600.“"),

    # === ACT 2 (16.00–36.50s) ===
    (16.08, 17.92, "Все девять голов тут же поворачиваются к тебе.", "Sofort drehen sich alle 9 Köpfe zu dir."),
    (18.06, 19.65, "Ведь ты зашёл последним.", "Du warst der Letzte."),
    (19.86, 23.85, "Ты срываешь рюкзак и бросаешь его через аварийный люк в шахту.", "Du wirfst deinen Rucksack durch die Notklappe."),
    (24.08, 28.05, "Остальные швыряют следом пальто, сумки и даже тяжёлый ящик с инструментами.", "Die anderen werfen Mäntel, Taschen und einen schweren Werkzeugkoffer hinterher."),
    (28.28, 30.10, "Все с надеждой смотрят вверх.", "Alle starren hoch."),
    (30.26, 32.10, "Шестьсот восемьдесят килограммов.", "680 kg."),
    (32.26, 34.08, "Ни на один грамм меньше.", "Kein EINZIGES Gramm weniger."),
    (34.26, 36.25, "Остаётся пять минут.", "Noch 5 Minuten."),

    # === ACT 3 (36.50–53.00s) ===
    (36.58, 40.15, "Ты кричишь, чтобы каждый назвал свой вес — и быстро складываешь в уме.", "Du rufst, jeder soll sein Gewicht nennen – und rechnest zusammen."),
    (40.36, 41.88, "И вдруг замираешь.", "Doch du erstarrst."),
    (42.06, 44.10, "Все десять человек весят всего пятьсот восемьдесят килограммов.", "Alle 10 wiegen nur 580 kg."),
    (44.26, 45.72, "Вы НИЖЕ лимита!", "Ihr seid UNTER dem Limit!"),
    (45.86, 47.30, "Но весы упрямо показывают шестьсот восемьдесят.", "Doch die Waage bleibt bei 680."),
    (47.46, 49.22, "Пожилой мужчина жмёт кнопку вызова.", "Ein alter Mann drückt den Notruf."),
    (49.36, 51.10, "Красная вспышка: связь заблокирована.", "Rot blinkt es auf: VERBINDUNG BLOCKIERT."),
    (51.28, 52.85, "Остаётся две минуты.", "Noch 2 Minuten."),

    # === ACT 4 (53.00–75.50s) ===
    (53.08, 55.45, "Мужчина в костюме орёт: кто зашёл последним — выходит первым!", "Ein Mann im Anzug brüllt: „Wer zuletzt kam, geht zuerst!“"),
    (55.66, 57.50, "Ты кричишь, что весы врут —", "Du schreist, die Waage lügt –"),
    (57.66, 62.05, "но двое хватают тебя за руки, открывают люк в полу и сталкивают на балку в шахте.", "doch zwei Männer packen dich, reißen die Bodenluke auf und stoßen dich auf einen Träger im Schacht."),
    (62.26, 64.48, "Девять лиц смотрят вниз сквозь решётку.", "9 Gesichter starren herab."),
    (64.66, 67.08, "Только девушка и старик в ужасе замирают — но никто не помогает.", "Nur eine Frau und der alte Mann zögern – doch niemand hilft dir."),
    (67.26, 68.85, "Десять секунд.", "„10 Sekunden.“"),
    (69.06, 70.90, "Люк захлопывается. Пальцы соскальзывают.", "Die Luke knallt zu. Deine Finger rutschen ab."),
    (71.06, 72.70, "Пять. Четыре. Три.", "Fünf. Vier. Drei."),
    (72.86, 74.22, "Ты падаешь в темноту и зажмуриваешься —", "Du stürzt ins Dunkle – schließt die Augen –"),
    (74.45, 75.42, "но не происходит НИЧЕГО.", "doch es passiert NICHTS."),

    # === ACT 5 (75.50–103.50s) ===
    (75.58, 77.88, "Ты мягко падаешь на синий мат в двух метрах ниже.", "Du landest auf einer blauen Matte, 2 Meter tiefer."),
    (78.08, 80.48, "Вспыхивают прожекторы. Никакого небоскрёба —", "Scheinwerfer flammen auf. Kein Wolkenkratzer –"),
    (80.66, 82.88, "лифт висит в огромном ангаре на первом этаже.", "eine riesige Halle im Erdgeschoss."),
    (83.08, 85.28, "За тонированным стеклом сидят двое учёных.", "Hinter getöntem Glas sitzen zwei Wissenschaftler."),
    (85.48, 90.22, "Один делает пометку: тест семь — первую жертву изгнали за восемь минут.", "Einer notiert: „TEST 07 – Erstes Opfer nach 8 Minuten ausgestoßen.“"),
    (90.48, 92.48, "Ты бьёшь по стеклу — и цепенеешь.", "Du schlägst ans Glas – und erstarrst."),
    (92.68, 95.08, "На мониторе экран лифта загорается зелёным: пятьсот девяносто девять килограммов. Спасибо.", "Auf dem Monitor springt der Aufzug auf Grün: 599 KG – DANKE."),
    (95.28, 97.48, "Двери не открываются — а этаж падает ниже нуля: минус первый.", "Die Türen bleiben zu – die Zahl fällt unter null: ETAGE -1."),
    (97.68, 99.48, "Учёный холодно нажимает красную кнопку.", "Der Wissenschaftler drückt einen roten Knopf."),
    (99.66, 101.10, "Первая фаза была лишь фильтром.", "„Phase 1 war nur der Filter.“"),
    (101.25, 102.62, "Внизу на минус первом этаже ждут девять гостей —", "„Unten auf Etage -1 warten 9 Gäste –"),
    (102.75, 104.55, "но там всего восемь стульев.", "aber nur 8 Stühle.“"),
]

ACCENT_WORDS = {
    "40.", "1", "9", "AUFZUG", "07", "600", "KG.", "blutrot.",
    "680", "kg.", "10", "600.“", "Letzte.", "EINZIGES", "5", "580",
    "UNTER", "Limit!", "VERBINDUNG", "BLOCKIERT.", "2", "zuerst!“",
    "lügt", "„10", "Sekunden.“", "Fünf.", "Vier.", "Drei.", "NICHTS.",
    "Erdgeschoss.", "„TEST", "8", "599", "DANKE.", "ETAGE", "-1.",
    "Filter.“", "Gäste", "8", "Stühle.“",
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
