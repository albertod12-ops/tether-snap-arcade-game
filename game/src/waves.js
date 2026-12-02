// TETHER SNAP waves: escalating 1-100 schedule, Surge Wave every 5th wave.
import { WAVE_TUNING } from './config.js';
import { edgeSpawnPoint, spawnEnemy } from './enemies.js';
import { createBoss } from './boss.js';

// What a wave holds: chasers always, dashers from wave 3, hunters on surges, splitters from 6.
export function buildWaveSchedule(wave) {
  const surge = wave % WAVE_TUNING.surgeEvery === 0;
  const chasers = WAVE_TUNING.baseChasers + wave * WAVE_TUNING.chasersPerWave;
  const dashers = wave >= WAVE_TUNING.dasherFromWave ? 1 + Math.floor((wave - 3) / WAVE_TUNING.dasherEveryWave) : 0;
  const splitters = wave >= WAVE_TUNING.splitterFromWave ? Math.floor((wave - WAVE_TUNING.splitterFromWave) / 2) + 1 : 0;
  const hunters = surge ? 2 : wave >= WAVE_TUNING.hunterFromWave ? 1 : 0;
  const total = Math.min(chasers + dashers + splitters + hunters, 26);
  return { wave, surge, chasers, dashers, splitters, hunters, total };
}

// Fill the spawn queue for a wave; Surge Waves open in a symmetric ring formation.
export function spawnWaveFormation(state) {
  const schedule = buildWaveSchedule(state.wave);
  const queue = [];
  for (let i = 0; i < schedule.chasers; i++) queue.push('chaser');
  for (let i = 0; i < schedule.dashers; i++) queue.push('dasher');
  for (let i = 0; i < schedule.splitters; i++) queue.push('splitter');
  for (let i = 0; i < schedule.hunters; i++) queue.push('hunter');
  // Shuffle so the mix never arrives in type blocks.
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(state.rng() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  state.spawnQueue = queue;
  state.spawnTimerMs = 0;
  state.waveBannerText = schedule.surge ? `SURGE WAVE ${String(state.wave).padStart(2, '0')}` : `WAVE ${String(state.wave).padStart(2, '0')}`;
  state.waveBannerMs = 1600;
  if (state.wave === 5 || state.wave === 10) {
    // PRISM CORE boss wave: the boss plus a 10-14 escort ring.
    state.boss = createBoss(state);
    state.waveBannerText = `BOSS · PRISM CORE — WAVE ${String(state.wave).padStart(2, '0')}`;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const type = i % 4 === 0 ? 'dasher' : i % 3 === 0 ? 'splitter' : 'chaser';
      spawnEnemy(state, type, 576 + Math.cos(a) * 380, 396 + Math.sin(a) * 230);
    }
  }
  if (schedule.surge) {
    // Ring formation: six chasers on a circle around the arena centre.
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      spawnEnemy(state, 'chaser', 576 + Math.cos(a) * 340, 396 + Math.sin(a) * 210);
    }
  }
  return schedule;
}

// Drip-feed the queue; a wave is clear when the queue and the field are both empty.
export function advanceWaveSpawning(state, dtMs) {
  if (state.spawnQueue.length === 0) return;
  state.spawnTimerMs += dtMs;
  const alive = state.enemies.length + state.minis.length;
  if (state.spawnTimerMs >= 650 && alive < WAVE_TUNING.maxAlive) {
    state.spawnTimerMs = 0;
    const type = state.spawnQueue.shift();
    const p = edgeSpawnPoint(state);
    spawnEnemy(state, type, p.x, p.y);
  }
}

export function waveIsClear(state) {
  return state.spawnQueue.length === 0 && state.enemies.length === 0 && state.minis.length === 0 && state.boss === null;
}
