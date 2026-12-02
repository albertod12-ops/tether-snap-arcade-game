// TETHER SNAP scoring: quadratic multi-cuts, long-span bonus, graze risk multiplier.
import { ARENA_CONFIG } from './config.js';

// N enemies cut at once pay N^2 x 100 x multiplier; a long tether doubles the cut.
export function awardMultiCutScore(state, cutCount, spanLong) {
  if (cutCount <= 0) return 0;
  const spanMult = spanLong ? 2 : 1;
  const gained = cutCount * cutCount * 100 * state.mult * spanMult;
  state.score += gained;
  state.lastScoreEventMs = state.nowMs;
  state.stats.cuts += cutCount;
  if (cutCount > state.stats.bestCombo) state.stats.bestCombo = cutCount;
  if (cutCount >= 2 && state.mult < ARENA_CONFIG.maxMult) state.mult += 1;
  if (state.mult > state.stats.bestMult) state.stats.bestMult = state.mult;
  state.popups.push({
    x: state.core.x,
    y: state.core.y - 44,
    text: `+${gained.toLocaleString('en-US')} x${state.mult}`,
    lifeMs: 1100,
    maxLifeMs: 1100,
    color: '#ffe066',
    size: 42,
  });
  if (spanLong) {
    state.popups.push({
      x: state.core.x,
      y: state.core.y - 78,
      text: 'SPAN x2',
      lifeMs: 1100,
      maxLifeMs: 1100,
      color: '#00f0ff',
      size: 26,
    });
  }
  return gained;
}

// Brushing an enemy without touching it pays +150 and raises the multiplier.
export function applyGrazeBonus(state, enemy) {
  state.score += ARENA_CONFIG.grazeScore;
  state.lastScoreEventMs = state.nowMs;
  state.stats.grazes += 1;
  if (state.mult < ARENA_CONFIG.maxMult) state.mult += 1;
  if (state.mult > state.stats.bestMult) state.stats.bestMult = state.mult;
  state.popups.push({
    x: enemy.x,
    y: enemy.y - enemy.r - 14,
    text: `GRAZE +${ARENA_CONFIG.grazeScore}`,
    lifeMs: 800,
    maxLifeMs: 800,
    color: '#00f0ff',
    size: 24,
  });
}

// A cleared wave pays 250 per wave number; the multiplier never survives idleness.
export function awardWaveClearBonus(state) {
  const gained = 250 * state.wave;
  state.score += gained;
  state.lastScoreEventMs = state.nowMs;
  return gained;
}

export function decayMultiplier(state) {
  if (state.mult <= 1) return;
  if (state.nowMs - state.lastScoreEventMs >= ARENA_CONFIG.multDecayMs) {
    state.mult -= 1;
    state.lastScoreEventMs = state.nowMs;
  }
}
