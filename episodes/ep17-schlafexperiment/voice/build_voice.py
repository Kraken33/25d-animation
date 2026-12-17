#!/usr/bin/env python3
"""
Synthesizes multi-voice German studio narration for ep17-schlafexperiment
("Das russische Schlafexperiment" — 102-shot full adaptation of @lightsoutroulette),
applies the mandatory channel studio vocal signature chain (-0.8 semitones, broadcast EQ,
dry-booth early reflections, optical compression, soft analog tape warmth), and emits:
  - episodes/ep17-schlafexperiment/voice/voice.wav    (48 kHz stereo float->pcm16)
  - episodes/ep17-schlafexperiment/voice/words.json   ({w, s, e, accent} for Subtitles.tsx)
  - episodes/ep17-schlafexperiment/voice/timeline.json (s01..s102 + act ranges + total_dur/frames)
"""
import asyncio
import json
import os
import re
import subprocess
import sys
import tempfile
import numpy as np
from scipy import signal
import edge_tts

HERE = os.path.dirname(os.path.abspath(__file__))
EP_DIR = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(EP_DIR))
sys.path.insert(0, os.path.join(ROOT, "scripts", "audio"))
from dsp import SR, read_wav, write_wav

VOICE_NARRATOR = "de-DE-KillianNeural"
VOICE_JONAS = "de-DE-FlorianMultilingualNeural"
VOICE_COMMANDER = "de-DE-ConradNeural"
VOICE_PANIC = "de-DE-ChristophNeural"

# Mandatory channel studio vocal signature (exact ep04/ep14/ep15 chain: -0.8 semitones, 1:1 speed)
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

