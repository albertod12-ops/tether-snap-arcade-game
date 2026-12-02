// TETHER SNAP boss: PRISM CORE — a spinning crystal core behind 3 shield
// segments with 2 glowing gaps. Cut through a gap to wound the core.
import { ARENA_CONFIG, BOSS_TUNING } from './config.js';
import { distPointToSegment } from './tether.js';

export function createBoss(state) {
  return {
    type: 'boss',
    x: 690,
    y: 390,
    r: BOSS_TUNING.radius,
    hp: BOSS_TUNING.hp,
    maxHp: BOSS_TUNING.hp,
    rot: 0,
    vx: 0,
    vy: 0,
    laserT: 0,
    laserActive: false,
    laserAngles: [0.5, 2.6],
    angle: 0,
    state: 'chase',
    stateT: 0,
    lockX: 0,
    lockY: 0,
    grazeAtMs: 0,
    warned: false,
    speed: 26,
  };
}

// Gaps are fixed in the boss's rotating frame: two 55-degree openings whose
// colour matches the tether energy (cyan/gold), so the rule reads instantly.
// Ring layout: segment, gap, segment, gap, segment = 360 degrees exactly.
export function bossGapAngles(boss) {
  const gap = (BOSS_TUNING.gapDegrees * Math.PI) / 180;
  const seg = ((Math.PI * 2) - 2 * gap) / 3;
  const c1 = boss.rot + seg + gap / 2;
  const c2 = boss.rot + 2 * seg + (3 * gap) / 2;
  return [
    { from: c1 - gap / 2, to: c1 + gap / 2 },
    { from: c2 - gap / 2, to: c2 + gap / 2 },
  ];
}

export function bossSegmentAngles(boss) {
  const gap = (BOSS_TUNING.gapDegrees * Math.PI) / 180;
  const seg = ((Math.PI * 2) - 2 * gap) / 3;
  return [
    { from: boss.rot, to: boss.rot + seg },
    { from: boss.rot + seg + gap, to: boss.rot + 2 * seg + gap },
    { from: boss.rot + 2 * seg + 2 * gap, to: boss.rot + 3 * seg + 2 * gap },
  ];
}

function angleInGaps(angle, boss) {
  const twoPi = Math.PI * 2;
  const norm = ((angle % twoPi) + twoPi) % twoPi;
  for (const g of bossGapAngles(boss)) {
    let a = ((g.from % twoPi) + twoPi) % twoPi;
    let b = ((g.to % twoPi) + twoPi) % twoPi;
    if (a <= b ? norm >= a && norm <= b : norm >= a || norm <= b) return true;
  }
  return false;
}

// The boss drifts slowly, spins its shield, and cycles radial laser telegraphs.
export function updateBoss(state, dtMs) {
  const boss = state.boss;
  if (!boss) return;
  const dt = dtMs / 1000;
  boss.rot += dt * 0.45;
  boss.laserT += dtMs;
  const cycle = boss.laserT % 3000;
  boss.laserActive = cycle >= 1400 && cycle < 2200;
  // Slow drift toward the arena centre keeps the fight in the open.
  const dx = 576 - boss.x;
  const dy = 396 - boss.y;
  const len = Math.hypot(dx, dy) || 1;
  boss.x += (dx / len) * boss.speed * dt;
  boss.y += (dy / len) * boss.speed * dt;
  boss.x = Math.max(ARENA_CONFIG.arenaLeft + 120, Math.min(ARENA_CONFIG.arenaRight - 120, boss.x));
  boss.y = Math.max(ARENA_CONFIG.arenaTop + 120, Math.min(ARENA_CONFIG.arenaBottom - 120, boss.y));
  boss.angle = boss.rot;
}

// A snap that crosses the boss: through a gap it wounds the core, through a
// shield segment it sparks and bounces off. Returns 'core' | 'shield' | null.
export function snapHitsBoss(state, ax, ay, bx, by) {
  const boss = state.boss;
  if (!boss) return null;
  const d = distPointToSegment(boss.x, boss.y, ax, ay, bx, by);
  if (d > boss.r + 14) return null;
  // Where the tether enters the shield ring decides the angle: the point on
  // the segment 96px out from the boss centre, on the anchor side.
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const mx = boss.x - ax;
  const my = boss.y - ay;
  const tClosest = Math.max(0, Math.min(len, mx * ux + my * uy));
  const dc = Math.hypot(boss.x - (ax + ux * tClosest), boss.y - (ay + uy * tClosest));
  const half = Math.sqrt(Math.max(0, 96 * 96 - dc * dc));
  let tEntry = tClosest - half;
  if (tEntry < 0) tEntry = tClosest + half;
  const tExit = tClosest + half;
  // The tether crosses the ring twice (entry + exit): a gap on either side
  // lets the cut through to the core.
  for (const t of [tEntry, tExit]) {
    const ex = ax + ux * t;
    const ey = ay + uy * t;
    if (angleInGaps(Math.atan2(ey - boss.y, ex - boss.x), boss)) {
      boss.hp -= BOSS_TUNING.hitDamage;
      state.popups.push({
        x: boss.x,
        y: boss.y - boss.r - 30,
        text: 'CORE HIT!',
        lifeMs: 1000,
        maxLifeMs: 1000,
        color: '#ffe066',
        size: 40,
      });
      state.score += 800 * state.mult;
      return 'core';
    }
  }
  state.popups.push({
    x: boss.x,
    y: boss.y - boss.r - 30,
    text: 'SHIELDED',
    lifeMs: 700,
    maxLifeMs: 700,
    color: '#9bb0d4',
    size: 26,
  });
  return 'shield';
}

// Boss death: big score, a shockwave, and the wave can finally clear.
export function killBoss(state) {
  const boss = state.boss;
  if (!boss) return;
  state.score += BOSS_TUNING.score * state.mult;
  state.popups.push({
    x: boss.x,
    y: boss.y - 90,
    text: `+${(BOSS_TUNING.score * state.mult).toLocaleString('en-US')} BOSS DOWN!`,
    lifeMs: 1400,
    maxLifeMs: 1400,
    color: '#ffe066',
    size: 44,
  });
  for (let i = 0; i < 18; i++) {
    const a = state.rng() * Math.PI * 2;
    const speed = 100 + state.rng() * 320;
    state.particles.push({
      x: boss.x,
      y: boss.y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      lifeMs: 600 + state.rng() * 400,
      maxLifeMs: 1000,
      size: 4 + state.rng() * 5,
      color: i % 3 === 0 ? '#00f0ff' : '#ff2ef5',
      shape: 'shard',
    });
  }
  state.shockwaves.push({ x: boss.x, y: boss.y, r: 30, maxR: 220, lifeMs: 450, maxLifeMs: 450 });
  state.shockwaves.push({ x: boss.x, y: boss.y, r: 10, maxR: 150, lifeMs: 350, maxLifeMs: 350 });
  state.boss = null;
}
