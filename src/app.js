import {
  createInitialState,
  DIRECTIONS,
  nextState,
  togglePause,
} from "./gameLogic.js";

const TICK_MS = 130;
const boardEl = document.querySelector("#board");
const scoreEl = document.querySelector("#score");
const statusEl = document.querySelector("#status");
const pauseBtn = document.querySelector("#pauseBtn");
const restartBtn = document.querySelector("#restartBtn");

let state = createInitialState();
let requestedDirection = state.direction;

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

function renderBoard() {
  const totalCells = state.rows * state.cols;
  const cells = new Array(totalCells);
  let idx = 0;
  for (let y = 0; y < state.rows; y += 1) {
    for (let x = 0; x < state.cols; x += 1) {
      cells[idx] = `<div class="${cellClass(x, y)}"></div>`;
      idx += 1;
    }
  }
  boardEl.innerHTML = cells.join("");
}

function renderHud() {
  scoreEl.textContent = String(state.score);
  if (state.gameOver) {
    statusEl.textContent = "Game Over";
  } else if (state.paused) {
    statusEl.textContent = "Paused";
  } else {
    statusEl.textContent = "Running";
  }
  pauseBtn.textContent = state.paused ? "Resume" : "Pause";
}

function render() {
  renderHud();
  renderBoard();
}

function restart() {
  state = createInitialState();
  requestedDirection = state.direction;
  render();
}

function tick() {
  state = nextState(state, requestedDirection);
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

  const dir = directionByKey[event.key];
  if (dir) {
    requestedDirection = dir;
  }
});

document.querySelectorAll("[data-dir]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const dir = DIRECTIONS[btn.dataset.dir];
    if (dir) {
      requestedDirection = dir;
    }
  });
});

pauseBtn.addEventListener("click", () => {
  state = togglePause(state);
  render();
});

restartBtn.addEventListener("click", restart);

render();
setInterval(tick, TICK_MS);
