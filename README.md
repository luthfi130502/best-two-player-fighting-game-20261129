[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/luthfi130502/best-two-player-fighting-game-20261129/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/luthfi130502/best-two-player-fighting-game-20261129/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

# Emberfall Duel

An original two-player fighting game for the make.fun bounty
[best-two-player-fighting-game-20261129-1200](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).
Two duelists — **KARA**, Blade of the Ember Court, and **RHEN**, Fang of the
Tide Court — meet on a stone platform over an ember chasm. Empty the other
duelist's health bar before the 99-second bell, or hold the higher bar when
it rings.

Everything is drawn in code on a canvas: no image files, no network, no
build step. Open `game/index.html` in a desktop browser and play.

## How to play

| | KARA (left) | RHEN (right) |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Guard | S | ↓ |
| Light strike | F | K |
| Heavy strike | G | L |

- **Ranges are real and visible**: light strikes reach 54px for 6 damage,
  heavy strikes reach 68px for 13 — and draw their arc while they swing.
- **Guarding** turns a hit into chip damage (1–2) and shrugs off knockback,
  but a guarded duelist cannot move.
- Heavy strikes shake the screen and knock the victim back; they also
  leave the attacker open through a long recovery.
- Press **C** on the title screen to duel a CPU phantom instead of a
  second player. **Enter** starts a two-player match or a rematch,
  **R** restarts the round.

## Layout

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via the vendored kit library.
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.
- `game/` — the playable game (static files): `index.html`, `style.css`,
  and ES modules under `game/src/` (`config.js` tuning, `input.js`
  two-player keyboard, `render.js` all drawing, `main.js` combat and the
  round state machine).
- `screenshots/` — real renders of the game itself: title, a heavy strike
  landing inside its range arc, and the knockout.

MIT licensed.
