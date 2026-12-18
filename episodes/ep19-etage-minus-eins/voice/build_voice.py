#!/usr/bin/env python3
"""
Synthesizes frame-locked Russian preview voiceover via Piper TTS for ep19-etage-minus-eins
("AUFZUG 07 · Etage -1: 9 Gäste, 8 Stühle" — Episode 2 / Standalone Sequel of the AUFZUG 07 trilogy),
locked 1:1 to all 50 hard-cut shots (103.50s @ 30fps = 3105 frames), while emitting
100% German subtitles (`words.json`) and exact 50-shot beat anchors (`timeline.json`)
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

# Mandatory channel studio vocal signature (exact ep04/ep18 chain: -0.8 semitones, 1:1 duration)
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

# Exact 50-shot timeline (103.50s @ 30fps = 3105 frames)
SHOT_TIMES = {
    # === ACT 1: 1-Second Door-Burst Hook & 9 vs 8 Rule (0.00–15.00s, 9 shots = 36 cuts/min) ===
    "s01": 0.000,   # @0    Inside AUFZUG 07: crimson -1 flash + riveted 0|7 doors BLAST OPEN in 1.0s!
    "s02": 1.600,   # @48   Low arena wide: all 9 Ep-1 strangers spill out of AUFZUG 07 onto ETAGE -1
    "s03": 3.200,   # @96   Oblique elevated arc revealing 8 numbered steel chairs in glowing white ring
    "s04": 5.000,   # @150  Tight Clara & Weber glance counting 9 heads vs 8 seats
    "s05": 6.600,   # @198  COLOR SHOCK: ceiling ring flashes crimson -> 9 GÄSTE · 8 STÜHLE · 05:00
    "s06": 8.100,   # @243  Macro blazing crimson LED display: 9 GÄSTE · 8 PLÄTZE · 05:00
    "s07": 10.000,  # @300  Sweeping POV across all 9 faces bathed in crimson alarm strobes
    "s08": 11.800,  # @354  Low-angle close-up Herr Brandt eyeing Chair 1 predatorily
    "s09": 13.400,  # @402  Tight shock close-up Clara ("...bleibt für immer hier.")

    # === ACT 2: Stampede & Chair 8 Dilemma (15.00–33.50s, 10 shots = 32.4 cuts/min) ===
    "s10": 15.000,  # @450  Chaos stampede! Brandt shoves past crowd sprinting for Chair 1
    "s11": 16.800,  # @504  Side tracking shot: Brandt claims Chair 1 triumphantly
    "s12": 18.600,  # @558  High-angle rapid ring sweep: Markus..Laura lock down Chairs 2–7
    "s13": 20.600,  # @618  Dramatic low-angle reveal of lone empty Chair 8 under spotlight
    "s14": 22.500,  # @675  Split-depth shot: Clara vs limping Herr Weber with wooden cane
    "s15": 24.500,  # @735  Fast tracking shot: Clara sprints and reaches Chair 8 first
    "s16": 26.400,  # @792  Macro crimson timer ticks: 02:30 (1 PLATZ FREI)
    "s17": 28.000,  # @840  OTS past Clara at 7 seated strangers shouting at her
    "s18": 29.800,  # @894  Tight angry CU Herr Brandt ("Setz dich — sonst sterben wir!")
    "s19": 31.600,  # @948  Tight conflicted CU Clara glancing back at Weber, reaching for armrest

    # === ACT 3: Mid-Video Anomaly — Hidden Steel Clamps & Glass Cages (33.50–51.00s, 9 shots) ===
    "s20": 33.500,  # @1005 Macro Chair 8 armrest: recessed cold steel wrist clamps glint inside pad
    "s21": 35.400,  # @1062 Razor-tight Clara shock freeze yanking hand back
    "s22": 37.000,  # @1110 Low floor angle: Clara kneels beside Chair 8 inspecting underneath
    "s23": 39.200,  # @1176 Sharp under-seat macro: metal plate FIXIERUNG AKTIV · PLATZ 08 + cable
    "s24": 41.300,  # @1239 Dynamic tilt-up tracking red power cable up pillar to dark ceiling rig
    "s25": 43.500,  # @1305 Jaw-dropping upward wide: 8 massive glass cylinders suspended over every chair
    "s26": 45.800,  # @1374 Tight horror CU Clara looking straight up ("Das sind keine Stühle...")
    "s27": 47.600,  # @1428 Wide circular arena: 7 seated strangers directly beneath hovering glass cages
    "s28": 49.300,  # @1479 Giant crimson ceiling LED: 01:00 — LOCKDOWN

    # === ACT 4: Crisis, Disbelief & Sacrifice Reversal (51.00–71.50s, 10 shots) ===
    "s29": 51.000,  # @1530 Clara springs up shouting at the ring ("Steht auf! Es ist eine Falle!")
    "s30": 53.400,  # @1602 Tight cynical CU Herr Brandt laughing ("Billiger Trick! Du willst meinen Platz!")
    "s31": 55.800,  # @1674 Sweep across Chairs 2–7: nobody moves, clinging tighter to armrests
    "s32": 57.800,  # @1734 Herr Weber limps up beside Clara, gently nudging her toward Chair 8
    "s33": 60.200,  # @1806 Intimate two-shot CU: Weber soft sad smile ("Nimm ihn — ich bin alt.")
    "s34": 62.200,  # @1866 Giant crimson countdown jumps to 00:10
    "s35": 63.800,  # @1914 Heroic reversal: Clara grabs Weber's arm and pulls him AWAY from Chair 8!
    "s36": 66.200,  # @1986 Wide arena shot: 7 seated strangers staring in horror at empty Chair 8
    "s37": 68.200,  # @2046 Rapid countdown cuts: 00:05 -> Clara & Weber bracing -> pistons unlocking
    "s38": 70.200,  # @2106 1.3s dead-silence vacuum + blinding impact flash at 00:00

    # === ACT 5: Cage Twist, Golden Exit & Ep-3 Architect Lore-Bomb (71.50–103.50s, 12 shots) ===
    "s39": 71.500,  # @2145 KRA-BUMM! All 8 heavy glass cylinders SLAM down in steam & camera shake
    "s40": 74.200,  # @2226 Close-up Chair 1: steel wrist clamps snap shut locking panicked Herr Brandt
    "s41": 76.400,  # @2292 Orbiting medium shot: 7 trapped strangers pounding helplessly on glass
    "s42": 78.600,  # @2358 Poetic still contrast: Chair 8 cylinder locked shut — completely EMPTY
    "s43": 80.600,  # @2418 COLOR SHOCK: warm golden daylight floods hall; vault AUSGANG — FREI opens!
    "s44": 83.200,  # @2496 Warm golden wide: Clara & Weber blinking in relief facing golden exit
    "s45": 85.800,  # @2574 Walking side-by-side toward golden exit ("...Ihr seid frei.")
    "s46": 89.200,  # @2676 Control Corridor: richly detailed lab hall; Clara freezes at scientists' desk
    "s47": 92.200,  # @2766 Tight stunned CU Clara staring down at desk in cold cyan monitor glow
    "s48": 94.600,  # @2838 Desk macro: thick red dossier PROJEKT AUFZUG 07 · ERBAUER
    "s49": 97.200,  # @2916 Open dossier macro: sharp photo of LUKAS (yellow hoodie!) — CHEF-ARCHITEKT
    "s50": 100.400, # @3012 Chilling slow macro push-in on crimson note: ER WEISS ES SELBST NICHT MEHR.
    "total_dur": 103.500,
    "total_frames": 3105,
}

# (start_s, end_s, spoken_ru_preview, subtitle_de)
PHRASES = [
    # === ACT 1 (0.00–15.00s) ===
    (0.05, 2.35, "Стальные двери лифта ноль семь распахиваются — на минус первом этаже.", "Die Türen von AUFZUG 07 fliegen auf – auf ETAGE -1."),
    (2.45, 4.40, "Девять незнакомцев выходят в ослепительно белый зал.", "9 Fremde stolpern in eine weiße Halle."),
    (4.50, 6.45, "В самом центре стоят ровно восемь пронумерованных стульев.", "In der Mitte: genau 8 nummerierte Stühle."),
    (6.62, 8.05, "Потолок вспыхивает кроваво-красным светом.", "Die Decke blitzt blutrot auf:"),
    (8.15, 11.15, "Девять гостей. Восемь мест.", "„9 Gäste. 8 Plätze."),
    (11.20, 14.85, "Кто через пять минут останется без стула, останется здесь навсегда.", "Wer in 5 Minuten keinen Stuhl hat, bleibt für immer hier.“"),

    # === ACT 2 (15.00–33.50s) ===
    (15.05, 16.55, "В ту же секунду начинается хаос!", "Sofort bricht Chaos aus!"),
    (16.65, 18.55, "Мужчина в костюме отталкивает всех и хватает первое место.", "Der Mann im Anzug stößt alle weg und krallt sich Platz 1."),
    (18.65, 20.55, "За секунды шестеро других занимают стулья со второго по седьмой.", "In Sekunden sind die Stühle 2 bis 7 besetzt."),
    (20.65, 24.30, "Свободным остаётся только восьмой — прямо между тобой и стариком с тростью.", "Nur Platz 8 bleibt frei – zwischen dir und dem alten Mann mit Gehstock."),
    (24.55, 26.30, "Ты срываешься с места и успеваешь первым.", "Du sprintest los und bist zuerst da."),
    (26.45, 27.95, "На таймере две минуты тридцать.", "Noch 02:30."),
    (28.08, 31.50, "Все орут на тебя: садись скорее — иначе мы все погибнем!", "Alle brüllen: „Setz dich – sonst sterben wir!“"),

    # === ACT 3 (33.50–51.00s) ===
    (33.55, 35.30, "Твоя рука касается подлокотника — и ты замираешь.", "Deine Hand streift die Armlehne – und du erstarrst."),
    (35.42, 36.95, "Под мягкой обшивкой спрятаны ледяные стальные зажимы!", "Unter dem Polster stecken Stahlklammern!"),
    (37.15, 41.10, "Ты заглядываешь под сиденье: фиксация активна — место восемь.", "Du schaust unter den Sitz: FIXIERUNG AKTIV."),
    (41.35, 43.45, "Стальной трос тянется от стула прямо к потолку.", "Ein Kabel führt hoch zur Decke –"),
    (43.55, 45.75, "Над каждым креслом висят огромные стеклянные цилиндры.", "über jedem Stuhl hängen riesige Glaszylinder."),
    (45.85, 49.15, "Это не стулья. Это настоящие КЛЕТКИ!", "Das sind keine Stühle. Das sind KÄFIGE!"),
    (49.35, 50.85, "Осталась ровно одна минута.", "Noch 1 Minute."),

    # === ACT 4 (51.00–71.50s) ===
    (51.08, 53.30, "Ты кричишь на весь зал: вставайте! Это ловушка!", "Du schreist: „Steht auf! Es ist eine Falle!“"),
    (53.48, 55.70, "Мужчина в костюме усмехается: дешёвый трюк! Ты просто хочешь моё место!", "Der Mann im Anzug lacht: „Billiger Trick! Du willst nur meinen Platz!“"),
    (55.88, 57.65, "Никто даже не шевелится.", "Niemand rührt sich."),
    (57.88, 62.05, "Тогда старик подхрамывает к тебе и тихо шепчет: садись ты — я уже стар.", "Da humpelt der alte Mann zu dir: „Nimm ihn – ich bin alt.“"),
    (62.25, 63.65, "Десять секунд.", "10 Sekunden."),
    (63.85, 66.15, "Ты хватаешь его за рукав — и оттаскиваешь ПРОЧЬ от последнего стула!", "Du packst seinen Arm – und ziehst ihn WEG vom Stuhl!"),
    (66.25, 68.10, "Семь испуганных лиц в ужасе смотрят на вас.", "7 Gesichter starren euch entsetzt an."),
    (68.25, 70.05, "Пять. Четыре. Три.", "5. 4. 3."),

    # === ACT 5 (71.50–103.50s) ===
    (71.60, 74.10, "С оглушительным грохотом вниз обрушиваются семь стеклянных цилиндров —", "Mit einem Knall stürzen 7 Glaszylinder herab –"),
    (74.25, 76.25, "прямо на места с первого по седьмое. Стальные зажимы защёлкиваются.", "über Platz 1 bis 7. Stahlklammern rasten ein."),
    (76.45, 78.50, "Семь человек в панике колотят по бронестеклу.", "7 Menschen hämmern gegen das Glas."),
    (78.65, 80.45, "Восьмой цилиндр захлопывается — абсолютно пустым.", "Platz 8 schließt sich – leer."),
    (80.70, 83.10, "Внезапно зал заливает тёплый золотой свет.", "Goldenes Licht flutet die Halle."),
    (83.25, 85.65, "Прямо перед вами открываются массивные ворота: выход — свобода.", "Ein Tor gleitet auf: AUSGANG – FREI."),
    (85.88, 89.10, "Поздравляем. Кто снова думает только о себе, остаётся в эксперименте. Вы свободны.", "„Glückwunsch. Wer wieder nur an sich denkt, bleibt im Experiment. Ihr seid frei.“"),
    (89.30, 92.10, "В пустом коридоре наблюдения ты застываешь перед столом учёных.", "Im leeren Kontrollgang erstarrst du vor dem Pult."),
    (92.30, 96.80, "Там лежит толстая красная папка: проект лифт ноль семь — создатель.", "Dort liegt eine rote Akte: AUFZUG 07 – ERBAUER."),
    (97.25, 100.25, "Внутри фотография — тот самый парень в жёлтом худи, которого вы выбросили наверху.", "Drinnen ein Foto – der Mann im gelben Hoodie, den ihr oben rausgeworfen habt."),
    (100.45, 102.60, "Поверх написано красным: он сам этого больше не помнит.", "Darüber steht: ER WEISS ES SELBST NICHT MEHR."),
]

ACCENT_WORDS = {
    "AUFZUG", "07", "ETAGE", "-1.", "9", "8", "5", "Chaos", "Platz", "1.",
    "02:30.", "Stahlklammern!", "FIXIERUNG", "AKTIV.", "Glaszylinder.",
    "KÄFIGE!", "Falle!“", "10", "WEG", "5.", "4.", "3.", "7", "leer.",
    "AUSGANG", "FREI.", "ERBAUER.", "Hoodie,", "WEISS", "NICHT", "MEHR.",
}


def syllable_weight(tok: str) -> float:
    clean = re.sub(r"[^A-Za-zÄÖÜäöüß0-9]", "", tok)
    if not clean:
        return 0.4
    vowels = len(re.findall(r"[aeiouyäöüAEIOUYÄÖÜ]+", clean))
    return max(1.0, vowels * 0.72 + len(clean) * 0.12)


def trim_silence(x: np.ndarray, thresh: float = 0.008, pad_ms: float = 18.0) -> np.ndarray:
    if len(x) == 0:
        return x
    idx = np.where(np.abs(x) > thresh)[0]
    if len(idx) == 0:
        return x
    pad = int(SR * pad_ms / 1000.0)
    return x[max(0, idx[0] - pad) : min(len(x), idx[-1] + pad)]


def time_stretch_ffmpeg(audio_f32: np.ndarray, factor: float) -> np.ndarray:
    factor = max(0.55, min(1.85, factor))
    if abs(factor - 1.0) < 0.015:
        return audio_f32
    proc = subprocess.run(
        [
            "ffmpeg", "-y",
            "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "pipe:0",
            "-af", f"atempo={factor:.5f}",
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
