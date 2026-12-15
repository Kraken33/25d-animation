# Episode 13 — „Der Geist im FBI: Wie der schlauste Hacker sich selbst verriet“ (`ep13-hacker-geist`)

## Story Bible & Retention Architecture (`TWEeVM-y1jE` 1:1 Frame-by-Frame Adaption)

- **Prämisse:** *Das FBI stellt dich vor eine Wahl: 10 Jahre Knast — oder den gefährlichsten Hacker der Welt („Geist“) fassen. Das Problem: Du BIST der Geist. Nach einem peinlichen Fehler (Gratis-Pizza gehackt) arbeitest du undercover beim FBI und führst alle an der Nase herum — bis ein einziger unbedachter Satz deiner Partnerin Agentin Nora die perfekte 40-Umschläge-Falle eingibt.*
- **Format:** `1080×1920` (9:16), `30 fps`, Ziel-Dauer **`~106 s`** (exakte Referenz-Kadenz, strikt `> 60 s` für TikTok Creator Rewards DE).
- **Ending-Engine:** **Engine A (Welt-Kipp / Ironische Schachmatt-Auflösung)** — *„Glückwunsch. Du hast den Geist doch noch gefangen.“* (Komplett abgeschlossen, 100 % Rewatch-Magnet wegen der Chekhov-Fährte „Kanada-Fälschung → 40 Umschläge“).
- **Helden-Kontinuität:** **Lukas („Geist“)** in unserem ikonischen warmen Ocker-Gold-Zip-Hoodie (`#e2a21e`, `ep12` 3D-Charakter-Rig) mit FBI-Beraterausweis ab Szene `#18`, kontrastiert gegen **Agentin Nora** im scharfen dunkelblauen FBI-Blazer und die tiefblauen Cyber-/Büro-Kulissen.

---

## Empfohlene ElevenLabs-Einstellungen

| Einstellung | `eleven_v4` (Empfohlen) | `eleven_v3` |
|---|---|---|
| **Model** | `eleven_v4` | `eleven_v3` |
| **Stability** | `0.38` *(0.35–0.45 für klare Tag-Reaktion)* | `0.0` (Creative) oder `0.5` (Natural) — **nie** `1.0` |
| **Similarity Boost** | `0.75` | `0.75` |

> **Wichtig:** Nach der Generierung als `episodes/ep13-hacker-geist/voice/source_de.mp3` speichern — `tighten_voice_de.py` wendet automatisch unsere verbindliche Kanal-Stimmkette (`-0.8` Halbtöne, Broadcast-EQ, Dry-Booth, optische Kompression, Tape-Wärme) an.

---

## ElevenLabs Performance Script (`eleven_v4` / `eleven_v3`)

```text
[urgent] Das FBI stellt dich vor eine Wahl: zehn Jahre Gefängnis — oder den gefährlichsten Hacker der Welt schnappen. [amused] Das Problem ist nur: Dieser Hacker bist DU.

[intense] Im Netz kennen sie dich als den Geist. Du hast Banken geknackt, Börsen und Regierungsserver. Doch eines Tages bist du über eine völlige Kleinigkeit gestolpert — du hast eine Lieferseite gehackt, für kostenlose Pizza.

[calm] Das FBI hat die Lieferadresse gefunden. Die Agenten dachten, sie hätten nur einen kleinen Betrüger erwischt — und machten dir einen Deal.

Jetzt hast du einen Ausweis, Gehalt und eine Partnerin: Agentin Nora, die seit acht Jahren den Geist jagt. An ihrer Bürowand hängen alle deine Hacks. Und in der Mitte — eine Silhouette mit Fragezeichen.

[playful] Die erste Woche führst du das FBI an der Nase herum. Du legst falsche Spuren in Kanada und Korea — und nachts verspottest du die Agenten im Namen des Geistes. Die Chefs sind begeistert. Sie zahlen dir sogar eine Prämie.

[tense] Doch eines Tages zeigt Nora dir eine neue Spur aus Kanada. Du sagst automatisch: Das ist eine Fälschung.

[quietly, tense] Sie hebt langsam den Blick. [cold] Woher weißt du das? [pause] [nervous] Du erstarrst. Intuition.

[tense] Nora starrt dich ein paar Sekunden an. Dann klappt sie wortlos die Akte zu. [relieved] Du bist sicher, du hast dich rausgeredet.

[curious] Am Freitag reicht Nora dir einen Umschlag. Morgen geheimer Zugriff. Die Adresse niemandem verraten. Drinnen steht: Seoul.

[amused] Abends beschließt du, das FBI noch einmal auszulachen. Im Namen des Geistes schickst du eine Nachricht: Viel Glück in Seoul. Ich bin nicht dort.

[tense] Doch am Morgen ruft Nora dich in ihr Büro. Auf dem Tisch liegen vierzig Umschläge. [cold, matter-of-fact] Gestern habe ich jedem Mitarbeiter eine andere Adresse gegeben. Alle waren erfunden.

[intense] Sie öffnet die Nachricht des Geistes. [cold] Seoul stand nur in DEINEM Umschlag.

[quietly, stunned] Du blickst langsam zur Tür. Das Schloss klickt. Nora dreht die Ermittlungstafel zu dir um. Statt des Fragezeichens hängt dort jetzt dein Foto.

[pause] [chilling, amused] Sie lächelt. Glückwunsch. Du hast den Geist doch noch gefangen.
```

