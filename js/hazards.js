/**
 * Electrical voltage surges with warning animations and temporary hazards.
 */

export class VoltageSurgeManager {
  constructor() {
    this.timer = 4.0; // Time until next surge
    this.activeSurge = null; // { x, y, w, h, phase: 'warning' | 'active', elapsed, duration }
    this.drone = { x: 0, y: 0, vx: 130, radius: 16, initialized: false };
    this.drone2 = { x: 0, y: 0, vx: -155, radius: 14, initialized: false };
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

    // Level 3 moving obstacle (patrol drone)
    if (level >= 3) {
      const trenchMargin = Math.min(width * 0.12, 110);
      const minX = trenchMargin + this.drone.radius + 10;
      const maxX = width - trenchMargin - this.drone.radius - 10;
      if (!this.drone.initialized) {
        this.drone.x = width / 2;
        this.drone.y = height * 0.34;
        this.drone.initialized = true;
      }
      this.drone.x += this.drone.vx * dt;
      if (this.drone.x <= minX || this.drone.x >= maxX) {
        this.drone.vx *= -1;
        this.drone.x = Math.max(minX, Math.min(maxX, this.drone.x));
      }
      if (player && Math.hypot(player.x - this.drone.x, player.y - this.drone.y) < player.radius + this.drone.radius) {
        shockingPlayer = true;
      }

      if (level >= 5) {
        if (!this.drone2.initialized) {
          this.drone2.x = width / 2;
          this.drone2.y = height * 0.66;
          this.drone2.initialized = true;
        }
        this.drone2.x += this.drone2.vx * dt;
        if (this.drone2.x <= minX || this.drone2.x >= maxX) {
          this.drone2.vx *= -1;
          this.drone2.x = Math.max(minX, Math.min(maxX, this.drone2.x));
        }
        if (player && Math.hypot(player.x - this.drone2.x, player.y - this.drone2.y) < player.radius + this.drone2.radius) {
          shockingPlayer = true;
        }
      }
    }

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
          warningDuration: level >= 4 ? 1.0 : 1.4,
          activeDuration: level >= 4 ? 2.6 : 2.2,
        };
        this.timer = level >= 4 ? 3.2 : 4.5;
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
   * Render warning animations, active electrical hazard arcs, and moving obstacles.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} level
   */
  render(ctx, level = 1) {
    if (level >= 3 && this.drone.initialized) {
      ctx.save();
      ctx.fillStyle = '#30363d';
      ctx.strokeStyle = '#f85149';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.drone.x, this.drone.y, this.drone.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffa657';
      ctx.beginPath();
      ctx.arc(this.drone.x, this.drone.y, 5, 0, Math.PI * 2);
      ctx.fill();

      if (level >= 5 && this.drone2.initialized) {
        ctx.fillStyle = '#30363d';
        ctx.strokeStyle = '#f85149';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.drone2.x, this.drone2.y, this.drone2.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffa657';
        ctx.beginPath();
        ctx.arc(this.drone2.x, this.drone2.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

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
