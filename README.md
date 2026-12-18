# EmberfallDuels

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/nonicon/EmberfallDuels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/nonicon/EmberfallDuels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Emberfall Duels** is an original, lantern-lit card game for the browser: a one-on-one duel against the Ashen Courtier, keeper of the Ninth Lantern. Both heroes start at 24 life with a 30-card deck drawn from 24 original cards across four suits — Ember ▲, Tide ●, Thorn ◆ and Star ★ — each told apart by colour and shape, never by text alone.

The heart of the game is **Resonance**: play a card of the same suit as your previous card this turn and the chain builds — a chained creature arrives with +1/+1 per chain step, a chained spell draws a card. Sequencing a hand matters more than any single card. The Courtier, meanwhile, **telegraphs its intent** every turn — Strike, Guard, Hex, Grow or Mend, with the suit it means to play — so every one of its plans can be read and countered: raise a Guard before the Strike lands, hold a Ward before the Hex, race it when it means to Grow.

## How it plays

- Energy grows from 3 to 8 and refills each turn; draw a card each turn; four board slots a side.
- Creatures attack from the next turn (Swift ones at once). Guards must be attacked first. Keywords: Swift, Guard, Ward, Leech, Thorns, Blast, Draw, Summon, plus Freeze spells and growing fatigue when a deck runs out.
- Three difficulties: Story (Courtier at 20 life, gentler lines), Standard (a fair duel at 24), Nightmare (30 life, hunts lethal).
- Cards slide, flip and lunge; damage numbers float, suit-coloured sparks burst, the table shakes on hero hits, and every sound is synthesized in code — no audio or image files, no network requests, no build step.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or serve `game/` with any static file server and open `game/index.html` in desktop Chrome. Mouse: click a card, click a target. Keyboard: 1–8 select a card, E ends the turn, Esc cancels, M mutes.

## Structure

- `game/index.html` + `game/styles.css` — the table, cards and screens.
- `game/src/cards.js` — the four suits and the 24-card catalog.
- `game/src/engine.js` — the rules: turns, Resonance, combat, keywords, fatigue.
- `game/src/ai.js` — the Ashen Courtier: intent telegraph and decision scoring.
- `game/src/render.js` — drawing the table, hands, boards and screens.
- `game/src/art.js` — every card face as generated vector art, tinted by suit.
- `game/src/effects.js` — synthesized sound, floating numbers, sparks, confetti.
- `game/src/main.js` — input, turn flow and wiring.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
