// TETHER SNAP run state: phases, entities, and the instant zero-frame reset.
import { ARENA_CONFIG, mulberry32 } from './config.js';

export const PHASE_TITLE = 'TITLE';
export const PHASE_PLAYING = 'PLAYING';
export const PHASE_HITSTOP = 'HITSTOP';
export const PHASE_GAME_OVER = 'GAME_OVER';

export function createGameState() {
  const state = {
    phase: PHASE_TITLE,
    paused: false,
    muted: false,
    timeMs: 0,
    nowMs: 0,
    rng: mulberry32((Date.now() % 2147483647) | 1),
    wave: 1,
    score: 0,
    hi: loadBestScore(),
    lives: 3,
    credits: 1,
    mult: 1,
    multTimerMs: 0,
    lastScoreEventMs: 0,
    core: { x: 576, y: 420, vx: 0, vy: 0, r: ARENA_CONFIG.coreRadius, invulnUntilMs: 0 },
    anchor: { x: 576, y: 240, r: ARENA_CONFIG.anchorRadius },
    anchorMovedAtMs: -10000,
    enemies: [],
    minis: [],
    boss: null,
    particles: [],
    debris: [],
    slashRibbons: [],
    shockwaves: [],
    spawnWarnings: [],
    trail: [],
    popups: [],
    spawnQueue: [],
    spawnTimerMs: 0,
    waveBannerMs: 0,
    waveBannerText: '',
    waveClearAtMs: 0,
    snap: { active: false, untilMs: 0, cooldownUntilMs: 0, cuts: 0 },
    hitstopUntilMs: 0,
    death: null,
    shakeMs: 0,
    stats: { cuts: 0, grazes: 0, bestCombo: 0, bestMult: 1, snaps: 0 },
    attract: { t: 0, snapTimerMs: 0 },
  };
  return state;
}

export function loadBestScore() {
  try {
    const raw = window.localStorage.getItem('tether-snap-best');
    const n = raw === null ? 0 : parseInt(raw, 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score) {
  try {
    window.localStorage.setItem('tether-snap-best', String(score));
  } catch {
    // Best score is a nicety; a blocked store must never break the run.
  }
}

// Start a fresh run from the title screen: no reload, no frame of delay.
export function resetRunInstant(state) {
  state.phase = PHASE_PLAYING;
  state.timeMs = 0;
  state.wave = 1;
  state.score = 0;
  state.lives = 3;
  state.mult = 1;
  state.multTimerMs = 0;
  state.lastScoreEventMs = state.nowMs;
  state.core.x = 576;
  state.core.y = 420;
  state.core.vx = 0;
  state.core.vy = 0;
  state.core.invulnUntilMs = 0;
  state.anchor.x = 576;
  state.anchor.y = 240;
  state.anchorMovedAtMs = -10000;
  state.enemies = [];
  state.minis = [];
  state.boss = null;
  state.particles = [];
  state.debris = [];
  state.slashRibbons = [];
  state.shockwaves = [];
  state.spawnWarnings = [];
  state.trail = [];
  state.popups = [];
  state.spawnQueue = [];
  state.spawnTimerMs = 0;
  state.waveBannerMs = 0;
  state.waveBannerText = '';
  state.waveClearAtMs = 0;
  state.snap.active = false;
  state.snap.untilMs = 0;
  state.snap.cooldownUntilMs = 0;
  state.snap.cuts = 0;
  state.hitstopUntilMs = 0;
  state.death = null;
  state.shakeMs = 0;
  state.stats = { cuts: 0, grazes: 0, bestCombo: 0, bestMult: 1, snaps: 0 };
}

// Move the run into GAME_OVER and freeze the killing frame behind the panel.
export function enterGameOver(state, cause, x, y, killer) {
  state.phase = PHASE_GAME_OVER;
  state.death = { cause, x, y, killerX: killer ? killer.killerX : x, killerY: killer ? killer.killerY : y, killerType: killer ? killer.killerType : '' };
  if (state.score > state.hi) {
    state.hi = state.score;
    saveBestScore(state.score);
  }
}

export function formatScore(n) {
  const s = String(Math.max(0, Math.floor(n)));
  if (s.length <= 6) {
    const p = s.padStart(6, '0');
    return `${p.slice(0, 3)},${p.slice(3)}`;
  }
  return Math.floor(n).toLocaleString('en-US');
}
