# Episode 03 — „Die Bunker-Falle“ (`ep03-bunker-falle`)

- **Hero:** Variante C (`Ocker-Zip-Hoodie` / Bunker-Survivor, konsistent mit dem Kanal-Look)
- **Format:** `1080×1920`, `30 fps`, Ziel-Dauer `~80–92 s` (YouTube Shorts, TikTok Creator Rewards DE, Reels)
- **Perspektive:** `Du`-Form (POV-Thriller, wie im Original)
- **Musik-Lizenz:** 100 % eigen / synthetisiert (kein Content ID)

## Empfohlene ElevenLabs-Einstellungen

| Einstellung | `eleven_v4` (Empfohlen) | `eleven_v3` |
|---|---|---|
| **Model** | `eleven_v4` | `eleven_v3` |
| **Stability** | `0.38` *(0.35–0.45 für starke Tag-Reaktion)* | `0.0` (Creative) oder `0.5` (Natural) — **nie** `1.0` |
| **Similarity Boost** | `0.75` | `0.75` |
| **Style / Speed** | Nicht unterstützt auf v4 *(über Tags & Satzzeichen gesteuert)* | Optional (`style` `0.1`) |

> **Wichtig:** Unbedingt **Eleven v4** oder **Eleven v3** auswählen! Ältere Modelle (`Multilingual v2` / `Flash v2.5`) lesen die englischen `[Tags]` laut mit.

---

## ElevenLabs Performance Script (`eleven_v4` / `eleven_v3`)

```text
[low voice, intense] Drei Jahre lang baust du einen Bunker unter deinem Haus. Die Nachbarn lachen und nennen dich verrückt.

[tense] Doch heute meldet das Fernsehen: [cold, mechanical] Ausbruch einer Seuche. [grim] Jetzt lacht niemand mehr.

[matter-of-fact] Du schlägst die Luke zu. Drei Schlösser rasten ein. Drinnen: Vorräte für sechzig Tage und vierhundert Liter Wasser. Der Generator bleibt aus — viel zu laut. Luft kommt durch den Filter, den Ventilator kurbelst du von Hand.

[quietly] Oben überwacht eine Kamera den ganzen Hof. Die Infizierten ahnen nicht, dass direkt unter ihnen jemand lebt. Eine Woche lang streifen sie ums Haus. Du sitzt in völliger Stille vor dem Bildschirm.

Zwei Wochen später ist der Hof plötzlich leer. Kein einziger Infizierter.

[relieved] Du glaubst, es ist vorbei… [puzzled] doch dann siehst du es. Auf dem Zaun sitzt eine Krähe. Exakt dieselbe Pose wie gestern. Und vorgestern. Und vor sieben Tagen.

[tense] Du öffnest das Kameraarchiv — und dir gefriert das Blut. [quietly, stunned] Das Bild ist vor einer Woche eingefroren. Du hast KEINE Ahnung, was oben passiert.

[pause] [whispers] Da dringt ein leises Kratzen aus dem Lüftungsrohr. Du lauschst. Dort ist jemand. Und nicht nur einer.

[dread] Sie sind nie gegangen. Sie stehen direkt am Lüftungsrohr — und lauschen seit einer GANZEN Woche, wie du den Ventilator kurbelst.

[urgent, breathless] Du erstarrst sofort. Totenstille im Bunker. Doch ohne Kurbeln gibt es keine frische Luft. Drehst du weiter, hören sie dich und finden die Luke. Stoppst du, erstickst du.

[long pause] [chilling, quietly] Und das Schlimmste: Sie wissen längst, dass du hier bist. Was würdest du tun?
```

---

## Clean Subtitle Reference (für `words.json` & `Subtitles.tsx`)

```text
Drei Jahre lang baust du einen Bunker unter deinem Haus. Die Nachbarn lachen und nennen dich verrückt.

Doch heute meldet das Fernsehen: Ausbruch einer Seuche. Jetzt lacht niemand mehr.

Du schlägst die Luke zu. 3 Schlösser rasten ein. Drinnen: Vorräte für 60 Tage und 400 Liter Wasser. Der Generator bleibt aus – viel zu laut. Luft kommt durch den Filter, den Ventilator kurbelst du von Hand.

Oben überwacht eine Kamera den ganzen Hof. Die Infizierten ahnen nicht, dass direkt unter ihnen jemand lebt. Eine Woche lang streifen sie ums Haus. Du sitzt in völliger Stille vor dem Bildschirm.

2 Wochen später ist der Hof plötzlich leer. Kein einziger Infizierter.

Du glaubst, es ist vorbei… doch dann siehst du es. Auf dem Zaun sitzt eine Krähe. Exakt dieselbe Pose wie gestern. Und vorgestern. Und vor 7 Tagen.

Du öffnest das Kameraarchiv – und dir gefriert das Blut. Das Bild ist vor einer Woche eingefroren. Du hast keine Ahnung, was oben passiert.

Da dringt ein leises Kratzen aus dem Lüftungsrohr. Du lauschst. Dort ist jemand. Und nicht nur einer.

Sie sind nie gegangen. Sie stehen direkt am Lüftungsrohr – und lauschen seit einer ganzen Woche, wie du den Ventilator kurbelst.

Du erstarrst sofort. Totenstille im Bunker. Doch ohne Kurbeln gibt es keine frische Luft. Drehst du weiter, hören sie dich und finden die Luke. Stoppst du, erstickst du.

Und das Schlimmste: Sie wissen längst, dass du hier bist. Was würdest du tun?
```
