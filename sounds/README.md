# 🎙️ Custom voices & music for *You're the Baddy!*

Drop `.mp3` files with these **exact names** into this `sounds/` folder and the game picks them up
automatically. Any file you leave out falls back to the built-in robot voice (or the built-in music).

> ⚠️ Custom sounds only load when the game is served from a web server (GitHub Pages, or the
> `play.bat` / `python -m http.server` trick in the main README). Browsers block them on `file://`.

## Voice lines

| File | Who says it | Line (what to record) | When it plays |
|---|---|---|---|
| `hold_it.mp3` | Noah | **"HOLD IT!"** | Intro, when Noah takes the case |
| `i_dig_4_clues.mp3` | Noah | "Because I dig for clues." | Intro, right after |
| `youre_the_baddy.mp3` | Noah | **"YOU'RE THE BADDY!"** (point, go loud) | Every accusation |
| `noah_yes.mp3` | Noah | "...Yes, Mrs. Lorena." (a bit guilty) | The first time Mrs. Lorena checks in |
| `case_closed.mp3` | Noah (or anyone) | "Case closed!" | Win screen |
| `chant.mp3` | Everybody / crowd | "You're the baddy! You're the baddy! You're the baddy!" (layer several people, ~4–6 s) | Win: everyone turns and points |
| `levi_wolf.mp3` | Levi (as a wolf) | **"YEAH I'M THE BADDIE!"** (growly is good, a howl after is better) | When Levi is the baddy |
| `lorena.mp3` | Mrs. Lorena | "Noah, are you being good?" | Every time she pops in from the hallway |
| `giuseppe.mp3` | Giuseppe | "Mamma mia!" (big Italian accent, 🤌) | The first time you talk to him each case |
| `david_yall.mp3` | Daddy David | "Y'all!" (or "Hey y'all!") | The first time he says y'all each case |
| `grandpa.mp3` | Grandpa | "That's my boy." | The first time you talk to him each case |
| `game_over.mp3` | Narrator | "Game over. Baddy wins." (as sad as you can) | The rainy car ride |
| `objection_sting.mp3` | sound effect | A big dramatic crash / stinger (~1 s) | Replaces the built-in crash under every big shout |

## Music

| File | Replaces |
|---|---|
| `music.mp3` | The lo-fi hip hop loop during investigating (loops forever — make the ending loop smoothly) |
| `music_tense.mp3` | The dramatic "pursuit" music for the intro and accusations |
| `music_sad.mp3` | The sad piano in the rainy car ride (rain is added on top automatically) |

## Recording tips

1. **Phone voice memo is fine.** Hold it ~20 cm from your mouth, somewhere quiet (a closet full of clothes is a great booth).
2. **Trim the silence** at the start. The game plays the file the moment the text pops up, so dead air makes it feel late.
   [Audacity](https://www.audacityteam.org/) (free): select the silence → Delete → *File → Export → Export as MP3*.
3. **Normalize** loudness in Audacity (*Effect → Normalize*, -1 dB) so all lines are about the same volume.
4. **Keep shouts short** (under ~1.5 s). The shout bubble is on screen for 1.5 s.
5. For `chant.mp3`, record 3–4 people separately and stack them in Audacity (each on its own track, then
   *File → Export* mixes them together). Kids yelling at different times = perfect.
6. Mono, 44.1 kHz, 128 kbps MP3 is plenty.

## Adding more voiced lines (for grown-ups who like code)

Any line can be voiced. In `js/main.js`, find where the line is said and add a call like

```js
vo('my_new_line', 'Fallback text for the robot voice', def.voice);
```

then add `'my_new_line'` to the `VO_IDS` list at the top of `js/audio.js` and drop
`sounds/my_new_line.mp3` in here. For example, to voice every baddy's confession you could add
`vo(def.id + '_caught', ...)` next to `await say(p, def.caught)` inside `win()`, and record
`scott_caught.mp3`, `amy_caught.mp3`, and so on (also add those ids to `VO_IDS`).

> Note: if this repo is public, anyone can download what's in here. Stick to recordings you're happy to share.
