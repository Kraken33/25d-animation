# Episode 07 — „Die Zahl 1 über deinem Kopf“ (`ep07-die-zahl-eins`) — DE Voiceover Script

## Recommended ElevenLabs Settings

| Setting | `eleven_v4` (Recommended) | `eleven_v3` |
|---|---|---|
| **Model** | `eleven_v4` | `eleven_v3` |
| **Stability** | `0.38` *(lower = stronger tag response)* | `0.5` (Natural) or `0.0` (Creative) |
| **Similarity Boost** | `0.75` | `0.75` |
| **Target Pace & Length** | `~150–160 WPM` (`~2.55–2.70 words/s` → `~96–105 s` + `2.05 s` visual tail = `~100–107 s`) | Same |
| **Mandatory Vocal Chain** | `tighten_voice_de.py` (`-0.8` st / `0.955`, Broadcast EQ, Dry-Booth `aecho`, `acompressor`, `tanh(1.15)`) | Same |

---

## 1. ElevenLabs Performance Script (`eleven_v4` / `eleven_v3` — Copy-Paste Ready)

```text
[intense, low voice] Über jedem Kopf schwebt eine Zahl — deine steht auf EINS. Sie zeigt, wer für dich stirbt. Deine Freundin Mia hat achtunddreißig. Dein bester Freund Tim vierzehn. Selbst der mürrische Bäcker hat fünf.

[somber] Und du? Nur diese blasse EINS. Erst tut das weh. Zwischen all dem Gold bist du unsichtbar. [softly] Doch dann lächelst du — du weißt genau, wer es ist.

[warm] Im Café drückt Mia deine Hand: Für dich geh ich durchs Feuer! Tim klopft dir auf die Schulter: Wir zwei gegen alle! [puzzled] Plötzlich erlischt dein Lächeln. Moment… wenn beide so sicher sind — warum steht dort nicht ZWEI?

[tense] Kurz darauf bricht ein Wolkenbruch los. Ampel auf Grün. Du trittst auf den Asphalt —

[urgent] Ein Laster rast über Rot! Kreischende Bremsen! Grelle Scheinwerfer! [panicked] Mia reißt sich los und springt zurück! Tim erstarrt! Niemand rührt sich… doch im Schaufenster erlischt deine EINS NICHT! Sie flammt blendend weiß auf!

[urgent] Zwei Hände stoßen dich hart auf den Gehweg! Metall kracht. Regen peitscht. [breathless] Zitternd kriechst du durch Pfützen zu deinem Retter. Mia und Tim stehen versteinert daneben.

[tense] Du drehst ihn um — dein Herz bleibt stehen. Diesen Mann hast du NIE gesehen. Ein müder Fremder in grüner Jacke. [whispers] Unter Tränen flüsterst du: Warum? Wir kennen uns nicht!

[long pause] [quietly, stunned] Langsam blickst du hoch. Im Regen schwebt über ihm eine eisige NULL.

[softly] Er lächelt schwach: Vor fünf Jahren… auf der Brücke am Geländer. Du gabst mir heißen Kaffee und fragtest: Geht es dir gut? [calm, softly] Niemand sonst hielt an. Damals hast DU mich gerettet.

[pause] [warm] Plötzlich reißen die Wolken auf. Goldene Sonne flutet den Asphalt. Und über ihm wird die kalte NULL… zu einer goldenen EINS.
```

*(Note: At `[long pause]` before `Langsam blickst du hoch`, keep the exact `1.05 s` pure digital silence drop in `build_audio.py`, and keep the `2.05 s` silent visual tail after the final word for the end card `WELCHE ZAHL SCHWEBT ÜBER DIR?`.)*

---

## 2. Clean German Subtitle Reference (Digits & Punctuation, Zero `[tags]`)

Über jedem Kopf schwebt eine Zahl — deine steht auf EINS. Sie zeigt, wer für dich stirbt. Deine Freundin Mia hat 38. Dein bester Freund Tim 14. Selbst der mürrische Bäcker hat 5.

Und du? Nur diese blasse EINS. Erst tut das weh. Zwischen all dem Gold bist du unsichtbar. Doch dann lächelst du — du weißt genau, wer es ist.

Im Café drückt Mia deine Hand: „Für dich geh ich durchs Feuer!“ Tim klopft dir auf die Schulter: „Wir zwei gegen alle!“ Plötzlich erlischt dein Lächeln. Moment… wenn beide so sicher sind — warum steht dort nicht ZWEI?

Kurz darauf bricht ein Wolkenbruch los. Ampel auf Grün. Du trittst auf den Asphalt —

Ein Laster rast über Rot! Kreischende Bremsen! Grelle Scheinwerfer! Mia reißt sich los und springt zurück! Tim erstarrt! Niemand rührt sich… doch im Schaufenster erlischt deine EINS NICHT! Sie flammt blendend weiß auf!

Zwei Hände stoßen dich hart auf den Gehweg! Metall kracht. Regen peitscht. Zitternd kriechst du durch Pfützen zu deinem Retter. Mia und Tim stehen versteinert daneben.

Du drehst ihn um — dein Herz bleibt stehen. Diesen Mann hast du NIE gesehen. Ein müder Fremder in grüner Jacke. Unter Tränen flüsterst du: „Warum? Wir kennen uns nicht!“

Langsam blickst du hoch. Im Regen schwebt über ihm eine eisige NULL.

Er lächelt schwach: „Vor 5 Jahren… auf der Brücke am Geländer. Du gabst mir heißen Kaffee und fragtest: ‚Geht es dir gut?‘ Niemand sonst hielt an. Damals hast DU mich gerettet.“

Plötzlich reißen die Wolken auf. Goldene Sonne flutet den Asphalt. Und über ihm wird die kalte NULL… zu einer goldenen EINS.

*(End Card — `2.05 s` visual tail: **WELCHE ZAHL SCHWEBT ÜBER DIR?**)*
