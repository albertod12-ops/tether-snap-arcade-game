// TETHER SNAP enemies: Chaser, Dasher (telegraph + lunge), Splitter, Anchor-Hunter.
import { ARENA_CONFIG, WAVE_TUNING } from './config.js';

export function makeEnemy(type, x, y, wave) {
  const base = { type, x, y, vx: 0, vy: 0, angle: 0, state: 'chase', stateT: 0, lockX: 0, lockY: 0, grazeAtMs: 0, warned: false };
  if (type === 'chaser') {
    // v3 onboarding ramp: waves 1-4 use the gentler early speeds; wave 5+
    // keeps the v2 formula so the late game is untouched.
    const speed = wave <= 4
      ? WAVE_TUNING.earlyChaserSpeed[wave - 1]
      : Math.min(WAVE_TUNING.chaserSpeed + wave * WAVE_TUNING.chaserSpeedPerWave, WAVE_TUNING.chaserSpeedCap);
    return { ...base, r: 30, speed };
  }
  if (type === 'dasher') return { ...base, r: 30, speed: 60 };
  if (type === 'splitter') return { ...base, r: 32, speed: WAVE_TUNING.splitterSpeed };
  if (type === 'hunter') return { ...base, r: 28, speed: WAVE_TUNING.hunterSpeed + wave * WAVE_TUNING.hunterSpeedPerWave };
  return { ...base, r: 30, speed: 60 };
}

export function spawnEnemy(state, type, x, y) {
  const enemy = makeEnemy(type, x, y, state.wave);
  state.enemies.push(enemy);
  // Spawn warning ring: a pulsing 36px ring for 0.8s so no death feels unfair.
  if (state.spawnWarnings) {
    state.spawnWarnings.push({ x, y, lifeMs: 800, maxLifeMs: 800, color: '#ffe600' });
  }
  return enemy;
}

// Pick a spawn point on an arena edge, clear of the core and the anchor.
export function edgeSpawnPoint(state) {
  const cfg = ARENA_CONFIG;
  for (let tries = 0; tries < 12; tries++) {
    const side = Math.floor(state.rng() * 4);
    let x = cfg.arenaLeft + 40;
    let y = cfg.arenaTop + 40;
    if (side === 0) { x = cfg.arenaLeft + 30 + state.rng() * (cfg.arenaRight - cfg.arenaLeft - 60); y = cfg.arenaTop + 24; }
    if (side === 1) { x = cfg.arenaLeft + 30 + state.rng() * (cfg.arenaRight - cfg.arenaLeft - 60); y = cfg.arenaBottom - 24; }
    if (side === 2) { x = cfg.arenaLeft + 24; y = cfg.arenaTop + 30 + state.rng() * (cfg.arenaBottom - cfg.arenaTop - 60); }
    if (side === 3) { x = cfg.arenaRight - 24; y = cfg.arenaTop + 30 + state.rng() * (cfg.arenaBottom - cfg.arenaTop - 60); }
    const farCore = Math.hypot(x - state.core.x, y - state.core.y) > 190;
    const farAnchor = Math.hypot(x - state.anchor.x, y - state.anchor.y) > 130;
    if (farCore && farAnchor) return { x, y };
  }
  return { x: cfg.arenaLeft + 40, y: cfg.arenaTop + 40 };
}

// Dasher telegraphs: aim (laser locks), dash (fast lunge), recover (slow drift).
export function advanceEnemyTelegraphs(state, dtMs) {
  for (const enemy of state.enemies) {
    if (enemy.type !== 'dasher') continue;
    enemy.stateT += dtMs;
    if (enemy.state === 'chase' && enemy.stateT >= 700) {
      enemy.state = 'aim';
      enemy.stateT = 0;
      enemy.warned = false;
    } else if (enemy.state === 'aim') {
      if (!enemy.warned) {
        enemy.warned = true;
        state.audioWarn = true;
      }
      if (enemy.stateT >= WAVE_TUNING.dasherAimMs) {
        const dx = state.core.x - enemy.x;
        const dy = state.core.y - enemy.y;
        const len = Math.hypot(dx, dy) || 1;
        enemy.lockX = dx / len;
        enemy.lockY = dy / len;
        enemy.state = 'dash';
        enemy.stateT = 0;
      }
    } else if (enemy.state === 'dash' && enemy.stateT >= WAVE_TUNING.dasherDashMs) {
      enemy.state = 'recover';
      enemy.stateT = 0;
    } else if (enemy.state === 'recover' && enemy.stateT >= WAVE_TUNING.dasherRecoverMs) {
      enemy.state = 'chase';
      enemy.stateT = 0;
    }
  }
}

