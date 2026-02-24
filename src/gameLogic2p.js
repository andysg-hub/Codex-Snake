import { DIRECTIONS, randomFoodPosition, togglePause } from "./gameLogic.js";

export { DIRECTIONS, togglePause };

function keyOf(pos) {
  return `${pos.x},${pos.y}`;
}

function isOpposite(a, b) {
  return a.x + b.x === 0 && a.y + b.y === 0;
}

export function createTwoPlayerState(rows = 20, cols = 20, rng = Math.random) {
  const centerY = Math.floor(rows / 2);
  const snake1 = [
    { x: 4, y: centerY },
    { x: 3, y: centerY },
    { x: 2, y: centerY },
  ];
  const snake2 = [
    { x: 15, y: centerY },
    { x: 16, y: centerY },
    { x: 17, y: centerY },
  ];

  return {
    rows,
    cols,
    snake1,
    direction1: DIRECTIONS.right,
    score1: 0,
    alive1: true,
    snake2,
    direction2: DIRECTIONS.left,
    score2: 0,
    alive2: true,
    food: randomFoodPosition(rows, cols, [...snake1, ...snake2], rng),
    gameOver: false,
    paused: false,
    winner: null,
  };
}

export function nextTwoPlayerState(state, dir1, dir2, rng = Math.random) {
  if (state.gameOver || state.paused) {
    return state;
  }

  // Resolve directions — block 180° reversals
  const canTurn1 = dir1 && !isOpposite(dir1, state.direction1);
  const direction1 = canTurn1 ? dir1 : state.direction1;

  const canTurn2 = dir2 && !isOpposite(dir2, state.direction2);
  const direction2 = canTurn2 ? dir2 : state.direction2;

  // Compute new heads
  const head1 = state.snake1[0];
  const head2 = state.snake2[0];
  const newHead1 = { x: head1.x + direction1.x, y: head1.y + direction1.y };
  const newHead2 = { x: head2.x + direction2.x, y: head2.y + direction2.y };

  // Wall collision
  const wall1 =
    newHead1.x < 0 || newHead1.y < 0 ||
    newHead1.x >= state.cols || newHead1.y >= state.rows;
  const wall2 =
    newHead2.x < 0 || newHead2.y < 0 ||
    newHead2.x >= state.cols || newHead2.y >= state.rows;

  // Food flags
  const eats1 = state.food && newHead1.x === state.food.x && newHead1.y === state.food.y;
  const eats2 = state.food && newHead2.x === state.food.x && newHead2.y === state.food.y;

  // Self-collision (exclude tail unless growing)
  const body1ToCheck = eats1 ? state.snake1 : state.snake1.slice(0, -1);
  const self1 = body1ToCheck.some((p) => p.x === newHead1.x && p.y === newHead1.y);

  const body2ToCheck = eats2 ? state.snake2 : state.snake2.slice(0, -1);
  const self2 = body2ToCheck.some((p) => p.x === newHead2.x && p.y === newHead2.y);

  // Cross-body collision: head vs opponent body (exclude opponent tail unless opponent grew)
  const opp2ToCheck = eats2 ? state.snake2 : state.snake2.slice(0, -1);
  const hitOpp1 = opp2ToCheck.some((p) => p.x === newHead1.x && p.y === newHead1.y);

  const opp1ToCheck = eats1 ? state.snake1 : state.snake1.slice(0, -1);
  const hitOpp2 = opp1ToCheck.some((p) => p.x === newHead2.x && p.y === newHead2.y);

  // Head-to-head
  const headToHead = newHead1.x === newHead2.x && newHead1.y === newHead2.y;

  // Death flags
  const dies1 = wall1 || self1 || hitOpp1 || headToHead;
  const dies2 = wall2 || self2 || hitOpp2 || headToHead;

  if (dies1 || dies2) {
    const winner = dies1 && dies2 ? "draw" : dies1 ? 2 : 1;
    return {
      ...state,
      direction1,
      direction2,
      gameOver: true,
      alive1: !dies1,
      alive2: !dies2,
      winner,
    };
  }

  // Advance snakes
  const snake1Next = [newHead1, ...state.snake1];
  if (!eats1) snake1Next.pop();

  const snake2Next = [newHead2, ...state.snake2];
  if (!eats2) snake2Next.pop();

  const score1 = eats1 ? state.score1 + 1 : state.score1;
  const score2 = eats2 ? state.score2 + 1 : state.score2;

  // Spawn new food if eaten
  let food = state.food;
  if (eats1 || eats2) {
    food = randomFoodPosition(state.rows, state.cols, [...snake1Next, ...snake2Next], rng);
    if (food === null) {
      return {
        ...state,
        direction1,
        direction2,
        snake1: snake1Next,
        snake2: snake2Next,
        score1,
        score2,
        food: null,
        gameOver: true,
        winner: "draw",
      };
    }
  }

  return {
    ...state,
    snake1: snake1Next,
    direction1,
    score1,
    snake2: snake2Next,
    direction2,
    score2,
    food,
    gameOver: false,
    winner: null,
  };
}
