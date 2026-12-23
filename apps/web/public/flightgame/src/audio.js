// Web Audio synth for the whole game: engine hum, wind, chimes, boost, hits, touchdown and
// the win fanfare. Every sound is generated from oscillators and seeded noise, no assets.

export const audio = {
  ready: false,
  muted: false,
  ctx: null,
  master: null,
  engineGain: null,
  engineOsc: [],
  engineFilter: null,
  windGain: null,
  windFilter: null,
  noiseBuf: null,
};

let noiseBuf = null;
let engineNodes = null;
let windNodes = null;

function makeNoise(ctx) {
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let s = 123456789;
  for (let i = 0; i < len; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    d[i] = (s / 4294967296) * 2 - 1;
  }
  return buf;
}

export function initAudio() {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    audio.ctx = ctx;
    audio.master = ctx.createGain();
    audio.master.gain.value = audio.muted ? 0 : 0.55;
    audio.master.connect(ctx.destination);
    noiseBuf = makeNoise(ctx);
    audio.noiseBuf = noiseBuf;

    // Engine: two detuned oscillators through a low-pass that opens with speed.
    const eg = ctx.createGain();
    eg.gain.value = 0;
    const ef = ctx.createBiquadFilter();
    ef.type = 'lowpass';
    ef.frequency.value = 420;
    ef.Q.value = 0.7;
    const o1 = ctx.createOscillator();
    o1.type = 'sawtooth';
    o1.frequency.value = 64;
    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.value = 128;
    const g2 = ctx.createGain();
    g2.gain.value = 0.5;
    o1.connect(ef);
    o2.connect(g2);
    g2.connect(ef);
    ef.connect(eg);
    eg.connect(audio.master);
    o1.start();
    o2.start();
    engineNodes = { o1, o2, eg, ef };

    // Wind: looped noise through a band-pass.
    const wsrc = ctx.createBufferSource();
    wsrc.buffer = noiseBuf;
    wsrc.loop = true;
    const wf = ctx.createBiquadFilter();
    wf.type = 'bandpass';
    wf.frequency.value = 520;
    wf.Q.value = 0.5;
    const wg = ctx.createGain();
    wg.gain.value = 0;
    wsrc.connect(wf);
    wf.connect(wg);
    wg.connect(audio.master);
    wsrc.start();
    windNodes = { wg, wf };

    audio.engine = engineNodes;
    audio.wind = windNodes;
    audio.ready = true;
  } catch {
    audio.ctx = null;
  }
}

export function setMuted(m) {
  audio.muted = !!m;
  if (audio.ctx && audio.master) {
    const now = audio.ctx.currentTime;
    audio.master.gain.cancelScheduledValues(now);
    audio.master.gain.setTargetAtTime(audio.muted ? 0 : 0.55, now, 0.03);
  }
}

// Continuous flight sound; call once per rendered frame while airborne.
export function updateEngine(speedNorm, boost, active, climb) {
  if (!audio.ctx || !engineNodes) return;
  const ctx = audio.ctx;
  const now = ctx.currentTime;
  const sp = Math.max(0, Math.min(1.4, speedNorm));
  const base = 52 + sp * 42 + (boost ? 26 : 0) + (climb ? 4 : 0);
  engineNodes.o1.frequency.setTargetAtTime(base, now, 0.06);
  engineNodes.o2.frequency.setTargetAtTime(base * 2.01, now, 0.06);
  engineNodes.ef.frequency.setTargetAtTime(320 + sp * 700 + (boost ? 500 : 0), now, 0.08);
  engineNodes.eg.gain.setTargetAtTime(active ? 0.075 + (boost ? 0.035 : 0) : 0.0, now, 0.09);
  windNodes.wf.frequency.setTargetAtTime(380 + sp * 560, now, 0.1);
  windNodes.wg.gain.setTargetAtTime(active ? 0.03 + sp * 0.075 : 0.0, now, 0.1);
}

function envGain(ctx, t0, gain, attack, dur) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  g.connect(audio.master);
  return g;
}

function tone(freq, t0, dur, type = 'sine', gain = 0.2, glideTo = null, attack = 0.012) {
  if (!audio.ctx) return;
  const ctx = audio.ctx;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, glideTo), t0 + dur);
  const g = envGain(ctx, t0, gain, attack, dur);
  o.connect(g);
  o.start(t0);
  o.stop(t0 + dur + 0.03);
}

