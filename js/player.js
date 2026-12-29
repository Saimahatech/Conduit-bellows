/**
 * Player character with movement, procedural animations, and collision boundaries.
 */

export class Player {
  /**
   * @param {number} x
   * @param {number} y
   */
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 16;
    this.speed = 240;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1; // 1 = right, -1 = left
    this.walkCycle = 0;
    this.isMoving = false;
    this.moveTarget = null;
  }

  /**
   * Update player position, animation state, and resolve collisions.
   * @param {number} dt - Delta time in seconds
   * @param {Set<string>} keys - Active key codes
   * @param {number} width - Canvas width
   * @param {number} height - Canvas height
   */
  update(dt, keys, width, height) {
    let dx = 0;
    let dy = 0;

    if (keys.has('KeyW') || keys.has('ArrowUp')) dy -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) dy += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) dx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) dx += 1;

    if (dx !== 0 || dy !== 0) {
      // Keyboard input overrides mouse click-to-move target
      this.moveTarget = null;
    } else if (this.moveTarget) {
      const tx = this.moveTarget.x - this.x;
      const ty = this.moveTarget.y - this.y;
      const dist = Math.hypot(tx, ty);
      if (dist > 6) {
        dx = tx / dist;
        dy = ty / dist;
      } else {
        this.moveTarget = null;
      }
    }

    this.isMoving = dx !== 0 || dy !== 0;

    if (this.isMoving) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;

      if (dx !== 0) {
        this.facing = dx > 0 ? 1 : -1;
      }

      this.vx = dx * this.speed;
      this.vy = dy * this.speed;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.walkCycle += dt * 12;
    } else {
      this.vx = 0;
      this.vy = 0;
      this.walkCycle = 0;
    }

    this.resolveCollisions(width, height);
  }

  /**
   * Keep the player inside the substation trench and outside forge areas.
   * @param {number} width
   * @param {number} height
   */
  resolveCollisions(width, height) {
    const trenchMargin = Math.min(width * 0.12, 110);
    const trenchX = trenchMargin;
    const trenchW = Math.max(width - trenchMargin * 2, 120);

    const minX = trenchX + this.radius;
    const maxX = trenchX + trenchW - this.radius;
    const minY = this.radius;
    const maxY = height - this.radius;

    this.x = Math.max(minX, Math.min(maxX, this.x));
    this.y = Math.max(minY, Math.min(maxY, this.y));

    // Forge area AABB obstacles (matching background.js)
    const forgeW = Math.min(130, trenchW * 0.28);
    const forgeH = 74;
    const leftForgeX = trenchX + 28;
    const rightForgeX = trenchX + trenchW - forgeW - 28;

    const obstacles = [
      { x: leftForgeX, y: 28, w: forgeW, h: forgeH },
      { x: rightForgeX, y: height - forgeH - 28, w: forgeW, h: forgeH },
    ];

    for (const obs of obstacles) {
      const closestX = Math.max(obs.x, Math.min(this.x, obs.x + obs.w));
      const closestY = Math.max(obs.y, Math.min(this.y, obs.y + obs.h));
      const distX = this.x - closestX;
      const distY = this.y - closestY;
      const distSq = distX * distX + distY * distY;

      if (distSq < this.radius * this.radius) {
        const dist = Math.sqrt(distSq) || 0.001;
        const overlap = this.radius - dist;
        this.x += (distX / dist) * overlap;
        this.y += (distY / dist) * overlap;
      }
    }
  }

  /**
   * Render the player character with movement animations.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} elapsed
   */
  render(ctx, elapsed) {
    const bob = this.isMoving
      ? Math.abs(Math.sin(this.walkCycle)) * -3
      : Math.sin(elapsed * 3) * 1.5;

    const legSwing = this.isMoving ? Math.sin(this.walkCycle) * 6 : 0;
    const armSwing = this.isMoving ? Math.cos(this.walkCycle) * 5 : 0;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, this.radius - 2, this.radius * 0.85, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, bob);
    ctx.scale(this.facing, 1);

    // Bellows / plasma backpack
    ctx.fillStyle = '#30363d';
    ctx.strokeStyle = '#58a6ff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-14, -8, 8, 16, 3);
    ctx.fill();
    ctx.stroke();

    // Animated legs
    ctx.strokeStyle = '#8b949e';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';

    ctx.beginPath();
    ctx.moveTo(-4, 6);
    ctx.lineTo(-4 + legSwing, 15);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(4, 6);
    ctx.lineTo(4 - legSwing, 15);
    ctx.stroke();

    // Armored torso
    ctx.fillStyle = '#21262d';
    ctx.strokeStyle = '#e6edf3';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-9, -9, 18, 17, 5);
    ctx.fill();
    ctx.stroke();

    // Helmet & glowing visor
    ctx.fillStyle = '#30363d';
    ctx.beginPath();
    ctx.arc(0, -13, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.roundRect(1, -16, 6, 4, 2);
    ctx.fill();

    // Animated front arm
    ctx.strokeStyle = '#c9d1d9';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(2, -3);
    ctx.lineTo(8 + armSwing, 5);
    ctx.stroke();

    ctx.restore();
  }
}
