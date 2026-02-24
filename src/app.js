import {
  createInitialState,
  DIRECTIONS,
  nextState,
  togglePause,
} from "./gameLogic.js";
import {
  createTwoPlayerState,
  nextTwoPlayerState,
} from "./gameLogic2p.js";

const TICK_MS = 130;
const LEADERBOARD_KEY = "snake_leaderboard_v1";
const LEADERBOARD_MAX = 10;
const boardEl = document.querySelector("#board");
const scoreEl = document.querySelector("#score");
const score1El = document.querySelector("#score1");
const score2El = document.querySelector("#score2");
const statusEl = document.querySelector("#status");
const pauseBtn = document.querySelector("#pauseBtn");
const restartBtn = document.querySelector("#restartBtn");
const leaderboardListEl = document.querySelector("#leaderboardList");
const initialsPromptEl = document.querySelector("#initialsPrompt");
const initialsInputEl = document.querySelector("#initialsInput");
const submitInitialsBtn = document.querySelector("#submitInitialsBtn");
const score1pEl = document.querySelector(".score-1p");
const score2pP1El = document.querySelector(".score-2p-p1");
const score2pP2El = document.querySelector(".score-2p-p2");
const winnerBannerEl = document.querySelector("#winnerBanner");
const leaderboardSectionEl = document.querySelector(".leaderboard");
const helpTextEl = document.querySelector("#helpText");
const modeRadios = document.querySelectorAll("input[name='mode']");

let mode = "1p";
let state = createInitialState();
let requestedDirection = state.direction;
let requestedDirection1 = null;
let requestedDirection2 = null;
let audioCtx;
let pendingScore = null;

function getAudioContext() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  return audioCtx;
}

function playTone({
  frequencyStart,
  frequencyEnd = frequencyStart,
  duration = 0.1,
  type = "square",
  volume = 0.03,
}) {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") {
    ctx.resume();
  }

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequencyStart, now);
  if (frequencyEnd !== frequencyStart) {
    osc.frequency.exponentialRampToValueAtTime(frequencyEnd, now + duration);
  }
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration);
}

function playGameOverTune() {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") {
    ctx.resume();
  }

  // Classic descending 8-bit notes: 659Hz -> 523Hz -> 440Hz -> 349Hz.
  const notes = [659, 523, 440, 349];
  const noteDuration = 0.18;
  const noteStep = 0.22;
  const baseTime = ctx.currentTime;

  notes.forEach((frequency, index) => {
    const start = baseTime + index * noteStep;
    const stop = start + noteDuration;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.03, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, stop);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(stop);
  });
}

function sanitizeInitials(value) {
  return value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3);
}

function sortLeaderboard(entries) {
  return entries
    .slice()
    .sort((a, b) => b.score - a.score || a.ts - b.ts);
}

function loadLeaderboard() {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const cleaned = parsed
      .filter((entry) => entry && typeof entry === "object")
      .map((entry) => ({
        initials: sanitizeInitials(String(entry.initials || "")),
        score: Number(entry.score),
        ts: Number(entry.ts),
      }))
      .filter((entry) =>
        entry.initials.length === 3 &&
        Number.isFinite(entry.score) &&
        Number.isFinite(entry.ts)
      );

    return sortLeaderboard(cleaned).slice(0, LEADERBOARD_MAX);
  } catch {
    return [];
  }
}

function saveLeaderboard(entries) {
  try {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage write failures.
  }
}

function qualifies(score, entries) {
  if (entries.length < LEADERBOARD_MAX) return true;
  const last = entries[entries.length - 1];
  if (score > last.score) return true;
  if (score < last.score) return false;
  return Date.now() < last.ts;
}

function renderLeaderboard(entries) {
  if (!entries.length) {
    leaderboardListEl.innerHTML = "<li>---</li>";
    return;
  }

  leaderboardListEl.innerHTML = entries
    .map(
      (entry) =>
        `<li>${entry.initials} - ${entry.score}</li>`
    )
    .join("");
}

