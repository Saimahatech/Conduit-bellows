/**
 * Renders the substation trench background with forge areas and plasma conduits.
 */

/**
 * Draw diagonal hazard stripes along a rectangular strip.
 */
function drawHazardStrip(ctx, x, y, width, height) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();

  ctx.fillStyle = '#1b1f26';
  ctx.fillRect(x, y, width, height);

  ctx.fillStyle = 'rgba(210, 153, 34, 0.35)';
  const stripeW = 14;
  for (let sx = x - height; sx < x + width + height; sx += stripeW * 2) {
    ctx.beginPath();
    ctx.moveTo(sx, y + height);
    ctx.lineTo(sx + stripeW, y + height);
    ctx.lineTo(sx + stripeW + height, y);
    ctx.lineTo(sx + height, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draw a glowing industrial forge bay.
 */
function drawForgeArea(ctx, x, y, w, h, elapsed) {
  const pulse = 0.75 + 0.25 * Math.sin(elapsed * 3.2);

  // Outer housing
  ctx.fillStyle = '#1c2128';
  ctx.strokeStyle = '#30363d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();

  // Inner molten glow
  const pad = 10;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(w, h) * 0.65);
  grad.addColorStop(0, `rgba(255, 166, 61, ${0.9 * pulse})`);
  grad.addColorStop(0.55, `rgba(248, 81, 73, ${0.55 * pulse})`);
  grad.addColorStop(1, 'rgba(30, 15, 12, 0.9)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x + pad, y + pad, w - pad * 2, h - pad * 2, 4);
  ctx.fill();

  // Industrial grate bars over the forge
  ctx.strokeStyle = '#0d1117';
  ctx.lineWidth = 4;
  const bars = 4;
  for (let i = 1; i < bars; i++) {
    const bx = x + pad + ((w - pad * 2) / bars) * i;
    ctx.beginPath();
    ctx.moveTo(bx, y + pad);
    ctx.lineTo(bx, y + h - pad);
    ctx.stroke();
  }
}

/**
 * Draw a plasma conduit with animated energy pulses.
 */
function drawPlasmaConduit(ctx, points, elapsed, offset = 0) {
  if (points.length < 2) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer dark casing
  ctx.strokeStyle = '#0b0e14';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.stroke();

  // Inner metallic pipe
  ctx.strokeStyle = '#26303d';
  ctx.lineWidth = 10;
  ctx.stroke();

  // Plasma core glow
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Animated plasma pulse dashes
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([18, 28]);
  ctx.lineDashOffset = -(elapsed * 90 + offset);
  ctx.stroke();

  ctx.restore();
}

/**
 * Render the full substation trench background.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} width
 * @param {number} height
 * @param {number} elapsed
 * @param {number} level
 */
export function renderSubstationBackground(ctx, width, height, elapsed, level = 1) {
  // Base trench floor
  ctx.fillStyle = '#0f131a';
  ctx.fillRect(0, 0, width, height);

  // Recessed central trench channel
  const trenchMargin = Math.min(width * 0.12, 110);
  const trenchX = trenchMargin;
  const trenchW = Math.max(width - trenchMargin * 2, 120);

  ctx.fillStyle = '#151b24';
  ctx.fillRect(trenchX, 0, trenchW, height);

  // Metal floor plate grid inside the trench
  const tileSize = 64;
  ctx.strokeStyle = 'rgba(139, 148, 158, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = trenchX; x <= trenchX + trenchW; x += tileSize) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = 0; y <= height; y += tileSize) {
    ctx.moveTo(trenchX, y);
    ctx.lineTo(trenchX + trenchW, y);
  }
  ctx.stroke();

  // Hazard strips bordering the trench
  drawHazardStrip(ctx, trenchX - 12, 0, 12, height);
  drawHazardStrip(ctx, trenchX + trenchW, 0, 12, height);

  // Level 2: Complex cross-trench & central manifold
  if (level >= 2) {
    const crossH = 96;
    const crossY = height / 2 - crossH / 2;
    ctx.fillStyle = '#131922';
    ctx.fillRect(0, crossY, width, crossH);

    drawHazardStrip(ctx, 0, crossY - 10, trenchX - 12, 10);
    drawHazardStrip(ctx, 0, crossY + crossH, trenchX - 12, 10);
    drawHazardStrip(ctx, trenchX + trenchW + 12, crossY - 10, width - (trenchX + trenchW + 12), 10);
    drawHazardStrip(ctx, trenchX + trenchW + 12, crossY + crossH, width - (trenchX + trenchW + 12), 10);

    // Cross-trench plasma conduit
    drawPlasmaConduit(
      ctx,
      [
        { x: 0, y: height / 2 },
        { x: width, y: height / 2 },
      ],
      elapsed,
      18
    );

    // Split-lane central divider
    const dividerX = trenchX + trenchW / 2 - 6;
    drawHazardStrip(ctx, dividerX, 0, 12, height);
  }

  // Level 3: Complicated branching manifold conduits
  if (level >= 3) {
    const midX = width / 2;
    const midY = height / 2;
    drawPlasmaConduit(
      ctx,
      [
        { x: leftWallX, y: height * 0.25 },
        { x: trenchX + trenchW * 0.3, y: height * 0.25 },
        { x: midX, y: midY },
      ],
      elapsed,
      8
    );
    drawPlasmaConduit(
      ctx,
      [
        { x: rightWallX, y: height * 0.75 },
        { x: trenchX + trenchW * 0.7, y: height * 0.75 },
        { x: midX, y: midY },
      ],
      elapsed,
      28
    );
  }

  // Level 4: Advanced substation layout with branching conduits & pressure zones
  if (level >= 4) {
    const zoneYs = [height * 0.25, height * 0.75];
    for (const zy of zoneYs) {
      drawPlasmaConduit(
        ctx,
        [
          { x: trenchX, y: zy },
          { x: trenchX + trenchW, y: zy },
        ],
        elapsed,
        14
      );
    }

    ctx.save();
    ctx.fillStyle = 'rgba(88, 166, 255, 0.25)';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('PRESSURE ZONE A', trenchX + 12, height * 0.25 - 12);
    ctx.fillText('PRESSURE ZONE B', trenchX + 12, height * 0.5 - 12);
    ctx.fillText('PRESSURE ZONE C', trenchX + 12, height * 0.75 - 12);
    ctx.restore();
  }

  // Level 5: Interconnected forge chambers ring
  if (level >= 5) {
    drawPlasmaConduit(
      ctx,
      [
        { x: leftForgeX + forgeW / 2, y: 28 + forgeH },
        { x: width / 2, y: height / 2 },
        { x: rightForgeX + forgeW / 2, y: height - forgeH - 28 },
      ],
      elapsed,
      4
    );
  }

  // Forge areas positioned along the upper and lower trench bays
  const forgeW = Math.min(130, trenchW * 0.28);
  const forgeH = 74;
  const leftForgeX = trenchX + 28;
  const rightForgeX = trenchX + trenchW - forgeW - 28;

  drawForgeArea(ctx, leftForgeX, 28, forgeW, forgeH, elapsed);
  drawForgeArea(ctx, rightForgeX, height - forgeH - 28, forgeW, forgeH, elapsed + 1.2);

  // Plasma conduits running along the trench walls and linking to forges
  const leftWallX = Math.max(24, trenchX * 0.45);
  const rightWallX = Math.min(width - 24, trenchX + trenchW + (width - (trenchX + trenchW)) * 0.55);

  drawPlasmaConduit(
    ctx,
    [
      { x: leftWallX, y: 0 },
      { x: leftWallX, y: 65 },
      { x: leftForgeX, y: 65 },
    ],
    elapsed,
    0
  );

  drawPlasmaConduit(
    ctx,
    [
      { x: leftWallX, y: 65 },
      { x: leftWallX, y: height },
    ],
    elapsed,
    24
  );

  drawPlasmaConduit(
    ctx,
    [
      { x: rightWallX, y: height },
      { x: rightWallX, y: height - 65 },
      { x: rightForgeX + forgeW, y: height - 65 },
    ],
    elapsed,
    12
  );

  drawPlasmaConduit(
    ctx,
    [
      { x: rightWallX, y: height - 65 },
      { x: rightWallX, y: 0 },
    ],
    elapsed,
    36
  );
}
