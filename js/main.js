/**
 * Main entry point for the Canvas game environment.
 */

import { renderSubstationBackground } from './background.js';
import { Player } from './player.js';
import { createBellowsAssemblies } from './bellows.js';
import { createHearths } from './hearths.js';
import { renderVisibilityMask } from './visibility.js';
import { VoltageSurgeManager } from './hazards.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const mainMenu = document.getElementById('main-menu');
const instructionsModal = document.getElementById('instructions-modal');
const exitScreen = document.getElementById('exit-screen');

const btnPlay = document.getElementById('btn-play');
const btnInstructions = document.getElementById('btn-instructions');
const btnExit = document.getElementById('btn-exit');
const btnBack = document.getElementById('btn-back');
const btnReturnMenu = document.getElementById('btn-return-menu');
const levelCompleteModal = document.getElementById('level-complete-modal');
const completeTitle = document.getElementById('complete-title');
const completeSummary = document.getElementById('complete-summary');
const btnNextLevel = document.getElementById('btn-next-level');
const btnRestartLevel = document.getElementById('btn-restart-level');
const btnCompleteMenu = document.getElementById('btn-complete-menu');

const tempHud = document.getElementById('temp-hud');
const hudCurrentHeat = document.getElementById('hud-current-heat');
const hudTargetHeat = document.getElementById('hud-target-heat');
const hudProgressPct = document.getElementById('hud-progress-pct');
const hudProgressFill = document.getElementById('hud-progress-fill');

const state = {
  screen: 'menu', // 'menu' | 'instructions' | 'playing' | 'exit'
  width: 0,
  height: 0,
  lastTime: 0,
  elapsed: 0,
  keys: new Set(),
  pointer: { x: 0, y: 0, down: false },
  player: null,
  bellows: [],
  hearths: [],
  hazards: new VoltageSurgeManager(),
  level: 1,
  score: 0,
  targetHeat: 650,
  stability: 100,
  pressureBalanced: true,
  maintenanceTime: 0,
  maintenanceGoal: 10,
  operatingWindow: 45,
  syncPulses: 0,
  syncCooldown: 0,
  levelComplete: false,
};

/**
 * Switch the active UI screen.
 * @param {'menu' | 'instructions' | 'playing' | 'exit'} screen
 */
function setScreen(screen) {
  state.screen = screen;
  mainMenu.classList.toggle('hidden', screen !== 'menu');
  instructionsModal.classList.toggle('hidden', screen !== 'instructions');
  exitScreen.classList.toggle('hidden', screen !== 'exit');
  levelCompleteModal.classList.toggle('hidden', screen !== 'level-complete');
  tempHud.classList.toggle('hidden', screen !== 'playing');
}

/**
 * Initialize or advance to a specific level.
 * @param {number} level
 */
function startLevel(level) {
  state.level = level;
  state.targetHeat = level === 1 ? 650 : level === 2 ? 850 : level === 3 ? 900 : level === 4 ? 950 : 1000;
  state.stability = 100;
  state.maintenanceTime = 0;
  state.maintenanceGoal = level === 1 ? 10 : level === 2 ? 15 : level === 3 ? 20 : level === 4 ? 25 : 30;
  state.operatingWindow = level >= 5 ? 50 : 45;
  state.syncPulses = 0;
  state.syncCooldown = 0;
  state.levelComplete = false;
  state.player = new Player(state.width / 2, state.height / 2);
  state.bellows = createBellowsAssemblies(state.width, state.height, level);
  state.hearths = createHearths(state.width, state.height, level);

  if (level >= 5 && state.bellows.length >= 3) {
    state.bellows[0].targetLevel = 1; // LOW
    state.bellows[1].targetLevel = 2; // MED
    state.bellows[2].targetLevel = 3; // HIGH
  }

  setScreen('playing');
}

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
  if (state.screen !== 'playing') {
    return;
  }
  state.elapsed += dt;
  state.player.update(dt, state.keys, state.width, state.height);
  for (const assembly of state.bellows) {
    assembly.update(dt, state.player, state.keys, state.pointer);
  }
  for (let i = 0; i < state.hearths.length; i++) {
    const linked = state.bellows[i] || state.bellows[0] || null;
    state.hearths[i].update(dt, linked);
  }
  const shocking = state.hazards.update(dt, state.width, state.height, state.player, state.level);
  if (shocking) {
    const shockDrain = state.level >= 4 ? 45 : 25;
    state.stability = Math.max(0, state.stability - dt * shockDrain);
  }
  if (state.level >= 4) {
    state.operatingWindow = Math.max(0, state.operatingWindow - dt);
    const phase = Math.floor(state.elapsed / 10) % 3;
    state.targetHeat = phase === 0 ? 700 : phase === 1 ? 850 : 950;

    // Advanced bellows synchronization: 2+ bellows surging together
    state.syncCooldown = Math.max(0, state.syncCooldown - dt);
    const surgingCount = state.bellows.filter((b) => b.surge > 0.25).length;
    if (surgingCount >= 2 && state.syncCooldown <= 0) {
      state.syncPulses += 1;
      state.syncCooldown = 1.2;
    }
  }
  updateTemperatureHud(dt);
}

