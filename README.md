# Classic Snake

A minimal implementation of the classic Snake game using plain HTML, CSS, and JavaScript.

## Features

- Grid-based movement with fixed tick timing
- Snake growth when food is eaten
- Food spawning on unoccupied cells
- Score tracking
- Game-over on wall or self collision
- Restart support
- Pause/Resume support
- Keyboard controls + on-screen controls for touch/mobile
- Retro Web Audio SFX (eat beep + game-over 8-bit jingle)
- Persistent Top 10 leaderboard in localStorage (`snake_leaderboard_v1`)

## Project Structure

```text
.
├── index.html
├── styles.css
└── src
    ├── app.js
    └── gameLogic.js
```

## Run Locally

1. Start a static file server from the repo root.
2. Open `index.html` in your browser (or open the served URL).

Example options:

```bash
python3 -m http.server 8080
```

Then visit:

```text
http://localhost:8080
```

## Controls

- Move: Arrow keys or `W A S D`
- Pause/Resume: `P` or Pause button
- Restart: `R` or Restart button

## Manual Verification Checklist

- Controls
  - Arrow keys and `W A S D` change direction.
  - Opposite direction reversals are ignored (no instant self-flip).
- Pause/Restart
  - `P` and Pause button freeze/unfreeze movement.
  - `R` and Restart button reset score and snake state.
- Boundaries/Collisions
  - Hitting any wall ends the game.
  - Running into the snake body ends the game.
- Growth/Food/Score
  - Eating food increases snake length by 1.
  - Score increments by 1 per food.
  - New food never appears on the snake body.
- Sound Effects
  - Eating food plays a short upward beep.
  - Game over plays a short descending 8-bit jingle (659Hz, 523Hz, 440Hz, 349Hz).
- Leaderboard Qualification
  - When leaderboard has fewer than 10 entries, game over opens initials prompt.
  - With 10 entries, a lower score does not open initials prompt.
  - With 10 entries, a higher score opens initials prompt.
- Input Validation
  - Initials are forced uppercase.
  - Non A-Z characters are removed.
  - Submit stays disabled until exactly 3 letters.
- Persistence
  - Saved high scores remain after browser refresh.
- Top 10 Trimming
  - After many submissions, only 10 entries remain.
- Tie Ordering
  - Equal scores are ordered by earlier timestamp first.

## Notes

- Core state transitions are implemented in `src/gameLogic.js` for deterministic, testable logic.
- No external dependencies were added.
