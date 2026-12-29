/**
 * Plasma conduit bellows assemblies with interactive compression controls.
 */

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
    this.surge = 0; // Visual pulse emitted on release
    this.interactRadius = 72;
    this.isPlayerNear = false;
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
    this.targetCompression = isCompressing ? 1 : 0;

    // Smoothly compress when held, spring back faster on release
    const speed = isCompressing ? 3.5 : 6.0;
    this.compression += (this.targetCompression - this.compression) * Math.min(1, speed * dt);

    // Trigger plasma surge when releasing from significant compression
    if (!isCompressing && prevCompression > 0.35 && this.compression < prevCompression) {
      this.surge = Math.max(this.surge, prevCompression);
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
    const gaugeX = this.x + halfW + 10;
    const gaugeH = 44;
    const gaugeY = this.y - gaugeH / 2;
    ctx.fillStyle = '#0d1117';
    ctx.strokeStyle = '#30363d';
    ctx.lineWidth = 1;
    ctx.fillRect(gaugeX, gaugeY, 6, gaugeH);
    ctx.strokeRect(gaugeX, gaugeY, 6, gaugeH);

    const fillH = gaugeH * this.compression;
    ctx.fillStyle = this.compression > 0.75 ? '#38bdf8' : '#2ea043';
    ctx.fillRect(gaugeX + 1, gaugeY + gaugeH - fillH, 4, fillH);

    // Interaction prompt when player is nearby
    if (this.isPlayerNear) {
      ctx.fillStyle = 'rgba(230, 237, 243, 0.9)';
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Hold Space / Click', this.x, topY - 8);
    }

    ctx.restore();
  }
}

/**
 * Create the default bellows assemblies for the substation trench.
 * @param {number} width
 * @param {number} height
 * @returns {BellowsAssembly[]}
 */
export function createBellowsAssemblies(width, height) {
  const trenchMargin = Math.min(width * 0.12, 110);
  const trenchX = trenchMargin;
  const trenchW = Math.max(width - trenchMargin * 2, 120);

  return [
    new BellowsAssembly(trenchX + 70, height * 0.42, 'Bellows Alpha'),
    new BellowsAssembly(trenchX + trenchW - 70, height * 0.58, 'Bellows Beta'),
  ];
}