---

## Clean Subtitle Reference (für `words.json` & `Subtitles.tsx`)

- **Act 1 (`0.00–26.07 s`):**
  - `Das FBI stellt dich vor eine Wahl:`
  - `10 Jahre Knast – oder den gefährlichsten Hacker der Welt schnappen.`
  - `Das Problem ist nur: Dieser Hacker bist DU.`
  - `Im Netz kennen sie dich als „Geist“.`
  - `Du hast Banken gehackt, Börsen und Regierungsserver.`
  - `Doch eines Tages bist du über eine Kleinigkeit gestolpert –`
  - `du hast eine Lieferseite gehackt, für kostenlose Pizza.`
  - `Das FBI hat die Lieferadresse gefunden.`
  - `Die Agenten dachten, sie hätten einen kleinen Betrüger erwischt –`
  - `und machten dir einen Deal.`
  - `Jetzt hast du einen Ausweis,`
- **Act 2 (`26.07–47.10 s`):**
  - `Gehalt und eine Partnerin – Agentin Nora,`
  - `die seit 8 Jahren den Geist jagt.`
  - `An ihrer Bürowand hängen alle deine Hacks.`
  - `Und in der Mitte – eine Silhouette mit Fragezeichen.`
  - `Die erste Woche führst du das FBI an der Nase herum.`
  - `Du legst falsche Spuren in Kanada und Korea –`
  - `und nachts verspottest du die Agenten als Geist.`
  - `Die Chefs sind begeistert. Sie zahlen dir sogar eine Prämie.`
- **Act 3 (`47.10–64.10 s`):**
  - `Doch eines Tages zeigt Nora dir eine neue Spur aus Kanada.`
  - `Du sagst automatisch: „Das ist eine Fälschung.“`
  - `Sie hebt langsam den Blick. „Woher weißt du das?“`
  - `Du erstarrst. „Intuition.“`
  - `Nora starrt dich ein paar Sekunden an.`
  - `Dann klappt sie wortlos die Akte zu.`
  - `Du bist sicher, du hast dich rausgeredet.`
- **Act 4 (`64.10–79.93 s`):**
  - `Am Freitag reicht Nora dir einen Umschlag.`
  - `„Morgen geheimer Zugriff. Die Adresse niemandem verraten.“`
  - `Drinnen steht: „Seoul“.`
  - `Abends beschließt du, das FBI noch einmal auszulachen.`
  - `Als Geist schickst du eine Nachricht:`
  - `„Viel Glück in Seoul. Ich bin nicht dort.“`
- **Act 5 (`79.93–106.09 s`):**
  - `Doch am Morgen ruft Nora dich in ihr Büro.`
  - `Auf dem Tisch liegen 40 Umschläge.`
  - `„Gestern habe ich jedem Mitarbeiter eine andere Adresse gegeben.`
  - `Alle waren erfunden.“`
  - `Sie öffnet die Nachricht des Geistes.`
  - `„Seoul stand nur in DEINEM Umschlag.“`
  - `Du blickst langsam zur Tür. Das Schloss klickt.`
  - `Nora dreht die Ermittlungstafel zu dir um.`
  - `Statt des Fragezeichens hängt dort jetzt dein Foto.`
  - `Sie lächelt. „Glückwunsch. Du hast den Geist doch noch gefangen.“`
