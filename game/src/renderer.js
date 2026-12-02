// TETHER SNAP renderer: arena, tether, entities, telegraphs, particles, overlays.
import { ARENA_CONFIG, BOSS_TUNING, PALETTE } from './config.js';
import { bossGapAngles, bossSegmentAngles } from './boss.js';
import { renderArcadeHud, renderGameOverOverlay, renderPauseOverlay, renderTitleScreen, renderWaveBanner } from './hud.js';

const FONT = "ui-monospace, 'Cascadia Mono', Menlo, Consolas, monospace";

function drawBackground(ctx) {
  // Cold dark arena: near-black edges, a faint cool centre — no bright nebula.
  const g = ctx.createRadialGradient(576, 396, 80, 576, 396, 720);
  g.addColorStop(0, '#111b38');
  g.addColorStop(1, '#070b18');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ARENA_CONFIG.width, ARENA_CONFIG.height);
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 48; x < ARENA_CONFIG.width; x += 48) {
    ctx.moveTo(x + 0.5, ARENA_CONFIG.hudHeight);
    ctx.lineTo(x + 0.5, ARENA_CONFIG.height);
  }
  for (let y = ARENA_CONFIG.hudHeight + 48; y < ARENA_CONFIG.height; y += 48) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(ARENA_CONFIG.width, y + 0.5);
  }
  ctx.stroke();
  ctx.restore();
  // Neon arena border, 3px.
  ctx.strokeStyle = '#1d5f8a';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, ARENA_CONFIG.hudHeight + 2, ARENA_CONFIG.width - 8, ARENA_CONFIG.height - ARENA_CONFIG.hudHeight - 6);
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
  ctx.lineWidth = 3.5;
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
  ctx.lineWidth = 3.5;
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
  ctx.lineWidth = 3.5;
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
      // Telegraph: thick 6px solid laser + chevron arrowhead toward the core.
      const ang = Math.atan2(state.core.y - enemy.y, state.core.x - enemy.x);
      ctx.save();
      ctx.strokeStyle = PALETTE.dasherTelegraph;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(enemy.x, enemy.y);
      ctx.lineTo(state.core.x, state.core.y);
      ctx.stroke();
      const tx = enemy.x + Math.cos(ang) * (enemy.r + 26);
      const ty = enemy.y + Math.sin(ang) * (enemy.r + 26);
      ctx.fillStyle = PALETTE.dasherTelegraph;
      ctx.beginPath();
      ctx.moveTo(tx + Math.cos(ang) * 14, ty + Math.sin(ang) * 14);
      ctx.lineTo(tx + Math.cos(ang + 2.5) * 14, ty + Math.sin(ang + 2.5) * 14);
      ctx.lineTo(tx + Math.cos(ang - 2.5) * 14, ty + Math.sin(ang - 2.5) * 14);
      ctx.closePath();
      ctx.fill();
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
    ctx.lineWidth = 3.5;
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

