# Episode 07 — «Цифра „1“ над головой» (`ep07-die-zahl-eins`)

- **Оригинальность:** 100% авторский сюжет, персонажи, локации и эмоциональный переворот. Следует всем 8 паттернам удержания из `ANALYTICS_BENCHMARKS.md` (движок #3: эмоциональная развязка + пасхалка на пересмотр).
- **Формат:** `1080×1920`, `30 fps`, целевая длительность **`~98–106 с`** (`> 60 с`, золотое окно watch-time `95–111 с`).
- **Озвучка (текущий проход):** Автосгенерированная русская нейронная озвучка `Piper TTS (ru_RU-dmitri-medium)` + фирменная студийная цепочка канала (`-0.8` полутона, Broadcast-EQ, Dry-Booth, оптическая компрессия, `tanh`-сатурация).
- **Пасхалка на пересмотр:** Незнакомец в оливковой парке с тусклым `0` появляется на заднем плане до аварии (у пекарни в Акте 1 и за дождливым окном кафе в Акте 2).

---

## Русский сценарий озвучки (`voice/build_voice.py`)

### Акт 1 — Хук, правило мира и одиночество (`0–20 с`)
- Над каждой головой парит число — над твоей стоит ЕДИНИЦА.
- Оно показывает, сколько людей отдали бы за тебя жизнь.
- У твоей девушки Мии — тридцать восемь.
- У твоего лучшего друга Тима — четырнадцать.
- Даже у угрюмого пекаря на углу — пятёрка.
- А над тобой? Только эта бледная, одинокая ЕДИНИЦА.
- Сначала это больно. Ты идёшь среди чужих золотых чисел и чувствуешь себя невидимкой.
- Но потом ты улыбаешься — по крайней мере, ты точно знаешь, кто эта единственная душа.

### Акт 2 — Тепло в кафе и первая трещина (`20–39 с`)
- В уютном кафе Мия сжимает твою руку и смеётся: «Ради тебя я пройду сквозь огонь».
- Тим уверенно хлопает тебя по плечу: «Брат, мы двое против всего мира!»
- И вдруг твоя улыбка медленно гаснет.
- Погоди… если оба говорят так уверенно — почему над тобой не ДВОЙКА?

### Акт 3 — Аномалия середины: перекрёсток под дождём (`39–58 с`)
- Через пять минут хлынул ливень. Вы втроём стоите у перекрёстка.
- Светофор щёлкает на зелёный. Ты делаешь шаг на мокрый асфальт —
- И вдруг на красный вылетает огромный грузовик!
- Визг тормозов! Ослепительные фары несутся прямо на тебя!
- Мия вырывает руку и отпрыгивает назад! Тим каменеет на тротуаре!
- Никто в толпе не шевелится… но в мокрой витрине твоя ЕДИНИЦА не гаснет!
- Наоборот — она вспыхивает ослепительно белым светом!

### Акт 4 — Удар, спасение и чужое лицо (`58–77 с`)
- Две сильные руки с размаху толкают тебя обратно на тротуар!
- Грохот металла. Визг шин. Ливень хлещет стеной.
- Дрожа, ты ползёшь по лужам к человеку, который только что спас тебя.
- Мия и Тим застыли в стороне, не в силах сделать шаг.
- Ты бережно переворачиваешь спасителя — и твоё сердце замирает.
- Этого человека ты не видел НИКОГДА в жизни.
- Обычный усталый незнакомец в старой зелёной куртке.
- Ты шепчешь сквозь слёзы: «Зачем?! Мы ведь даже не знакомы!»

### Акт 5 — 1.0 с тишины, «Ноль», флешбэк и золотое чудо (`77–104 с`)
- *[1.0 с ПОЛНОЙ ТИШИНЫ]*
- Медленно ты поднимаешь взгляд над его головой.
- Там, в холодном дожде, парит пустой, ледяной НОЛЬ. Никто в мире не спас бы его.
- Но незнакомец слабо улыбается и тихо шепчет:
- «Пять лет назад… на мосту под дождём. Я стоял у самых перил».
- «Ты остановился, отдал мне свой горячий кофе — и просто спросил: „С тобой всё в порядке?“»
- «Никто другой тогда не остановился. В тот день ТЫ спас мою жизнь».
- Внезапно тёмные тучи над вами расходятся, и золотой луч солнца заливает мокрый асфальт.
- А над головой незнакомца холодный НОЛЬ… превращается в сияющую золотую ЕДИНИЦУ.
- *[2.0 с визуальный хвост: «КАКОЕ ЧИСЛО СТОИТ НАД ТОБОЙ?»]*

---

## Немецкий сценарий для озвучки (`DE ElevenLabs eleven_v4 / eleven_v3`, валидирован `0 errors`)
Полная версия с настройками и чистыми субтитрами также сохранена в `episodes/ep07-die-zahl-eins/SCRIPT_DE.md`.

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
