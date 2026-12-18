#!/usr/bin/env python3
"""
Synthesizes frame-locked Russian preview voiceover via Piper TTS for ep20-banktresor
("DER BANKTRESOR: 10 Millionen — 1 Million fehlt"),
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

# Mandatory channel studio vocal signature (exact ep04/ep18/ep19 chain: -0.8 semitones, 1:1 duration)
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
    # === ACT 1: 1-Second Vault-Door Hook & 10M Paradox (0.00–15.00s, 9 shots = 36 cuts/min) ===
    "s01": 0.000,   # @0    1-second hook: Lukas dives into bank vault as 40-ton steel door SLAMS shut!
    "s02": 1.800,   # @54   Oblique wide sweep across vault: safe-deposit box walls + steel heist table
    "s03": 3.500,   # @105  High 3/4 dolly over 10 numbered aluminum suitcases (#01-#10) & €500 stacks
    "s04": 5.200,   # @156  4 accomplices (Viktor, Marco, Nina, Tobias) crowding around money scanner
    "s05": 6.900,   # @207  COLOR SHOCK: vault lights & giant wall LED flash BLOOD RED alarm!
    "s06": 8.500,   # @255  Macro blood-red LED: 9.000.000 € GEZÄHLT · 1 MILLION FEHLT · POLIZEI 10:00
    "s07": 10.600,  # @318  Tight shocked CU Nina staring at crimson scanner tablet (-1.000.000 €)
    "s08": 12.200,  # @366  Low-angle predatory CU Viktor snapping head toward Lukas in cold fury
    "s09": 13.600,  # @408  Tight shocked reaction CU Lukas bathed in red alarm strobes

    # === ACT 2: Suspicion & Empty Suitcase 10 (15.00–35.00s, 10 shots = 30 cuts/min) ===
    "s10": 15.000,  # @450  Dramatic wide: all 4 accomplices spin and close in aggressively on Lukas
    "s11": 17.000,  # @510  OTS past Viktor & Marco confronting Lukas ("Du hast die letzten Taschen getragen")
    "s12": 19.000,  # @570  Lukas dumps his black backpack upside down on steel table — completely empty
    "s13": 21.200,  # @636  Lukas empties pockets — Chekhov Clue: tiny black key fob glints at waistband!
    "s14": 23.200,  # @696  Tense CU Lukas insisting ("NICHTS. Kein einziger Schein.")
    "s15": 25.200,  # @756  High table sweep: Tobias & Marco tear open suitcases #01-#09 (packed €500s!)
    "s16": 27.200,  # @816  Low dramatic push-in: Tobias rips open Suitcase #10 — COMPLETELY EMPTY!
    "s17": 29.400,  # @882  Top-down 60-deg macro into empty Suitcase #10 beside packed #09
    "s18": 31.400,  # @942  Furious CU Viktor & Marco glaring daggers at Lukas
    "s19": 33.200,  # @996  Blazing crimson wall LED macro ticking to 04:50

    # === ACT 3: Mid-Video Anomaly — Blue UV Fake Money & Radio Rig (35.00–53.00s, 9 shots) ===
    "s20": 35.000,  # @1050 Lukas grabs a €500 bill and holds it under the blue overhead UV lamp!
    "s21": 37.200,  # @1116 Razor-tight UV macro: flat paper, NO watermark, faint SPIELGELD stamp!
    "s22": 39.200,  # @1176 Frozen shock CU Lukas bathed in electric-blue UV bounce ("Sofort erstarrst du.")
    "s23": 40.800,  # @1224 Ultra-tight UV macro sweep: KEIN WASSERZEICHEN · KEIN SICHERHEITSFADEN
    "s24": 42.800,  # @1284 Frantic action: Lukas tears open #02-#05 and throws stacks under UV cone!
    "s25": 44.800,  # @1344 Wide table shot: all 9 million scattered under blue UV — cheap prop money!
    "s26": 46.800,  # @1404 Dynamic tilt-up from wall timer along wire to cheap blinking radio receiver!
    "s27": 49.000,  # @1470 Sharp macro on cheap blinking radio receiver box (FUNK-MODUL RX-01)
    "s28": 51.000,  # @1530 Giant crimson wall LED macro: 01:50

    # === ACT 4: Betrayal & Money-Chute Drop (53.00–74.00s, 10 shots) ===
    "s29": 53.000,  # @1590 Desperate CU Lukas shouting: "Das ganze Geld ist falsch! Falle!"
    "s30": 55.400,  # @1662 Chilling low-angle CU Viktor laughing coldly: "Netter Versuch..."
    "s31": 58.000,  # @1740 Viktor & Marco surge forward and grab Lukas by both arms!
    "s32": 60.200,  # @1806 Low floor angle: Marco rips open steel floor hatch (GELDSCHACHT)
    "s33": 62.400,  # @1872 High dramatic shove: Viktor & Marco hurl Lukas down into dark chute!
    "s34": 64.600,  # @1938 Inside chute looking UP: Viktor glares down as heavy steel door SLAMS shut!
    "s35": 66.800,  # @2004 Claustrophobic ribbed steel chute: white smoke hisses from dual side nozzles!
    "s36": 68.800,  # @2064 Macro red chute timer 00:10 glowing through swirling white smoke
    "s37": 70.600,  # @2118 Rapid visceral countdown cuts: 00:05 · 00:04 · 00:03 + floor locks unbolting
    "s38": 72.600,  # @2178 1.4s dead-silence vacuum + blinding white flash!

    # === ACT 5: Sunlit Garage Color-Shock & 10M Mastermind Twist (74.00–103.50s, 12 shots) ===
    "s39": 74.000,  # @2220 COLOR SHOCK! Bottom hatch swings into blinding GOLDEN SUNLIGHT garage!
    "s40": 76.400,  # @2292 Wide golden garage reveal (EBENE P1) + sleek black getaway sports car!
    "s41": 78.800,  # @2364 Tight golden CU Lukas shifting from calm to cold mastermind smirk!
    "s42": 81.200,  # @2436 Crisp macro: black-ink paw clicking tiny black wireless key fob!
    "s43": 83.600,  # @2508 Dramatic rear car push-in: trunk swings open -> ALL 10.000.000 € REAL CASH!
    "s44": 86.200,  # @2586 High 60-deg golden macro into trunk packed with crisp real €500 bundles!
    "s45": 88.400,  # @2652 Smartphone live CCTV macro: TRESOR VERRIEGELT — 4 crew pounding on locked door!
    "s46": 90.800,  # @2724 Garage wide: real red-blue police strobes flashing outside open exit arches!
    "s47": 93.000,  # @2790 Cold-blue flashback: Viktor & Marco plotting behind pillar while Lukas listens
    "s48": 95.600,  # @2868 Quick mastermind flashback: Lukas swapping real trunks & planting radio box
    "s49": 98.200,  # @2946 Golden triumphant medium CU Lukas shutting the €10M trunk with sly grin
    "s50": 100.800, # @3024 Final golden hero push-in w/ distant police lights — comment CTA!
    "total_dur": 103.500,
    "total_frames": 3105,
}

# (start_s, end_s, spoken_ru_preview, subtitle_de)
PHRASES = [
    # === ACT 1 (0.00–15.00s) ===
    (0.05, 1.75, "Ты влетаешь в банковское хранилище —", "Du hechtest in den Banktresor –"),
    (1.85, 3.45, "за секунду до того, как сорокатонная стальная дверь захлопывается.", "1 Sekunde, bevor die 40-Tonnen-Stahltür zuknallt."),
    (3.55, 5.15, "Десять кейсов. Десять миллионов евро. Четверо сообщников у счётчика купюр.", "10 Koffer. 10.000.000 €. 4 Komplizen am Geldscanner."),
    (5.25, 6.85, "Босс холодно усмехается: делим на пятерых. Или на четверых.", "Der Boss grinst: „Geteilt wird durch 5. Oder durch 4.“"),
    (6.95, 8.45, "Внезапно экран вспыхивает кроваво-красным светом:", "Plötzlich blitzt der Bildschirm blutrot auf:"),
    (8.58, 12.15, "Насчитано девять миллионов. Не хватает одного миллиона. Полиция прибудет через десять минут.", "„9.000.000 € gezählt. 1 MILLION FEHLT. Polizei in 10 Minuten.“"),

    # === ACT 2 (15.00–35.00s) ===
    (15.05, 16.95, "В ту же секунду все четверо поворачиваются к тебе.", "Sofort richten alle 4 ihre Blicke auf dich."),
    (17.05, 18.95, "Последним сумки заносил именно ты.", "Du hast die letzten Taschen getragen."),
    (19.05, 21.15, "Ты вытряхиваешь свой рюкзак прямо на стол", "Du schüttest deinen Rucksack auf den Tisch"),
    (21.25, 25.10, "и выворачиваешь каждый карман — пусто. Ни одной купюры.", "und drehst jede Tasche um – NICHTS. Kein einziger Schein."),
    (25.25, 27.15, "Они срывают замки со всех десяти кейсов.", "Sie reißen alle 10 Koffer auf."),
    (27.25, 31.30, "Кейсы с первого по девятый набиты доверху — десятый абсолютно пуст.", "Koffer 1 bis 9 randvoll – Koffer 10 ist komplett leer."),
    (33.25, 34.90, "Осталось пять минут.", "Noch 5 Minuten."),

    # === ACT 3 (35.00–53.00s) ===
    (35.08, 39.10, "Ты подносишь пятисотку под синюю ультрафиолетовую лампу.", "Du hältst einen 500-€-Schein unter die blaue UV-Lampe."),
    (39.25, 40.75, "Она остаётся мёртвой —", "Er bleibt tot –"),
    (40.85, 42.75, "ни светящихся волокон, ни защитной полосы.", "keine leuchtenden Fasern, kein Sicherheitsstreifen."),
    (42.85, 44.75, "Все девять миллионов — дешёвые фальшивые бумажки!", "Alle 9 Millionen sind billiges SPIELGELD!"),
    (44.85, 46.75, "Сканер считает только пачки —", "Der Scanner zählt nur Bündel –"),
    (46.85, 50.90, "а полицейский таймер на стене висит на дешёвом радиопередатчике.", "und der Polizeizähler hängt nur an einem kleinen Funksender."),
    (51.05, 52.90, "Осталось две минуты.", "Noch 2 Minuten."),

    # === ACT 4 (53.00–74.00s) ===
    (53.08, 55.35, "Ты орёшь: все деньги фальшивые! Мы в ловушке!", "Du schreist: „Das ganze Geld ist falsch! Wir sitzen in einer Falle!“"),
    (55.48, 57.95, "Босс ледяно смеётся: хорошая попытка. Где наш миллион?", "Der Boss lacht eiskalt: „Netter Versuch. Wo ist unsere Million?“"),
    (58.08, 62.30, "Двое хватают тебя, распахивают тёмный люк для сброса денег в полу", "2 Männer packen dich, reißen die dunkle Geldluke im Boden auf"),
    (62.45, 64.55, "и швыряют тебя в шахту.", "und werfen dich in den Schacht."),
    (64.65, 66.75, "Крышка с грохотом захлопывается над тобой.", "Die Klappe knallt über dir zu."),
    (66.85, 68.75, "Из труб с шипением вырывается белый дым.", "Weißer Rauch zischt aus den Rohren."),
    (68.85, 72.50, "Десять секунд. Пять. Четыре. Три.", "10 Sekunden. 5. 4. 3."),

    # === ACT 5 (74.00–103.50s) ===
    (74.08, 76.35, "Нижняя створка распахивается — ослепительный солнечный свет бьёт в лицо.", "Die untere Klappe springt auf – blendendes Sonnenlicht trifft dein Gesicht."),
    (76.48, 78.75, "Ты стоишь в тихом гараже прямо рядом с вашей машиной для побега.", "Du stehst in einer stillen Garage, direkt neben eurem Fluchtwagen."),
    (78.88, 83.50, "Ты медленно достаёшь из рукава маленький чёрный пульт — и улыбаешься.", "Langsam ziehst du einen schwarzen Funkschlüssel aus dem Ärmel – und lächelst."),
    (83.68, 88.30, "Багажник открывается: все десять миллионов евро — настоящие.", "Der Kofferraum springt auf: ALLE 10.000.000 € – echt."),
    (88.48, 90.75, "Второй щелчок намертво блокирует дверь хранилища снаружи.", "Ein zweiter Klick verriegelt die Tresortür von außen."),
    (90.85, 92.95, "Все четверо в ловушке, пока снаружи подъезжают настоящие полицейские сирены.", "Alle 4 sitzen fest, während draußen echte Polizeisirenen anrücken."),
    (93.08, 95.55, "Вчера ты подслушал, как они хотели убрать тебя сразу после дела.", "Gestern hast du gehört, wie sie dich nach dem Job beseitigen wollten."),
    (95.68, 98.15, "Поэтому десятый кейс был твоей наживкой —", "Also war Koffer 10 dein Köder –"),
    (98.25, 100.75, "а старая денежная шахта — твоим готовым путём к побегу.", "und der alte Geldschacht dein vorbereiteter Fluchtweg."),
    (100.85, 103.30, "Предательство или самооборона? Напиши в комментариях.", "Verrat oder Notwehr? Schreib's in die Kommentare."),
]

ACCENT_WORDS = {
    "Banktresor", "40-Tonnen-Stahltür", "10.000.000", "€", "10", "5.", "4.“", "blutrot",
    "„9.000.000", "1", "MILLION", "FEHLT.", "NICHTS.", "leer.", "5",
    "500-€-Schein", "UV-Lampe.", "Fasern,", "SPIELGELD!", "Bündel", "Funksender.", "2",
    "Falle!“", "Schacht.", "Klappe", "4.", "3.", "Sonnenlicht", "Ärmel", "Funkschlüssel",
    "ALLE", "echt.", "verriegelt", "Polizeisirenen", "Köder", "Fluchtweg.", "Verrat", "Notwehr?",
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
