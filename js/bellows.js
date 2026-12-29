/**
 * Plasma conduit bellows assemblies with interactive compression controls.
 */

const PRESSURE_LEVELS = [
  { level: 1, label: 'LOW', maxPressure: 0.35, color: '#2ea043' },
  { level: 2, label: 'MED', maxPressure: 0.7, color: '#d29922' },
  { level: 3, label: 'HIGH', maxPressure: 1.0, color: '#38bdf8' },
];

export class BellowsAssembly {
  /**
   * @param {number} x - Center X
   * @param {number} y - Center Y
   * @param {string} label - Assembly identifier
   */
  constructor(x, y, label = 'Bellows') {
    this.x = x;
    this.y = y;
    this.label = label;
    this.width = 56;
    this.baseHeight = 76;
    this.minHeight = 30;
    this.compression = 0; // 0 (expanded) to 1 (fully compressed)
    this.targetCompression = 0;
    this.pressureIndex = 1; // Default: MED (index 1)
    this.targetLevel = 2; // Target pressure level for alignment challenge
    this.bladderPressure = 0; // 0 to 1
    this.surge = 0; // Visual pulse emitted on release
    this.alignedPulses = 0;
    this.interactRadius = 72;
    this.isPlayerNear = false;
  }

  /**
   * Set pressure level (1-3).
   * @param {number} level
   */
  setPressureLevel(level) {
    const idx = Math.max(0, Math.min(PRESSURE_LEVELS.length - 1, level - 1));
    this.pressureIndex = idx;
  }

  /**
   * Cycle pressure level up or down.
   * @param {number} delta - +1 or -1
   */
  adjustPressureLevel(delta) {
    const len = PRESSURE_LEVELS.length;
    this.pressureIndex = (this.pressureIndex + delta + len) % len;
  }

  /**
   * Check if a point (e.g. pointer) is over this assembly.
   * @param {number} px
   * @param {number} py
   * @returns {boolean}
   */
  containsPoint(px, py) {
    const halfW = this.width / 2 + 8;
    const halfH = this.baseHeight / 2 + 8;
    return Math.abs(px - this.x) <= halfW && Math.abs(py - this.y) <= halfH;
  }

  /**
   * Update compression state and spring physics.
   * @param {number} dt
   * @param {{ x: number, y: number }} player
   * @param {Set<string>} keys
   * @param {{ x: number, y: number, down: boolean }} pointer
   */
  update(dt, player, keys, pointer) {
    const dist = Math.hypot(player.x - this.x, player.y - this.y);
    this.isPlayerNear = dist <= this.interactRadius;

    const spaceHeld = this.isPlayerNear && (keys.has('Space') || keys.has('KeyE'));
    const pointerHeld = pointer.down && this.containsPoint(pointer.x, pointer.y);
    const isCompressing = spaceHeld || pointerHeld;

    const prevCompression = this.compression;
    const preset = PRESSURE_LEVELS[this.pressureIndex];
    this.targetCompression = isCompressing ? preset.maxPressure : 0;

    // Smoothly compress when held, spring back faster on release
    const speed = isCompressing ? 3.5 : 6.0;
    this.compression += (this.targetCompression - this.compression) * Math.min(1, speed * dt);

    // Air bladder builds pressure up to the selected level while compressing
    if (isCompressing) {
      this.bladderPressure = Math.min(
        preset.maxPressure,
        this.bladderPressure + dt * 0.85
      );
    } else {
      // Discharge bladder pressure on release
      if (prevCompression > 0.2 && this.bladderPressure > 0.15) {
        this.surge = Math.max(this.surge, this.bladderPressure);
        if (preset.level === this.targetLevel && this.bladderPressure >= preset.maxPressure * 0.7) {
          this.alignedPulses += 1;
        }
      }
      this.bladderPressure = Math.max(0, this.bladderPressure - dt * 1.8);
    }

    this.surge = Math.max(0, this.surge - dt * 2.2);
  }

