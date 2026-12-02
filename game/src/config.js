// TETHER SNAP tuning: one place holds every number the game balances on.
export const ARENA_CONFIG = {
  width: 1152,
  height: 720,
  hudHeight: 78,
  arenaTop: 78,
  arenaLeft: 8,
  arenaRight: 1144,
  arenaBottom: 712,
  coreRadius: 28,
  anchorRadius: 26,
  coreAccel: 2600,
  coreMaxSpeed: 380,
  coreFriction: 4.4,
  snapCooldownMs: 450,
  snapFlashMs: 200,
  anchorGraceMs: 400,
  hitstopMs: 40,
  invulnMs: 2000,
  grazeGap: 26,
  grazeScore: 150,
  maxMult: 8,
  multDecayMs: 8000,
  spawnIntervalMs: 650,
  snapCutWidth: 14,
  tetherSeverGap: 3,
  longSpanPx: 420,
};

export const PALETTE = {
  bg: '#070b18',
  grid: '#1d315c',
  hudBg: '#050812',
  hudLine: '#00f0ff',
  hudLabel: '#9bb0d4',
  hudValue: '#ffffff',
  core: '#ffffff',
  coreRing: '#00f0ff',
  anchor: '#ffd43b',
  anchorCore: '#ffffff',
  snapCore: '#ffffff',
  snapAura: '#ffe066',
  tether: '#19c8e8',
  chaser: '#ff2e54',
  dasher: '#ff8a00',
  dasherTelegraph: '#ffe600',
  splitter: '#ff2ef5',
  hunter: '#ffe600',
  mini: '#ff5c7a',
  particle: '#ffffff',
  danger: '#ff2244',
  popupScore: '#ffe066',
  popupGraze: '#00f0ff',
  textDim: '#7e93bd',
};

export const BOSS_TUNING = {
  radius: 64,
  shieldInner: 88,
  shieldOuter: 104,
  shieldThick: 16,
  gapDegrees: 55,
  hp: 12,
  hitDamage: 4,
  score: 5000,
};

export const WAVE_TUNING = {
  // Onboarding ramp (v3): wave 1-2 are gentler so a player/bot can actually
  // reach the Wave 5 boss; wave 4 is denser than v2 for the cover frame.
  // Chasers per wave: W1 5, W2 7, W3 9, W4 13, W5+ 4 + 2*wave (v2 formula).
  earlyChasers: [5, 7, 9, 13],
  // Chaser speed per wave: W1 50, W2 55, W3 62, W4 70, W5+ 58 + 3*wave cap 135.
  earlyChaserSpeed: [50, 55, 62, 70],
  // Spawn drip per wave (ms): W1 950, W2 820, W3 700, W4 620, W5+ floor 400.
  earlySpawnMs: [950, 820, 700, 620],
  spawnFloorMs: 400,
  baseChasers: 4,
  chasersPerWave: 2,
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

// Deterministic RNG (mulberry32) so replays are reproducible.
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
