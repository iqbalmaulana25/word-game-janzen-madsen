[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/iqbalmaulana25/word-game-janzen-madsen/rank.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/iqbalmaulana25/word-game-janzen-madsen/reward.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Shrinkword — the word that shrinks

A small, complete, original word game for the [make.fun "Build a Word Game People Want to Play"](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) bounty. Referral code: `hhk4ynvx`.

## The twist

Delete **one letter** at a time. The letters left — in the same order — must still spell a real word. Shrink a 7-letter word all the way down to **one letter**.

Example: `PLANETS → PLANTS → PANTS → PAT → AT → A`

Every deletion is a choice: some paths dead-end at 3 letters, some run all the way to `A` or `I`. A wrong guess costs 1 of 3 hearts. 5 rounds, one fresh 7-letter word each, +10 per shrink, +50 for a perfect shrink to one letter. The book holds 6,552 common English words; every round's start word has a clean chain down to a single letter.

## Rules and controls

- **Goal:** shrink the word to one letter, or as far as it goes. A round ends on a perfect shrink or a dead end (no deletion leaves a word).
- **Move:** click a letter tile, or press `1`–`7` to delete that letter. `U` undoes a move. `Space` starts, advances rounds, and restarts.
- **Feedback:** every guess answers at once — green for a word (`"PLAN" is a word! +10. 2 ways to shrink.`), red for a miss (`"PLAETS" is not a word. Heart lost.`). The shrink chain so far stays on screen.

## Play it

Static files, no build step, no network:

```sh
node serve.ts
# open http://localhost:8080
```

`game/` is the game (`index.html` + `src/` modules), `screenshots/` holds 4 real renders (title, round in progress, deep shrink, game over), and `main.ts` hands the game in by writing `/output/dossier.json`.