export function updateEnemies(state, dtMs) {
  const dt = dtMs / 1000;
  const cfg = ARENA_CONFIG;
  const all = [...state.enemies, ...state.minis];
  for (const enemy of all) {
    if (enemy.type === 'chaser' || enemy.type === 'splitter' || enemy.type === 'mini') {
      const dx = state.core.x - enemy.x;
      const dy = state.core.y - enemy.y;
      const len = Math.hypot(dx, dy) || 1;
      const speed = enemy.type === 'mini' ? WAVE_TUNING.miniSpeed : enemy.speed;
      enemy.vx += (dx / len) * speed * 3.2 * dt;
      enemy.vy += (dy / len) * speed * 3.2 * dt;
      enemy.vx *= Math.pow(0.12, dt);
      enemy.vy *= Math.pow(0.12, dt);
      const vLen = Math.hypot(enemy.vx, enemy.vy) || 1;
      const cap = speed * 1.35;
      if (vLen > cap) {
        enemy.vx = (enemy.vx / vLen) * cap;
        enemy.vy = (enemy.vy / vLen) * cap;
      }
      enemy.angle = Math.atan2(enemy.vy, enemy.vx);
    } else if (enemy.type === 'dasher') {
      if (enemy.state === 'aim') {
        enemy.vx *= Math.pow(0.05, dt);
        enemy.vy *= Math.pow(0.05, dt);
        enemy.angle = Math.atan2(state.core.y - enemy.y, state.core.x - enemy.x);
      } else if (enemy.state === 'dash') {
        enemy.vx = enemy.lockX * WAVE_TUNING.dasherDashSpeed;
        enemy.vy = enemy.lockY * WAVE_TUNING.dasherDashSpeed;
        enemy.angle = Math.atan2(enemy.vy, enemy.vx);
      } else {
        const dx = state.core.x - enemy.x;
        const dy = state.core.y - enemy.y;
        const len = Math.hypot(dx, dy) || 1;
        enemy.vx += (dx / len) * enemy.speed * 2 * dt;
        enemy.vy += (dy / len) * enemy.speed * 2 * dt;
        enemy.vx *= Math.pow(0.2, dt);
        enemy.vy *= Math.pow(0.2, dt);
      }
    } else if (enemy.type === 'hunter') {
      const dx = state.anchor.x - enemy.x;
      const dy = state.anchor.y - enemy.y;
      const len = Math.hypot(dx, dy) || 1;
      enemy.vx = (dx / len) * enemy.speed;
      enemy.vy = (dy / len) * enemy.speed;
      enemy.angle += dt * 2.4;
    }
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;
    // Enemies stay inside the arena; they slide along the walls instead of leaving.
    if (enemy.x < cfg.arenaLeft + enemy.r) { enemy.x = cfg.arenaLeft + enemy.r; enemy.vx = Math.abs(enemy.vx) * 0.5; }
    if (enemy.x > cfg.arenaRight - enemy.r) { enemy.x = cfg.arenaRight - enemy.r; enemy.vx = -Math.abs(enemy.vx) * 0.5; }
    if (enemy.y < cfg.arenaTop + enemy.r) { enemy.y = cfg.arenaTop + enemy.r; enemy.vy = Math.abs(enemy.vy) * 0.5; }
    if (enemy.y > cfg.arenaBottom - enemy.r) { enemy.y = cfg.arenaBottom - enemy.r; enemy.vy = -Math.abs(enemy.vy) * 0.5; }
    if (enemy.type === 'splitter') enemy.angle += dt * 1.2;
  }
}
