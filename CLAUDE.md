# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Classic Tetris in vanilla JS + Canvas 2D. No dependencies, no `package.json`, no build step, no linter, no tests. README and user-facing text are mostly in Spanish (the side panel labels are in English).

## Running

Open `index.html` directly (`start index.html` on Windows), or serve the folder statically and visit `http://localhost:8000`:

```bash
python3 -m http.server 8000
```

Changes are verified by playing in the browser.

## Architecture

Game logic is in `game.js`, a classic (non-module) script loaded at the end of `<body>`. Visual skins live in `skins.js`, a classic script loaded in `<head>` (so the saved skin applies before first paint); it defines `COLORS`, `SKINS` and `activeSkin()`, and fires `skinchange` on `document` so `game.js` redraws. `game.js` looks up DOM elements by ID at load time and calls `init()` immediately. State lives in module-level `let` variables, all reset by `init()`; new state must be reset there too, since the restart button just calls `init()`.

- **Type index is the shared key**: piece types are 1–7 and `0` is empty. The same number indexes `PIECES` (in `game.js`), `COLORS` and each `SKINS[*].colors` (in `skins.js`); all have `null` at 0. It also fills the shape matrices, and is what `merge()` writes into `board[row][col]`. Adding a piece means updating `PIECES`, every skin palette and the hardcoded `7` in `randomPiece()`.
- **Piece lifecycle**: `lockPiece()` → `merge()` → `clearLines()` (score, level, speed) → `spawn()` (promotes `next` to `current`; calls `endGame()` if it collides). Gravity in `loop()`, `softDrop()` and `hardDrop()` all converge on `lockPiece()`.
- **Movement**: every move is checked with `collide(shape, x, y)` before mutating `current`. Rotation is a clockwise matrix rotation with horizontal-only kicks (0, ±1, ±2), not SRS.
- **Loop**: `loop()` accumulates elapsed time in `dropAccum`, drops one row past `dropInterval`, then redraws everything. Pausing cancels the animation frame; resuming resets `lastTime` so paused time doesn't count. The next-piece canvas is only redrawn on `spawn()`, and the HUD only through `updateHUD()`.
- **Overlay**: one `#overlay` element serves both pause and game over, toggled with the `hidden` class.

## Coupled values

- Changing `COLS`, `ROWS` or `BLOCK` requires matching `width`/`height` on `<canvas id="board">` in `index.html`.
- Drop speed is set in two places: the initial `1000` in `init()` and the per-level formula in `clearLines()`.
- Controls are listed in the `keydown` handler, the panel in `index.html`, and the README table.
