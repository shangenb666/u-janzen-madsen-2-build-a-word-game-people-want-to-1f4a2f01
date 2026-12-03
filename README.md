# u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/shangenb666/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/shangenb666/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Wordfathom is a word game people want to replay: letters fall into a well, you steer them, and every word of 3+ letters you spell in a row or a column clears for points. Forge the target word, bank a letter, chase the combo — until the well fills to the top.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

## How to play

Letters fall one at a time into a well five columns wide and eight rows deep. Steer each letter with the arrow keys (or click a column) before it lands. When a row or a column spells a valid English word of 3 or more letters, it lights up, clears for points, and the letters above fall into the gaps — a fall can complete a new word and chain.

- **Longer words pay more**, and rare letters (Q, Z, J, X) are worth the most.
- **Golden letters** appear now and then and pay triple.
- Each level has a **target word** (level 1 is CLOUD): forge it anywhere in the well for +150.
- Press **B** to bank a letter and swap it for the next one, once per falling letter.
- Clearing two or more words at once pays a bonus for each extra word.
- The fall speeds up as you level up. When the well fills to the top, the game is over.

Controls: ← → move · ↓ soft drop · Space hard drop · B bank · P pause · M sound · R restart.

## Why it is a fresh twist

Word games usually ask you to find words in letters you are given. Wordfathom asks you to *build the board the words appear on*: every letter is a falling piece you place, so each word is something you constructed, not something you spotted. The tension is Tetris-like — the well fills while you think — but the payoff is a word, and a good placement can set up two words at once or complete a column word you have been building for a dozen drops. The per-level target word gives every level its own small quest on top of the score chase.

## Files

- `game/index.html` — the page; `game/src/` holds the game in one file per job: `config.js` (tuning), `words.js` (2,474-word dictionary and letter values), `random.js` (seeded letter draws), `world.js` (the well and the rules), `render.js` (canvas, HUD and screens), `input.js` (keyboard and mouse), `audio.js` (synthesised sounds), `shots.js` (the three screenshot scenes), `main.js` (boot and loop).
- `main.ts` — the hand-in: copies `game/` and `screenshots/` to the output and writes `dossier.json` with the vendored make.fun library.
- `screenshots/` — three real renders of the game: a round in progress (cover), the title screen with the rules, and the end of a run.
- `serve.ts` — a tiny static server for local play (`node serve.ts`).

No build step, no network request, no library: plain static files that run in desktop Chrome from `game/`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=xt6z1twn&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
