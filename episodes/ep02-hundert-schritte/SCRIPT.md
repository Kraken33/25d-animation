# Episode 02 — „Nur 100 Schritte am Tag“ (`ep02-hundert-schritte`)

- **Hero:** Finn (Variant C — Ocker-Zip-Hoodie + Crossbody, leuchtender Schrittzähler auf den Turnschuhen)
- **Format:** `1080×1920`, `30 fps`, Ziel-Dauer `~85–100 s` (YouTube Shorts, TikTok Creator Rewards DE, Reels)
- **Perspektive:** `Ich`-Form (wie im Original)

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
[curious, low voice] In unserer Stadt hat jeder nur hundert Schritte am Tag. Fällt der Zähler auf den Schuhen auf null, frieren deine Beine bis Mitternacht ein.

Bis zur Schule sind es vierundneunzig Schritte. Also zähle ich jeden einzelnen… dreiundneunzig… zweiundneunzig.

[matter-of-fact] Die Schulbänke stehen direkt am Eingang. Alte Leute werden in Bollerwagen geschoben. Ab elf Uhr abends sind die Straßen voller erstarrter Menschen. [ironic] Ein Nachbar fror mitten im Niesen ein — für zwei Stunden! [flatly] Schuhe ausziehen bringt nichts. Wir haben es probiert.

[puzzled] Opa erzählte mal, bei der Flut lief er zehntausend Schritte. Ich glaubte ihm nicht… bis mir etwas auffällt.

Der Postbote läuft von früh bis spät — doch auf seinen Schuhen leuchtet immer hundert. Mama meint, er hat Spezialschuhe.

[intrigued] Doch dann verbrauche ich meine letzten Schritte im Süßigkeitenladen. Mama rennt los und trägt mich dreihundert Schritte heim. Auf ihren Schuhen steht immer noch hundert. Sie hat es nicht mal gemerkt. Wie?

[tense] Am Freitag jagt meine Schwester Mia ihrem Drachen nach — über die Brücke bis zum alten Wasserturm. Ein Gewitter zieht auf. Blitze zucken. Mias Zähler fällt auf null. Sie erstarrt unter dem Turm.

[urgent] Dreihundert Schritte bis zu ihr. Ich habe nur zwölf. Niemand wagt sich hin — alle haben Angst einzufrieren.

[determined] Da denke ich an den Postboten. An Mama. An Opas zehntausend. [breathless, urgent] Ich renne los!

Auf den Schuhen: zwölf. Zehn Schritte — noch zwölf. Noch hundert — ZWÖLF! [amazed, softly] Ich begreife es: Schritte zählen nicht, wenn man für jemand anderen geht.

Ich schnappe Mia, nehme sie auf den Rücken und renne heim.

[warm] An der Tür wartet Opa. Er schaut auf meinen Zähler und lächelt: Zehntausend — hab ich doch gesagt.

[pause] [uneasy] Doch plötzlich sehe ich es. Auf seinen Schuhen ist gar kein Zähler. Keine einzige Zahl. Und er hatte nie einen.

[long pause] [whispers, chilling] Opa beugt sich herunter und flüstert: Willst du wissen, wer diese Schuhe WIRKLICH macht?
```

---

## Clean Subtitle Reference (für `words.json` & `Subtitles.tsx`)

```text
In unserer Stadt hat jeder nur 100 Schritte am Tag. Fällt der Zähler auf den Schuhen auf 0, frieren deine Beine bis Mitternacht ein.

Bis zur Schule sind es 94 Schritte. Also zähle ich jeden einzelnen… 93… 92.

Die Schulbänke stehen direkt am Eingang. Alte Leute werden in Bollerwagen geschoben. Ab 23 Uhr sind die Straßen voller erstarrter Menschen. Ein Nachbar fror mitten im Niesen ein – für 2 Stunden! Schuhe ausziehen bringt nichts. Wir haben es probiert.

Opa erzählte mal, bei der Flut lief er 10.000 Schritte. Ich glaubte ihm nicht… bis mir etwas auffällt.

Der Postbote läuft von früh bis spät – doch auf seinen Schuhen leuchtet immer 100. Mama meint, er hat Spezialschuhe.

Doch dann verbrauche ich meine letzten Schritte im Süßigkeitenladen. Mama rennt los und trägt mich 300 Schritte heim. Auf ihren Schuhen steht immer noch 100. Sie hat es nicht mal gemerkt. Wie?

Am Freitag jagt meine Schwester Mia ihrem Drachen nach – über die Brücke bis zum alten Wasserturm. Ein Gewitter zieht auf. Blitze zucken. Mias Zähler fällt auf 0. Sie erstarrt unter dem Turm.

300 Schritte bis zu ihr. Ich habe nur 12. Niemand wagt sich hin – alle haben Angst einzufrieren.

Da denke ich an den Postboten. An Mama. An Opas 10.000. Ich renne los!

Auf den Schuhen: 12. 10 Schritte – noch 12. Noch 100 – 12! Ich begreife es: Schritte zählen nicht, wenn man für jemand anderen geht.

Ich schnappe Mia, nehme sie auf den Rücken und renne heim.

An der Tür wartet Opa. Er schaut auf meinen Zähler und lächelt: „10.000 – hab ich doch gesagt.“

Doch plötzlich sehe ich es. Auf seinen Schuhen ist gar kein Zähler. Keine einzige Zahl. Und er hatte nie einen.

Opa beugt sich herunter und flüstert: „Willst du wissen, wer diese Schuhe wirklich macht?“
```