// PRISM CORE boss: spinning crystal core, 3 thick shield segments, 2 glowing
// gaps in tether colours, radial laser telegraphs while it spins.
function drawBoss(ctx, state) {
  const boss = state.boss;
  if (!boss) return;
  const pulse = 0.75 + Math.sin(state.timeMs / 200) * 0.25;
  // Radial laser telegraphs (thick, 6px) while active.
  for (const la of boss.laserAngles) {
    const a = la + boss.rot;
    const ex = boss.x + Math.cos(a) * 420;
    const ey = boss.y + Math.sin(a) * 420;
    ctx.save();
    ctx.globalAlpha = boss.laserActive ? 0.9 : 0.35;
    ctx.strokeStyle = boss.laserActive ? '#ff2244' : '#ff8a00';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(boss.x, boss.y);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.restore();
  }
  // Shield: 3 thick segments (16px) at radius 88-104, gaps glow cyan/gold.
  const gapHalf = ((BOSS_TUNING.gapDegrees * Math.PI) / 180) / 2;
  ctx.save();
  ctx.lineWidth = BOSS_TUNING.shieldThick;
  for (const seg of bossSegmentAngles(boss)) {
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, 96, seg.from, seg.to);
    ctx.strokeStyle = '#b03060';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, 96, seg.from, seg.to);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.lineWidth = BOSS_TUNING.shieldThick;
  }
  ctx.restore();
  // Gap glows: bright cyan arcs marking where to cut through.
  ctx.save();
  ctx.lineWidth = 10;
  ctx.globalAlpha = 0.7 + pulse * 0.3;
  for (const g of bossGapAngles(boss)) {
    const gc = (g.from + g.to) / 2;
    ctx.beginPath();
    ctx.arc(boss.x, boss.y, 96, gc - gapHalf, gc + gapHalf);
    ctx.strokeStyle = '#00f0ff';
    ctx.stroke();
  }
  ctx.restore();
  // Rotating crystal core.
  ctx.save();
  ctx.translate(boss.x, boss.y);
  ctx.rotate(boss.rot);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const px = Math.cos(a) * boss.r;
    const py = Math.sin(a) * boss.r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#ff2ef5';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(boss.x, boss.y, 18, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(boss.x, boss.y, 9, 0, Math.PI * 2);
  ctx.fillStyle = '#ff2ef5';
  ctx.fill();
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
    ctx.lineWidth = 26;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.snapCore;
    ctx.lineWidth = 10;
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.30)';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.tether;
  ctx.lineWidth = 5.5;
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
  // Afterimage trail: 4 fading silhouettes behind the core.
  const alphas = [0.5, 0.32, 0.18, 0.08];
  for (let i = 0; i < state.trail.length; i++) {
    const tp = state.trail[i];
    ctx.globalAlpha = alphas[i] || 0.08;
    ctx.beginPath();
    ctx.arc(tp.x, tp.y, core.r, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.coreRing;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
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
  // Dashed orbit ring around the anchor.
  ctx.save();
  ctx.setLineDash([6, 8]);
  ctx.strokeStyle = 'rgba(255, 212, 59, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(state.anchor.x, state.anchor.y, 36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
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
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#000000';
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.restore();
}

// Slash ribbons, shockwave rings, split debris halves, spawn warning rings.
function drawEffects(ctx, state) {
  for (const r of state.slashRibbons) {
    const a = Math.max(0, r.lifeMs / r.maxLifeMs);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.moveTo(r.ax, r.ay);
    ctx.lineTo(r.bx, r.by);
    ctx.stroke();
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(r.ax, r.ay);
    ctx.lineTo(r.bx, r.by);
    ctx.stroke();
    ctx.restore();
  }
  for (const s of state.shockwaves) {
    const a = Math.max(0, s.lifeMs / s.maxLifeMs);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(s.x, s.y, Math.max(4, s.r), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  for (const d of state.debris) {
    const a = Math.max(0, d.lifeMs / d.maxLifeMs);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(d.x, d.y);
    ctx.rotate(d.rot);
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.moveTo(0, -d.size / 2);
    ctx.lineTo(d.half * d.size / 2, d.size / 2);
    ctx.lineTo(-d.half * d.size / 2, d.size / 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  for (const w of state.spawnWarnings) {
    const a = Math.max(0, w.lifeMs / w.maxLifeMs);
    ctx.save();
    ctx.globalAlpha = 0.4 + a * 0.6;
    ctx.strokeStyle = w.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w.x, w.y, 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawDeathMarker(ctx, state) {
  if (!state.death) return;
  const pulse = 68 + Math.sin(state.timeMs / 120) * 6;
  ctx.save();
  // Pulsing red-white dashed spotlight ring on the death point.
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.arc(state.death.x, state.death.y, pulse, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(state.death.x, state.death.y, 58, 0, Math.PI * 2);
  ctx.strokeStyle = PALETTE.danger;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(state.death.x, state.death.y, 6, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.danger;
  ctx.fill();
  // Killer arrow: a thick 90px red-yellow arrow from the killer to the death point.
  const kx = state.death.killerX;
  const ky = state.death.killerY;
  if (kx !== undefined && ky !== undefined) {
    const dx = state.death.x - kx;
    const dy = state.death.y - ky;
    const len = Math.hypot(dx, dy) || 1;
    const ang = Math.atan2(dy, dx);
    const sx = kx + (dx / len) * 10;
    const sy = ky + (dy / len) * 10;
    const ex = kx + (dx / len) * Math.min(100, len - 10);
    const ey = ky + (dy / len) * Math.min(100, len - 10);
    ctx.strokeStyle = '#ffe600';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.fillStyle = '#ff2244';
    ctx.beginPath();
    ctx.moveTo(ex + Math.cos(ang) * 18, ey + Math.sin(ang) * 18);
    ctx.lineTo(ex + Math.cos(ang + 2.6) * 16, ey + Math.sin(ang + 2.6) * 16);
    ctx.lineTo(ex + Math.cos(ang - 2.6) * 16, ey + Math.sin(ang - 2.6) * 16);
    ctx.closePath();
    ctx.fill();
    if (state.death.killerType) {
      ctx.font = `bold 22px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#000000';
      const lx = kx;
      const ly = ky - 52;
      ctx.strokeText(`FATAL: ${state.death.killerType}`, lx, ly);
      ctx.fillStyle = '#ffe600';
      ctx.fillText(`FATAL: ${state.death.killerType}`, lx, ly);
    }
  }
  ctx.restore();
}

export function renderArcadeFrame(ctx, state) {
  ctx.save();
  if (state.shakeMs > 0) {
    const m = 7 * (state.shakeMs / 260);
    ctx.translate((state.rng() - 0.5) * m * 2, (state.rng() - 0.5) * m * 2);
  }
  drawBackground(ctx);
  drawTether(ctx, state);
  drawAnchor(ctx, state);
  drawBoss(ctx, state);
  for (const enemy of state.enemies) drawEnemy(ctx, state, enemy);
  for (const mini of state.minis) drawEnemy(ctx, state, mini);
  drawCore(ctx, state);
  drawEffects(ctx, state);
  drawParticles(ctx, state);
  drawPopups(ctx, state);
  drawDeathMarker(ctx, state);
  renderWaveBanner(ctx, state);
  ctx.restore();
  renderArcadeHud(ctx, state);
  if (state.phase === 'TITLE') renderTitleScreen(ctx, state);
  if (state.phase === 'GAME_OVER') renderGameOverOverlay(ctx, state);
  if (state.paused && state.phase === 'PLAYING') renderPauseOverlay(ctx, state);
}
