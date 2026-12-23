const PAD_CHORDS = {
  dawn: [196.0, 246.94, 293.66, 392.0],
  ember: [174.61, 220.0, 261.63, 329.63],
  aurora: [146.83, 220.0, 329.63, 440.0],
  title: [196.0, 293.66, 392.0, 493.88],
};
export function createAudio() {
  const A = {
    ctx: null,
    master: null,
    muted: false,
    engine: null,
    engine2: null,
    engineFilt: null,
    engineGain: null,
    windGain: null,
    windFilt: null,
    padGain: null,
    padOsc: [],
    noiseBuf: null,
    theme: 'title',
  };
  function ensure() {
    if (A.ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      A.ctx = new AC();
    } catch {
      return false;
    }
    const ctx = A.ctx;
    A.master = ctx.createGain();
    A.master.gain.value = A.muted ? 0 : 0.5;
    A.master.connect(ctx.destination);
    const len = Math.floor(ctx.sampleRate * 2);
    A.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = A.noiseBuf.getChannelData(0);
    let seed = 90210;
    for (let i = 0; i < len; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      data[i] = (seed / 2147483648 - 1) * 0.9;
    }
    A.engine = ctx.createOscillator();
    A.engine.type = 'sawtooth';
    A.engine.frequency.value = 68;
    A.engine2 = ctx.createOscillator();
    A.engine2.type = 'triangle';
    A.engine2.frequency.value = 102;
    A.engineFilt = ctx.createBiquadFilter();
    A.engineFilt.type = 'lowpass';
    A.engineFilt.frequency.value = 520;
    A.engineFilt.Q.value = 1.4;
    A.engineGain = ctx.createGain();
    A.engineGain.gain.value = 0;
    A.engine.connect(A.engineFilt);
    A.engine2.connect(A.engineFilt);
    A.engineFilt.connect(A.engineGain);
    A.engineGain.connect(A.master);
    A.engine.start();
    A.engine2.start();
    const wn = ctx.createBufferSource();
    wn.buffer = A.noiseBuf;
    wn.loop = true;
    A.windFilt = ctx.createBiquadFilter();
    A.windFilt.type = 'bandpass';
    A.windFilt.frequency.value = 480;
    A.windFilt.Q.value = 0.7;
    A.windGain = ctx.createGain();
    A.windGain.gain.value = 0;
    wn.connect(A.windFilt);
    A.windFilt.connect(A.windGain);
    A.windGain.connect(A.master);
    wn.start();
    A.padGain = ctx.createGain();
    A.padGain.gain.value = 0;
    A.padGain.connect(A.master);
    for (let i = 0; i < 4; i++) {
      const o = ctx.createOscillator();
      o.type = i % 2 ? 'sine' : 'triangle';
      o.frequency.value = PAD_CHORDS.title[i];
      const g = ctx.createGain();
      g.gain.value = 0.26;
      o.connect(g);
      g.connect(A.padGain);
      o.start();
      A.padOsc.push(o);
    }
    return true;
  }
  function tone(o) {
    if (!A.ctx) return;
    const ctx = A.ctx;
    const t = ctx.currentTime + (o.t0 || 0);
    const osc = ctx.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.freq, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + o.dur);
    const g = ctx.createGain();
    const gain = o.gain ?? 0.14;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + (o.attack || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    osc.connect(g);
    g.connect(A.master);
    osc.start(t);
    osc.stop(t + o.dur + 0.05);
  }
  function noise(o) {
    if (!A.ctx) return;
    const ctx = A.ctx;
    const t = ctx.currentTime + (o.t0 || 0);
    const src = ctx.createBufferSource();
    src.buffer = A.noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = o.type || 'bandpass';
    f.frequency.setValueAtTime(o.freq || 800, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(Math.max(40, o.to), t + o.dur);
    f.Q.value = o.q ?? 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.gain ?? 0.18, t + (o.attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    src.connect(f);
    f.connect(g);
    g.connect(A.master);
    src.start(t);
    src.stop(t + o.dur + 0.05);
  }
  const api = {
    get muted() {
      return A.muted;
    },
    resume() {
      if (!ensure()) return;
      if (A.ctx.state === 'suspended') A.ctx.resume().catch(() => {});
    },
    suspend() {
      if (A.ctx?.state === 'running') A.ctx.suspend().catch(() => {});
    },
    setMuted(m) {
      A.muted = !!m;
      if (A.master) A.master.gain.value = A.muted ? 0 : 0.5;
    },
    setTheme(theme) {
      A.theme = theme;
      if (!A.ctx) return;
      const chord = PAD_CHORDS[theme] || PAD_CHORDS.title;
      A.padOsc.forEach((o, i) => {
        o.frequency.setTargetAtTime(chord[i], A.ctx.currentTime, 0.4);
      });
    },
    update(dt, s) {
      if (!A.ctx) return;
      const t = A.ctx.currentTime;
      const speed = s.speed || 0;
      const flying = s.flying && !s.paused;
      const boost = s.throttle === 'boost';
      const brake = s.throttle === 'brake';
      const targetEng = flying && s.engineOn ? (boost ? 0.085 : brake ? 0.045 : 0.062) : 0;
      A.engineGain.gain.setTargetAtTime(targetEng, t, 0.08);
      A.padGain.gain.setTargetAtTime(flying ? 0.018 : 0.05, t, 0.35);
      const sweep = Math.sin(t * 6) * (s.stall ? 22 : 0);
      A.engine.frequency.setTargetAtTime(52 + speed * 0.62 + (boost ? 34 : 0) + sweep, t, 0.06);
      A.engine2.frequency.setTargetAtTime(78 + speed * 0.92 + (boost ? 52 : 0), t, 0.06);
      A.engineFilt.frequency.setTargetAtTime(280 + speed * 5.2 + (boost ? 520 : 0), t, 0.08);
      A.windGain.gain.setTargetAtTime(flying ? 0.018 + (speed / 140) * 0.085 + (boost ? 0.03 : 0) : 0.004, t, 0.15);
      A.windFilt.frequency.setTargetAtTime(320 + speed * 5.5 + (boost ? 360 : 0), t, 0.12);
      void dt;
    },
    click() {
      tone({ freq: 660, to: 880, dur: 0.07, type: 'triangle', gain: 0.1 });
    },
    hover() {
      tone({ freq: 900, dur: 0.04, type: 'sine', gain: 0.035 });
    },
    ring(n, perfect) {
      const base = 523.25 * Math.pow(1.0595, Math.min(n, 6) * 2);
      tone({ freq: base, dur: 0.28, type: 'triangle', gain: 0.15 });
      tone({ freq: base * 1.5, dur: 0.34, type: 'sine', gain: 0.11, t0: 0.06 });
      if (perfect) {
        tone({ freq: base * 2, dur: 0.3, type: 'sine', gain: 0.1, t0: 0.12 });
        tone({ freq: base * 3, dur: 0.26, type: 'sine', gain: 0.06, t0: 0.18 });
      }
    },
    boost() {
      noise({ dur: 0.45, gain: 0.12, freq: 420, to: 1900, type: 'bandpass', q: 0.7 });
      tone({ freq: 160, to: 320, dur: 0.35, type: 'sawtooth', gain: 0.05 });
    },
    strike() {
      noise({ dur: 0.34, gain: 0.26, freq: 520, to: 120, type: 'lowpass' });
      tone({ freq: 110, to: 55, dur: 0.36, type: 'sawtooth', gain: 0.16 });
    },
    bounce() {
      tone({ freq: 330, dur: 0.12, type: 'square', gain: 0.09 });
      tone({ freq: 250, dur: 0.16, type: 'square', gain: 0.09, t0: 0.14 });
      noise({ dur: 0.2, gain: 0.12, freq: 2400, type: 'highpass' });
    },
    touchdown(greased) {
      noise({ dur: 0.22, gain: 0.14, freq: 1200, to: 300, type: 'bandpass' });
      tone({ freq: 96, to: 58, dur: 0.24, type: 'sine', gain: 0.2 });
      if (greased) {
        [0, 0.07, 0.14].forEach((t0, i) => tone({ freq: 659 * Math.pow(1.26, i), dur: 0.22, type: 'triangle', gain: 0.09, t0: t0 + 0.08 }));
      }
    },
    warn() {
      tone({ freq: 520, dur: 0.14, type: 'square', gain: 0.06 });
      tone({ freq: 520, dur: 0.14, type: 'square', gain: 0.06, t0: 0.2 });
    },
    engineOut() {
      tone({ freq: 240, to: 52, dur: 0.9, type: 'sawtooth', gain: 0.12 });
      noise({ dur: 0.7, gain: 0.08, freq: 900, to: 200, type: 'lowpass' });
    },
    thunder() {
      noise({ dur: 1.5, gain: 0.3, freq: 160, to: 60, type: 'lowpass', attack: 0.04 });
      noise({ dur: 0.3, gain: 0.12, freq: 1200, to: 300, type: 'bandpass' });
    },
    crash() {
      noise({ dur: 0.6, gain: 0.3, freq: 700, to: 90, type: 'lowpass' });
      tone({ freq: 140, to: 40, dur: 0.6, type: 'sawtooth', gain: 0.14 });
    },
    win() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((f, i) => {
        tone({ freq: f, dur: 0.38, type: 'triangle', gain: 0.14, t0: i * 0.11 });
        tone({ freq: f * 2, dur: 0.3, type: 'sine', gain: 0.06, t0: i * 0.11 + 0.02 });
      });
      [261.63, 329.63, 392.0, 523.25].forEach((f) => tone({ freq: f, dur: 1.1, type: 'sine', gain: 0.05, t0: 0.5, attack: 0.08 }));
    },
    lose() {
      [392.0, 329.63, 261.63, 196.0].forEach((f, i) => {
        tone({ freq: f, dur: 0.42, type: 'triangle', gain: 0.12, t0: i * 0.16 });
      });
    },
    starPop(i) {
      tone({ freq: 880 * Math.pow(1.2, i), dur: 0.24, type: 'triangle', gain: 0.11 });
      tone({ freq: 1760 * Math.pow(1.2, i), dur: 0.18, type: 'sine', gain: 0.05, t0: 0.03 });
    },
    whoosh() {
      noise({ dur: 0.3, gain: 0.07, freq: 700, to: 1400, type: 'bandpass', q: 0.6 });
    },
  };
  return api;
}
