// Live Web Audio: a slow pad and glasshouse wind underneath, plus one short synthesised cue per action. All calls are guarded.
const CUES = {
  tap: [['n', 0, 0.035, 2400, 0.05, 'bandpass', 2], ['t', 660, 0, 0.045, 0.05, 'triangle']],
  hover: [['t', 1320, 0, 0.03, 0.018]],
  zoom: [['n', 0, 0.22, 600, 0.06, 'bandpass', 0.9, 2400], ['t', 330, 0, 0.2, 0.05, 'sine', 660]],
  close: [['n', 0, 0.16, 1800, 0.05, 'bandpass', 0.9, 500], ['t', 440, 0, 0.14, 0.045, 'sine', 220]],
  pickup: [['t', 659.25, 0, 0.32, 0.11, 'triangle'], ['t', 987.77, 0.11, 0.42, 0.12, 'triangle'], ['t', 1318.5, 0.2, 0.36, 0.05]],
  select: [['t', 740, 0, 0.07, 0.08, 'triangle'], ['t', 1108, 0.05, 0.1, 0.07, 'triangle']],
  deselect: [['t', 554, 0, 0.08, 0.06, 'triangle']],
  refuse: [['t', 150, 0, 0.16, 0.11, 'sine', 110], ['t', 196, 0.02, 0.1, 0.05, 'triangle']],
  'keypad-key': [['t', 697, 0, 0.09, 0.07], ['t', 1209, 0, 0.09, 0.05]],
  'keypad-wrong': [['t', 110, 0, 0.32, 0.16, 'sawtooth', 0, 420], ['t', 104, 0.04, 0.26, 0.12, 'square', 0, 300]],
  'keypad-open': [['n', 0, 0.09, 320, 0.18, 'bandpass', 1.2], ['t', 98, 0, 0.22, 0.18, 'triangle', 70], ['c', [523.25, 659.25, 783.99], 0.16, 0.7, 0.11, 'triangle', 0.07]],
  snip: [['n', 0, 0.07, 3600, 0.16, 'highpass', 2.4], ['n', 0.14, 0.07, 4200, 0.14, 'highpass', 2.4], ['t', 1900, 0.02, 0.05, 0.05, 'triangle', 2600]],
  'vine-fall': [['n', 0.22, 0.55, 900, 0.1, 'bandpass', 0.8, 320, 0.06]],
  'dial-notch': [['n', 0, 0.035, 900, 0.1, 'bandpass', 1.6], ['t', 'pitch', 0, 0.06, 0.1, 'triangle', 'pitchDown']],
  'dial-wrong': [['t', 92, 0, 0.3, 0.17, 'triangle', 68], ['n', 0, 0.18, 260, 0.1, 'bandpass', 0.8]],
  'dial-open': [['n', 0, 0.34, 420, 0.16, 'bandpass', 0.7, 180, 0.04], ['t', 140, 0, 0.32, 0.13, 'triangle', 90], ['c', [587.33, 739.99, 880], 0.28, 0.65, 0.1, 'triangle', 0.06]],
  pour: [['n', 0, 1.15, 1500, 0.075, 'bandpass', 0.8, 2400, 0.35], ['ticks', 1600, 130, 8, 0.15, 0.11, 0.09]],
  bloom: [['c', [392, 493.88, 587.33, 783.99, 987.77], 0, 1.9, 0.12, 'sine', 0.13], ['c', [293.66, 440, 587.33], 0.5, 1.6, 0.07, 'triangle', 0.1], ['n', 0.2, 1.4, 5200, 0.028, 'highpass', 0.8, 0, 0.6]],
  'key-take': [['t', 1174.66, 0, 0.3, 0.1], ['t', 1760, 0.08, 0.42, 0.09]],
  socket: [['n', 0, 0.2, 1400, 0.08, 'bandpass', 1.6, 600], ['t', 1318.5, 0.14, 0.4, 0.11], ['t', 1975.5, 0.22, 0.5, 0.07]],
  'phase-tick': [['t', 'phase', 0, 0.16, 0.12, 'triangle', 0, 900], ['n', 0, 0.04, 560, 0.07, 'bandpass', 1.2]],
  'gate-wrong': [['t', 84, 0, 0.34, 0.18, 'triangle', 60], ['n', 0, 0.2, 200, 0.09, 'bandpass', 0.7]],
  'gate-open': [['n', 0, 0.9, 300, 0.08, 'bandpass', 0.7, 1400, 0.25], ['c', [523.25, 659.25, 783.99, 1046.5], 0.1, 1.8, 0.13, 'sine', 0.09], ['n', 0.5, 1.6, 2600, 0.035, 'highpass', 0.6, 0, 0.7]],
  win: [['arp', 523.25, [659.25, 783.99, 1046.5, 1318.5], 0.09, 0.5, 0.11], ['c', [261.63, 329.63, 392, 523.25], 0.5, 1.8, 0.1, 'sine', 0.05]],
  'star-pop': [['t', 'star', 0, 0.26, 0.1, 'triangle'], ['t', 'star2', 0.04, 0.3, 0.06]],
  lose: [['arp', 659.25, [587.33, 493.88, 440, 329.63], 0.24, 0.6, 0.09, 1400]],
  'hint-ping': [['t', 987.77, 0, 0.5, 0.08], ['t', 1318.5, 0.12, 0.55, 0.06]],
  'hint-refuse': [['t', 180, 0, 0.12, 0.07, 'triangle']],
};
export function createAudioEngine() {
  let ctx = null, master = null, muted = false, on = false, buf = null;
  function ensure() {
    try {
      if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ctx.destination); }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch { ctx = null; }
    return ctx;
  }
  function noiseBuf() {
    if (!buf) { const n = Math.floor(ctx.sampleRate * 1.6); buf = ctx.createBuffer(1, n, ctx.sampleRate); const d = buf.getChannelData(0); let s = 1234567; for (let i = 0; i < n; i += 1) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = (s / 0x7fffffff) * 2 - 1; } }
    return buf;
  }
  function tone(f, at, dur, g = 0.12, type = 'sine', to = 0, lp = 0) {
    try {
      const t = ctx.currentTime + at, o = ctx.createOscillator(), a = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
      a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(Math.max(0.0002, g), t + 0.008); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      let n = o;
      if (lp) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); n = fl; }
      n.connect(a); a.connect(master); o.start(t); o.stop(t + dur + 0.05);
    } catch { /* silent */ }
  }
  function noise(at, dur, freq, g = 0.1, type = 'bandpass', q = 1.2, to = 0, att = 0.02) {
    try {
      const src = ctx.createBufferSource(); src.buffer = noiseBuf(); src.loop = true;
      const fl = ctx.createBiquadFilter(), a = ctx.createGain(), t = ctx.currentTime + at;
      fl.type = type; fl.frequency.setValueAtTime(freq, t); if (to) fl.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + dur); fl.Q.value = q;
      a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(Math.max(0.0002, g), t + att); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(fl); fl.connect(a); a.connect(master); src.start(t); src.stop(t + dur + 0.1);
    } catch { /* silent */ }
  }
  function startAmbience() {
    const c = ensure();
    if (!c || on) return;
    on = true;
    try {
      const pad = c.createGain(); pad.gain.value = 0.0001; pad.gain.exponentialRampToValueAtTime(0.05, c.currentTime + 4);
      const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 520; fl.Q.value = 0.7; fl.connect(pad); pad.connect(master);
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 160; lfo.connect(lg); lg.connect(fl.frequency); lfo.start();
      [110, 164.81, 261.63, 392, 493.88].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = f; o.detune.value = (i - 2) * 4; g.gain.value = i ? 0.22 : 0.5; o.connect(g); g.connect(fl); o.start(); });
      const w = c.createBufferSource(); w.buffer = noiseBuf(); w.loop = true;
      const wf = c.createBiquadFilter(), wg = c.createGain(), wl = c.createOscillator(), wlg = c.createGain();
      wf.type = 'bandpass'; wf.frequency.value = 620; wf.Q.value = 0.6; wg.gain.value = 0.018;
      wl.frequency.value = 0.11; wlg.gain.value = 240; wl.connect(wlg); wlg.connect(wf.frequency); wl.start();
      w.connect(wf); wf.connect(wg); wg.connect(master); w.start();
    } catch { /* optional */ }
  }
  function playCue(name, o = {}) {
    const c = ensure();
    if (!c || muted) return;
    try {
      const pitch = o.pitch ?? 240, st = 880 + (o.index ?? 0) * 220, ph = o.phase ?? 0;
      for (const step of CUES[name] ?? []) {
        const [k, ...v] = step;
        if (k === 't') tone(v[0] === 'pitch' ? pitch : v[0] === 'phase' ? 196 * Math.pow(2, ph / 12) : v[0] === 'star' ? st : v[0] === 'star2' ? st * 1.5 : v[0], v[1], v[2], v[3], v[4] ?? 'sine', v[5] === 'pitchDown' ? pitch * 0.82 : v[5] ?? 0, v[6] ?? 0);
        else if (k === 'n') noise(v[0], v[1], v[2], v[3], v[4], v[5], v[6] ?? 0, v[7] ?? 0.02);
        else if (k === 'c') v[0].forEach((f, i) => tone(f, v[1] + i * (v[5] ?? 0.04), v[2], v[3] / Math.sqrt(v[0].length), v[4] ?? 'sine'));
        else if (k === 'arp') [v[0], ...v[1]].forEach((f, i) => tone(f, i * v[2], v[3], v[4], 'triangle', 0, v[5] ?? 0));
        else if (k === 'ticks') for (let i = 0; i < v[2]; i += 1) tone(v[0] + i * v[1], v[3] + i * v[4], v[5], 0.03, 'sine', v[0] + 600);
      }
    } catch { /* never break the room */ }
  }
  function setMuted(v) { muted = Boolean(v); try { if (master) master.gain.value = muted ? 0 : 0.9; } catch { /* ignore */ } }
  return { unlock() { ensure(); startAmbience(); }, startAmbience, playCue, setMuted, isMuted: () => muted, hasContext: () => Boolean(ctx) };
}
