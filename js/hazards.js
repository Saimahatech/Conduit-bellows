/**
 * Electrical voltage surges with warning animations and temporary hazards.
 */

export class VoltageSurgeManager {
  constructor() {
    this.timer = 4.0; // Time until next surge
    this.activeSurge = null; // { x, y, w, h, phase: 'warning' | 'active', elapsed, duration }
  }

  /**
   * Update surge scheduling, warning/active phases, and player hazard collision.
   * @param {number} dt
   * @param {number} width
   * @param {number} height
   * @param {{ x: number, y: number, radius: number } | null} player
   * @param {number} level
   * @returns {boolean} True if player is currently taking shock damage
   */
  update(dt, width, height, player, level = 1) {
    if (level < 2) {
      this.activeSurge = null;
      return false;
    }

    let shockingPlayer = false;

    if (!this.activeSurge) {
      this.timer -= dt;
      if (this.timer <= 0) {
        const trenchMargin = Math.min(width * 0.12, 110);
        const trenchX = trenchMargin;
        const trenchW = Math.max(width - trenchMargin * 2, 120);
        const laneW = trenchW / 2 - 10;
        const isLeft = Math.random() < 0.5;

        this.activeSurge = {
          x: isLeft ? trenchX : trenchX + trenchW / 2 + 10,
          y: height * 0.28,
          w: laneW,
          h: height * 0.44,
          phase: 'warning',
          elapsed: 0,
          warningDuration: 1.4,
          activeDuration: 2.2,
        };
        this.timer = 4.5;
      }
      return false;
    }

    const s = this.activeSurge;
    s.elapsed += dt;

    if (s.phase === 'warning' && s.elapsed >= s.warningDuration) {
      s.phase = 'active';
      s.elapsed = 0;
    } else if (s.phase === 'active') {
      if (
        player &&
        player.x + player.radius > s.x &&
        player.x - player.radius < s.x + s.w &&
        player.y + player.radius > s.y &&
        player.y - player.radius < s.y + s.h
      ) {
        shockingPlayer = true;
      }

      if (s.elapsed >= s.activeDuration) {
        this.activeSurge = null;
      }
    }

    return shockingPlayer;
  }

  /**
   * Render warning animations and active electrical hazard arcs.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    const s = this.activeSurge;
    if (!s) return;

    ctx.save();

    if (s.phase === 'warning') {
      const flash = 0.35 + 0.35 * Math.sin(s.elapsed * 14);
      ctx.fillStyle = `rgba(210, 153, 34, ${flash * 0.35})`;
      ctx.strokeStyle = `rgba(210, 153, 34, ${0.5 + flash * 0.5})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.strokeRect(s.x, s.y, s.w, s.h);
      ctx.setLineDash([]);

      ctx.fillStyle = '#ffa657';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚠ VOLTAGE SURGE', s.x + s.w / 2, s.y + s.h / 2);
    } else if (s.phase === 'active') {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 2.5;
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.strokeRect(s.x, s.y, s.w, s.h);

      // Jagged electric arcs
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2;
      for (let a = 0; a < 3; a++) {
        const startY = s.y + ((a + 0.5) / 3) * s.h;
        ctx.beginPath();
        ctx.moveTo(s.x, startY);
        const segments = 6;
        for (let i = 1; i < segments; i++) {
          const px = s.x + (s.w / segments) * i;
          const py = startY + (Math.random() - 0.5) * 26;
          ctx.lineTo(px, py);
        }
        ctx.lineTo(s.x + s.w, startY);
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}