function updateTemperatureHud(dt) {
  if (!state.hearths.length) return;
  const avgTemp =
    state.hearths.reduce((sum, h) => sum + h.temperature, 0) / state.hearths.length;
  const minTemp = state.hearths[0].minTemp;
  const progress = Math.max(
    0,
    Math.min(100, ((avgTemp - minTemp) / (state.targetHeat - minTemp)) * 100)
  );

  hudCurrentHeat.textContent = `${Math.round(avgTemp)}°C`;
  if (state.level >= 5 && state.hearths.length >= 3) {
    const tA = state.hearths[0].temperature;
    const tB = state.hearths[1].temperature;
    const tC = state.hearths[2].temperature;
    inStableBand =
      tA >= 650 && tA <= 800 &&
      tB >= 750 && tB <= 920 &&
      tC >= 800 && tC <= 1020;
    overheat = tA > 950 || tB > 1000 || tC > 1100;
  } else if (state.level >= 2 && state.hearths.length >= 2) {
    const tA = Math.round(state.hearths[0].temperature);
    const tB = Math.round(state.hearths[1].temperature);
    hudCurrentHeat.textContent = `A:${tA}° B:${tB}°`;
    hudTargetHeat.textContent = `700° / 850°`;
  } else {
    hudTargetHeat.textContent = `${state.targetHeat}°C`;
  }
  hudProgressPct.textContent = `${Math.round(progress)}%`;
  hudProgressFill.style.width = `${progress}%`;

  // Pressure balancing across multiple lanes (Level 2+)
  if (state.level >= 2 && state.bellows.length >= 2) {
    const pressures = state.bellows.map((b) => b.bladderPressure);
    const imbalance = Math.max(...pressures) - Math.min(...pressures);
    state.pressureBalanced = imbalance <= 0.45;
    if (!state.pressureBalanced) {
      state.stability = Math.max(0, state.stability - dt * 6);
    }
  } else {
    state.pressureBalanced = true;
  }

  // Forge stability & simultaneous temperature maintenance
  let inStableBand = false;
  let overheat = false;

  if (state.level >= 5 && state.hearths.length >= 3) {
    const tA = state.hearths[0].temperature;
    const tB = state.hearths[1].temperature;
    const tC = state.hearths[2].temperature;
    inStableBand =
      tA >= 650 && tA <= 800 &&
      tB >= 750 && tB <= 920 &&
      tC >= 800 && tC <= 1020;
    overheat = tA > 950 || tB > 1000 || tC > 1100;
  } else if (state.level >= 2 && state.hearths.length >= 2) {
    const tA = state.hearths[0].temperature;
    const tB = state.hearths[1].temperature;
    inStableBand = tA >= 650 && tA <= 800 && tB >= 750 && tB <= 920;
    overheat = tA > 950 || tB > 1000;
  } else {
    inStableBand = avgTemp >= 600 && avgTemp <= 750;
    overheat = avgTemp > 850;
  }

  if (inStableBand) {
    state.stability = Math.min(100, state.stability + dt * 8);
    state.maintenanceTime = Math.min(state.maintenanceGoal, state.maintenanceTime + dt);
  } else if (overheat) {
    state.stability = Math.max(0, state.stability - dt * 14);
  } else {
    state.stability = Math.max(0, state.stability - dt * 2.5);
  }

  const aligned = state.bellows[0] ? state.bellows[0].alignedPulses : 0;
  const allAligned = state.level >= 5
    ? state.bellows.every((b) => b.alignedPulses >= 1)
    : true;
  const alignmentMet = state.level === 1
    ? aligned >= 3
    : state.level >= 4
      ? state.syncPulses >= 3 && allAligned
      : true;

  if (!state.levelComplete && (state.stability <= 0 || (state.level >= 4 && state.operatingWindow <= 0))) {
    state.levelComplete = true;
    completeTitle.textContent = 'Substation Offline!';
    completeSummary.textContent = state.stability <= 0
      ? `Forge stability collapsed on Level ${state.level}. Total Score: ${state.score}`
      : `Operating window expired on Level ${state.level}. Total Score: ${state.score}`;
    btnNextLevel.classList.add('hidden');
    btnRestartLevel.textContent = `Retry Level ${state.level}`;
    setScreen('level-complete');
    return;
  }

  if (!state.levelComplete && state.maintenanceTime >= state.maintenanceGoal && alignmentMet && state.stability > 0) {
    state.levelComplete = true;
    const levelBonus = state.level * 500;
    const stabilityBonus = Math.round(state.stability * 5);
    const windowBonus = state.level >= 4 ? Math.round(state.operatingWindow * 10) : 0;
    const pulseBonus = (aligned + state.syncPulses) * 50;
    const levelScore = levelBonus + stabilityBonus + windowBonus + pulseBonus;
    state.score += levelScore;

    completeTitle.textContent = state.level >= 5 ? 'VICTORY! All 5 Levels Complete' : `Level ${state.level} Complete!`;
    completeSummary.textContent = `Level Score: +${levelScore} • Total Score: ${state.score} • Stability: ${Math.round(state.stability)}%`;

    if (state.level < 5) {
      btnNextLevel.textContent = `Continue to Level ${state.level + 1}`;
      btnNextLevel.classList.remove('hidden');
      btnRestartLevel.textContent = 'Restart Level';
    } else {
      btnNextLevel.classList.add('hidden');
      btnRestartLevel.textContent = 'Play Again (Level 1)';
    }
    setScreen('level-complete');
  }
}

