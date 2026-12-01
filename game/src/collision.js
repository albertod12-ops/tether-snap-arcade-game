// TETHER SNAP hazards: core hits, tether severs, hunter overruns, grazes.
import { ARENA_CONFIG } from './config.js';
import { checkTetherSever } from './tether.js';
import { applyGrazeBonus } from './scoring.js';

export function typeLabel(type) {
  if (type === 'chaser') return 'CHASER';
  if (type === 'dasher') return 'DASHER';
  if (type === 'splitter') return 'SPLITTER';
  if (type === 'hunter') return 'ANCHOR-HUNTER';
  if (type === 'mini') return 'MINI';
  return 'ENEMY';
}

// One hazard pass per frame. Returns a death {cause, x, y} or null.
export function resolveHazards(state) {
  if (state.nowMs < state.core.invulnUntilMs) return null;
  const core = state.core;
  for (const enemy of [...state.enemies, ...state.minis]) {
    const d = Math.hypot(enemy.x - core.x, enemy.y - core.y);
    if (d < core.r + enemy.r - 4) {
      return { cause: `CORE HIT BY ${typeLabel(enemy.type)}`, x: core.x, y: core.y };
    }
    // Graze: close enough to feel, far enough to live — once per enemy per second.
    if (d < core.r + enemy.r + ARENA_CONFIG.grazeGap && state.nowMs - enemy.grazeAtMs > 1000) {
      enemy.grazeAtMs = state.nowMs;
      applyGrazeBonus(state, enemy);
      state.audioGraze = true;
    }
  }
  const sever = checkTetherSever(state);
  if (sever !== null) {
    return { cause: `TETHER SEVERED BY ${typeLabel(sever.enemy.type)}`, x: sever.x, y: sever.y };
  }
  for (const enemy of state.enemies) {
    if (enemy.type !== 'hunter') continue;
    if (Math.hypot(enemy.x - state.anchor.x, enemy.y - state.anchor.y) < 26) {
      return { cause: 'ANCHOR OVERRUN BY ANCHOR-HUNTER', x: state.anchor.x, y: state.anchor.y };
    }
  }
  return null;
}

// Record the death: red impact ring, hitstop freeze, and a short screen shake.
export function recordDeathCause(state, death) {
  state.death = { cause: death.cause, x: death.x, y: death.y };
  state.hitstopUntilMs = state.nowMs + ARENA_CONFIG.hitstopMs;
  state.shakeMs = 260;
  for (let i = 0; i < 22; i++) {
    const a = state.rng() * Math.PI * 2;
    const speed = 80 + state.rng() * 260;
    state.particles.push({
      x: death.x,
      y: death.y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      lifeMs: 500 + state.rng() * 300,
      maxLifeMs: 800,
      size: 3 + state.rng() * 4,
      color: '#ff2244',
      shape: 'shard',
    });
  }
}