function noise(t0, dur, gain, type = 'lowpass', freq = 1200, q = 0.8, glideTo = null) {
  if (!audio.ctx || !noiseBuf) return;
  const ctx = audio.ctx;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const off = (t0 * 13.7) % 1.5;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(freq, t0);
  if (glideTo) f.frequency.exponentialRampToValueAtTime(Math.max(40, glideTo), t0 + dur);
  f.Q.value = q;
  const g = envGain(ctx, t0, gain, 0.01, dur);
  src.connect(f);
  f.connect(g);
  src.start(t0, off, dur + 0.05);
}

const now = () => (audio.ctx ? audio.ctx.currentTime + 0.005 : 0);

export function playClick() {
  const t = now();
  tone(620, t, 0.07, 'triangle', 0.14);
  tone(930, t + 0.03, 0.08, 'triangle', 0.1);
}

export function playHover() {
  const t = now();
  tone(880, t, 0.04, 'sine', 0.045);
}

export function playRing(index = 0) {
  const t = now();
  const base = 659.25 * Math.pow(2, (index % 5) / 12);
  [1, 1.25, 1.5, 2].forEach((m, i) => {
    tone(base * m, t + i * 0.055, 0.42, 'sine', 0.2 - i * 0.02);
    tone(base * m * 2, t + i * 0.055, 0.3, 'triangle', 0.05);
  });
  noise(t, 0.35, 0.06, 'highpass', 4200, 0.5);
}

const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];

export function playLantern(chain = 0) {
  const t = now();
  const f = PENTA[Math.min(chain, PENTA.length - 1)];
  tone(f, t, 0.36, 'sine', 0.2);
  tone(f * 2, t, 0.24, 'sine', 0.07);
  tone(f * 1.5, t + 0.04, 0.22, 'triangle', 0.05);
}

export function playBoost() {
  const t = now();
  noise(t, 0.55, 0.16, 'bandpass', 500, 0.7, 2600);
  tone(180, t, 0.4, 'sawtooth', 0.08, 420);
}

export function playHit() {
  const t = now();
  noise(t, 0.3, 0.42, 'lowpass', 900, 0.8, 180);
  tone(110, t, 0.32, 'sawtooth', 0.26, 48);
  tone(220, t + 0.02, 0.18, 'square', 0.08, 90);
}

export function playSplash() {
  const t = now();
  noise(t, 0.75, 0.44, 'lowpass', 1600, 0.6, 160);
  tone(160, t, 0.5, 'sine', 0.22, 52);
}

export function playLand() {
  const t = now();
  noise(t, 0.65, 0.20, 'bandpass', 1500, 1.4, 600);
  tone(84, t, 0.3, 'sine', 0.32, 44);
  tone(196, t + 0.16, 0.3, 'sine', 0.08);
  tone(294, t + 0.24, 0.32, 'sine', 0.07);
}

export function playToofast() {
  const t = now();
  tone(330, t, 0.18, 'square', 0.1, 300);
  tone(300, t + 0.18, 0.2, 'square', 0.09, 260);
}

export function playWarn() {
  const t = now();
  tone(880, t, 0.1, 'square', 0.07);
  tone(880, t + 0.16, 0.1, 'square', 0.06);
}

export function playLose() {
  const t = now();
  [392, 329.63, 261.63, 196].forEach((f, i) => {
    tone(f, t + i * 0.16, 0.42, 'triangle', 0.2);
    tone(f / 2, t + i * 0.16, 0.46, 'sine', 0.16);
  });
}

export function playWin() {
  const t = now();
  const seq = [523.25, 659.25, 783.99, 1046.5, 1318.51];
  seq.forEach((f, i) => {
    tone(f, t + i * 0.1, 0.55, 'sine', 0.22);
    tone(f * 2, t + i * 0.1, 0.4, 'triangle', 0.07);
  });
  [523.25, 659.25, 783.99, 1046.5].forEach((f) => tone(f, t + 0.55, 1.25, 'sine', 0.13, null, 0.04));
  tone(1318.51, t + 0.62, 1.1, 'sine', 0.1, null, 0.04);
  noise(t + 0.5, 1.2, 0.05, 'highpass', 5200, 0.4);
}

export function playStar(index = 0) {
  const t = now();
  const f = [659.25, 830.61, 987.77][index % 3];
  tone(f, t, 0.5, 'sine', 0.24);
  tone(f * 2, t, 0.35, 'triangle', 0.09);
  noise(t, 0.25, 0.05, 'highpass', 6000, 0.5);
}

export function playPad() {
  const t = now();
  [293.66, 369.99, 440, 587.33].forEach((f, i) => tone(f, t + i * 0.14, 0.9, 'sine', 0.12, null, 0.05));
}
