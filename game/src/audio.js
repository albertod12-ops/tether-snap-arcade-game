// TETHER SNAP synth: procedural Web Audio effects, no sound files at all.
export function createArcadeSynth() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensureContext() {
    if (ctx !== null) return ctx;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function unlock() {
    const c = ensureContext();
    if (c !== null && c.state === 'suspended') c.resume().catch(() => {});
  }

  function tone(freq, durMs, type, vol, slideTo) {
    if (muted) return;
    const c = ensureContext();
    if (c === null || master === null) return;
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + durMs / 1000);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durMs / 1000);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + durMs / 1000 + 0.02);
  }

  function noiseBurst(durMs, vol, lowpassHz) {
    if (muted) return;
    const c = ensureContext();
    if (c === null || master === null) return;
    const len = Math.max(1, Math.floor((c.sampleRate * durMs) / 1000));
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpassHz;
    const gain = c.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();
  }

  return {
    unlock,
    setMuted(m) {
      muted = !!m;
      if (master !== null) master.gain.value = muted ? 0 : 0.22;
    },
    isMuted() {
      return muted;
    },
    // Snap pitch climbs with the combo so a 4-cut sounds bigger than a 1-cut.
    snap(cuts) {
      unlock();
      const base = 220 + Math.min(cuts, 8) * 55;
      tone(base, 140, 'square', 0.5, base * 2.2);
      tone(base * 2, 90, 'sawtooth', 0.25, base * 3);
      noiseBurst(120, 0.4, 5200);
    },
    whiff() {
      unlock();
      tone(180, 70, 'triangle', 0.2, 120);
    },
    graze() {
      unlock();
      tone(1180, 60, 'sine', 0.3, 1760);
    },
    warn() {
      unlock();
      tone(660, 110, 'square', 0.22, 660);
      tone(660, 110, 'square', 0.22, 660);
    },
    waveClear() {
      unlock();
      tone(523, 110, 'triangle', 0.35);
      setTimeout(() => tone(659, 110, 'triangle', 0.35), 90);
      setTimeout(() => tone(784, 180, 'triangle', 0.35), 180);
    },
    death() {
      unlock();
      tone(220, 420, 'sawtooth', 0.5, 40);
      noiseBurst(380, 0.5, 900);
    },
    start() {
      unlock();
      tone(392, 100, 'triangle', 0.35, 523);
      setTimeout(() => tone(523, 140, 'triangle', 0.35, 784), 90);
    },
  };
}
