/**
 * Rotating spotlight visibility mechanics and restricted viewing areas.
 */

const maskCanvas = document.createElement('canvas');
const maskCtx = maskCanvas.getContext('2d');

/**
 * Render the restricted viewing area mask with player visor light and rotating spotlights.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} width
 * @param {number} height
 * @param {number} elapsed
 * @param {{ x: number, y: number } | null} player
 * @param {number} level
 */
export function renderVisibilityMask(ctx, width, height, elapsed, player, level = 1) {
  if (level < 2) {
    return;
  }

  if (maskCanvas.width !== width || maskCanvas.height !== height) {
    maskCanvas.width = width;
    maskCanvas.height = height;
  }

  // Fill darkness layer (restricted viewing area)
  maskCtx.globalCompositeOperation = 'source-over';
  maskCtx.clearRect(0, 0, width, height);
  maskCtx.fillStyle = 'rgba(6, 9, 14, 0.78)';
  maskCtx.fillRect(0, 0, width, height);

  // Carve out illuminated areas
  maskCtx.globalCompositeOperation = 'destination-out';

  // 1. Player local visor light
  if (player) {
    const visorR = 135;
    const grad = maskCtx.createRadialGradient(player.x, player.y, 18, player.x, player.y, visorR);
    grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    maskCtx.fillStyle = grad;
    maskCtx.beginPath();
    maskCtx.arc(player.x, player.y, visorR, 0, Math.PI * 2);
    maskCtx.fill();
  }

  // 2. Rotating overhead spotlights (intermittent interruptions in Level 3+, dynamic speed in Level 5)
  const spotlightInterrupted = level >= 3 && (elapsed % 7) > 5.2;
  const speedA = level >= 5 ? 1.25 : 0.7;
  const speedB = level >= 5 ? 1.05 : 0.6;
  const spotlights = spotlightInterrupted ? [] : [
    { x: width * 0.25, y: 0, angle: Math.PI / 2 + Math.sin(elapsed * speedA) * 0.75, range: height * 0.95, spread: 0.26 },
    { x: width * 0.75, y: height, angle: -Math.PI / 2 + Math.cos(elapsed * speedB) * 0.75, range: height * 0.95, spread: 0.26 },
  ];

  for (const spot of spotlights) {
    const grad = maskCtx.createRadialGradient(spot.x, spot.y, 10, spot.x, spot.y, spot.range);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.95)');
    grad.addColorStop(0.7, 'rgba(0, 0, 0, 0.65)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    maskCtx.fillStyle = grad;
    maskCtx.beginPath();
    maskCtx.moveTo(spot.x, spot.y);
    maskCtx.arc(spot.x, spot.y, spot.range, spot.angle - spot.spread, spot.angle + spot.spread);
    maskCtx.closePath();
    maskCtx.fill();
  }

  // Composite darkness mask onto main canvas
  ctx.drawImage(maskCanvas, 0, 0);
}
