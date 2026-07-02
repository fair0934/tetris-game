const canvas = document.querySelector("#board");
const context = canvas.getContext("2d");
const scoreElement = document.querySelector("#score");
const statusElement = document.querySelector("#status");
const startButton = document.querySelector("#startButton");
const pauseButton = document.querySelector("#pauseButton");

const columns = 10;
const rows = 20;
const cellSize = canvas.width / columns;

const colors = {
  I: "#4cc9f0",
  O: "#ffd166",
  T: "#c77dff",
  S: "#06d6a0",
  Z: "#ef476f",
  J: "#4895ef",
  L: "#f8961e",
};

const pieces = [
  { type: "I", shape: [[1, 1, 1, 1]] },
  { type: "O", shape: [[1, 1], [1, 1]] },
  { type: "T", shape: [[0, 1, 0], [1, 1, 1]] },
  { type: "S", shape: [[0, 1, 1], [1, 1, 0]] },
  { type: "Z", shape: [[1, 1, 0], [0, 1, 1]] },
  { type: "J", shape: [[1, 0, 0], [1, 1, 1]] },
  { type: "L", shape: [[0, 0, 1], [1, 1, 1]] },
];

let board = createBoard();
let currentPiece = null;
let score = 0;
let gameTimer = null;
let isPaused = false;
let isGameOver = false;

function createBoard() {
  return Array.from({ length: rows }, () => Array(columns).fill(null));
}

function createPiece() {
  const template = pieces[Math.floor(Math.random() * pieces.length)];
  return {
    type: template.type,
    shape: template.shape.map((line) => [...line]),
    row: 0,
    col: Math.floor(columns / 2) - Math.ceil(template.shape[0].length / 2),
  };
}

function shadeColor(color, amount) {
  const value = Number.parseInt(color.slice(1), 16);
  const red = Math.min(255, Math.max(0, (value >> 16) + amount));
  const green = Math.min(255, Math.max(0, ((value >> 8) & 255) + amount));
  const blue = Math.min(255, Math.max(0, (value & 255) + amount));

  return `rgb(${red}, ${green}, ${blue})`;
}

function drawCell(col, row, color) {
  const x = col * cellSize;
  const y = row * cellSize;
  const gap = 2;
  const size = cellSize - gap * 2;
  const bevel = 6;

  context.save();
  context.shadowColor = "rgba(0, 0, 0, 0.45)";
  context.shadowBlur = 7;
  context.shadowOffsetX = 3;
  context.shadowOffsetY = 4;

  const bodyGradient = context.createLinearGradient(x, y, x + cellSize, y + cellSize);
  bodyGradient.addColorStop(0, shadeColor(color, 46));
  bodyGradient.addColorStop(0.48, color);
  bodyGradient.addColorStop(1, shadeColor(color, -54));
  context.fillStyle = bodyGradient;
  context.fillRect(x + gap, y + gap, size, size);
  context.restore();

  context.fillStyle = "rgba(255, 255, 255, 0.34)";
  context.beginPath();
  context.moveTo(x + gap, y + gap);
  context.lineTo(x + gap + size, y + gap);
  context.lineTo(x + gap + size - bevel, y + gap + bevel);
  context.lineTo(x + gap + bevel, y + gap + bevel);
  context.lineTo(x + gap + bevel, y + gap + size - bevel);
  context.lineTo(x + gap, y + gap + size);
  context.closePath();
  context.fill();

  context.fillStyle = "rgba(0, 0, 0, 0.32)";
  context.beginPath();
  context.moveTo(x + gap + size, y + gap);
  context.lineTo(x + gap + size, y + gap + size);
  context.lineTo(x + gap, y + gap + size);
  context.lineTo(x + gap + bevel, y + gap + size - bevel);
  context.lineTo(x + gap + size - bevel, y + gap + size - bevel);
  context.lineTo(x + gap + size - bevel, y + gap + bevel);
  context.closePath();
  context.fill();

  const innerGradient = context.createRadialGradient(
    x + cellSize * 0.38,
    y + cellSize * 0.32,
    2,
    x + cellSize * 0.5,
    y + cellSize * 0.5,
    cellSize * 0.62,
  );
  innerGradient.addColorStop(0, "rgba(255, 255, 255, 0.2)");
  innerGradient.addColorStop(1, "rgba(255, 255, 255, 0)");
  context.fillStyle = innerGradient;
  context.fillRect(x + gap + bevel, y + gap + bevel, size - bevel * 2, size - bevel * 2);

  context.strokeStyle = "rgba(255, 255, 255, 0.2)";
  context.lineWidth = 1;
  context.strokeRect(x + gap + 0.5, y + gap + 0.5, size - 1, size - 1);
}

