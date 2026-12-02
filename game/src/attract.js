// TETHER SNAP attract mode: a real bot plays behind the title screen — it
// orbits the core around the anchor, lures enemies onto the tether line, and
// fires genuine SNAPs every 1.8 seconds, so the title feels like a live cabinet.
import { executeTetherSnap } from './tether.js';
import { makeEnemy } from './enemies.js';
import { ARENA_CONFIG } from './config.js';

const ATTRACT_ENEMIES = [
  ['chaser', 300, 220],
  ['chaser', 880, 200],
  ['chaser', 900, 560],
  ['dasher', 860, 560],
  ['dasher', 210, 210],
  ['splitter', 880, 200],
  ['splitter', 260, 600],
  ['chaser', 480, 180],
  ['chaser', 700, 620],
  ['hunter', 980, 330],
  ['chaser', 180, 420],
  ['splitter', 640, 580],
];

export function seedAttractEnemies(state) {
  state.enemies = [];
  for (const [type, x, y] of ATTRACT_ENEMIES) {
    const e = makeEnemy(type, x, y, 4);
    e.state = 'chase';
    if (type === 'dasher') {
      e.state = 'aim';
      e.stateT = 400;
      e.warned = true;
    }
    state.enemies.push(e);
  }
}

export function updateAttractBot(state, dtMs) {
  state.attract.t += dtMs;
  const t = state.attract.t / 1000;
  // Orbit the core around the anchor on a slow Lissajous path.
  const cx = 576 + Math.cos(t * 0.55) * 260;
  const cy = 396 + Math.sin(t * 0.8) * 150;
  const ax = 576 + Math.cos(t * 0.55 + 2.4) * 200;
  const ay = 396 + Math.sin(t * 0.8 + 2.4) * 120;
  // Ease toward the orbit target so the motion reads as steering, not teleport.
  state.core.x += (cx - state.core.x) * 0.06;
  state.core.y += (cy - state.core.y) * 0.06;
  state.anchor.x += (ax - state.anchor.x) * 0.06;
  state.anchor.y += (ay - state.anchor.y) * 0.06;
  if (state.enemies.length === 0) seedAttractEnemies(state);
  for (const e of state.enemies) e.angle += (dtMs / 1000) * 0.5;
  // A real SNAP every 1.8s: the line is live, cuts are real, the anchor jumps.
  // Scoring is rolled back: the title screen must never show a fake score.
  state.attract.snapTimerMs += dtMs;
  if (state.attract.snapTimerMs >= 1800) {
    state.attract.snapTimerMs = 0;
    const before = state.enemies.length;
    const savedScore = state.score;
    const savedMult = state.mult;
    executeTetherSnap(state);
    state.score = savedScore;
    state.mult = savedMult;
    state.popups = state.popups.filter((p) => !p.text.startsWith('+') && p.text !== 'SPAN x2');
    // Re-seed the demo field so the attract loop never runs dry.
    if (state.enemies.length < 6 && before > 0) seedAttractEnemies(state);
  }
  // Keep the bot inside the arena.
  state.core.x = Math.max(ARENA_CONFIG.arenaLeft + state.core.r, Math.min(ARENA_CONFIG.arenaRight - state.core.r, state.core.x));
  state.core.y = Math.max(ARENA_CONFIG.arenaTop + state.core.r, Math.min(ARENA_CONFIG.arenaBottom - state.core.r, state.core.y));
}
