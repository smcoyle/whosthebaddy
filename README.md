# 🕵️ You're the Baddy!

*A Detective Noah Mystery.* Somebody at Sunshine Daycare did something **very bad**, and only one short,
red-haired detective in an **I DIG 4 CLUES** excavator shirt can work out who.

It's a 3D Guess-Who-style deduction game that runs in the browser (desktop, tablet, phone).

## Play

- **Play online:** https://smcoyle.github.io/whosthebaddy/
- **Locally:** double-click **`play.bat`** (it starts `python -m http.server 8765` and opens the game).
  Or run any static server in this folder and open `http://localhost:8765/`.
  *Double-clicking `index.html` won't work.* Browsers block ES modules on `file://`.

It needs internet the first time, because three.js and the fonts load from a CDN.

## How it works

1. **Pick a difficulty.** It sets how many clues it takes to narrow things down to exactly one baddy:

   | | Clues | Crayon ponders | Turns (searches + wrong guesses) | Extra |
   |---|---|---|---|---|
   | 🐣 Rookie | 3 | 5 | 7 | Auto rule-out helper on |
   | 🔍 Detective | 5 | 3 | 8 | |
   | 🕵️ Master Sleuth | 7 | 2 | 10 | **Triple crime!** |

2. **The cutscene** (Ace Attorney energy) sets up the crime: *Stolen Snacks*, *Naptime Catastrophe*, or
   *Buried Car Keys*. On Master you get all three at once.
3. **Search the ✨ sparkly spots** (cubbies, blocks, sand table, snack shelf, castle wall...). Each search costs a
   turn (30 minutes on the clock) and usually turns up a clue, like *"The baddy does **NOT** have **red hair**."*
   Sometimes Noah just finds a half-eaten crayon.
4. **📁 Case File:** every suspect's portrait and traits, plus your clue notebook. Tap people to rule them out.
5. **🕵️ Candidate Culprit:** a kid-friendly summary of everything known about the baddy, and how many people
   still match. Hit **🖍️ Ponder** and Noah draws a crayon picture of what he thinks the baddy looks like
   (unknown things get a big red "?"). Ponders are limited by difficulty.
6. **Tap someone → 👉 "You're the baddy!"** If you're right, everybody turns, points and chants. Wrong 3 times,
   or still guessing at 5:00 pickup, and it's the rainy car ride home. **GAME OVER — BADDY WINS.**

The clues are generated fresh every game. Each person also gets random extra "layers" (cap, gold-star sticker,
band-aid, shoe colour) on top of their hair, glasses, age, boy/girl and shirt colour. The generator makes a chain of
true facts about the baddy so you need **all N** clues to narrow it down to one person.

### Things to watch for
- Grandpa **never** looks away from Noah. Not even when pointing at the baddy.
- If Levi is the baddy... well. 🐺
- Brailyn can never be the baddy. Noah won't even let you accuse him.
- Mrs. Lorena pops in from the hallway now and then to check that Noah is being good.
- Daddy Scott is packing heat. Mama Amy has noticed.
- The big blue foam blocks can be bumped around (and towers knocked over).

## Controls

| | Desktop | Touch |
|---|---|---|
| Walk | WASD / arrow keys, or click the floor | Tap the floor |
| Search / talk | **E** / Space / Enter, or the yellow button | Yellow button over Noah |
| Suspect card (talk / accuse / rule out) | Click a person | Tap a person |
| Case File / Candidate Culprit | **F** / **C** | Buttons bottom-right |
| Advance dialogue | Click / Space | Tap |
| Pause menu | Esc | ☰ |

URL extras: `?diff=0|1|2` jumps straight into a case, and `&nointro` skips the cutscene.

## Custom voices & music

See **[`sounds/README.md`](sounds/README.md)** for the list of file names to record ("HOLD IT!",
"YOU'RE THE BADDY!", the crowd chant, Levi's wolf line, Mrs. Lorena, etc.) and recording tips.

## Code map

| File | What's in it |
|---|---|
| `index.html`, `style.css` | Layout, HUD, dialogue box, title, modals |
| `js/data.js` | **All the people**, their looks, lines, confessions; crimes; difficulties; search spots |
| `js/logic.js` | Random layers, traits, the clue-chain generator, clue wording |
| `js/characters.js` | Mii-ish 3D person builder (hair styles, glasses, props, poses) + the wolf |
| `js/room.js` | The classroom, foam castle wall, pushable blue blocks, hotspots, crime-scene dressing |
| `js/dialogue.js` | Ace Attorney-style typed dialogue, keyword colours, shout bubbles |
| `js/audio.js` | Procedural lo-fi / tense / sad music, sound effects, rain, custom-voice loader |
| `js/ui.js` | Portraits, Case File, suspect card, Candidate Culprit + crayon drawing |
| `js/carscene.js` | The game-over car ride in the rain |
| `js/main.js` | Game flow: input, camera, search/talk/accuse, intro, win, lose, Mrs. Lorena |

**Adding a suspect:** copy one of the entries in `PEOPLE` in `js/data.js`, give it a new `id`, a `home: [x, z]`
spot in the room (roughly x −9…9, z −6…6) and some lines. Everything else (portraits, clues, case file) picks it up.