# Each entry: (key, voice, rate, pitch, fx_mode, spoken_text, subtitle_text, pre_pad_s, pause_after_s)
# fx_mode: "clean" | "intercom" | "chamber_whisper"
LINES = [
    # ==================== ACT 1 (#01..#14) ====================
    ("p01", VOICE_NARRATOR, "+4%",  "-2Hz", "clean", "Licht aus.", "Licht aus.", 0.15, 0.25),
    ("p02", VOICE_NARRATOR, "+6%",  "-2Hz", "clean", "Einer von ihnen ist ausgebrochen.", "Einer von ihnen ist ausgebrochen.", 0.0, 0.30),
    ("p03", VOICE_NARRATOR, "+2%",  "-4Hz", "clean", "Schauen wir mal, wer.", "Schauen wir mal, wer…", 0.0, 3.80), # roulette spin -> pods slow -> paper slap -> blackout eye (#02,#03,#04)
    ("p04", VOICE_NARRATOR, "-2%",  "-4Hz", "clean", "Das russische Schlafexperiment.", "Das russische Schlafexperiment.", 0.0, 0.70), # #05 reveal
    ("p05", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "Ende der neunzehnhundertvierziger Jahre testet eine geheime sowjetische Basis", "Ende der 1940er Jahre testet eine geheime sowjetische Basis", 0.0, 0.08),
    ("p06", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "ein Gas, das Menschen wach hält.", "ein Gas, das Menschen wach hält.", 0.0, 0.20),
    ("p07", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "Fünf politischen Gefangenen wird ihre Freiheit versprochen –", "Fünf politischen Gefangenen wird ihre Freiheit versprochen –", 0.0, 0.14),
    ("p08", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "wenn sie dreißig Tage lang wach bleiben.", "wenn sie 30 Tage lang wach bleiben.", 0.0, 0.22),
    ("p09", VOICE_NARRATOR, "+5%",  "+0Hz", "clean", "Gefangener vier ist dein kleiner Bruder Jonas.", "Gefangener 4 ist dein kleiner Bruder Jonas.", 0.0, 0.12),
    ("p10", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "Und du arbeitest nachts an den Mikrofonen.", "Und du arbeitest nachts an den Mikrofonen.", 0.0, 0.20),
    ("p11", VOICE_NARRATOR, "+4%",  "-2Hz", "clean", "An der Kammertür versprichst du ihm:", "An der Kammertür versprichst du ihm:", 0.0, 0.14),
    ("p12", VOICE_NARRATOR, "-4%",  "-4Hz", "clean", "Dreißig Tage –", "30 Tage –", 0.0, 0.14),
    ("p13", VOICE_NARRATOR, "-4%",  "-4Hz", "clean", "dann nach Hause.", "dann nach Hause.", 0.0, 0.30),

    # ==================== ACT 2 (#15..#25) ====================
    ("p14", VOICE_NARRATOR, "+8%",  "+0Hz", "clean", "Sie bekommen Bücher, Pritschen ohne Decken, fließendes Wasser, eine Toilette und einen Monat Trockennahrung.", "Sie bekommen Bücher, Pritschen ohne Decken, fließendes Wasser, eine Toilette und einen Monat Trockennahrung.", 0.0, 0.18),
    ("p15", VOICE_NARRATOR, "+8%",  "+0Hz", "clean", "Die Fenster sind dreizehn Zentimeter dick und von ihrer Seite verspiegelt.", "Die Fenster sind 13 cm dick und von ihrer Seite verspiegelt.", 0.0, 0.14),
    ("p16", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "Es gibt keine Kameras –", "Es gibt keine Kameras –", 0.0, 0.10),
    ("p17", VOICE_NARRATOR, "+4%",  "-2Hz", "clean", "nur deine Mikrofone.", "nur deine Mikrofone.", 0.0, 0.24),
    ("p18", VOICE_NARRATOR, "+4%",  "-2Hz", "clean", "Die Tür verriegelt sich.", "Die Tür verriegelt sich.", 0.0, 0.22),
    ("p19", VOICE_NARRATOR, "+4%",  "-2Hz", "clean", "Und das Gas zischt hinein.", "Und das Gas zischt hinein.", 0.0, 0.32),
    ("p20", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "Vier Tage lang", "Vier Tage lang", 0.0, 0.08),
    ("p21", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "erzählen sie sich die schlimmsten Geschichten", "erzählen sie sich die schlimmsten Geschichten", 0.0, 0.06),
    ("p22", VOICE_NARRATOR, "+4%",  "-2Hz", "clean", "ihres Lebens.", "ihres Lebens.", 0.0, 0.20),
    ("p23", VOICE_NARRATOR, "+4%",  "-2Hz", "clean", "Und dann werden die Geschichten dunkler.", "Und dann werden die Geschichten dunkler.", 0.0, 0.22),
    ("p24", VOICE_NARRATOR, "+5%",  "-2Hz", "clean", "An Tag fünf werden sie paranoid – und hören auf, miteinander zu reden.", "An Tag 5 werden sie paranoid – und hören auf, miteinander zu reden.", 0.0, 0.22),
    ("p25", VOICE_NARRATOR, "+2%",  "-4Hz", "clean", "Stattdessen flüstern sie in die Mikrofone.", "Stattdessen flüstern sie in die Mikrofone.", 0.0, 0.14),
    ("p26", VOICE_NARRATOR, "+4%",  "-2Hz", "clean", "Jeder verrät die anderen,", "Jeder verrät die anderen,", 0.0, 0.08),
    ("p27", VOICE_NARRATOR, "+4%",  "-2Hz", "clean", "um dein Vertrauen zu gewinnen.", "um dein Vertrauen zu gewinnen.", 0.0, 0.16),
    ("p28", VOICE_NARRATOR, "-2%",  "-4Hz", "clean", "Jonas macht es auch.", "Jonas macht es auch.", 0.0, 0.30),

    # ==================== ACT 3 (#26..#37) ====================
    ("p29", VOICE_NARRATOR, "+4%",  "-2Hz", "clean", "An Tag neun", "An Tag 9", 0.0, 0.12),
    ("p30", VOICE_NARRATOR, "+8%",  "+2Hz", "clean", "rennt einer von ihnen drei Stunden lang schreiend von Wand zu Wand –", "rennt einer von ihnen drei Stunden lang schreiend von Wand zu Wand –", 0.0, 0.10),
    ("p31", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "bis nur noch ein Quietschen herauskommt.", "bis nur noch ein Quietschen herauskommt.", 0.0, 0.18),
    ("p32", VOICE_NARRATOR, "+8%",  "+2Hz", "clean", "Als ein zweiter anfängt,", "Als ein zweiter anfängt,", 0.0, 0.10),
    ("p33", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "reißen Jonas und ein anderer Mann Seiten aus den Büchern und kleben sie mit ihrem eigenen Unrat über die Fenster.", "reißen Jonas und ein anderer Mann Seiten aus den Büchern und kleben sie mit ihrem eigenen Unrat über die Fenster.", 0.0, 0.24),
    ("p34", VOICE_NARRATOR, "+0%",  "-4Hz", "clean", "Danach hört das Schreien auf.", "Danach hört das Schreien auf.", 0.0, 0.18),
    ("p35", VOICE_NARRATOR, "-2%",  "-5Hz", "clean", "Und das Flüstern auch.", "Und das Flüstern auch.", 0.0, 0.28),
    ("p36", VOICE_NARRATOR, "+5%",  "-2Hz", "clean", "Jede Stunde nach der Uhr deines Vaters", "Jede Stunde nach der Uhr deines Vaters", 0.0, 0.10),
    ("p37", VOICE_NARRATOR, "+5%",  "-2Hz", "clean", "prüfst du die Mikrofone und hörst nichts.", "prüfst du die Mikrofone und hörst nichts.", 0.0, 0.16),
    ("p38", VOICE_NARRATOR, "+4%",  "-2Hz", "clean", "Also redest du dir ein, sie wären kaputt.", "Also redest du dir ein, sie wären kaputt.", 0.0, 0.22),
    ("p39", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "Doch der Sauerstoffmesser sagt: Alle fünf leben –", "Doch der Sauerstoffmesser sagt: Alle fünf leben –", 0.0, 0.10),
    ("p40", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "und atmen wie Männer bei schwerer Arbeit.", "und atmen wie Männer bei schwerer Arbeit.", 0.0, 0.22),

    # ==================== ACT 4 (#38..#49) ====================
    ("p41", VOICE_NARRATOR, "-2%",  "-4Hz", "clean", "Fünf Tage lang.", "Fünf Tage lang.", 0.0, 1.35), # calendar flips 10 -> 14
    ("p42", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "An Tag vierzehn", "An Tag 14", 0.0, 0.10),
    ("p43", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "hältst du es nicht länger aus.", "hältst du es nicht länger aus.", 0.0, 0.10),
    ("p44", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "Du drückst die Gegensprechanlage.", "Du drückst die Gegensprechanlage.", 0.0, 0.20),
    ("p45", VOICE_NARRATOR, "+10%", "+3Hz", "clean", "Du befiehlst ihnen, sich flach auf den Boden zu legen, sonst wird geschossen –", "Du befiehlst ihnen, sich flach auf den Boden zu legen, sonst wird geschossen –", 0.0, 0.12),
    ("p46", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "und dass einer von ihnen frei kommt, wenn sie gehorchen.", "und dass einer von ihnen frei kommt, wenn sie gehorchen.", 0.0, 0.28),
    ("p47", VOICE_JONAS,    "-14%", "-6Hz", "intercom", "Behaltet eure Freiheit.", "„Behaltet eure Freiheit.", 0.0, 0.18),
    ("p48", VOICE_JONAS,    "-14%", "-6Hz", "intercom", "Wir wollen sie nicht mehr.", "Wir wollen sie nicht mehr.“", 0.0, 0.24),
    ("p49", VOICE_NARRATOR, "+0%",  "-4Hz", "clean", "Es ist Jonas Stimme.", "Es ist Jonas’ Stimme.", 0.0, 0.14),
    ("p50", VOICE_NARRATOR, "-2%",  "-5Hz", "clean", "Und er klingt vollkommen ruhig.", "Und er klingt vollkommen ruhig.", 0.0, 0.34),
    ("p51", VOICE_NARRATOR, "+5%",  "-2Hz", "clean", "Um Mitternacht an Tag fünfzehn", "Um Mitternacht an Tag 15", 0.0, 0.14),
    ("p52", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "spülen sie das Gas heraus –", "spülen sie das Gas heraus –", 0.0, 0.14),

    # ==================== ACT 5 (#50..#62) ====================
    ("p53", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "und drei Stimmen fangen an zu betteln.", "und drei Stimmen fangen an zu betteln.", 0.0, 0.14),
    ("p54", VOICE_PANIC,    "+14%", "+6Hz", "intercom", "NEIN!", "„NEIN!", 0.0, 0.10),
    ("p55", VOICE_PANIC,    "+16%", "+6Hz", "intercom", "Macht es wieder an!", "Macht es wieder an!", 0.0, 0.10),
    ("p56", VOICE_PANIC,    "+14%", "+8Hz", "intercom", "Bitte, macht das Gas wieder an!", "Bitte, macht das Gas wieder an!“", 0.0, 0.22),
    ("p57", VOICE_NARRATOR, "+8%",  "+0Hz", "clean", "Soldaten gehen hinein.", "Soldaten gehen hinein.", 0.0, 0.14),
    ("p58", VOICE_NARRATOR, "+8%",  "+2Hz", "clean", "Durch deine Kopfhörer hörst du sie schreien.", "Durch deine Kopfhörer hörst du sie schreien.", 0.0, 0.24),
    ("p59", VOICE_NARRATOR, "+4%",  "-2Hz", "clean", "Du gehst hinterher.", "Du gehst hinterher.", 0.0, 0.28),
    ("p60", VOICE_NARRATOR, "+4%",  "-2Hz", "clean", "Zehn Zentimeter Wasser stehen auf dem Boden – und niemand findet je heraus, was sonst noch darin schwimmt.", "Zehn Zentimeter Wasser stehen auf dem Boden – und niemand findet je heraus, was sonst noch darin schwimmt.", 0.0, 0.22),
    ("p61", VOICE_NARRATOR, "+4%",  "-2Hz", "clean", "Nichts vom Essen seit Tag fünf wurde angerührt.", "Nichts vom Essen seit Tag 5 wurde angerührt.", 0.0, 0.20),
    ("p62", VOICE_NARRATOR, "+2%",  "-4Hz", "clean", "Ein Gefangener ist tot – und du zwingst dich, nicht hinzusehen.", "Ein Gefangener ist tot – und du zwingst dich, nicht hinzusehen.", 0.0, 0.26),
    ("p63", VOICE_NARRATOR, "+5%",  "-2Hz", "clean", "Die anderen vier leben.", "Die anderen vier leben.", 0.0, 0.14),
    ("p64", VOICE_NARRATOR, "+2%",  "-4Hz", "clean", "Jonas ist unter ihnen.", "Jonas ist unter ihnen.", 0.0, 0.18),
    ("p65", VOICE_NARRATOR, "+0%",  "-4Hz", "clean", "Du umarmst ihn – und er umarmt dich nicht zurück.", "Du umarmst ihn – und er umarmt dich nicht zurück.", 0.0, 0.28),
    ("p66", VOICE_NARRATOR, "+8%",  "+2Hz", "clean", "Sie kämpfen darum, drinnen zu bleiben –", "Sie kämpfen darum, drinnen zu bleiben –", 0.0, 0.14),
    ("p67", VOICE_NARRATOR, "+4%",  "-2Hz", "clean", "und ein Soldat kommt nie wieder heraus.", "und ein Soldat kommt nie wieder heraus.", 0.0, 0.32),

    # ==================== ACT 6 (#63..#74) ====================
    ("p68", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "Ein Gefangener bekommt zehnmal die Morphium-Dosis, die einen Mann umhaut –", "Ein Gefangener bekommt 10× die Morphium-Dosis, die einen Mann umhaut –", 0.0, 0.14),
    ("p69", VOICE_NARRATOR, "+4%",  "-2Hz", "clean", "und kämpft weiter, bis er stirbt.", "und kämpft weiter, bis er stirbt.", 0.0, 0.26),
    ("p70", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "Ein anderer kommt", "Ein anderer kommt", 0.0, 0.06),
    ("p71", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "in den Operationssaal –", "in den Operationssaal –", 0.0, 0.10),
    ("p72", VOICE_NARRATOR, "+4%",  "-2Hz", "clean", "und in dem Moment, in dem sich seine Augen schließen,", "und in dem Moment, in dem sich seine Augen schließen,", 0.0, 0.12),
    ("p73", VOICE_NARRATOR, "+2%",  "-4Hz", "clean", "bleibt sein Herz stehen.", "bleibt sein Herz stehen.", 0.0, 0.34),
    ("p74", VOICE_NARRATOR, "+5%",  "+0Hz", "clean", "Eine Ärztin fragt die letzten beiden, warum sie das Gas wollen.", "Eine Ärztin fragt die letzten beiden, warum sie das Gas wollen.", 0.0, 0.14),
    ("p75", VOICE_NARRATOR, "+5%",  "+0Hz", "clean", "Beide geben dieselbe Antwort:", "Beide geben dieselbe Antwort:", 0.0, 0.16),
    ("p76", VOICE_JONAS,    "-14%", "-6Hz", "chamber_whisper", "Ich muss wach bleiben.", "„Ich muss wach bleiben.“", 0.0, 0.32),
    ("p77", VOICE_NARRATOR, "+5%",  "+0Hz", "clean", "Der Kommandant sollte es hier beenden.", "Der Kommandant sollte es hier beenden.", 0.0, 0.16),
    ("p78", VOICE_NARRATOR, "+4%",  "-2Hz", "clean", "Doch er sieht vor sich eine Armee, die niemals schläft.", "Doch er sieht vor sich eine Armee, die niemals schläft.", 0.0, 0.22),
    ("p79", VOICE_COMMANDER, "-4%", "-8Hz", "clean", "Schließt sie wieder ans Gas an.", "„Schließt sie wieder ans Gas an.“", 0.0, 0.30),

    # ==================== ACT 7 (#75..#82) ====================
    ("p80", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "Sie schnallen Jonas fest", "Sie schnallen Jonas fest", 0.0, 0.08),
    ("p81", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "und verkabeln seinen Kopf, um sein Gehirn zu messen.", "und verkabeln seinen Kopf, um sein Gehirn zu messen.", 0.0, 0.18),
    ("p82", VOICE_NARRATOR, "+4%",  "-2Hz", "clean", "Er summt – laut und ohne Pause – um wach zu bleiben.", "Er summt – laut und ohne Pause – um wach zu bleiben.", 0.0, 0.22),
    ("p83", VOICE_NARRATOR, "+5%",  "+0Hz", "clean", "Meistens sieht sein Gehirn normal aus. Doch alle paar Minuten wird die Linie flach –", "Meistens sieht sein Gehirn normal aus. Doch alle paar Minuten wird die Linie flach –", 0.0, 0.16),
    ("p84", VOICE_NARRATOR, "+0%",  "-4Hz", "clean", "als wäre niemand da.", "als wäre niemand da.", 0.0, 0.28),
    ("p85", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "Dann befiehlt der Kommandant, die Kammer zu versiegeln – mit ihnen darin.", "Dann befiehlt der Kommandant, die Kammer zu versiegeln – mit ihnen darin.", 0.0, 0.16),
    ("p86", VOICE_NARRATOR, "+4%",  "-2Hz", "clean", "Zusammen mit drei Mitarbeitern.", "Zusammen mit drei Mitarbeitern.", 0.0, 0.16),
    ("p87", VOICE_NARRATOR, "+0%",  "-4Hz", "clean", "Und du bist einer von ihnen.", "Und du bist einer von ihnen.", 0.0, 0.28),

    # ==================== ACT 8 (#83..#93) ====================
    ("p88", VOICE_NARRATOR, "+12%", "+2Hz", "clean", "Ein Wissenschaftler zieht eine Pistole", "Ein Wissenschaftler zieht eine Pistole", 0.0, 0.06),
    ("p89", VOICE_NARRATOR, "+12%", "+4Hz", "clean", "und schießt zweimal!", "und schießt zweimal!", 0.0, 0.28),
    ("p90", VOICE_NARRATOR, "+8%",  "+0Hz", "clean", "Der Kommandant fällt –", "Der Kommandant fällt –", 0.0, 0.14),
    ("p91", VOICE_NARRATOR, "+6%",  "+0Hz", "clean", "und dann der Mann, der geschrien hat.", "und dann der Mann, der geschrien hat.", 0.0, 0.18),
    ("p92", VOICE_NARRATOR, "+10%", "+2Hz", "clean", "Er richtet die Waffe auf Jonas und brüllt:", "Er richtet die Waffe auf Jonas und brüllt:", 0.0, 0.12),
    ("p93", VOICE_PANIC,    "+14%", "+8Hz", "clean", "WAS bist du?!", "„WAS bist du?!“", 0.0, 0.20),
    ("p94", VOICE_NARRATOR, "+10%", "+2Hz", "clean", "Du trittst vor", "Du trittst vor", 0.0, 0.06),
    ("p95", VOICE_NARRATOR, "+8%",  "+0Hz", "clean", "den Lauf.", "den Lauf.", 0.0, 0.34),
    ("p96", VOICE_JONAS,    "-14%", "-6Hz", "chamber_whisper", "Erinnerst du dich nicht?", "„Erinnerst du dich nicht?", 0.0, 0.20),
    ("p97", VOICE_JONAS,    "-14%", "-6Hz", "chamber_whisper", "Wir sind ihr. Der Wahnsinn, vor dem ihr euch", "Wir sind ihr. Der Wahnsinn, vor dem ihr euch", 0.0, 0.08),
    ("p98", VOICE_JONAS,    "-14%", "-6Hz", "chamber_whisper", "jede Nacht in euren Betten versteckt.", "jede Nacht in euren Betten versteckt.“", 0.0, 0.45),

    # ==================== ACT 9 (#94..#102) ====================
    ("p99",  VOICE_NARRATOR, "-2%", "-4Hz", "clean", "Zum ersten Mal seit fünfzehn Tagen hört Jonas auf zu kämpfen.", "Zum ersten Mal seit 15 Tagen hört Jonas auf zu kämpfen.", 0.0, 0.20),
    ("p100", VOICE_NARRATOR, "-2%", "-4Hz", "clean", "Sein Kopf sinkt ins Kissen.", "Sein Kopf sinkt ins Kissen.", 0.0, 0.16),
    ("p101", VOICE_NARRATOR, "-4%", "-5Hz", "clean", "Und seine Augen schließen sich.", "Und seine Augen schließen sich.", 0.0, 0.28),
    ("p102", VOICE_NARRATOR, "+0%", "-4Hz", "clean", "Für eine Sekunde zeigt der Monitor Tiefschlaf. Dann wird die Linie flach –", "Für eine Sekunde zeigt der Monitor Tiefschlaf. Dann wird die Linie flach –", 0.0, 0.18),
    ("p103", VOICE_NARRATOR, "-4%", "-5Hz", "clean", "und sein Herz bleibt stehen.", "und sein Herz bleibt stehen.", 0.0, 0.42),
    ("p104", VOICE_JONAS,    "-22%", "-8Hz", "chamber_whisper", "So… beinahe… frei.", "„So… beinahe… frei.“", 0.0, 0.48),
    ("p105", VOICE_NARRATOR, "+0%", "-3Hz", "clean", "Du hast Jonas versprochen, nach dreißig Tagen kommt er nach Hause.", "Du hast Jonas versprochen, nach 30 Tagen kommt er nach Hause.", 0.0, 0.22),
    ("p106", VOICE_NARRATOR, "-2%", "-4Hz", "clean", "An Tag fünfzehn", "An Tag 15", 0.0, 0.14),
    ("p107", VOICE_NARRATOR, "-4%", "-5Hz", "clean", "kam er raus – auf die einzige Art, die ihm blieb.", "kam er raus – auf die einzige Art, die ihm blieb.", 0.0, 1.15),
]

