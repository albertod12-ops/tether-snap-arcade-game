// TETHER SNAP HUD: 72px arcade bar, title screen, game-over panel. All type >= 15px.
import { ARENA_CONFIG, PALETTE } from './config.js';
import { formatScore } from './state.js';

const FONT = "ui-monospace, 'Cascadia Mono', Menlo, Consolas, monospace";

function hearts(lives) {
  let s = '';
  for (let i = 0; i < 3; i++) s += i < lives ? '♥' : '♡';
  return s;
}

export function renderArcadeHud(ctx, state) {
  const W = ARENA_CONFIG.width;
  ctx.save();
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(0, 0, W, ARENA_CONFIG.hudHeight);
  ctx.fillStyle = PALETTE.hudLine;
  ctx.fillRect(0, ARENA_CONFIG.hudHeight - 2, W, 2);

  ctx.textBaseline = 'alphabetic';
  // SCORE — big, left.
  ctx.fillStyle = PALETTE.hudLabel;
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('SCORE', 20, 24);
  ctx.fillStyle = PALETTE.hudValue;
  ctx.font = `bold 36px ${FONT}`;
  ctx.fillText(formatScore(state.score), 20, 60);

  // HI — next to score.
  ctx.fillStyle = PALETTE.hudLabel;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('HI', 300, 24);
  ctx.fillStyle = PALETTE.hudValue;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText(formatScore(state.hi), 300, 58);

  // WAVE — dead centre.
  ctx.fillStyle = PALETTE.hudLabel;
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('WAVE', W / 2, 24);
  ctx.fillStyle = PALETTE.hudValue;
  ctx.font = `bold 36px ${FONT}`;
  ctx.fillText(String(state.wave).padStart(2, '0'), W / 2, 60);

  // MULT badge + LIVES + CREDITS — right.
  const multColor = state.mult >= 5 ? '#ffe066' : '#00f0ff';
  ctx.fillStyle = multColor;
  ctx.font = `bold 26px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(`x${state.mult}`, W - 330, 58);
  ctx.fillStyle = PALETTE.hudLabel;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('MULT', W - 330, 24);

  ctx.fillStyle = state.lives === 1 ? '#ff3355' : '#ff5c7a';
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(hearts(state.lives), W - 190, 58);
  ctx.fillStyle = PALETTE.hudLabel;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('LIVES', W - 190, 24);

  ctx.fillStyle = PALETTE.hudLabel;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('CREDITS', W - 96, 24);
  ctx.fillStyle = PALETTE.hudValue;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText(String(state.credits).padStart(2, '0'), W - 96, 58);

  ctx.restore();
}

export function renderTitleScreen(ctx, state) {
  const W = ARENA_CONFIG.width;
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 12, 0.72)';
  ctx.fillRect(0, ARENA_CONFIG.hudHeight, W, 720 - ARENA_CONFIG.hudHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#00f0ff';
  ctx.font = `bold 88px ${FONT}`;
  ctx.fillText('TETHER', W / 2, 268);
  ctx.fillStyle = '#ffd43b';
  ctx.font = `bold 88px ${FONT}`;
  ctx.fillText('SNAP', W / 2, 356);
  ctx.fillStyle = PALETTE.hudValue;
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillText('MOVE  →  STRETCH  →  SPACE TO SNAP', W / 2, 428);
  ctx.fillStyle = PALETTE.hudLabel;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('CUT EVERY ENEMY ON THE LINE — THEN THE ANCHOR JUMPS TO YOU', W / 2, 466);
  const blink = Math.floor(state.timeMs / 450) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 28px ${FONT}`;
    ctx.fillText('PRESS SPACE / CLICK TO PLAY', W / 2, 548);
  }
  ctx.fillStyle = PALETTE.hudLabel;
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText('WASD / ARROWS MOVE  ·  100 WAVES  ·  GRAZE TO RAISE x8', W / 2, 606);
  ctx.restore();
}

export function renderGameOverOverlay(ctx, state) {
  const W = ARENA_CONFIG.width;
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 12, 0.66)';
  ctx.fillRect(0, ARENA_CONFIG.hudHeight, W, 720 - ARENA_CONFIG.hudHeight);
  // Panel.
  ctx.fillStyle = '#0d1326';
  ctx.strokeStyle = '#ff3355';
  ctx.lineWidth = 3;
  const pw = 760;
  const ph = 380;
  const px = (W - pw) / 2;
  const py = 168;
  ctx.beginPath();
  ctx.rect(px, py, pw, ph);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff3355';
  ctx.font = `bold 76px ${FONT}`;
  ctx.fillText('GAME OVER', W / 2, py + 96);
  ctx.fillStyle = PALETTE.hudLabel;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('FINAL SCORE', W / 2, py + 148);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 46px ${FONT}`;
  ctx.fillText(formatScore(state.score), W / 2, py + 202);
  ctx.fillStyle = PALETTE.hudLabel;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText(`BEST  ${formatScore(state.hi)}    WAVE  ${String(state.wave).padStart(2, '0')}`, W / 2, py + 246);
  ctx.fillStyle = '#ffe066';
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillText(`CAUSE: ${state.death ? state.death.cause : 'UNKNOWN'}`, W / 2, py + 292);
  const blink = Math.floor(state.timeMs / 450) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('PRESS R / SPACE — INSTANT RESTART', W / 2, py + 342);
  }
  ctx.restore();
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