function hideInitialsPrompt() {
  pendingScore = null;
  initialsPromptEl.classList.add("hidden");
  initialsInputEl.value = "";
  submitInitialsBtn.disabled = true;
}

function submitInitials(leaderboardEntries) {
  if (pendingScore === null) return leaderboardEntries;
  const initials = sanitizeInitials(initialsInputEl.value);
  if (initials.length !== 3) return leaderboardEntries;

  const next = sortLeaderboard([
    ...leaderboardEntries,
    { initials, score: pendingScore, ts: Date.now() },
  ]).slice(0, LEADERBOARD_MAX);

  saveLeaderboard(next);
  renderLeaderboard(next);
  hideInitialsPrompt();
  return next;
}

function showInitialsPrompt(score, leaderboardEntries) {
  if (!qualifies(score, leaderboardEntries)) return;
  pendingScore = score;
  initialsPromptEl.classList.remove("hidden");
  initialsInputEl.value = "";
  submitInitialsBtn.disabled = true;
  initialsInputEl.focus();
}

let leaderboard = loadLeaderboard();

function applyModeUI() {
  if (mode === "1p") {
    score1pEl.classList.remove("hidden");
    score2pP1El.classList.add("hidden");
    score2pP2El.classList.add("hidden");
    winnerBannerEl.classList.add("hidden");
    leaderboardSectionEl.classList.remove("hidden");
    helpTextEl.textContent = "Keyboard: Arrow keys or WASD. Pause: P. Restart: R.";
  } else {
    score1pEl.classList.add("hidden");
    score2pP1El.classList.remove("hidden");
    score2pP2El.classList.remove("hidden");
    winnerBannerEl.classList.add("hidden");
    leaderboardSectionEl.classList.add("hidden");
    helpTextEl.textContent = "P1: WASD  |  P2: Arrow keys  |  Pause: P  |  Restart: R";
  }
}

const directionByKey = {
  ArrowUp: DIRECTIONS.up,
  ArrowDown: DIRECTIONS.down,
  ArrowLeft: DIRECTIONS.left,
  ArrowRight: DIRECTIONS.right,
  w: DIRECTIONS.up,
  a: DIRECTIONS.left,
  s: DIRECTIONS.down,
  d: DIRECTIONS.right,
  W: DIRECTIONS.up,
  A: DIRECTIONS.left,
  S: DIRECTIONS.down,
  D: DIRECTIONS.right,
};

function cellClass(x, y) {
  const isSnake = state.snake.some((part) => part.x === x && part.y === y);
  const isFood = state.food && state.food.x === x && state.food.y === y;
  if (isSnake) return "cell snake";
  if (isFood) return "cell food";
  return "cell";
}

function cellClass2p(x, y, s) {
  const isSnake1 = s.snake1.some((part) => part.x === x && part.y === y);
  const isSnake2 = s.snake2.some((part) => part.x === x && part.y === y);
  const isFood = s.food && s.food.x === x && s.food.y === y;
  if (isSnake1) return "cell snake";
  if (isSnake2) return "cell snake2";
  if (isFood) return "cell food";
  return "cell";
}

function renderBoard() {
  const rows = state.rows;
  const cols = state.cols;
  const totalCells = rows * cols;
  const cells = new Array(totalCells);
  let idx = 0;
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const cls = mode === "2p" ? cellClass2p(x, y, state) : cellClass(x, y);
      cells[idx] = `<div class="${cls}"></div>`;
      idx += 1;
    }
  }
  boardEl.innerHTML = cells.join("");
}

