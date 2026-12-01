// TETHER SNAP renderer: arena, tether, entities, telegraphs, particles, overlays.
import { ARENA_CONFIG, PALETTE } from './config.js';
import { renderArcadeHud, renderGameOverOverlay, renderTitleScreen, renderWaveBanner } from './hud.js';

const FONT = "ui-monospace, 'Cascadia Mono', Menlo, Consolas, monospace";

function drawBackground(ctx) {
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, ARENA_CONFIG.width, ARENA_CONFIG.height);
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 72; x < ARENA_CONFIG.width; x += 72) {
    ctx.moveTo(x + 0.5, ARENA_CONFIG.hudHeight);
    ctx.lineTo(x + 0.5, ARENA_CONFIG.height);
  }
  for (let y = ARENA_CONFIG.hudHeight + 72; y < ARENA_CONFIG.height; y += 72) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(ARENA_CONFIG.width, y + 0.5);
  }
  ctx.stroke();
}

function drawDiamond(ctx, x, y, r, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawTriangle(ctx, x, y, r, angle, fill, stroke) {
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = angle + (i / 3) * Math.PI * 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawHexagon(ctx, x, y, r, angle, fill, stroke) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = angle + (i / 6) * Math.PI * 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawEnemy(ctx, state, enemy) {
  const nearest = nearestThreat(state, enemy);
  if (nearest) {
    const pulse = 3 + Math.sin(state.timeMs / 90) * 1.5;
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.r + 9 + pulse, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffe600';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  if (enemy.type === 'chaser' || enemy.type === 'mini') {
    drawTriangle(ctx, enemy.x, enemy.y, enemy.r, enemy.angle, enemy.type === 'mini' ? PALETTE.mini : PALETTE.chaser, '#ffffff');
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  } else if (enemy.type === 'dasher') {
    if (enemy.state === 'aim') {
      // Telegraph: dashed yellow laser from dasher toward the core.
      ctx.save();
      ctx.strokeStyle = PALETTE.dasherTelegraph;
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.moveTo(enemy.x, enemy.y);
      ctx.lineTo(state.core.x, state.core.y);
      ctx.stroke();
      ctx.restore();
    }
    drawHexagon(ctx, enemy.x, enemy.y, enemy.r, enemy.angle, PALETTE.dasher, '#ffffff');
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  } else if (enemy.type === 'splitter') {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.rotate(enemy.angle);
    ctx.fillStyle = PALETTE.splitter;
    ctx.fillRect(-enemy.r * 0.8, -enemy.r * 0.8, enemy.r * 1.6, enemy.r * 1.6);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(-enemy.r * 0.8, -enemy.r * 0.8, enemy.r * 1.6, enemy.r * 1.6);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  } else if (enemy.type === 'hunter') {
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.r, 0, Math.PI * 2);
    ctx.strokeStyle = PALETTE.hunter;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.r - 8, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe600';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#0b1020';
    ctx.fill();
  }
}

// The enemy closest to the core gets a pulsing danger ring so the eye lands on it.
function nearestThreat(state, enemy) {
  let best = null;
  let bestD = Infinity;
  for (const e of [...state.enemies, ...state.minis]) {
    const d = Math.hypot(e.x - state.core.x, e.y - state.core.y);
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  return best === enemy;
}

function drawTether(ctx, state) {
  const snapping = state.nowMs < state.snap.untilMs;
  const ax = state.anchor.x;
  const ay = state.anchor.y;
  const bx = state.core.x;
  const by = state.core.y;
  if (snapping) {
    ctx.save();
    ctx.strokeStyle = PALETTE.snapAura;
    ctx.lineWidth = 24;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.snapCore;
    ctx.lineWidth = 8;
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.strokeStyle = PALETTE.tether;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.restore();
}

function drawCore(ctx, state) {
  const core = state.core;
  const blink = state.nowMs < core.invulnUntilMs && Math.floor(state.timeMs / 120) % 2 === 0;
  if (blink) return;
  ctx.save();
  ctx.beginPath();
  ctx.arc(core.x, core.y, core.r + 6, 0, Math.PI * 2);
  ctx.strokeStyle = PALETTE.coreRing;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(core.x, core.y, core.r, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.core;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(core.x, core.y, 7, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.coreRing;
  ctx.fill();
  ctx.restore();
}

function drawAnchor(ctx, state) {
  drawDiamond(ctx, state.anchor.x, state.anchor.y, state.anchor.r, PALETTE.anchor, '#ffffff');
  ctx.beginPath();
  ctx.arc(state.anchor.x, state.anchor.y, 4, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.anchorCore;
  ctx.fill();
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const a = Math.max(0, p.lifeMs / p.maxLifeMs);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    if (p.shape === 'shard') {
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawPopups(ctx, state) {
  ctx.save();
  ctx.textAlign = 'center';
  for (const p of state.popups) {
    const a = Math.max(0, Math.min(1, p.lifeMs / 400));
    ctx.globalAlpha = a;
    ctx.font = `bold ${p.size}px ${FONT}`;
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.restore();
}

function drawDeathMarker(ctx, state) {
  if (!state.death) return;
  const pulse = 26 + Math.sin(state.timeMs / 120) * 6;
  ctx.save();
  ctx.beginPath();
  ctx.arc(state.death.x, state.death.y, pulse, 0, Math.PI * 2);
  ctx.strokeStyle = PALETTE.danger;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(state.death.x, state.death.y, 6, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.danger;
  ctx.fill();
  ctx.restore();
}

export function renderArcadeFrame(ctx, state) {
  ctx.save();
  if (state.shakeMs > 0) {
    const m = 5 * (state.shakeMs / 260);
    ctx.translate((state.rng() - 0.5) * m * 2, (state.rng() - 0.5) * m * 2);
  }
  drawBackground(ctx);
  drawTether(ctx, state);
  drawAnchor(ctx, state);
  for (const enemy of state.enemies) drawEnemy(ctx, state, enemy);
  for (const mini of state.minis) drawEnemy(ctx, state, mini);
  drawCore(ctx, state);
  drawParticles(ctx, state);
  drawPopups(ctx, state);
  drawDeathMarker(ctx, state);
  renderWaveBanner(ctx, state);
  ctx.restore();
  renderArcadeHud(ctx, state);
  if (state.phase === 'TITLE') renderTitleScreen(ctx, state);
  if (state.phase === 'GAME_OVER') renderGameOverOverlay(ctx, state);
}
