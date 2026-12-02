// TETHER SNAP boot: fixed-timestep loop, update order, attract bot, boss waves.
import { ARENA_CONFIG } from './config.js';
import { PHASE_GAME_OVER, PHASE_HITSTOP, PHASE_PLAYING, PHASE_TITLE, createGameState, enterGameOver, resetRunInstant } from './state.js';
import { createInputController } from './input.js';
import { createArcadeSynth } from './audio.js';
import { executeTetherSnap } from './tether.js';
import { advanceEnemyTelegraphs, updateEnemies } from './enemies.js';
import { advanceWaveSpawning, spawnWaveFormation, waveIsClear } from './waves.js';
import { awardWaveClearBonus, decayMultiplier } from './scoring.js';
import { recordDeathCause, resolveHazards } from './collision.js';
import { updateBoss } from './boss.js';
import { updateAttractBot } from './attract.js';
import { updateEffects, updateTrail } from './effects.js';
import { renderArcadeFrame } from './renderer.js';

const STEP_MS = 1000 / 60;

export function bootTetherSnap() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const state = createGameState();
  const input = createInputController(canvas);
  const synth = createArcadeSynth();
  window.__tetherSnap = { state, input, synth };

  let lastMs = performance.now();
  let accMs = 0;
  let waveClearPendingMs = 0;

  function startRun() {
    resetRunInstant(state);
    spawnWaveFormation(state);
    synth.start();
  }

  function loseLife(state, death) {
    recordDeathCause(state, death);
    synth.death();
    state.lives -= 1;
    if (state.lives <= 0) {
      enterGameOver(state, death.cause, death.x, death.y, death);
      return;
    }
    // Survivor respawn: centre the core, lift the anchor clear, grant 2s of blink.
    state.core.x = 576;
    state.core.y = 420;
    state.core.vx = 0;
    state.core.vy = 0;
    state.core.invulnUntilMs = state.nowMs + ARENA_CONFIG.invulnMs;
    state.anchor.x = 576;
    state.anchor.y = 240;
    state.anchorMovedAtMs = state.nowMs;
    state.enemies = state.enemies.filter((e) => Math.hypot(e.x - 576, e.y - 420) > 220);
    state.minis = [];
    state.phase = PHASE_HITSTOP;
  }

  function update(dtMs) {
    state.timeMs += dtMs;
    if (state.waveBannerMs > 0) state.waveBannerMs -= dtMs;
    if (state.shakeMs > 0) state.shakeMs -= dtMs;
    updateParticles(state, dtMs);
    updatePopups(state, dtMs);
    updateEffects(state, dtMs);
    updateTrail(state);

    if (state.phase === PHASE_TITLE) {
      updateAttractBot(state, dtMs);
      updateEnemies(state, dtMs);
      if (input.consumeStart()) startRun();
      return;
    }
    if (state.phase === PHASE_GAME_OVER) {
      if (input.consumeRestart() || input.consumeStart()) startRun();
      return;
    }
    if (state.phase === PHASE_HITSTOP) {
      if (state.nowMs >= state.hitstopUntilMs) state.phase = PHASE_PLAYING;
      return;
    }
    // PLAYING
    const mv = input.moveVector();
    const core = state.core;
    core.vx += mv.x * ARENA_CONFIG.coreAccel * (dtMs / 1000);
    core.vy += mv.y * ARENA_CONFIG.coreAccel * (dtMs / 1000);
    const damp = Math.pow(Math.E, -ARENA_CONFIG.coreFriction * (dtMs / 1000));
    core.vx *= damp;
    core.vy *= damp;
    const speed = Math.hypot(core.vx, core.vy);
    if (speed > ARENA_CONFIG.coreMaxSpeed) {
      core.vx = (core.vx / speed) * ARENA_CONFIG.coreMaxSpeed;
      core.vy = (core.vy / speed) * ARENA_CONFIG.coreMaxSpeed;
    }
    core.x = clamp(core.x + core.vx * (dtMs / 1000), ARENA_CONFIG.arenaLeft + core.r, ARENA_CONFIG.arenaRight - core.r);
    core.y = clamp(core.y + core.vy * (dtMs / 1000), ARENA_CONFIG.arenaTop + core.r, ARENA_CONFIG.arenaBottom - core.r);

    if (input.consumeSnap()) {
      const result = executeTetherSnap(state);
      if (result.cuts > 0) synth.snap(result.cuts);
      else synth.whiff();
    }
    // Drain stale start/restart requests so a Space pressed mid-run can never
    // auto-restart the run on the very frame after a game over.
    input.consumeRestart();
    input.consumeStart();

    advanceEnemyTelegraphs(state, dtMs);
    if (state.audioWarn) {
      state.audioWarn = false;
      synth.warn();
    }
    updateEnemies(state, dtMs);
    updateBoss(state, dtMs);
    advanceWaveSpawning(state, dtMs);
    decayMultiplier(state);

    const death = resolveHazards(state);
    if (state.audioGraze) {
      state.audioGraze = false;
      synth.graze();
    }
    if (death !== null) {
      loseLife(state, death);
      return;
    }

    if (waveIsClear(state)) {
      waveClearPendingMs += dtMs;
      if (waveClearPendingMs >= 1200) {
        waveClearPendingMs = 0;
        awardWaveClearBonus(state);
        synth.waveClear();
        state.wave += 1;
        spawnWaveFormation(state);
      }
    } else {
      waveClearPendingMs = 0;
    }
  }

  function updateParticles(state, dtMs) {
    const dt = dtMs / 1000;
    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.2, dt);
      p.vy *= Math.pow(0.2, dt);
      p.lifeMs -= dtMs;
    }
    state.particles = state.particles.filter((p) => p.lifeMs > 0);
  }

  function updatePopups(state, dtMs) {
    for (const p of state.popups) {
      p.y -= 34 * (dtMs / 1000);
      p.lifeMs -= dtMs;
    }
    state.popups = state.popups.filter((p) => p.lifeMs > 0);
  }

  function frame(nowMs) {
    state.nowMs = nowMs;
    // Mute [M] works in every phase; pause [P] only mid-run. Handled here,
    // not in update(), so P can unpause while updates are frozen.
    if (input.consumeMute()) {
      state.muted = !state.muted;
      synth.setMuted(state.muted);
    }
    if (input.consumePause() && state.phase === PHASE_PLAYING) {
      state.paused = !state.paused;
    }
    if (!state.paused) {
      accMs += Math.min(100, nowMs - lastMs);
      while (accMs >= STEP_MS) {
        update(STEP_MS);
        accMs -= STEP_MS;
      }
    }
    lastMs = nowMs;
    renderArcadeFrame(ctx, state);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

bootTetherSnap();
