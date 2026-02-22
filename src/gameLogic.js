export const DIRECTIONS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

function keyOf(pos) {
  return `${pos.x},${pos.y}`;
}

function isOpposite(a, b) {
  return a.x + b.x === 0 && a.y + b.y === 0;
}

export function randomFoodPosition(rows, cols, snake, rng = Math.random) {
  const occupied = new Set(snake.map(keyOf));
  const freeCells = [];

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const pos = { x, y };
      if (!occupied.has(keyOf(pos))) {
        freeCells.push(pos);
      }
    }
  }

  if (freeCells.length === 0) {
    return null;
  }

  const idx = Math.floor(rng() * freeCells.length);
  return freeCells[idx];
}

export function createInitialState(rows = 20, cols = 20, rng = Math.random) {
  const centerX = Math.floor(cols / 2);
  const centerY = Math.floor(rows / 2);
  const snake = [
    { x: centerX, y: centerY },
    { x: centerX - 1, y: centerY },
    { x: centerX - 2, y: centerY },
  ];

  return {
    rows,
    cols,
    snake,
    direction: DIRECTIONS.right,
    food: randomFoodPosition(rows, cols, snake, rng),
    score: 0,
    gameOver: false,
    paused: false,
  };
}

export function nextState(state, requestedDirection, rng = Math.random) {
  if (state.gameOver || state.paused) {
    return state;
  }

  const canTurn =
    requestedDirection &&
    !isOpposite(requestedDirection, state.direction);
  const direction = canTurn ? requestedDirection : state.direction;

  const head = state.snake[0];
  const newHead = {
    x: head.x + direction.x,
    y: head.y + direction.y,
  };

  if (
    newHead.x < 0 ||
    newHead.y < 0 ||
    newHead.x >= state.cols ||
    newHead.y >= state.rows
  ) {
    return { ...state, direction, gameOver: true };
  }

  const willGrow = state.food && newHead.x === state.food.x && newHead.y === state.food.y;
  const bodyToCheck = willGrow ? state.snake : state.snake.slice(0, -1);
  const selfHit = bodyToCheck.some((part) => part.x === newHead.x && part.y === newHead.y);
  if (selfHit) {
    return { ...state, direction, gameOver: true };
  }

  const snake = [newHead, ...state.snake];
  if (!willGrow) {
    snake.pop();
  }

  const score = willGrow ? state.score + 1 : state.score;
  const food = willGrow
    ? randomFoodPosition(state.rows, state.cols, snake, rng)
    : state.food;

  return {
    ...state,
    snake,
    direction,
    score,
    food,
    gameOver: food === null,
  };
}

export function togglePause(state) {
  if (state.gameOver) {
    return state;
  }
  return { ...state, paused: !state.paused };
}
