/**
 * Linked hearths with individual temperature indicators and visual effects.
 */

export class Hearth {
  /**
   * @param {number} x - Center X
   * @param {number} y - Center Y
   * @param {number} width
   * @param {number} height
   * @param {string} label
   */
  constructor(x, y, width, height, label = 'Hearth') {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.label = label;
    this.minTemp = 200;
    this.maxTemp = 1200;
    this.ambientTemp = 220;
    this.temperature = 320;
    this.airflow = 0; // L/s
    this.particles = [];
  }

  /**
   * Normalized heat (0 to 1).
   */
  get heatRatio() {
    return Math.max(0, Math.min(1, (this.temperature - this.minTemp) / (this.maxTemp - this.minTemp)));
  }

  /**
   * Update hearth temperature from linked bellows pressure & airflow, and animate ember particles.
   * @param {number} dt
   * @param {import('./bellows.js').BellowsAssembly | null} linkedBellows
   */
  update(dt, linkedBellows) {
    let pressure = 0;
    let targetAirflow = 0;

    if (linkedBellows) {
      pressure = linkedBellows.bladderPressure;
      // Airflow is driven by active compression pumping and high-velocity surge discharge
      const pumpFlow = linkedBellows.compression * 35;
      const surgeFlow = linkedBellows.surge * 110;
      targetAirflow = pumpFlow + surgeFlow;
    }

    // Smooth airflow response
    this.airflow += (targetAirflow - this.airflow) * Math.min(1, 8 * dt);

    // Forge temperature calculation:
    // Heat input scales with airflow and bellows pressure; cooling follows Newton's law of cooling
    const normalizedFlow = this.airflow / 100;
    const heatInput = normalizedFlow * (180 + pressure * 420);
    const coolingLoss = 0.22 * (this.temperature - this.ambientTemp);

    this.temperature += (heatInput - coolingLoss) * dt;
    this.temperature = Math.max(this.minTemp, Math.min(this.maxTemp, this.temperature));

    // Spawn rising ember particles based on heat
    const spawnChance = 0.15 + this.heatRatio * 0.75;
    if (Math.random() < spawnChance) {
      this.particles.push({
        x: this.x + (Math.random() - 0.5) * (this.width * 0.7),
        y: this.y + (Math.random() - 0.5) * (this.height * 0.5),
        vx: (Math.random() - 0.5) * 18,
        vy: -25 - Math.random() * 45 * (0.5 + this.heatRatio),
        life: 1,
        size: 1.5 + Math.random() * 2.5,
      });
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt * 1.4;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  /**
   * Render hearth heat aura, ember particles, and individual temperature indicator.
   * @param {CanvasRenderingContext2D} ctx
   * @param {import('./bellows.js').BellowsAssembly | null} linkedBellows
   */
  render(ctx, linkedBellows) {
    const heat = this.heatRatio;

    ctx.save();

    // Link conduit pulse between bellows and hearth when surging
    if (linkedBellows && linkedBellows.surge > 0.05) {
      ctx.strokeStyle = `rgba(125, 211, 252, ${linkedBellows.surge * 0.75})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(linkedBellows.x, linkedBellows.y);
      ctx.lineTo(this.x, this.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Dynamic heat aura over the forge bay
    const auraR = Math.max(this.width, this.height) * (0.65 + heat * 0.45);
    const grad = ctx.createRadialGradient(this.x, this.y, 6, this.x, this.y, auraR);
    grad.addColorStop(0, `rgba(255, 180, 70, ${0.2 + heat * 0.45})`);
    grad.addColorStop(1, 'rgba(248, 81, 73, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(this.x, this.y, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Rising ember particles
    for (const p of this.particles) {
      ctx.fillStyle = heat > 0.65
        ? `rgba(255, 210, 110, ${p.life})`
        : `rgba(255, 120, 60, ${p.life})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Individual temperature indicator bar & readout
    const barW = 84;
    const barH = 8;
    const barX = this.x - barW / 2;
    const barY = this.y + this.height / 2 + 10;

    ctx.fillStyle = '#0d1117';
    ctx.strokeStyle = '#30363d';
    ctx.lineWidth = 1;
    ctx.fillRect(barX, barY, barW, barH);
    ctx.strokeRect(barX, barY, barW, barH);

    const fillColor =
      heat > 0.75 ? '#f85149' :
      heat > 0.45 ? '#d29922' :
      '#38bdf8';

    ctx.fillStyle = fillColor;
    ctx.fillRect(barX + 1, barY + 1, (barW - 2) * heat, barH - 2);

    ctx.fillStyle = '#e6edf3';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`${this.label}: ${Math.round(this.temperature)}°C`, this.x, barY + barH + 4);

    ctx.fillStyle = '#8b949e';
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.fillText(`Airflow: ${Math.round(this.airflow)} L/s`, this.x, barY + barH + 18);

    ctx.restore();
  }
}

/**
 * Create the linked hearths matching the forge areas in background.js.
 * @param {number} width
 * @param {number} height
 * @param {number} level
 * @returns {Hearth[]}
 */
export function createHearths(width, height, level = 1) {
  const trenchMargin = Math.min(width * 0.12, 110);
  const trenchX = trenchMargin;
  const trenchW = Math.max(width - trenchMargin * 2, 120);

  const forgeW = Math.min(130, trenchW * 0.28);
  const forgeH = 74;
  const leftForgeX = trenchX + 28;
  const rightForgeX = trenchX + trenchW - forgeW - 28;

  if (level === 1) {
    return [
      new Hearth(leftForgeX + forgeW / 2, 28 + forgeH / 2, forgeW, forgeH, 'Hearth Alpha'),
    ];
  }

  return [
    new Hearth(leftForgeX + forgeW / 2, 28 + forgeH / 2, forgeW, forgeH, 'Hearth Alpha'),
    new Hearth(rightForgeX + forgeW / 2, height - forgeH - 28 + forgeH / 2, forgeW, forgeH, 'Hearth Beta'),
    new Hearth(width / 2, height / 2, 96, 60, 'Hearth Core'),
  ];
}
