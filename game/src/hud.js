// TETHER SNAP HUD: 72px arcade bar, title screen, game-over panel. All type >= 15px.
import { ARENA_CONFIG, PALETTE } from './config.js';
import { formatScore } from './state.js';

const FONT = "ui-monospace, 'Cascadia Mono', Menlo, Consolas, monospace";

export function renderArcadeHud(ctx, state) {
  const W = ARENA_CONFIG.width;
  const H = ARENA_CONFIG.hudHeight;
  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.hudLine;
  ctx.fillRect(0, H - 2, W, 2);

  ctx.textBaseline = 'alphabetic';
  // SCORE — big, left.
  ctx.fillStyle = PALETTE.hudLabel;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('SCORE', 20, 22);
  ctx.fillStyle = PALETTE.hudValue;
  ctx.font = `bold 32px ${FONT}`;
  ctx.fillText(formatScore(state.score), 20, 60);

  // HI — next to score.
  ctx.fillStyle = PALETTE.hudLabel;
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText('HI', 268, 22);
  ctx.fillStyle = PALETTE.hudValue;
  ctx.font = `bold 28px ${FONT}`;
  ctx.fillText(formatScore(state.hi), 268, 58);

  // WAVE — dead centre.
  ctx.fillStyle = PALETTE.hudLabel;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('WAVE', W / 2, 22);
  ctx.fillStyle = PALETTE.hudValue;
  ctx.font = `bold 32px ${FONT}`;
  ctx.fillText(String(state.wave).padStart(2, '0'), W / 2, 60);

  // Risk badge: SPAN x2 capsule, gold on black — visible at 0.22x.
  if (state.mult >= 2 || tetherIsLongNow(state)) {
    const label = state.mult >= 5 ? `x${state.mult} RISK` : 'SPAN x2';
    ctx.font = `bold 22px ${FONT}`;
    const tw = ctx.measureText(label).width + 28;
    const bx = W / 2 + 70;
    const by = 20;
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.roundRect(bx, by, tw, 34, 17);
    ctx.fill();
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.fillText(label, bx + tw / 2, by + 25);
  }

  // MULT — right of centre.
  const multColor = state.mult >= 5 ? '#ffe066' : '#00f0ff';
  ctx.fillStyle = multColor;
  ctx.font = `bold 30px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(`x${state.mult}`, W - 330, 58);
  ctx.fillStyle = PALETTE.hudLabel;
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText('MULT', W - 330, 22);

  // LIVES — 3 solid core icons, 24px diameter, plus CR 01 badge + [M] speaker.
  ctx.textAlign = 'left';
  for (let i = 0; i < 3; i++) {
    const lx = W - 300 + i * 30;
    const ly = 44;
    ctx.beginPath();
    ctx.arc(lx, ly, 12, 0, Math.PI * 2);
    ctx.fillStyle = i < state.lives ? '#ffffff' : '#2b3958';
    ctx.fill();
    ctx.strokeStyle = i < state.lives ? '#00f0ff' : '#2b3958';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.hudLabel;
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText('LIVES', W - 300, 22);
  ctx.fillStyle = '#ffe066';
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText(`CR ${String(state.credits).padStart(2, '0')}`, W - 196, 58);
  // Mute indicator: speaker box, struck through when muted.
  ctx.strokeStyle = state.muted ? '#ff3355' : '#00f0ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(W - 92, 30, 30, 30);
  ctx.fillStyle = state.muted ? '#ff3355' : '#00f0ff';
  ctx.font = `bold 20px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(state.muted ? 'X' : 'M', W - 77, 52);
  ctx.textAlign = 'left';

  // Boss HP bar, directly under the HUD.
  if (state.boss) {
    const bw = 420;
    const bx = (W - bw) / 2;
    const by = H + 8;
    ctx.fillStyle = '#0d1326';
    ctx.fillRect(bx, by, bw, 14);
    ctx.fillStyle = '#ff2ef5';
    ctx.fillRect(bx, by, bw * Math.max(0, state.boss.hp / state.boss.maxHp), 14);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('BOSS · PRISM CORE', W / 2, by + 30);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

function tetherIsLongNow(state) {
  return Math.hypot(state.core.x - state.anchor.x, state.core.y - state.anchor.y) >= 420;
}

export function renderTitleScreen(ctx, state) {
  const W = ARENA_CONFIG.width;
  ctx.save();
  // Dimmer only behind the text blocks (max 28%): the attract bot stays visible.
  ctx.fillStyle = 'rgba(4, 6, 12, 0.28)';
  ctx.beginPath();
  ctx.roundRect(W / 2 - 330, 150, 660, 250, 18);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(W / 2 - 330, 470, 660, 110, 18);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#00f0ff';
  ctx.font = `bold 72px ${FONT}`;
  ctx.fillText('TETHER SNAP', W / 2, 252);
  ctx.fillStyle = '#ffd43b';
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillText('DRAG THE LINE · SNAP TO SLICE', W / 2, 306);
  ctx.fillStyle = PALETTE.hudValue;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('CUT EVERY ENEMY ON THE LINE — THEN THE ANCHOR JUMPS TO YOU', W / 2, 352);
  const blink = Math.floor(state.timeMs / 450) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText('PRESS SPACE OR CLICK TO START', W / 2, 522);
  }
  ctx.fillStyle = PALETTE.hudLabel;
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText('WASD/ARROWS MOVE · SPACE/CLICK SNAP · P PAUSE · M MUTE', W / 2, 560);
  ctx.restore();
}

export function renderGameOverOverlay(ctx, state) {
  const W = ARENA_CONFIG.width;
  ctx.save();
  // Dim the arena at most 25% so the frozen death frame stays readable.
  ctx.fillStyle = 'rgba(4, 6, 12, 0.25)';
  ctx.fillRect(0, ARENA_CONFIG.hudHeight, W, 720 - ARENA_CONFIG.hudHeight);
  // Compact panel on the side opposite the death point, <= 25% of the arena.
  const deathLeft = state.death && state.death.x < W / 2;
  const pw = 440;
  const ph = 330;
  const px = deathLeft ? W - pw - 40 : 40;
  const py = 200;
  ctx.fillStyle = '#0d1326';
  ctx.strokeStyle = '#ff3355';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.rect(px, py, pw, ph);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  const cx = px + pw / 2;
  ctx.fillStyle = '#ff3355';
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillText('GAME OVER', cx, py + 62);
  ctx.fillStyle = PALETTE.hudLabel;
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText('FINAL SCORE', cx, py + 100);
  ctx.fillStyle = '#ffe066';
  ctx.font = `bold 38px ${FONT}`;
  ctx.fillText(formatScore(state.score), cx, py + 146);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillStyle = '#ff8a8a';
  ctx.fillRect(px + 18, py + 168, pw - 36, 30);
  ctx.fillStyle = '#1a0505';
  ctx.fillText(`CAUSE: ${state.death ? state.death.cause : 'UNKNOWN'}`, cx, py + 189);
  // Three metrics on one horizontal row.
  ctx.fillStyle = PALETTE.hudLabel;
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillText('MAX WAVE', cx - 140, py + 232);
  ctx.fillText('BEST MULT', cx, py + 232);
  ctx.fillText('CUT', cx + 140, py + 232);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillText(String(state.wave).padStart(2, '0'), cx - 140, py + 262);
  ctx.fillText(`x${Math.max(1, state.stats.bestMult)}`, cx, py + 262);
  ctx.fillText(String(state.stats.cuts), cx + 140, py + 262);
  const blink = Math.floor(state.timeMs / 450) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#00f0ff';
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('[SPACE] INSTANT RETRY', cx, py + 306);
  }
  ctx.restore();
}

export function renderPauseOverlay(ctx, state) {
  const W = ARENA_CONFIG.width;
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 12, 0.45)';
  ctx.fillRect(0, ARENA_CONFIG.hudHeight, W, 720 - ARENA_CONFIG.hudHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 52px ${FONT}`;
  ctx.fillText('PAUSED', W / 2, 360);
  ctx.fillStyle = '#00f0ff';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText('PRESS P TO RESUME', W / 2, 410);
  ctx.restore();
  void state;
}

export function renderWaveBanner(ctx, state) {
  if (state.waveBannerMs <= 0) return;
  const W = ARENA_CONFIG.width;
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.waveBannerMs / 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe066';
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillText(state.waveBannerText, W / 2, 190);
  ctx.restore();
}