function drawBoard() {
  context.clearRect(0, 0, canvas.width, canvas.height);
  const boardGradient = context.createLinearGradient(0, 0, canvas.width, canvas.height);
  boardGradient.addColorStop(0, "#202737");
  boardGradient.addColorStop(1, "#11151f");
  context.fillStyle = boardGradient;
  context.fillRect(0, 0, canvas.width, canvas.height);

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      context.strokeStyle = "rgba(255, 255, 255, 0.05)";
      context.strokeRect(col * cellSize, row * cellSize, cellSize, cellSize);
      if (board[row][col]) drawCell(col, row, colors[board[row][col]]);
    }
  }

  if (currentPiece) drawPiece(currentPiece);
}

function drawPiece(piece) {
  piece.shape.forEach((line, rowOffset) => {
    line.forEach((value, colOffset) => {
      if (value) drawCell(piece.col + colOffset, piece.row + rowOffset, colors[piece.type]);
    });
  });
}

function hasCollision(piece, rowMove = 0, colMove = 0, nextShape = piece.shape) {
  for (let row = 0; row < nextShape.length; row++) {
    for (let col = 0; col < nextShape[row].length; col++) {
      if (!nextShape[row][col]) continue;
      const nextRow = piece.row + row + rowMove;
      const nextCol = piece.col + col + colMove;
      if (nextCol < 0 || nextCol >= columns || nextRow >= rows) return true;
      if (nextRow >= 0 && board[nextRow][nextCol]) return true;
    }
  }
  return false;
}

function movePiece(rowMove, colMove) {
  if (!currentPiece || isPaused || isGameOver) return false;
  if (!hasCollision(currentPiece, rowMove, colMove)) {
    currentPiece.row += rowMove;
    currentPiece.col += colMove;
    drawBoard();
    return true;
  }
  return false;
}

function moveDown() {
  if (!movePiece(1, 0)) {
    lockPiece();
    clearFullRows();
    spawnNextPiece();
    drawBoard();
  }
}

function lockPiece() {
  currentPiece.shape.forEach((line, rowOffset) => {
    line.forEach((value, colOffset) => {
      if (!value) return;
      const row = currentPiece.row + rowOffset;
      const col = currentPiece.col + colOffset;
      if (row >= 0) board[row][col] = currentPiece.type;
    });
  });
}

function clearFullRows() {
  let clearedRows = 0;
  board = board.filter((row) => {
    const isFull = row.every(Boolean);
    if (isFull) clearedRows += 1;
    return !isFull;
  });
  while (board.length < rows) board.unshift(Array(columns).fill(null));
  if (clearedRows > 0) {
    score += clearedRows * 100;
    scoreElement.textContent = score;
  }
}

function rotatePiece() {
  if (!currentPiece || isPaused || isGameOver) return;
  const rotated = currentPiece.shape[0].map((_, col) => currentPiece.shape.map((row) => row[col]).reverse());
  if (!hasCollision(currentPiece, 0, 0, rotated)) {
    currentPiece.shape = rotated;
    drawBoard();
  }
}

function dropPiece() {
  if (!currentPiece || isPaused || isGameOver) return;
  while (movePiece(1, 0)) score += 1;
  scoreElement.textContent = score;
  moveDown();
}

function spawnNextPiece() {
  currentPiece = createPiece();
  if (hasCollision(currentPiece)) endGame();
}

function startGame() {
  board = createBoard();
  score = 0;
  isPaused = false;
  isGameOver = false;
  pauseButton.textContent = "暫停";
  scoreElement.textContent = score;
  statusElement.textContent = "遊戲進行中";
  spawnNextPiece();
  drawBoard();
  clearInterval(gameTimer);
  gameTimer = setInterval(() => {
    if (!isPaused && !isGameOver) moveDown();
  }, 600);
}

function togglePause() {
  if (!currentPiece || isGameOver) return;
  isPaused = !isPaused;
  statusElement.textContent = isPaused ? "已暫停" : "遊戲進行中";
  pauseButton.textContent = isPaused ? "繼續" : "暫停";
}

function endGame() {
  isGameOver = true;
  clearInterval(gameTimer);
  statusElement.textContent = "遊戲結束，按「開始」重玩";
}

document.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") movePiece(0, -1);
  if (event.key === "ArrowRight") movePiece(0, 1);
  if (event.key === "ArrowDown") moveDown();
  if (event.key === "ArrowUp") rotatePiece();
  if (event.code === "Space") {
    event.preventDefault();
    dropPiece();
  }
});

startButton.addEventListener("click", startGame);
pauseButton.addEventListener("click", togglePause);

drawBoard();
