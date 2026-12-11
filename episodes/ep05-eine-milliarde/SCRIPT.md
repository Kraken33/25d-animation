# Episode 05 — „Eine Milliarde Dollar (99 Stimmen)“ (`ep05-eine-milliarde`)

- **Vorlage:** Adaption der viralen Game-Theory-Struktur von `lLkP5r2gz4M` (606k Views, 48× Abo-Ratio)
- **Hero:** Variante C — **Lukas (#47)** im orange-ockerfarbenen Zip-Hoodie (kontrastiert hart gegen die dunkelblaue Halle)
- **Format:** `1080×1920`, `30 fps`, Ziel-Dauer `~90–102 s` (YouTube Shorts, TikTok Creator Rewards DE, Reels)
- **Retention-Architektur:**
  - **Initial-Hook (`0–8 s`):** Kein „Stell dir vor“ — sofort materielle Mega-Stakes (`$1.000.000.000`) + Paradoxon (`99 gierigste Menschen`) + Timer (`24:00:00`)
  - **Mid-Re-Hook (`42–55 s`):** Neuer Held (`Lukas, #47`) + gelb markierte Regel-Lücke + roter `10:00`-Timer + kontraintuitiver WTF-Moment (zertrümmert sein eigenes Tablet!)
  - **Third-Hook (`80–90 s`) & Kommentar-Engine (`95–102 s`):** Rote Wut-Wende → geheime Zeile auf dem Glas → `99/99`-Sieg → offene Theorie-Frage

## Empfohlene ElevenLabs-Einstellungen

| Einstellung | `eleven_v4` (Empfohlen) | `eleven_v3` |
|---|---|---|
| **Model** | `eleven_v4` | `eleven_v3` |
| **Stability** | `0.38` *(0.35–0.45 für klare Tag-Reaktion)* | `0.0` (Creative) oder `0.5` (Natural) — **nie** `1.0` |
| **Similarity Boost** | `0.75` | `0.75` |
| **Style / Speed** | Nicht unterstützt auf v4 *(über Tags + `tighten_voice_de.py`)* | Optional (`style` `0.1`) |

> **Wichtig:** Kein `[low voice]` am Anfang! Der Hook startet mit `[urgent]`, damit `Vor dir liegt eine MILLIARDE Dollar` ab Millisekunde 0 maximal präsent durch den Feed schneidet.

---

## ElevenLabs Performance Script (`eleven_v4` / `eleven_v3`)

```text
[urgent] Vor dir liegt eine MILLIARDE Dollar — doch sie gehört dir nur, wenn neunundneunzig der gierigsten Menschen der Welt freiwillig für dich stimmen. Vierundzwanzig Stunden eingesperrt. Das Geld: in einem Glaswürfel.

[tense] Die Wahl ist geheim — auf Tablets. Für sich selbst stimmen ist verboten. Zum Sieg brauchst du ALLE neunundneunzig Stimmen. [authoritative] Teilen ist verboten. [tense] Schon bei einem Dollar wird alles beschlagnahmt. Kein Sieger? Ein Flammenwerfer verbrennt das Geld.

[urgent] Der Krieg der Gier beginnt. Ein Schläger droht — NULL Stimmen. Eine Frau weint um Mitleid. Alle schauen weg. Ein Geschäftsmann bietet jedem zehn Millionen. Doch alle wissen: Entweder lügt er — oder der Preis ist weg.

[somber] Achtzehn Stunden später hat niemand auch nur drei Stimmen. Jeder denkt: Wenn nicht ich — soll alles brennen!

[curious] Nur der neunzehnjährige Lukas liest ruhig die Regeln. [tense] Plötzlich sieht er eine Lücke. [urgent] Noch zehn Minuten bis zum Feuer. Lukas geht zum Würfel, hebt sein Tablet — und SCHMETTERT es auf den Boden!

[puzzled] Alle halten ihn für verrückt. Lukas lächelt nur. [calm] Denn er hat allen anderen die Siegchance genommen. Man braucht neunundneunzig fremde Stimmen. Ohne Tablet kann Lukas nicht wählen. Andere schaffen höchstens achtundneunzig. Nur Lukas kann noch neunundneunzig holen.

[urgent] Die Menge tobt: Lieber verbrennt die Milliarde, als dass DU gewinnst! Und sie meinen es ernst. [tense] Noch drei Minuten. Lukas nimmt einen Marker — und schreibt EINE Zeile aufs Glas.

[curious] Alle lesen sie — ihre Gesichter verändern sich sofort. [urgent] Plötzlich stimmen alle für Lukas! Auf dem Bildschirm: fünfzig… achtzig… achtundneunzig… NEUNUNDNEUNZIG! [pause] [calm] Lukas gewinnt die Milliarde. [curious, quietly] Doch was hat er aufs Glas geschrieben? Schreib deine Theorie in die Kommentare!
```

---

## Clean Subtitle Reference (für `words.json` & `Subtitles.tsx`)

```text
Vor dir liegt eine MILLIARDE Dollar – doch sie gehört dir nur, wenn 99 der gierigsten Menschen der Welt freiwillig für dich stimmen. 24 Stunden eingesperrt. Das Geld: in einem Glaswürfel.

Die Wahl ist geheim – auf Tablets. Für sich selbst stimmen ist verboten. Zum Sieg brauchst du ALLE 99 Stimmen. Teilen ist verboten. Schon bei 1 Dollar wird alles beschlagnahmt. Kein Sieger? Ein Flammenwerfer verbrennt das Geld.

Der Krieg der Gier beginnt. Ein Schläger droht – 0 Stimmen. Eine Frau weint um Mitleid. Alle schauen weg. Ein Geschäftsmann bietet jedem 10 Millionen. Doch alle wissen: Entweder lügt er – oder der Preis ist weg.

18 Stunden später hat niemand auch nur 3 Stimmen. Jeder denkt: Wenn nicht ich – soll alles brennen!

Nur der 19-jährige Lukas liest ruhig die Regeln. Plötzlich sieht er eine Lücke. Noch 10 Minuten bis zum Feuer. Lukas geht zum Würfel, hebt sein Tablet – und SCHMETTERT es auf den Boden!

Alle halten ihn für verrückt. Lukas lächelt nur. Denn er hat allen anderen die Siegchance genommen. Man braucht 99 fremde Stimmen. Ohne Tablet kann Lukas nicht wählen. Andere schaffen höchstens 98. Nur Lukas kann noch 99 holen.

Die Menge tobt: Lieber verbrennt die Milliarde, als dass DU gewinnst! Und sie meinen es ernst. Noch 3 Minuten. Lukas nimmt einen Marker – und schreibt EINE Zeile aufs Glas.

Alle lesen sie – ihre Gesichter verändern sich sofort. Plötzlich stimmen alle für Lukas! Auf dem Bildschirm: 50… 80… 98… 99! Lukas gewinnt die Milliarde. Doch was hat er aufs Glas geschrieben? Schreib deine Theorie in die Kommentare!
```

---

## 3D-Displays & Visuelle Infografik-Anker im Bild (Deutsch)

- **Hook (`0–10 s`):** `$1.000.000.000` (Gold über Glaswürfel) → `NOCH 24:00:00` (`24 STUNDEN`)
- **Regeln (`10–23 s`):** Tablet `GEHEIME WAHL` (`SELBSTWAHL VERBOTEN ❌`) → `FÜR DEN SIEG: 99 / 99 STIMMEN` → `REGEL: TEILEN VERBOTEN` (`$1 → ❌ BESCHLAGNAHMT`) → Stempel `BESCHLAGNAHMT` → Flammenwerfer über dem Würfel
- **Krieg der Gier (`23–44 s`):** `TEILNEHMER #60: ? STIMMEN` → `0` · Geschäftsmann-Schild `JE $10 MIO FÜR JEDEN` (durchgestrichen: `GETEILT = PREIS WEG`) · Arena-Tafel `VERGANGEN 17:53 | REST 06:06` + `SPITZENREITER: MAXIMAL 2 STIMMEN`
- **Mid-Re-Hook (`44–60 s`):** Held-Tag `LUKAS · 19 JAHRE · #47` → Regel-Liste `1–5` mit **gelb leuchtenden Punkten `2` & `3`** → Roter Timer `BIS ZUM FEUER: 10:00` → Zertrümmertes Tablet auf dem Boden (`rot glühende Risse`)
- **Mathe-Auflösung (`60–76 s`):** `TABLET #47: ❌ -1 STIMME` → `99 FREMDE STIMMEN` → Split-Vergleich `JEDER ANDERE: MAX. 98/99 ❌` vs `LUKAS: KANN 99/99 ✅`
- **Wut & Finale (`76–102 s`):** Rotes Licht + `BIS ZUM FEUER: 03:00` → Stift schreibt unscharfe Zeile auf Glas → Tablet `#47 LUKAS [ABSTIMMEN ✓]` → Live-Zähler `37 → 50 → 80 → 98 → 99/99 SIEG!` → Großes gelbes `?` (`WAS HAT ER GESCHRIEBEN?`)