ACCENT_WORDS = {
    "ausgebrochen.", "Schlafexperiment.", "Gas,", "wach", "Fünf", "30", "Jonas.", "Jonas",
    "Mikrofonen.", "Mikrofone.", "Hause.", "verriegelt", "Gas", "dunkler.", "paranoid",
    "flüstern", "9", "schreiend", "Quietschen", "Unrat", "Schreien", "nichts.", "kaputt.",
    "Sauerstoffmesser", "leben", "Fünf", "14", "Gegensprechanlage.", "geschossen", "frei",
    "Freiheit.", "Jonas’", "ruhig.", "15", "„NEIN!", "wieder", "an!“", "schreien.",
    "Wasser", "tot", "vier", "zurück.", "kämpfen", "Soldat", "10×", "Morphium-Dosis,",
    "stirbt.", "Operationssaal", "Herz", "stehen.", "bleiben.“", "Armee,", "schläft.",
    "summt", "flach", "niemand", "versiegeln", "Pistole", "zweimal!", "fällt", "„WAS",
    "du?!“", "Lauf.", "Wahnsinn,", "versteckt.“", "kämpfen.", "Kissen.", "Tiefschlaf.",
    "frei.“", "raus", "blieb.",
}


def bp_intercom(x: np.ndarray) -> np.ndarray:
    """Vintage Soviet intercom speaker bandpass + subtle grit."""
    sos = signal.butter(3, [420.0 / (SR * 0.5), 3100.0 / (SR * 0.5)], btype="band", output="sos")
    y = signal.sosfilt(sos, x)
    y = np.tanh(y * 1.9) * 0.82
    return y.astype(np.float32)


