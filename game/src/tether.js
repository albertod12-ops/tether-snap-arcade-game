// TETHER SNAP tether: snap geometry, anchor relocation, sever detection.
import { ARENA_CONFIG } from './config.js';
import { awardMultiCutScore } from './scoring.js';

// Distance from a point to the segment AB (0 when the projection falls past an end).
export function distPointToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  let t = 0;
  if (lenSq > 0) {
    t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
  }
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

export function tetherLength(state) {
  return Math.hypot(state.core.x - state.anchor.x, state.core.y - state.anchor.y);
}

export function tetherIsLong(state) {
  return tetherLength(state) >= ARENA_CONFIG.longSpanPx;
}

// SNAP: cut every enemy the tether crosses, score the multi-cut, move the anchor here.
export function executeTetherSnap(state) {
  const now = state.nowMs;
  if (now < state.snap.cooldownUntilMs) return { cuts: 0, gained: 0, spanLong: false };
  const spanLong = tetherIsLong(state);
  const ax = state.anchor.x;
  const ay = state.anchor.y;
  const bx = state.core.x;
  const by = state.core.y;
  const cut = [];
  for (const enemy of state.enemies) {
    if (distPointToSegment(enemy.x, enemy.y, ax, ay, bx, by) <= enemy.r + ARENA_CONFIG.snapCutWidth) {
      cut.push(enemy);
    }
  }
  for (const mini of state.minis) {
    if (distPointToSegment(mini.x, mini.y, ax, ay, bx, by) <= mini.r + ARENA_CONFIG.snapCutWidth) {
      cut.push(mini);
    }
  }
  state.enemies = state.enemies.filter((e) => !cut.includes(e));
  state.minis = state.minis.filter((m) => !cut.includes(m));
  // A cut splitter bursts into two fast minis: the cut pays, the mess stays.
  for (const enemy of cut) {
    if (enemy.type === 'splitter') {
      for (const dir of [-1, 1]) {
        state.minis.push({
          type: 'mini',
          x: enemy.x + dir * 14,
          y: enemy.y,
          vx: dir * 120,
          vy: -60,
          r: 10,
          angle: 0,
          state: 'chase',
          stateT: 0,
          grazeAtMs: 0,
        });
      }
    }
    spawnCutBurst(state, enemy);
  }
  const gained = awardMultiCutScore(state, cut.length, spanLong);
  state.snap.active = true;
  state.snap.untilMs = now + ARENA_CONFIG.snapFlashMs;
  state.snap.cooldownUntilMs = now + ARENA_CONFIG.snapCooldownMs;
  state.snap.cuts = cut.length;
  state.anchor.x = state.core.x;
  state.anchor.y = state.core.y;
  state.anchorMovedAtMs = now;
  state.stats.snaps += 1;
  return { cuts: cut.length, gained, spanLong };
}

function spawnCutBurst(state, enemy) {
  for (let i = 0; i < 10; i++) {
    const a = state.rng() * Math.PI * 2;
    const speed = 60 + state.rng() * 180;
    state.particles.push({
      x: enemy.x,
      y: enemy.y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      lifeMs: 450 + state.rng() * 250,
      maxLifeMs: 700,
      size: 3 + state.rng() * 3,
      color: enemyColor(enemy.type),
      shape: 'shard',
    });
  }
}

function enemyColor(type) {
  if (type === 'dasher') return '#ff8c1a';
  if (type === 'splitter') return '#f038ff';
  if (type === 'hunter') return '#ffe600';
  return '#ff3355';
}

// An enemy crossing the stretched tether severs it: death, unless the snap just fired.
export function checkTetherSever(state) {
  if (state.nowMs < state.snap.untilMs) return null;
  if (state.nowMs - state.anchorMovedAtMs < ARENA_CONFIG.anchorGraceMs) return null;
  const ax = state.anchor.x;
  const ay = state.anchor.y;
  const bx = state.core.x;
  const by = state.core.y;
  for (const enemy of [...state.enemies, ...state.minis]) {
    const d = distPointToSegment(enemy.x, enemy.y, ax, ay, bx, by);
    if (d <= enemy.r + ARENA_CONFIG.tetherSeverGap) {
      return { enemy, x: enemy.x, y: enemy.y };
    }
  }
  return null;
}
