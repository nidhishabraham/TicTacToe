# 3D Tic‑Tac‑Toe

A modern, single‑page Tic‑Tac‑Toe with 3D‑styled X/O icons, smooth micro‑interactions, theme toggle, undo, and a persistent scoreboard.

## Features
- 3D X/O marks built with pure CSS
- Clean, modern UI with light/dark themes
- Undo last move, New Game, Reset Score
- Win highlights and draw detection
- Scoreboard persisted in `localStorage`

## Getting started

Open `index.html` directly in a modern browser, or serve locally to avoid any CSP/file protocol quirks.

### Option 1: Open file directly
- Double‑click `index.html`

### Option 2: Local static server
Using Python:
```bash
python3 -m http.server 5173
```
Then visit `http://localhost:5173`.

Using Node (if you have `npx`):
```bash
npx serve -l 5173
```

## Project structure
```
index.html   # Markup and controls
styles.css   # Modern UI and 3D icons
game.js      # Game logic, state, and interactions
```

## Notes
- Scores are stored under the `ttt-scores` key in `localStorage`.
- Theme preference is saved under the `theme` key.
- Works best in the latest Chrome, Edge, Firefox, and Safari.