def add_chamber_reverb(x: np.ndarray) -> np.ndarray:
    """Subtle cold concrete chamber tail for Jonas's haunted lines."""
    out = x.copy()
    for d_ms, g in [(38, 0.22), (79, 0.14), (134, 0.08)]:
        d = int(d_ms * 0.001 * SR)
        if d < len(out):
            out[d:] += x[:-d] * g
    return out.astype(np.float32)


async def synth_one(sem: asyncio.Semaphore, text: str, voice: str, rate: str, pitch: str, out_mp3: str):
    async with sem:
        comm = edge_tts.Communicate(text=text, voice=voice, rate=rate, pitch=pitch)
        await comm.save(out_mp3)


def decode_and_trim(mp3_path: str) -> np.ndarray:
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
        tmp_wav = tf.name
    try:
        subprocess.run(
            ["ffmpeg", "-y", "-i", mp3_path, "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", tmp_wav, "-loglevel", "error"],
            check=True,
        )
        wav, _ = read_wav(tmp_wav)
        if wav.ndim == 2:
            wav = wav.mean(axis=0)
        idx = np.where(np.abs(wav) > 0.006)[0]
        if len(idx) > 0:
            s0 = max(0, int(idx[0]) - int(0.020 * SR))
            s1 = min(len(wav), int(idx[-1]) + int(0.040 * SR))
            wav = wav[s0:s1]
        return wav.astype(np.float32)
    finally:
        if os.path.exists(tmp_wav):
            os.remove(tmp_wav)


