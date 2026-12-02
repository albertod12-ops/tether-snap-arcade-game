// TETHER SNAP effects: static-camera juice — slash ribbons, shockwave rings,
// split debris halves, and the player's afterimage trail. All of it is drawn
// for 120-250ms so a still frame still reads the impact.
import { ARENA_CONFIG } from './config.js';

const MAX_PARTICLES = 90;

// A bright slash ribbon along the snap line, plus two expanding shockwaves.
export function spawnSnapEffects(state, ax, ay, bx, by, cutCount) {
  state.slashRibbons.push({ ax, ay, bx, by, lifeMs: 240, maxLifeMs: 240 });
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  state.shockwaves.push({ x: mx, y: my, r: 12, maxR: 110, lifeMs: 300, maxLifeMs: 300 });
  state.shockwaves.push({ x: bx, y: by, r: 8, maxR: 80, lifeMs: 240, maxLifeMs: 240 });
  void cutCount;
}

// A cut enemy splits into 2 geometric halves plus 14-18 sharp particles.
export function spawnCutDebris(state, enemy) {
  const color = enemyColor(enemy.type);
  for (const dir of [-1, 1]) {
    state.debris.push({
      x: enemy.x,
      y: enemy.y,
      vx: dir * 160,
      vy: -90,
      rot: 0,
      rotV: dir * 6,
      lifeMs: 260,
      maxLifeMs: 260,
      size: enemy.r * 0.9,
      color,
      half: dir,
    });
  }
  const n = 14 + Math.floor(state.rng() * 5);
  for (let i = 0; i < n; i++) {
    const a = state.rng() * Math.PI * 2;
    const speed = 80 + state.rng() * 260;
    state.particles.push({
      x: enemy.x,
      y: enemy.y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      lifeMs: 400 + state.rng() * 250,
      maxLifeMs: 650,
      size: 3 + state.rng() * 4,
      color,
      shape: 'shard',
    });
  }
  // Hard cap: a multi-cut never becomes a neon fog.
  if (state.particles.length > MAX_PARTICLES) {
    state.particles.splice(0, state.particles.length - MAX_PARTICLES);
  }
}

function enemyColor(type) {
  if (type === 'dasher') return '#ff8a00';
  if (type === 'splitter') return '#ff2ef5';
  if (type === 'hunter') return '#ffe600';
  if (type === 'mini') return '#ff5c7a';
  return '#ff2e54';
}

// Four fading silhouettes trail the core so motion reads in a still frame.
export function updateTrail(state) {
  state.trail.unshift({ x: state.core.x, y: state.core.y });
  if (state.trail.length > 4) state.trail.pop();
}

export function updateEffects(state, dtMs) {
  const dt = dtMs / 1000;
  for (const r of state.slashRibbons) r.lifeMs -= dtMs;
  state.slashRibbons = state.slashRibbons.filter((r) => r.lifeMs > 0);
  for (const s of state.shockwaves) {
    s.lifeMs -= dtMs;
    s.r = s.maxR * (1 - Math.max(0, s.lifeMs) / s.maxLifeMs);
  }
  state.shockwaves = state.shockwaves.filter((s) => s.lifeMs > 0);
  for (const d of state.debris) {
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vy += 500 * dt;
    d.rot += d.rotV * dt;
    d.lifeMs -= dtMs;
  }
  state.debris = state.debris.filter((d) => d.lifeMs > 0);
  for (const w of state.spawnWarnings) w.lifeMs -= dtMs;
  state.spawnWarnings = state.spawnWarnings.filter((w) => w.lifeMs > 0);
  void ARENA_CONFIG;
}
