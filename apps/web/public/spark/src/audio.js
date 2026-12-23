// Sound, synthesised with Web Audio at play time (no sound files): thumps and cracks for hits,
// a glassy tick for a guard, whooshes for swings, a zap for bolts and a boom for a KO. Audio
// starts on the first key or click, as browsers require.

export function createAudio() {
  let ctx = null;
  let noise = null;

  function unlock() {
    if (ctx) return;
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    ctx = new Context();
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  window.addEventListener('keydown', unlock);
  window.addEventListener('pointerdown', unlock);

  function envelope(gain, peak, attack, decay) {
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  function burst(filterType, frequency, peak, decay) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = frequency;
    const gain = ctx.createGain();
    envelope(gain, peak, 0.004, decay);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
    source.stop(ctx.currentTime + decay + 0.05);
  }

  function tone(type, from, to, peak, decay) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + decay);
    const gain = ctx.createGain();
    envelope(gain, peak, 0.005, decay);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + decay + 0.05);
  }

  /** Play the sounds of one frame's events. */
  function play(events) {
    if (!ctx) return;
    for (const event of events) {
      if (event.type === 'hit') {
        const heavy = event.move.weight !== 'light';
        tone('sine', heavy ? 140 : 220, 50, heavy ? 0.7 : 0.45, heavy ? 0.22 : 0.12);
        burst('bandpass', heavy ? 1400 : 2600, heavy ? 0.6 : 0.4, heavy ? 0.16 : 0.08);
      } else if (event.type === 'block') {
        tone('triangle', 1800, 900, 0.25, 0.08);
      } else if (event.type === 'armor') {
        tone('square', 300, 200, 0.2, 0.12);
      } else if (event.type === 'swing') {
        burst('highpass', event.move.weight === 'light' ? 3000 : 1800, 0.12, 0.1);
      } else if (event.type === 'projectile') {
        tone('sawtooth', 900, 1800, 0.18, 0.25);
      } else if (event.type === 'surge') {
        tone('sawtooth', 120, 900, 0.3, 0.5);
      } else if (event.type === 'clash') {
        burst('bandpass', 3500, 0.5, 0.2);
      } else if (event.type === 'knockdown') {
        tone('sine', 90, 40, 0.6, 0.3);
      } else if (event.type === 'roundEnd') {
        tone('sine', 70, 30, 0.9, 0.9);
        burst('lowpass', 400, 0.6, 0.6);
      } else if (event.type === 'announce') {
        tone('square', event.text === 'FIGHT' ? 660 : 440, event.text === 'FIGHT' ? 880 : 440, 0.15, 0.3);
      } else if (event.type === 'jump') {
        burst('highpass', 1200, 0.05, 0.06);
      }
    }
  }

  return { play, unlock };
}