function renderHud() {
  if (mode === "1p") {
    scoreEl.textContent = String(state.score);
    if (state.gameOver) {
      statusEl.textContent = "Game Over";
    } else if (state.paused) {
      statusEl.textContent = "Paused";
    } else {
      statusEl.textContent = "Running";
    }
  } else {
    score1El.textContent = String(state.score1);
    score2El.textContent = String(state.score2);
    if (state.gameOver) {
      statusEl.textContent = "Game Over";
      if (state.winner === "draw") {
        winnerBannerEl.textContent = "Draw!";
      } else if (state.winner === 1) {
        winnerBannerEl.textContent = "Player 1 Wins!";
      } else {
        winnerBannerEl.textContent = "Player 2 Wins!";
      }
      winnerBannerEl.classList.remove("hidden");
    } else if (state.paused) {
      statusEl.textContent = "Paused";
    } else {
      statusEl.textContent = "Running";
      winnerBannerEl.classList.add("hidden");
    }
  }
  pauseBtn.textContent = state.paused ? "Resume" : "Pause";
}

function render() {
  renderHud();
  renderBoard();
}

function restart() {
  hideInitialsPrompt();
  if (mode === "1p") {
    state = createInitialState();
    requestedDirection = state.direction;
  } else {
    state = createTwoPlayerState();
    requestedDirection1 = null;
    requestedDirection2 = null;
    winnerBannerEl.classList.add("hidden");
  }
  render();
}

function tick() {
  const prevState = state;
  if (mode === "1p") {
    state = nextState(state, requestedDirection);
    if (state.score > prevState.score) {
      playTone({ frequencyStart: 540, frequencyEnd: 820, duration: 0.08, type: "square" });
    }
    if (!prevState.gameOver && state.gameOver) {
      playGameOverTune();
      showInitialsPrompt(state.score, leaderboard);
    }
  } else {
    state = nextTwoPlayerState(state, requestedDirection1, requestedDirection2);
    if (state.score1 > prevState.score1 || state.score2 > prevState.score2) {
      playTone({ frequencyStart: 540, frequencyEnd: 820, duration: 0.08, type: "square" });
    }
    if (!prevState.gameOver && state.gameOver) {
      playGameOverTune();
    }
  }
  render();
}

document.addEventListener("keydown", (event) => {
  if (event.key === "p" || event.key === "P") {
    state = togglePause(state);
    render();
    return;
  }
  if (event.key === "r" || event.key === "R") {
    restart();
    return;
  }

  if (mode === "1p") {
    const dir = directionByKey[event.key];
    if (dir) {
      requestedDirection = dir;
    }
  } else {
    // P1: WASD
    const wasdMap = {
      w: DIRECTIONS.up,
      a: DIRECTIONS.left,
      s: DIRECTIONS.down,
      d: DIRECTIONS.right,
      W: DIRECTIONS.up,
      A: DIRECTIONS.left,
      S: DIRECTIONS.down,
      D: DIRECTIONS.right,
    };
    // P2: Arrow keys
    const arrowMap = {
      ArrowUp: DIRECTIONS.up,
      ArrowDown: DIRECTIONS.down,
      ArrowLeft: DIRECTIONS.left,
      ArrowRight: DIRECTIONS.right,
    };
    if (wasdMap[event.key]) {
      requestedDirection1 = wasdMap[event.key];
    } else if (arrowMap[event.key]) {
      requestedDirection2 = arrowMap[event.key];
    }
  }
});

document.querySelectorAll("[data-dir]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const dir = DIRECTIONS[btn.dataset.dir];
    if (!dir) return;
    if (mode === "1p") {
      requestedDirection = dir;
    } else {
      requestedDirection1 = dir;
    }
  });
});

pauseBtn.addEventListener("click", () => {
  state = togglePause(state);
  render();
});

restartBtn.addEventListener("click", restart);
submitInitialsBtn.addEventListener("click", () => {
  leaderboard = submitInitials(leaderboard);
});
initialsInputEl.addEventListener("input", () => {
  const clean = sanitizeInitials(initialsInputEl.value);
  initialsInputEl.value = clean;
  submitInitialsBtn.disabled = clean.length !== 3;
});
initialsInputEl.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    leaderboard = submitInitials(leaderboard);
  }
});

modeRadios.forEach((r) => {
  r.addEventListener("change", () => {
    mode = r.value;
    applyModeUI();
    restart();
  });
});

renderLeaderboard(leaderboard);
hideInitialsPrompt();
applyModeUI();
render();
setInterval(tick, TICK_MS);
