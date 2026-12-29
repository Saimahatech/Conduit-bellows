/**
 * Main entry point for the Canvas game environment.
 */

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const state = {
  width: 0,
  height: 0,
  lastTime: 0,
  elapsed: 0,
  keys: new Set(),
  pointer: { x: 0, y: 0, down: false },
};

/**
 * Resize the canvas to match its CSS display size, accounting for devicePixelRatio.
 */
function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();

  state.width = rect.width;
  state.height = rect.height;

  canvas.width = Math.floor(rect.width * dpr);
  canvas.height = Math.floor(rect.height * dpr);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

/**
 * Update game logic.
 * @param {number} dt - Delta time in seconds since the last frame.
 */
function update(dt) {
  state.elapsed += dt;
}

/**
 * Render the current frame.
 */
function render() {
  const { width, height } = state;

  ctx.clearRect(0, 0, width, height);

  // Subtle background grid
  const gridSize = 40;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= width; x += gridSize) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = 0; y <= height; y += gridSize) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  // Center indicator
  ctx.fillStyle = '#58a6ff';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Conduit Bellows — Canvas Ready', width / 2, height / 2);
}

/**
 * Main animation loop.
 * @param {number} timestamp - High-resolution timestamp from requestAnimationFrame.
 */
function gameLoop(timestamp) {
  if (!state.lastTime) {
    state.lastTime = timestamp;
  }

  const dt = Math.min((timestamp - state.lastTime) / 1000, 0.1);
  state.lastTime = timestamp;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

function setupInput() {
  window.addEventListener('keydown', (e) => state.keys.add(e.code));
  window.addEventListener('keyup', (e) => state.keys.delete(e.code));

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    state.pointer.x = e.clientX - rect.left;
    state.pointer.y = e.clientY - rect.top;
  });

  canvas.addEventListener('pointerdown', () => {
    state.pointer.down = true;
  });

  window.addEventListener('pointerup', () => {
    state.pointer.down = false;
  });
}

function init() {
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  setupInput();
  requestAnimationFrame(gameLoop);
}

init();
