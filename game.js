const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const levelEl = document.getElementById('level');
const startButton = document.getElementById('startButton');
const restartButton = document.getElementById('restartButton');
const pauseButton = document.getElementById('pauseButton');

const state = {
  running: false,
  paused: false,
  score: 0,
  lives: 3,
  level: 1,
  bricks: [],
  keys: new Set(),
  pointerX: null,
  message: '点击开始游戏',
};

const paddle = {
  width: 132,
  height: 15,
  x: canvas.width / 2 - 66,
  y: canvas.height - 48,
  speed: 8,
};

const ball = {
  x: canvas.width / 2,
  y: canvas.height - 74,
  radius: 9,
  dx: 4,
  dy: -5,
  speedBoost: 1,
};

const brick = {
  rows: 5,
  cols: 10,
  width: 74,
  height: 24,
  gap: 10,
  offsetTop: 78,
  offsetLeft: 55,
};

const colors = ['#f4d35e', '#ee964b', '#f95738', '#3fb8af', '#7bd389'];

function buildBricks() {
  state.bricks = [];
  const rows = brick.rows + Math.min(state.level - 1, 3);
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < brick.cols; col += 1) {
      state.bricks.push({
        x: brick.offsetLeft + col * (brick.width + brick.gap),
        y: brick.offsetTop + row * (brick.height + brick.gap),
        width: brick.width,
        height: brick.height,
        alive: true,
        color: colors[row % colors.length],
      });
    }
  }
}

function resetBall() {
  paddle.x = canvas.width / 2 - paddle.width / 2;
  ball.x = canvas.width / 2;
  ball.y = canvas.height - 74;
  ball.dx = (Math.random() > 0.5 ? 1 : -1) * (4 + state.level * 0.35);
  ball.dy = -(5 + state.level * 0.25);
  ball.speedBoost = 1;
}

function resetGame() {
  state.running = false;
  state.paused = false;
  state.score = 0;
  state.lives = 3;
  state.level = 1;
  state.message = '点击开始游戏';
  buildBricks();
  resetBall();
  updateHud();
  draw();
}

function updateHud() {
  scoreEl.textContent = state.score;
  livesEl.textContent = state.lives;
  levelEl.textContent = state.level;
  pauseButton.textContent = state.paused ? '继续' : '暂停';
}

function startGame() {
  if (state.running && !state.paused) return;
  state.running = true;
  state.paused = false;
  state.message = '';
  updateHud();
  requestAnimationFrame(loop);
}

function togglePause() {
  if (!state.running) return;
  state.paused = !state.paused;
  state.message = state.paused ? '已暂停' : '';
  updateHud();
  if (!state.paused) requestAnimationFrame(loop);
  else draw();
}

function nextLevel() {
  state.level += 1;
  state.message = `第 ${state.level} 关`;
  buildBricks();
  resetBall();
  updateHud();
  setTimeout(() => {
    state.message = '';
    if (state.running && !state.paused) requestAnimationFrame(loop);
  }, 850);
}

function movePaddle() {
  if (state.keys.has('ArrowLeft') || state.keys.has('KeyA')) paddle.x -= paddle.speed;
  if (state.keys.has('ArrowRight') || state.keys.has('KeyD')) paddle.x += paddle.speed;
  if (state.pointerX !== null) paddle.x = state.pointerX - paddle.width / 2;
  paddle.x = Math.max(0, Math.min(canvas.width - paddle.width, paddle.x));
}

function updateBall() {
  ball.x += ball.dx * ball.speedBoost;
  ball.y += ball.dy * ball.speedBoost;

  if (ball.x - ball.radius <= 0 || ball.x + ball.radius >= canvas.width) ball.dx *= -1;
  if (ball.y - ball.radius <= 0) ball.dy *= -1;

  const hitsPaddle =
    ball.y + ball.radius >= paddle.y &&
    ball.y - ball.radius <= paddle.y + paddle.height &&
    ball.x >= paddle.x &&
    ball.x <= paddle.x + paddle.width &&
    ball.dy > 0;

  if (hitsPaddle) {
    const hitPosition = (ball.x - (paddle.x + paddle.width / 2)) / (paddle.width / 2);
    ball.dx = hitPosition * (5.8 + state.level * 0.2);
    ball.dy = -Math.abs(ball.dy);
    ball.speedBoost = Math.min(1.16, ball.speedBoost + 0.01);
  }

  for (const item of state.bricks) {
    if (!item.alive) continue;
    const hit =
      ball.x + ball.radius > item.x &&
      ball.x - ball.radius < item.x + item.width &&
      ball.y + ball.radius > item.y &&
      ball.y - ball.radius < item.y + item.height;

    if (hit) {
      item.alive = false;
      ball.dy *= -1;
      state.score += 10 * state.level;
      updateHud();
      break;
    }
  }

  if (ball.y - ball.radius > canvas.height) {
    state.lives -= 1;
    updateHud();
    if (state.lives <= 0) {
      state.running = false;
      state.message = '游戏结束';
    } else {
      state.message = '再来一球';
      resetBall();
      setTimeout(() => {
        state.message = '';
        if (state.running && !state.paused) requestAnimationFrame(loop);
      }, 700);
      return false;
    }
  }

  if (state.bricks.every((item) => !item.alive)) {
    nextLevel();
    return false;
  }

  return true;
}

function drawBackground() {
  ctx.fillStyle = '#172635';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 45) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
}

function drawBricks() {
  for (const item of state.bricks) {
    if (!item.alive) continue;
    ctx.fillStyle = item.color;
    ctx.fillRect(item.x, item.y, item.width, item.height);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(item.x, item.y, item.width, 5);
  }
}

function drawPaddle() {
  ctx.fillStyle = '#f6f7eb';
  ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
  ctx.fillStyle = '#58a4b0';
  ctx.fillRect(paddle.x + 10, paddle.y + 4, paddle.width - 20, 4);
}

function drawBall() {
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.closePath();
}

function drawMessage() {
  if (!state.message) return;
  ctx.fillStyle = 'rgba(8, 16, 23, 0.72)';
  ctx.fillRect(0, canvas.height / 2 - 52, canvas.width, 104);
  ctx.fillStyle = '#f6f7eb';
  ctx.font = '700 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.message, canvas.width / 2, canvas.height / 2);
}

function draw() {
  drawBackground();
  drawBricks();
  drawPaddle();
  drawBall();
  drawMessage();
}

function loop() {
  if (!state.running || state.paused) return;
  movePaddle();
  const shouldContinue = updateBall();
  draw();
  if (shouldContinue && state.running) requestAnimationFrame(loop);
}

window.addEventListener('keydown', (event) => {
  state.keys.add(event.code);
  if (event.code === 'Space') {
    event.preventDefault();
    if (state.running) togglePause();
    else startGame();
  }
});

window.addEventListener('keyup', (event) => {
  state.keys.delete(event.code);
});

canvas.addEventListener('pointermove', (event) => {
  const rect = canvas.getBoundingClientRect();
  const scale = canvas.width / rect.width;
  state.pointerX = (event.clientX - rect.left) * scale;
});

canvas.addEventListener('pointerleave', () => {
  state.pointerX = null;
});

startButton.addEventListener('click', startGame);
restartButton.addEventListener('click', resetGame);
pauseButton.addEventListener('click', togglePause);

resetGame();
