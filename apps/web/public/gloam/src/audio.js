// Every sound is synthesised with Web Audio: no sound files, no network. Starts on the first click or key.
let ac = null;
let master = null;
let noiseBuf = null;
let muted = false;

export function unlockAudio() {
  if (ac) { if (ac.state === "suspended") ac.resume().catch(() => {}); return; }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  ac = new Ctx();
  master = ac.createGain();
  master.gain.value = muted ? 0 : 0.45;
  master.connect(ac.destination);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  startLapping();
}

export function suspendAudio() { if (ac?.state === "running") ac.suspend().catch(() => {}); }
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.45;
  return muted;
}

function tone(freq, dur, { type = 'sine', vol = 0.2, to = null, delay = 0 } = {}) {
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function hiss(dur, { vol = 0.2, from = 1200, to = 300, type = 'lowpass' } = {}) {
  if (!ac) return;
  const t0 = ac.currentTime;
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(from, t0);
  f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t0);
  src.stop(t0 + dur);
}

// A soft, endless lap of water under everything.
function startLapping() {
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = ac.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 420;
  const g = ac.createGain();
  g.gain.value = 0.05;
  const lfo = ac.createOscillator();
  const lfoGain = ac.createGain();
  lfo.frequency.value = 0.18;
  lfoGain.gain.value = 0.03;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(f).connect(g).connect(master);
  src.start();
  lfo.start();
}

export const sfx = {
  cast: () => hiss(0.35, { vol: 0.25, from: 2400, to: 500, type: 'bandpass' }),
  plop: () => { tone(320, 0.18, { to: 110, vol: 0.25 }); hiss(0.25, { vol: 0.12, from: 900, to: 200 }); },
  nibble: () => tone(880, 0.07, { vol: 0.08, type: 'triangle' }),
  bite: () => { tone(560, 0.25, { to: 220, vol: 0.28, type: 'triangle' }); hiss(0.3, { vol: 0.18, from: 1400, to: 300 }); },
  hook: () => tone(180, 0.12, { type: 'square', vol: 0.1, to: 90 }),
  reel: () => tone(1500 + Math.random() * 300, 0.03, { type: 'square', vol: 0.035 }),
  strain: () => tone(140, 0.12, { type: 'sawtooth', vol: 0.05, to: 120 }),
  snap: () => { tone(1300, 0.4, { type: 'sawtooth', vol: 0.18, to: 70 }); hiss(0.2, { vol: 0.2, from: 4000, to: 800, type: 'highpass' }); },
  escape: () => tone(300, 0.45, { to: 120, vol: 0.15, type: 'triangle' }),
  land: () => {
    hiss(0.5, { vol: 0.3, from: 1600, to: 200 });
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, { vol: 0.12, type: 'triangle', delay: 0.08 + i * 0.07 }));
  },
  coin: () => { tone(988, 0.08, { vol: 0.1, type: 'square' }); tone(1318, 0.25, { vol: 0.1, type: 'square', delay: 0.07 }); },
  ui: () => tone(660, 0.05, { vol: 0.06, type: 'triangle' }),
  dayEnd: () => [392, 494, 587, 784].forEach((f, i) => tone(f, 1.2, { vol: 0.07, delay: i * 0.12 })),
};