/**
 * Render the current frame.
 */
function render() {
  const { width, height, elapsed } = state;

  ctx.clearRect(0, 0, width, height);
  renderSubstationBackground(ctx, width, height, elapsed, state.level);

  for (let i = 0; i < state.hearths.length; i++) {
    const linked = state.bellows[i] || state.bellows[0] || null;
    state.hearths[i].render(ctx, linked);
  }

  for (const assembly of state.bellows) {
    assembly.render(ctx);
  }

  state.hazards.render(ctx, state.level);

  if (state.player) {
    state.player.render(ctx, elapsed);
  }

  renderVisibilityMask(ctx, width, height, elapsed, state.player, state.level);

  if (state.screen === 'playing') {
    if (state.player && state.player.moveTarget) {
      const { x, y } = state.player.moveTarget;
      ctx.strokeStyle = 'rgba(88, 166, 255, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(230, 237, 243, 0.75)';
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('WASD / Click to Move  •  Space / E / Click Bellows to Compress  •  Esc for Menu', width / 2, 16);

    ctx.textBaseline = 'bottom';
    const tutorialBellows = state.bellows[0];
    const aligned = tutorialBellows ? tutorialBellows.alignedPulses : 0;
    const targetPulses = 3;

    if (state.levelComplete) {
      ctx.fillStyle = '#3fb950';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.fillText('Level 1 Complete! Alignment, Stability & Temperature Maintenance Mastered.', width / 2, height - 18);
    } else {
      ctx.fillStyle = 'rgba(139, 148, 158, 0.95)';
      ctx.font = '600 13px system-ui, sans-serif';
      const prefix = state.level === 1
        ? `Aligned: ${Math.min(aligned, targetPulses)}/${targetPulses} • `
        : state.level === 2
          ? `Level 2 Dual Lanes (A: 650–800°C / B: 750–920°C) • `
          : state.level === 3
            ? `Level 3 Tri-Hearth Network • `
            : state.level === 4
              ? `Level 4 Multi-Zone Substation • `
              : `Level 5 Final Substation • `;
      const holdLabel = state.level === 1 ? 'Hold 600–750°C' : 'Sync Hold';
      const balanceText = state.level >= 2
        ? ` • Pressure: ${state.pressureBalanced ? 'Balanced' : 'IMBALANCED!'}`
        : '';
      const alignedCount = state.bellows.filter((b) => b.alignedPulses >= 1).length;
      const windowText = state.level >= 5
        ? ` • Aligned: ${alignedCount}/3 • Sync: ${Math.min(state.syncPulses, 3)}/3 • Window: ${Math.ceil(state.operatingWindow)}s`
        : state.level >= 4
          ? ` • Sync: ${Math.min(state.syncPulses, 3)}/3 • Window: ${Math.ceil(state.operatingWindow)}s`
          : '';
      ctx.fillText(
        `${prefix}Stability: ${Math.round(state.stability)}%${balanceText}${windowText} • ${holdLabel}: ${state.maintenanceTime.toFixed(1)}/${state.maintenanceGoal}s`,
        width / 2,
        height - 18
      );
    }
  }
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

function setupMenu() {
  btnPlay.addEventListener('click', () => {
    state.score = 0;
    startLevel(1);
  });
  btnInstructions.addEventListener('click', () => setScreen('instructions'));
  btnBack.addEventListener('click', () => setScreen('menu'));
  btnExit.addEventListener('click', () => {
    window.close();
    setScreen('exit');
  });
  btnReturnMenu.addEventListener('click', () => setScreen('menu'));
  btnNextLevel.addEventListener('click', () => startLevel(state.level + 1));
  btnRestartLevel.addEventListener('click', () => {
    if (state.level >= 5 && state.levelComplete) {
      state.score = 0;
      startLevel(1);
    } else {
      startLevel(state.level);
    }
  });
  btnCompleteMenu.addEventListener('click', () => setScreen('menu'));
}

function setupInput() {
  window.addEventListener('keydown', (e) => {
    state.keys.add(e.code);
    if (e.code === 'Escape') {
      if (state.screen === 'playing' || state.screen === 'instructions') {
        setScreen('menu');
      }
      return;
    }

    if (state.screen === 'playing') {
      if (e.code === 'KeyR') {
        startLevel(state.level);
        return;
      }
      const levelMap = { Digit1: 1, Digit2: 2, Digit3: 3 };
      for (const assembly of state.bellows) {
        if (!assembly.isPlayerNear) continue;
        if (levelMap[e.code]) {
          assembly.setPressureLevel(levelMap[e.code]);
        } else if (e.code === 'KeyQ') {
          assembly.adjustPressureLevel(1);
        }
      }
    }
  });
  window.addEventListener('keyup', (e) => state.keys.delete(e.code));

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    state.pointer.x = e.clientX - rect.left;
    state.pointer.y = e.clientY - rect.top;

    if (state.screen === 'playing') {
      const overBellows = state.bellows.some((b) => b.containsPoint(state.pointer.x, state.pointer.y));
      canvas.style.cursor = overBellows ? 'pointer' : 'crosshair';
    } else {
      canvas.style.cursor = 'default';
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    state.pointer.x = e.clientX - rect.left;
    state.pointer.y = e.clientY - rect.top;
    state.pointer.down = true;

    if (state.screen === 'playing' && state.player) {
      const clickedBellows = state.bellows.some((b) => b.containsPoint(state.pointer.x, state.pointer.y));
      if (!clickedBellows) {
        state.player.moveTarget = { x: state.pointer.x, y: state.pointer.y };
      }
    }
  });

  window.addEventListener('pointerup', () => {
    state.pointer.down = false;
  });

  canvas.addEventListener('wheel', (e) => {
    if (state.screen !== 'playing') return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const delta = e.deltaY < 0 ? 1 : -1;

    for (const assembly of state.bellows) {
      if (assembly.containsPoint(px, py) || assembly.isPlayerNear) {
        assembly.adjustPressureLevel(delta);
        break;
      }
    }
  }, { passive: true });
}

function init() {
  resizeCanvas();
  state.player = new Player(state.width / 2, state.height / 2);
  state.bellows = createBellowsAssemblies(state.width, state.height, state.level);
  state.hearths = createHearths(state.width, state.height, state.level);
  window.addEventListener('resize', resizeCanvas);
  setupMenu();
  setupInput();
  setScreen('menu');
  requestAnimationFrame(gameLoop);
}

init();
