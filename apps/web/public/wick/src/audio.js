// All sound is made here with oscillators and noise: no audio files.

export function createAudio() {
  let context = null;
  let master;
  let engine;
  let muted = false;

  /** Browsers allow sound only after a key or click, so the first one calls this. */
  function wake() {
    if (context) { if (context.state === "suspended") context.resume().catch(() => {}); return; }
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    context = new Context();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(context.destination);

    const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = context.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 240;
    engine = context.createGain();
    engine.gain.value = 0;
    noise.connect(filter).connect(engine).connect(master);
    noise.start();

    // A slow three-note drone, the sound of being far from home.
    for (const [pitch, level] of [[55, 0.05], [82.4, 0.03], [123.5, 0.014]]) {
      const voice = context.createOscillator();
      const gain = context.createGain();
      const sway = context.createOscillator();
      const depth = context.createGain();
      voice.frequency.value = pitch;
      gain.gain.value = level;
      sway.frequency.value = 0.04 + pitch / 2000;
      depth.gain.value = level * 0.7;
      sway.connect(depth).connect(gain.gain);
      voice.connect(gain).connect(master);
      voice.start();
      sway.start();
    }
  }

  function note(pitch, length, level, type = 'sine', delay = 0, slide = 1) {
    if (!context) return;
    const start = context.currentTime + delay;
    const voice = context.createOscillator();
    const gain = context.createGain();
    voice.type = type;
    voice.frequency.setValueAtTime(pitch, start);
    voice.frequency.exponentialRampToValueAtTime(pitch * slide, start + length);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    voice.connect(gain).connect(master);
    voice.start(start);
    voice.stop(start + length);
  }

  return {
    wake,
    suspend() { if (context?.state === "running") context.suspend().catch(() => {}); },
    thrust(level) {
      if (engine) engine.gain.setTargetAtTime(level * 0.5, context.currentTime, 0.08);
    },
    scan: () => note(660, 0.9, 0.16, 'sine', 0, 1.5),
    echo: (index) => note(880 * 1.122 ** (index * 2), 0.7, 0.12, 'triangle', 0.02),
    dig: () => note(95, 0.09, 0.12, 'square', 0, 0.6),
    bump: () => note(120, 0.3, 0.3, 'triangle', 0, 0.4),
    step: () => note(520, 0.08, 0.06, 'triangle'),
    discovery() {
      [392, 493.9, 587.3, 784].forEach((pitch, i) => note(pitch, 1.6 - i * 0.15, 0.13, 'triangle', i * 0.11));
    },
    relight() {
      [196, 293.7, 392, 493.9, 587.3, 784, 987.8].forEach((pitch, i) => note(pitch, 4, 0.12, 'triangle', i * 0.22));
    },
    fail: () => [330, 262, 196].forEach((pitch, i) => note(pitch, 1.2, 0.12, 'sine', i * 0.35)),
    toggle() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
  };
}
