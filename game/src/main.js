// TETHER SNAP boot: fixed-timestep loop, update order, staged screenshot states.
import { ARENA_CONFIG, mulberry32 } from './config.js';
import { PHASE_GAME_OVER, PHASE_HITSTOP, PHASE_PLAYING, PHASE_TITLE, createGameState, enterGameOver, resetRunInstant } from './state.js';
import { createInputController } from './input.js';
import { createArcadeSynth } from './audio.js';
import { executeTetherSnap } from './tether.js';
import { advanceEnemyTelegraphs, updateEnemies } from './enemies.js';
import { advanceWaveSpawning, spawnWaveFormation, waveIsClear } from './waves.js';
import { awardWaveClearBonus, decayMultiplier } from './scoring.js';
import { recordDeathCause, resolveHazards } from './collision.js';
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
      enterGameOver(state, death.cause, death.x, death.y);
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

    if (state.phase === PHASE_TITLE) {
      updateAttract(state, dtMs);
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

  // Title attract: a slow demo drift of the core, anchor and a few silhouettes.
  function updateAttract(state, dtMs) {
    state.attract.t += dtMs;
    const t = state.attract.t / 1000;
    state.core.x = 576 + Math.cos(t * 0.55) * 260;
    state.core.y = 396 + Math.sin(t * 0.8) * 150;
    state.anchor.x = 576 + Math.cos(t * 0.55 + 2.4) * 200;
    state.anchor.y = 396 + Math.sin(t * 0.8 + 2.4) * 120;
    if (state.enemies.length === 0) {
      state.enemies = [
        { type: 'chaser', x: 300, y: 220, vx: 0, vy: 0, r: 20, angle: 0, state: 'chase', stateT: 0, lockX: 0, lockY: 0, grazeAtMs: 0, warned: false, speed: 58 },
        { type: 'dasher', x: 860, y: 560, vx: 0, vy: 0, r: 19, angle: 0.6, state: 'aim', stateT: 400, lockX: 0, lockY: 0, grazeAtMs: 0, warned: true, speed: 60 },
        { type: 'splitter', x: 880, y: 200, vx: 0, vy: 0, r: 22, angle: 0.4, state: 'chase', stateT: 0, lockX: 0, lockY: 0, grazeAtMs: 0, warned: false, speed: 46 },
      ];
    }
    for (const e of state.enemies) e.angle += (dtMs / 1000) * 0.5;
  }

  function frame(nowMs) {
    state.nowMs = nowMs;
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

  stageShot(state, synth);
  requestAnimationFrame(frame);
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// Staged screenshot states: the live game frozen at a composed moment (?shot=...).
// Positions and scores go through the normal state; the renderer draws them as usual.
function stageShot(state, synth) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot === null) return;
  state.rng = mulberry32(1337);
  state.paused = true;
  state.phase = PHASE_PLAYING;
  state.timeMs = 1200;
  state.nowMs = 1200;
  state.enemies = [];
  state.minis = [];
  state.particles = [];
  state.popups = [];

  if (shot === 'cover') {
    state.wave = 4;
    state.score = 14850;
    state.hi = 22400;
    state.mult = 4;
    state.lives = 3;
    state.core.x = 430;
    state.core.y = 430;
    state.anchor.x = 780;
    state.anchor.y = 290;
    // Four enemies exactly on the tether line, mid-snap flash.
    const line = [
      [500, 400], [575, 370], [650, 340], [715, 315],
    ];
    for (const [x, y] of line) {
      state.enemies.push({ type: 'chaser', x, y, vx: 0, vy: 0, r: 20, angle: -0.4, state: 'chase', stateT: 0, lockX: 0, lockY: 0, grazeAtMs: 0, warned: false, speed: 58 });
    }
    state.enemies.push({ type: 'dasher', x: 950, y: 560, vx: 0, vy: 0, r: 19, angle: -2.2, state: 'aim', stateT: 500, lockX: 0, lockY: 0, grazeAtMs: 0, warned: true, speed: 60 });
    state.enemies.push({ type: 'chaser', x: 250, y: 600, vx: 0, vy: 0, r: 20, angle: 0.8, state: 'chase', stateT: 0, lockX: 0, lockY: 0, grazeAtMs: 0, warned: false, speed: 58 });
    state.enemies.push({ type: 'splitter', x: 900, y: 180, vx: 0, vy: 0, r: 22, angle: 0.4, state: 'chase', stateT: 0, lockX: 0, lockY: 0, grazeAtMs: 0, warned: false, speed: 46 });
    state.snap.active = true;
    state.snap.untilMs = 999999;
    state.snap.cuts = 4;
    state.popups.push({ x: 600, y: 300, text: '+1600 x4', lifeMs: 99999, maxLifeMs: 99999, color: '#ffe066', size: 30 });
    state.waveBannerText = '';
    state.waveBannerMs = 0;
  } else if (shot === 'escalation') {
    state.wave = 8;
    state.score = 48200;
    state.hi = 54900;
    state.mult = 6;
    state.lives = 2;
    state.core.x = 340;
    state.core.y = 500;
    state.anchor.x = 920;
    state.anchor.y = 220;
    state.enemies.push({ type: 'chaser', x: 520, y: 420, vx: 0, vy: 0, r: 20, angle: 0.5, state: 'chase', stateT: 0, lockX: 0, lockY: 0, grazeAtMs: 0, warned: false, speed: 82 });
    state.enemies.push({ type: 'chaser', x: 640, y: 580, vx: 0, vy: 0, r: 20, angle: -0.9, state: 'chase', stateT: 0, lockX: 0, lockY: 0, grazeAtMs: 0, warned: false, speed: 82 });
    state.enemies.push({ type: 'dasher', x: 760, y: 480, vx: 0, vy: 0, r: 19, angle: 2.6, state: 'aim', stateT: 600, lockX: 0, lockY: 0, grazeAtMs: 0, warned: true, speed: 60 });
    state.enemies.push({ type: 'splitter', x: 830, y: 360, vx: 0, vy: 0, r: 22, angle: 0.7, state: 'chase', stateT: 0, lockX: 0, lockY: 0, grazeAtMs: 0, warned: false, speed: 46 });
    state.enemies.push({ type: 'splitter', x: 240, y: 220, vx: 0, vy: 0, r: 22, angle: 1.1, state: 'chase', stateT: 0, lockX: 0, lockY: 0, grazeAtMs: 0, warned: false, speed: 46 });
    state.enemies.push({ type: 'hunter', x: 980, y: 330, vx: 0, vy: 0, r: 17, angle: 0, state: 'chase', stateT: 0, lockX: 0, lockY: 0, grazeAtMs: 0, warned: false, speed: 88 });
    state.enemies.push({ type: 'chaser', x: 180, y: 420, vx: 0, vy: 0, r: 20, angle: 0.2, state: 'chase', stateT: 0, lockX: 0, lockY: 0, grazeAtMs: 0, warned: false, speed: 82 });
    state.popups.push({ x: 640, y: 380, text: 'SPAN x2', lifeMs: 99999, maxLifeMs: 99999, color: '#00f0ff', size: 24 });
  } else if (shot === 'title') {
    state.phase = PHASE_TITLE;
    state.hi = 54900;
    state.core.x = 420;
    state.core.y = 480;
    state.anchor.x = 760;
    state.anchor.y = 320;
    state.enemies = [
      { type: 'chaser', x: 300, y: 220, vx: 0, vy: 0, r: 20, angle: 0.4, state: 'chase', stateT: 0, lockX: 0, lockY: 0, grazeAtMs: 0, warned: false, speed: 58 },
      { type: 'dasher', x: 900, y: 560, vx: 0, vy: 0, r: 19, angle: -2.2, state: 'aim', stateT: 500, lockX: 0, lockY: 0, grazeAtMs: 0, warned: true, speed: 60 },
      { type: 'splitter', x: 900, y: 200, vx: 0, vy: 0, r: 22, angle: 0.4, state: 'chase', stateT: 0, lockX: 0, lockY: 0, grazeAtMs: 0, warned: false, speed: 46 },
    ];
  } else if (shot === 'gameover') {
    state.phase = PHASE_GAME_OVER;
    state.wave = 9;
    state.score = 54900;
    state.hi = 54900;
    state.lives = 0;
    state.mult = 3;
    state.core.x = 560;
    state.core.y = 460;
    state.anchor.x = 780;
    state.anchor.y = 300;
    state.death = { cause: 'TETHER SEVERED BY DASHER', x: 1020, y: 640 };
    state.enemies.push({ type: 'dasher', x: 700, y: 420, vx: 0, vy: 0, r: 19, angle: -2.0, state: 'aim', stateT: 600, lockX: 0, lockY: 0, grazeAtMs: 0, warned: true, speed: 60 });
    state.enemies.push({ type: 'chaser', x: 340, y: 300, vx: 0, vy: 0, r: 20, angle: 0.5, state: 'chase', stateT: 0, lockX: 0, lockY: 0, grazeAtMs: 0, warned: false, speed: 85 });
    state.enemies.push({ type: 'chaser', x: 920, y: 540, vx: 0, vy: 0, r: 20, angle: 2.4, state: 'chase', stateT: 0, lockX: 0, lockY: 0, grazeAtMs: 0, warned: false, speed: 85 });
  }
  void synth;
}

bootTetherSnap();
