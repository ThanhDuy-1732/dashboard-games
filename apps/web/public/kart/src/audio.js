// 100% synthesized sound with Web Audio: a speed-following engine hum, a filtered noise
// ambience per route, and short cues for UI, items, drift sparks, boosts, hits, laps and the
// finish fanfare. Everything is lazy and guarded, so headless or blocked audio never throws.
export function createAudio() {
  let ctx = null, master = null, engine = null, amb = null, noiseBuf = null;
  let muted = false, unlocked = false, engineOn = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.85; master.connect(ctx.destination);
      const len = Math.floor(ctx.sampleRate * 2);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      let s = 1234567;
      for (let i = 0; i < len; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = (s / 2147483648 - 1) * 0.6; }
    } catch { ctx = null; }
    return ctx;
  }

  function tone({ type = 'sine', f0 = 440, f1 = f0, t = 0.15, vol = 0.2, delay = 0 }) {
    if (!ctx || muted) return;
    try {
      const now = ctx.currentTime + delay;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, now);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + t);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + t);
      o.connect(g); g.connect(master); o.start(now); o.stop(now + t + 0.03);
    } catch { /* ignore */ }
  }

  function noise({ t = 0.2, vol = 0.15, f0 = 800, f1 = 300, q = 1.2, delay = 0 }) {
    if (!ctx || muted || !noiseBuf) return;
    try {
      const now = ctx.currentTime + delay;
      const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.Q.value = q;
      flt.frequency.setValueAtTime(f0, now); flt.frequency.exponentialRampToValueAtTime(Math.max(60, f1), now + t);
      const g = ctx.createGain(); g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.0001, now + t);
      src.connect(flt); flt.connect(g); g.connect(master); src.start(now); src.stop(now + t + 0.03);
    } catch { /* ignore */ }
  }

  function unlock() {
    const c = ensure();
    if (!c) return;
    try { if (c.state !== 'running') c.resume().catch(() => {}); } catch { /* ignore */ }
    unlocked = true;
  }

  function suspend() { if (ctx) ctx.suspend().catch(() => {}); }

  function setMute(m) {
    muted = !!m;
    if (master && ctx) { try { master.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.02); } catch { master.gain.value = muted ? 0 : 0.85; } }
  }

  function startEngine() {
    if (!ctx) return;
    engineOn = true;
    if (engine) return;
    try {
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
      o1.type = 'sawtooth'; o2.type = 'square'; o1.frequency.value = 55; o2.frequency.value = 27.5;
      flt.type = 'lowpass'; flt.frequency.value = 320; flt.Q.value = 2;
      g.gain.value = 0;
      o1.connect(flt); o2.connect(flt); flt.connect(g); g.connect(master);
      o1.start(); o2.start();
      engine = { o1, o2, flt, g };
    } catch { engine = null; }
  }

  function updateEngine(speed, boosting, drifting) {
    if (!ctx || !engine) return;
    try {
      const now = ctx.currentTime;
      const f = 46 + speed * 4.4 + (boosting ? 38 : 0);
      engine.o1.frequency.setTargetAtTime(f, now, 0.05);
      engine.o2.frequency.setTargetAtTime(f * 0.5, now, 0.05);
      engine.flt.frequency.setTargetAtTime(260 + speed * 22 + (boosting ? 500 : 0), now, 0.06);
      const vol = muted || !engineOn ? 0 : 0.035 + (boosting ? 0.03 : 0) + (drifting ? 0.012 : 0);
      engine.g.gain.setTargetAtTime(vol, now, 0.08);
    } catch { /* ignore */ }
  }

  function stopEngine() {
    engineOn = false;
    if (engine) { try { engine.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); } catch { /* ignore */ } }
  }

  function startAmbience(theme) {
    if (!ctx || !noiseBuf) return;
    try {
      if (amb) { try { amb.src.stop(); } catch { /* ignore */ } amb = null; }
      const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.Q.value = 0.7;
      flt.frequency.value = theme === 'kelp' ? 620 : theme === 'ember' ? 360 : 880;
      const g = ctx.createGain(); g.gain.value = 0;
      src.connect(flt); flt.connect(g); g.connect(master); src.start();
      g.gain.setTargetAtTime(0.028, ctx.currentTime, 0.6);
      amb = { src, flt, g };
    } catch { amb = null; }
  }

  function stopAmbience() {
    if (amb) { try { amb.g.gain.setTargetAtTime(0, ctx.currentTime, 0.2); amb.src.stop(ctx.currentTime + 0.6); } catch { /* ignore */ } amb = null; }
  }

  function playCue(name) {
    if (!ctx) return;
    try {
      switch (name) {
        case 'ui': tone({ type: 'square', f0: 620, f1: 640, t: 0.06, vol: 0.1 }); break;
        case 'select': tone({ type: 'triangle', f0: 520, f1: 780, t: 0.09, vol: 0.16 }); tone({ type: 'triangle', f0: 780, f1: 1040, t: 0.1, vol: 0.12, delay: 0.07 }); break;
        case 'deny': tone({ type: 'square', f0: 180, f1: 120, t: 0.16, vol: 0.14 }); break;
        case 'count': tone({ type: 'triangle', f0: 440, f1: 440, t: 0.14, vol: 0.22 }); break;
        case 'go': tone({ type: 'triangle', f0: 880, f1: 990, t: 0.4, vol: 0.26 }); break;
        case 'crate': tone({ type: 'sine', f0: 320, f1: 920, t: 0.12, vol: 0.22 }); tone({ type: 'triangle', f0: 980, f1: 1320, t: 0.1, vol: 0.14, delay: 0.07 }); break;
        case 'item': tone({ type: 'square', f0: 520, f1: 860, t: 0.12, vol: 0.16 }); break;
        case 'pad': noise({ t: 0.35, vol: 0.2, f0: 500, f1: 2400, q: 1.6 }); tone({ type: 'sawtooth', f0: 260, f1: 760, t: 0.3, vol: 0.16 }); break;
        case 'drift1': tone({ type: 'triangle', f0: 660, f1: 880, t: 0.09, vol: 0.16 }); break;
        case 'drift2': tone({ type: 'triangle', f0: 780, f1: 1100, t: 0.1, vol: 0.18 }); tone({ type: 'square', f0: 990, f1: 1320, t: 0.08, vol: 0.1, delay: 0.05 }); break;
        case 'drift3': tone({ type: 'triangle', f0: 880, f1: 1480, t: 0.14, vol: 0.2 }); tone({ type: 'square', f0: 1320, f1: 1760, t: 0.12, vol: 0.12, delay: 0.06 }); break;
        case 'turbo': noise({ t: 0.42, vol: 0.24, f0: 2200, f1: 420, q: 1.1 }); tone({ type: 'sawtooth', f0: 520, f1: 180, t: 0.32, vol: 0.14 }); break;
        case 'conch': tone({ type: 'sawtooth', f0: 190, f1: 320, t: 0.36, vol: 0.24 }); tone({ type: 'square', f0: 95, f1: 150, t: 0.36, vol: 0.1 }); noise({ t: 0.3, vol: 0.1, f0: 700, f1: 1300 }); break;
        case 'kelp': tone({ type: 'sine', f0: 240, f1: 80, t: 0.22, vol: 0.22 }); noise({ t: 0.12, vol: 0.1, f0: 300, f1: 140 }); break;
        case 'shield': for (let i = 0; i < 4; i++) tone({ type: 'sine', f0: 660 + i * 180, f1: 720 + i * 200, t: 0.15, vol: 0.12, delay: i * 0.045 }); break;
        case 'riptide': noise({ t: 0.6, vol: 0.26, f0: 420, f1: 2600, q: 1.4 }); tone({ type: 'sawtooth', f0: 180, f1: 640, t: 0.5, vol: 0.18 }); tone({ type: 'triangle', f0: 640, f1: 1280, t: 0.4, vol: 0.14, delay: 0.1 }); break;
        case 'hit': tone({ type: 'square', f0: 520, f1: 140, t: 0.45, vol: 0.2 }); noise({ t: 0.25, vol: 0.16, f0: 900, f1: 250 }); break;
        case 'blocked': tone({ type: 'sine', f0: 1040, f1: 760, t: 0.2, vol: 0.2 }); tone({ type: 'triangle', f0: 760, f1: 520, t: 0.16, vol: 0.14, delay: 0.08 }); break;
        case 'lap': tone({ type: 'triangle', f0: 660, f1: 660, t: 0.14, vol: 0.2 }); tone({ type: 'triangle', f0: 880, f1: 880, t: 0.22, vol: 0.22, delay: 0.12 }); break;
        case 'final': tone({ type: 'triangle', f0: 660, f1: 660, t: 0.12, vol: 0.2 }); tone({ type: 'triangle', f0: 880, f1: 880, t: 0.12, vol: 0.2, delay: 0.1 }); tone({ type: 'triangle', f0: 1100, f1: 1320, t: 0.3, vol: 0.24, delay: 0.2 }); break;
        case 'splash': noise({ t: 0.4, vol: 0.22, f0: 1300, f1: 320, q: 0.8 }); break;
        case 'pause': tone({ type: 'triangle', f0: 520, f1: 380, t: 0.12, vol: 0.16 }); break;
        case 'fanfare': {
          const notes = [523, 659, 784, 1047, 988, 1047, 1319];
          notes.forEach((f, i) => { tone({ type: 'triangle', f0: f, f1: f, t: i === notes.length - 1 ? 0.55 : 0.18, vol: 0.22, delay: i * 0.13 }); tone({ type: 'square', f0: f / 2, f1: f / 2, t: 0.16, vol: 0.07, delay: i * 0.13 }); });
          noise({ t: 0.9, vol: 0.07, f0: 1600, f1: 900, q: 0.8, delay: 0.5 });
          break;
        }
        case 'lose': [392, 330, 262].forEach((f, i) => tone({ type: 'triangle', f0: f, f1: f * 0.96, t: 0.26, vol: 0.18, delay: i * 0.17 })); break;
        default: break;
      }
    } catch { /* ignore */ }
  }

  return {
    unlock, suspend, setMute, startEngine, updateEngine, stopEngine, startAmbience, stopAmbience, playCue,
    get ctx() { return ctx; }, get muted() { return muted; }, get unlocked() { return unlocked; },
  };
}