  /**
   * Render the bellows assembly, pleats, plasma core, and pressure gauge.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    const currentH = this.baseHeight - (this.baseHeight - this.minHeight) * this.compression;
    const halfW = this.width / 2;
    const topY = this.y - currentH / 2;
    const bottomY = this.y + currentH / 2;

    ctx.save();

    // Operator alignment pad around the bellows
    ctx.strokeStyle = this.isPlayerNear ? 'rgba(63, 185, 80, 0.7)' : 'rgba(88, 166, 255, 0.25)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.interactRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Surge ring on release
    if (this.surge > 0.01) {
      const ringR = 32 + (1 - this.surge) * 55;
      ctx.strokeStyle = `rgba(125, 211, 252, ${this.surge * 0.8})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.x, this.y, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Inner plasma chamber glow
    const glowAlpha = 0.25 + this.compression * 0.65;
    const grad = ctx.createRadialGradient(this.x, this.y, 4, this.x, this.y, halfW * 1.1);
    grad.addColorStop(0, `rgba(125, 211, 252, ${glowAlpha})`);
    grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(this.x - halfW, topY, this.width, currentH);

    // Accordion pleats
    const pleatCount = 5;
    const innerTop = topY + 8;
    const innerBottom = bottomY - 8;
    const pleatStep = (innerBottom - innerTop) / pleatCount;

    ctx.fillStyle = '#1f2937';
    ctx.strokeStyle = this.compression > 0.6 ? '#7dd3fc' : '#4b5563';
    ctx.lineWidth = 1.5;

    for (let i = 0; i < pleatCount; i++) {
      const py = innerTop + i * pleatStep;
      const inset = i % 2 === 0 ? 4 : 10;
      ctx.beginPath();
      ctx.roundRect(this.x - halfW + inset, py, this.width - inset * 2, Math.max(4, pleatStep - 1), 2);
      ctx.fill();
      ctx.stroke();
    }

    // Top and bottom metallic end-caps
    ctx.fillStyle = '#30363d';
    ctx.strokeStyle = '#8b949e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(this.x - halfW - 3, topY, this.width + 6, 9, 3);
    ctx.roundRect(this.x - halfW - 3, bottomY - 9, this.width + 6, 9, 3);
    ctx.fill();
    ctx.stroke();

    // Side pressure gauge bar
    const preset = PRESSURE_LEVELS[this.pressureIndex];
    const gaugeX = this.x + halfW + 10;
    const gaugeH = 44;
    const gaugeY = this.y - gaugeH / 2;
    ctx.fillStyle = '#0d1117';
    ctx.strokeStyle = '#30363d';
    ctx.lineWidth = 1;
    ctx.fillRect(gaugeX, gaugeY, 6, gaugeH);
    ctx.strokeRect(gaugeX, gaugeY, 6, gaugeH);

    // Target pressure cap marker
    const capY = gaugeY + gaugeH - gaugeH * preset.maxPressure;
    ctx.fillStyle = '#e6edf3';
    ctx.fillRect(gaugeX - 2, capY, 10, 2);

    const fillH = gaugeH * this.bladderPressure;
    ctx.fillStyle = preset.color;
    ctx.fillRect(gaugeX + 1, gaugeY + gaugeH - fillH, 4, fillH);

    // Pressure level badge
    ctx.fillStyle = preset.color;
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`LVL ${preset.level} (${preset.label})`, this.x, bottomY + 6);

    // Interaction prompt when player is nearby
    if (this.isPlayerNear) {
      ctx.fillStyle = 'rgba(230, 237, 243, 0.9)';
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Space/Click: Compress • 1-3/Scroll: Level', this.x, topY - 8);
    }

    ctx.restore();
  }
}

/**
 * Create the bellows assemblies for the substation trench.
 * @param {number} width
 * @param {number} height
 * @param {number} level
 * @returns {BellowsAssembly[]}
 */
export function createBellowsAssemblies(width, height, level = 1) {
  const trenchMargin = Math.min(width * 0.12, 110);
  const trenchX = trenchMargin;
  const trenchW = Math.max(width - trenchMargin * 2, 120);

  if (level === 1) {
    return [
      new BellowsAssembly(trenchX + trenchW * 0.35, height * 0.5, 'Tutorial Bellows'),
    ];
  }

  if (level >= 3) {
    return [
      new BellowsAssembly(trenchX + trenchW * 0.22, height * 0.42, 'Lane A Bellows'),
      new BellowsAssembly(trenchX + trenchW * 0.78, height * 0.58, 'Lane B Bellows'),
      new BellowsAssembly(trenchX + trenchW * 0.5, height * 0.76, 'Core Bellows'),
    ];
  }

  return [
    new BellowsAssembly(trenchX + trenchW * 0.25, height * 0.52, 'Lane A Bellows'),
    new BellowsAssembly(trenchX + trenchW * 0.75, height * 0.52, 'Lane B Bellows'),
  ];
}
