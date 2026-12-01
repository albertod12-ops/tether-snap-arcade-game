// TETHER SNAP tuning: one place holds every number the game balances on.
export const ARENA_CONFIG = {
  width: 1152,
  height: 720,
  hudHeight: 72,
  arenaTop: 72,
  arenaLeft: 8,
  arenaRight: 1144,
  arenaBottom: 712,
  coreRadius: 18,
  anchorRadius: 15,
  coreAccel: 2600,
  coreMaxSpeed: 350,
  coreFriction: 4.4,
  snapCooldownMs: 450,
  snapFlashMs: 200,
  anchorGraceMs: 400,
  hitstopMs: 120,
  invulnMs: 2000,
  grazeGap: 26,
  grazeScore: 150,
  maxMult: 8,
  multDecayMs: 8000,
  spawnIntervalMs: 650,
  snapCutWidth: 12,
  tetherSeverGap: 3,
  longSpanPx: 420,
};

export const PALETTE = {
  bg: '#0b1020',
  grid: '#131c33',
  hudBg: '#070a12',
  hudLine: '#2b3958',
  hudLabel: '#9bb0d4',
  hudValue: '#ffffff',
  core: '#ffffff',
  coreRing: '#00f0ff',
  anchor: '#ffd43b',
  anchorCore: '#ffffff',
  snapCore: '#ffffff',
  snapAura: '#ffe066',
  tether: '#19c8e8',
  chaser: '#ff3355',
  dasher: '#ff8c1a',
  dasherTelegraph: '#ffe600',
  splitter: '#f038ff',
  hunter: '#ffe600',
  mini: '#ff5c7a',
  particle: '#ffffff',
  danger: '#ff2244',
  popupScore: '#ffe066',
  popupGraze: '#00f0ff',
  textDim: '#7e93bd',
};

export const WAVE_TUNING = {
  baseChasers: 4,
  chasersPerWave: 1,
  dasherFromWave: 3,
  dasherEveryWave: 2,
  splitterFromWave: 6,
  hunterFromWave: 5,
  surgeEvery: 5,
  maxAlive: 18,
  chaserSpeed: 58,
  chaserSpeedPerWave: 3,
  chaserSpeedCap: 135,
  dasherAimMs: 900,
  dasherDashMs: 350,
  dasherRecoverMs: 800,
  dasherDashSpeed: 540,
  hunterSpeed: 72,
  hunterSpeedPerWave: 2,
  splitterSpeed: 46,
  miniSpeed: 155,
};

// Deterministic RNG (mulberry32) so staged shots and replays are reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