def apply_channel_vocal_chain(mono: np.ndarray) -> np.ndarray:
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f_in, \
         tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f_out:
        p_in, p_out = f_in.name, f_out.name
    try:
        write_wav(p_in, mono)
        subprocess.run(
            ["ffmpeg", "-y", "-i", p_in, "-af", FFMPEG_VOCAL_CHAIN, "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", p_out, "-loglevel", "error"],
            check=True,
        )
        y, _ = read_wav(p_out)
        if y.ndim == 2:
            y = y.mean(axis=0)
        y = (np.tanh(y * 1.15) / np.tanh(1.15)).astype(np.float32)
        return y
    finally:
        for p in (p_in, p_out):
            if os.path.exists(p):
                os.remove(p)


def syllable_weight(word: str) -> float:
    clean = re.sub(r"[^a-zA-ZäöüÄÖÜß0-9]", "", word)
    vowels = re.findall(r"[aeiouyäöüAEIOUYÄÖÜ]+", clean)
    w = max(1.0, float(len(vowels)) * 1.15 + len(clean) * 0.14)
    if word.endswith((".", "!", "?", ":")):
        w += 0.75
    elif word.endswith((",", "–", "—", "…")):
        w += 0.40
    return w


async def main():
    segments = []
    words_out = []
    anchors = {}
    t_cursor = 0.0

    with tempfile.TemporaryDirectory() as tmpdir:
        sem = asyncio.Semaphore(8)
        tasks = []
        paths = {}
        for key, voice, rate, pitch, fx_mode, spoken, sub_text, pre_pad, pause_after in LINES:
            mp3_path = os.path.join(tmpdir, f"{key}.mp3")
            paths[key] = mp3_path
            tasks.append(synth_one(sem, spoken, voice, rate, pitch, mp3_path))
        await asyncio.gather(*tasks)

        for key, voice, rate, pitch, fx_mode, spoken, sub_text, pre_pad, pause_after in LINES:
            t_cursor += pre_pad
            raw = decode_and_trim(paths[key])
            proc = apply_channel_vocal_chain(raw)
            if fx_mode == "intercom":
                proc = bp_intercom(proc)
            elif fx_mode == "chamber_whisper":
                proc = add_chamber_reverb(proc)
            # RMS match per line so whispers & shouts stay balanced
            rms = float(np.sqrt(np.mean(proc ** 2)) + 1e-9)
            target_rms = 0.145 if fx_mode != "chamber_whisper" else 0.125
            proc = np.clip(proc * (target_rms / rms), -0.95, 0.95).astype(np.float32)

            dur = len(proc) / SR
            t0 = t_cursor
            t1 = t0 + dur
            anchors[key] = {"start": round(t0, 3), "end": round(t1, 3)}
            segments.append((t0, proc))

            toks = sub_text.split()
            ws = [syllable_weight(w) for w in toks]
            tw = sum(ws)
            wt = t0
            for tok, wgt in zip(toks, ws):
                wd = dur * (wgt / tw)
                words_out.append({
                    "w": tok,
                    "s": round(wt, 3),
                    "e": round(wt + wd, 3),
                    "accent": tok in ACCENT_WORDS,
                })
                wt += wd

            t_cursor = t1 + pause_after

    total_dur = round(t_cursor, 3)
    total_frames = int(round(total_dur * 30.0))

    buf = np.zeros(int(round(total_dur * SR)), dtype=np.float32)
    for t0, clip in segments:
        i0 = int(round(t0 * SR))
        n = min(len(clip), len(buf) - i0)
        buf[i0 : i0 + n] += clip[:n]

    mask = np.abs(buf) > 0.005
    rms_all = float(np.sqrt(np.mean(buf[mask] ** 2)) + 1e-9) if np.any(mask) else 0.14
    buf = np.clip(buf * (0.148 / rms_all), -0.95, 0.95)
    out_wav = os.path.join(HERE, "voice.wav")
    write_wav(out_wav, np.vstack([buf, buf]))

    def a(k): return anchors[k]["start"]
    def e(k): return anchors[k]["end"]
    def lerp_ae(k, f): return round(a(k) + (e(k) - a(k)) * f, 3)

    # Map all 102 hard-cut shots directly to our exact German speech & dramatic pause anchors!
    s = {}
    # ACT 1: Roulette Intro (#01..#05) & Setup (#06..#14)
    s["s01"] = 0.000
    s["s02"] = round(e("p03") + 0.15, 3)              # Roulette slows on pod row
    s["s03"] = round(e("p03") + 0.85, 3)              # Spotlight locks on Akte 015 pod, papers slap onto glass, eye peeks
    s["s04"] = round(e("p03") + 2.85, 3)              # Blackout — single staring eye in pitch black
    s["s05"] = round(a("p04") - 0.10, 3)              # Spotlight slams on Akte 015 pod: "Das russische Schlafexperiment."
    s["s06"] = round(a("p05") - 0.06, 3)              # 1940s snowy Soviet bunker exterior
    s["s07"] = round(a("p06") - 0.06, 3)              # Red gas wheel valve turning + pressure gauge
    s["s08"] = round(a("p07") - 0.06, 3)              # Five political prisoners escorted by gas-mask guard
    s["s09"] = round(a("p08") - 0.06, 3)              # Wall calendar: TAG 30
    s["s10"] = round(a("p09") - 0.06, 3)              # CU Prisoner 04 — Jonas smiling
    s["s11"] = round(a("p10") - 0.06, 3)              # OTS you wearing headphones at night microphone desk
    s["s12"] = round(a("p11") - 0.06, 3)              # Two-shot at chamber door: you hand on Jonas's shoulder
    s["s13"] = round(a("p12") - 0.06, 3)              # CU you promising: "30 Tage –"
    s["s14"] = round(a("p13") - 0.06, 3)              # CU Jonas hopeful: "dann nach Hause."

    # ACT 2: Chamber Setup (#15..#17), Days 1-5 Paranoia (#18..#25)
    s["s15"] = round(a("p14") - 0.06, 3)              # Pan across chamber: books, cots, food, mirrored window, mic grille
    s["s16"] = round(a("p17") - 0.06, 3)              # Wall sign "KEIN KONTAKT MIT DEN PROBANDEN" + intercom
    s["s17"] = round(a("p18") - 0.06, 3)              # Heavy door seals -> gas hisses into chamber over prisoners
    s["s18"] = round(a("p20") - 0.06, 3)              # Wall calendar: TAG 2
    s["s19"] = round(a("p21") - 0.06, 3)              # Prisoners talking together in chamber
    s["s20"] = round(a("p22") - 0.06, 3)              # OTS you listening through headphones at porthole
    s["s21"] = round(a("p23") - 0.06, 3)              # Stories turn darker -> Day 5 paranoid, turning backs on each other
    s["s22"] = round(a("p25") - 0.06, 3)              # CU Prisoner 02 whispering into wall microphone
    s["s23"] = round(a("p26") - 0.06, 3)              # VU meters 1..5 needles twitching ("KAMMER-MIKROFONE")
    s["s24"] = round(a("p27") - 0.06, 3)              # CU you holding headphones looking disturbed
    s["s25"] = round(a("p28") - 0.06, 3)              # CU Jonas whispering sideways into microphone

    # ACT 3: Day 9 Screaming (#26..#32), Watch & O2 Meter (#33..#37)
    s["s26"] = round(a("p29") - 0.06, 3)              # Wall calendar flipping TAG 8 -> TAG 9
    s["s27"] = round(a("p30") - 0.06, 3)              # Porthole view: Prisoner 02 running screaming wall-to-wall
    s["s28"] = round(a("p31") - 0.06, 3)              # VU meter pegging red then dropping to squeak
    s["s29"] = round(a("p32") - 0.06, 3)              # Second VU meter pegs hard
    s["s30"] = round(a("p33") - 0.06, 3)              # Jonas + #01 tear book pages -> pages pasted over porthole window
    s["s31"] = round(a("p34") - 0.06, 3)              # VU meters drop dead flat to zero
    s["s32"] = round(a("p35") - 0.06, 3)              # OTS you staring at papered-over porthole in silence
    s["s33"] = round(a("p36") - 0.06, 3)              # Macro dad's gold wristwatch ticking
    s["s34"] = round(a("p37") - 0.06, 3)              # Checking microphone toggle switches 1..5 -> dead silence
    s["s35"] = round(a("p38") - 0.06, 3)              # CU you adjusting headphones: telling yourself they're broken
    s["s36"] = round(a("p39") - 0.06, 3)              # O2 dial gauge + active paper seismograph trace
    s["s37"] = round(a("p40") - 0.06, 3)              # Tight macro on violent O2 waveform (men at hard labor)

    # ACT 4: 5 Days Silence (#38), Day 14 Intercom (#39..#47), Midnight Gas Flush (#48..#49)
    s["s38"] = round(a("p41") - 0.06, 3)              # Calendar ripping fast: TAG 10 -> 11 -> 12 -> 13 -> 14
    s["s39"] = round(a("p42") - 0.06, 3)              # OTS you at desk, Day 14 tension
    s["s40"] = round(a("p43") - 0.06, 3)              # Sign "KEIN KONTAKT" + hand reaching toward red SPRECHEN button
    s["s41"] = round(a("p44") - 0.06, 3)              # Pressing glowing red SPRECHEN button on intercom
    s["s42"] = round(a("p45") - 0.06, 3)              # OTS you + Commander standing behind you in observation booth
    s["s43"] = round(a("p46") - 0.06, 3)              # CU you sweating, speaking promise into headset
    s["s44"] = round(a("p47") - 0.06, 3)              # Macro intercom speaker grille pulsing ("Behaltet eure Freiheit.")
    s["s45"] = round(a("p48") - 0.06, 3)              # Papered porthole — single calm eye staring through small gap
    s["s46"] = round(a("p49") - 0.06, 3)              # CU you shocked open-mouthed: "Es ist Jonas' Stimme."
    s["s47"] = round(a("p50") - 0.06, 3)              # Tighter zoom on calm eye in papered porthole
    s["s48"] = round(a("p51") - 0.06, 3)              # Macro dad's watch hits 12:00 midnight (Tag 15)
    s["s49"] = round(a("p52") - 0.06, 3)              # Gas valve wheel cranked open + pressure gauge dropping

    # ACT 5: Begging & Opening the Chamber (#50..#62)
    s["s50"] = round(a("p53") - 0.06, 3)              # 3 VU meters violently spiking red
    s["s51"] = round(a("p54") - 0.06, 3)              # Papered porthole shaking with scream ("NEIN!")
    s["s52"] = round(a("p55") - 0.06, 3)              # Intercom grille vibrating ("Macht es wieder an!")
    s["s53"] = round(a("p56") - 0.06, 3)              # CU you clutching headphones in terror
    s["s54"] = round(a("p57") - 0.06, 3)              # Two gas-mask soldiers entering heavy chamber doorway
    s["s55"] = round(a("p58") - 0.06, 3)              # CU you slamming hands over ears as screams blast through headset
    s["s56"] = round(a("p59") - 0.06, 3)              # Back view: you stepping into dark open chamber doorway
    s["s57"] = round(a("p60") - 0.06, 3)              # Flashlight beam sweeping dark chamber: water -> untouched food -> you looking away from dead prisoner
    s["s58"] = round(a("p63") - 0.06, 3)              # Flashlight reveals 4 gaunt wide-eyed survivors lined up
    s["s59"] = round(a("p64") - 0.06, 3)              # CU haunted hollow-eyed Jonas in flashlight pool
    s["s60"] = round(a("p65") - 0.06, 3)              # OTS you hugging Jonas — his arms stay limp, staring blankly past you
    s["s61"] = round(a("p66") - 0.06, 3)              # Prisoner 01 lunging/fighting soldier at chamber doorway
    s["s62"] = round(a("p67") - 0.06, 3)              # Soldier's dropped flashlight spinning in dark shallow water

    # ACT 6: Infirmary & Commander's Ambition (#63..#74)
    s["s63"] = round(a("p68") - 0.06, 3)              # Infirmary tray filling with 10 morphine vials + syringe
    s["s64"] = round(a("p69") - 0.06, 3)              # Prisoner 01 strapped on bed thrashing beside nurse until ECG flatlines
    s["s65"] = round(a("p70") - 0.06, 3)              # Surgical lamp dark overhead + doctor
    s["s66"] = round(a("p71") - 0.06, 3)              # Surgical lamp switches ON blinding bright
    s["s67"] = round(a("p72") - 0.06, 3)              # CU Prisoner 05 on operating table — eyelids slowly closing
    s["s68"] = round(a("p73") - 0.06, 3)              # Green ECG monitor ("HF") flatlining
    s["s69"] = round(a("p74") - 0.06, 3)              # Doctor facing last two strapped prisoners (#04 Jonas & #02)
    s["s70"] = round(a("p75") - 0.06, 3)              # CU Prisoner 02 staring wild-eyed
    s["s71"] = round(a("p76") - 0.06, 3)              # CU Jonas whispering: "Ich muss wach bleiben."
    s["s72"] = round(a("p77") - 0.06, 3)              # CU Commander brooding
    s["s73"] = round(a("p78") - 0.06, 3)              # Nightmare crimson vision: endless glowing-eyed sleepless army marching
    s["s74"] = round(a("p79") - 0.06, 3)              # CU Commander coldly smirking: "Schließt sie wieder ans Gas an."

    # ACT 7: Jonas Wired to EEG & Sealed Inside (#75..#82)
    s["s75"] = round(a("p80") - 0.06, 3)              # Back in chamber: Jonas strapped upright on medical chair, scientist wiring him
    s["s76"] = round(a("p81") - 0.06, 3)              # CU Jonas's forehead with 5 EEG electrodes & red/black wires
    s["s77"] = round(a("p82") - 0.06, 3)              # Tighter CU Jonas humming nonstop with trembling lips & sunken eyes
    s["s78"] = round(a("p83") - 0.06, 3)              # 4-channel EEG chart scrolling normal -> suddenly snapping flat!
    s["s79"] = round(a("p84") - 0.06, 3)              # CU Jonas staring empty-eyed: "als wäre niemand da."
    s["s80"] = round(a("p85") - 0.06, 3)              # Commander + gas-mask guard giving seal order
    s["s81"] = round(a("p86") - 0.06, 3)              # Wide chamber view: nurse, strapped Jonas, scientist inside
    s["s82"] = round(a("p87") - 0.06, 3)              # Back view: heavy steel door slamming shut on you inside

    # ACT 8: The Shooting & "What Are You?" (#83..#93)
    s["s83"] = round(a("p88") - 0.06, 3)              # Panicked scientist drawing pistol aiming straight down barrel
    s["s84"] = round(a("p89") - 0.06, 3)              # Muzzle flash! Commander hit in doorway
    s["s85"] = round(a("p90") - 0.06, 3)              # Commander's officer cap dropping onto dark floor
    s["s86"] = round(a("p91") - 0.06, 3)              # Prisoner 02's empty/slumped restraint chair in shadows
    s["s87"] = round(a("p92") - 0.06, 3)              # OTS scientist swinging pistol toward strapped Jonas
    s["s88"] = round(a("p93") - 0.06, 3)              # Extreme CU screaming scientist aiming gun: "WAS bist du?!"
    s["s89"] = round(a("p94") - 0.06, 3)              # You darting into frame in front of Jonas
    s["s90"] = round(a("p95") - 0.06, 3)              # You standing arms outstretched shielding Jonas from barrel
    s["s91"] = round(a("p96") - 0.06, 3)              # CU Jonas speaking hauntingly: "Erinnerst du dich nicht?"
    s["s92"] = round(a("p97") - 0.06, 3)              # CU Jonas chilling smile: "Wir sind ihr. Der Wahnsinn..."
    s["s93"] = round(a("p98") - 0.06, 3)              # CU you frozen in dread listening

    # ACT 9: Deep Sleep & The Only Way Out (#94..#102)
    s["s94"] = round(a("p99") - 0.06, 3)              # CU Jonas softening, stopping the fight, eyelids drooping
    s["s95"] = round(a("p100") - 0.06, 3)             # Jonas's head gently sinking into white pillow
    s["s96"] = round(a("p101") - 0.06, 3)             # Tight CU Jonas's eyes peacefully closing
    s["s97"] = round(a("p102") - 0.06, 3)             # EEG chart shifting to slow deep-sleep delta waves -> flatlining
    s["s98"] = round(a("p103") - 0.06, 3)             # Green ECG ("HF") flatlining
    s["s99"] = round(a("p104") - 0.06, 3)             # CU Jonas lips barely parting: "So… beinahe… frei."
    s["s100"] = round(a("p105") - 0.06, 3)            # Warm flashback: Day 0 chamber doorway promise with smiling Jonas
    s["s101"] = round(a("p106") - 0.06, 3)            # Macro: unbuckling the leather restraint strap on Day 15
    s["s102"] = round(a("p107") - 0.06, 3)            # Final lingering CU: Jonas eyes closed, subtle peaceful smile

    # Ensure strictly monotonic shot starts
    keys_ordered = [f"s{i:02d}" for i in range(1, 103)]
    for i in range(1, len(keys_ordered)):
        prev_k, cur_k = keys_ordered[i - 1], keys_ordered[i]
        if s[cur_k] <= s[prev_k] + 0.10:
            s[cur_k] = round(s[prev_k] + 0.15, 3)

    # Compute exact 9 Act boundaries (in seconds & frames)
    act_defs = [
        ("act1", "s01", "s15"),
        ("act2", "s15", "s26"),
        ("act3", "s26", "s38"),
        ("act4", "s38", "s50"),
        ("act5", "s50", "s63"),
        ("act6", "s63", "s75"),
        ("act7", "s75", "s83"),
        ("act8", "s83", "s94"),
        ("act9", "s94", None),
    ]
    acts_meta = {}
    for name, sk, ek in act_defs:
        t0 = s[sk]
        t1 = s[ek] if ek else total_dur
        acts_meta[name] = {
            "start_s": round(t0, 3),
            "end_s": round(t1, 3),
            "start_frame": int(round(t0 * 30)),
            "end_frame": int(round(t1 * 30)),
            "dur_s": round(t1 - t0, 2),
        }

    timeline = {k: s[k] for k in keys_ordered}
    timeline["acts"] = acts_meta
    timeline["total_dur"] = total_dur
    timeline["total_frames"] = total_frames

    with open(os.path.join(HERE, "words.json"), "w", encoding="utf-8") as f:
        json.dump(words_out, f, ensure_ascii=False, indent=2)
    with open(os.path.join(HERE, "timeline.json"), "w", encoding="utf-8") as f:
        json.dump(timeline, f, ensure_ascii=False, indent=2)

    print(f"Wrote {out_wav} | {total_dur:.2f}s ({total_frames} frames @ 30fps) | {len(words_out)} German words | 102 shots!")
    for name, m in acts_meta.items():
        print(f"  {name}: {m['start_s']:6.2f}s–{m['end_s']:6.2f}s ({m['dur_s']:5.2f}s | frames {m['start_frame']}–{m['end_frame']})")


if __name__ == "__main__":
    asyncio.run(main())
