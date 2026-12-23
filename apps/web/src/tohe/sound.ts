import type { Match } from "./game.js";

export interface ToheSound {
  setPlaying(playing: boolean): void;
  setMuted(muted: boolean): void;
  update(match: Match): void;
  dispose(): void;
}

/** Phải gọi sau một lần bấm của người chơi. Trả về null nếu thiết bị không có Web Audio. */
export function createToheSound(startMuted: boolean): ToheSound | null {
  let context: AudioContext;
  try { context = new AudioContext(); } catch { return null; }
  let muted = startMuted;
  let playing = false;
  let beat = 0;
  let nextBeat = 0;
  const master = context.createGain();
  master.gain.value = 0.75;
  master.connect(context.destination);
  const noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;

  function tone(from: number, to: number, length: number, volume: number, type: OscillatorType = "triangle", delay = 0) {
    const at = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, at);
    oscillator.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    oscillator.connect(gain).connect(master);
    oscillator.start(at);
    oscillator.stop(at + length);
  }
  function hiss(frequency: number, length: number, volume: number, delay = 0) {
    const at = context.currentTime + delay;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = noise;
    filter.type = "bandpass";
    filter.frequency.value = frequency;
    filter.Q.value = 0.7;
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(filter).connect(gain).connect(master);
    source.start(at);
    source.stop(at + length);
  }
  const drum = (high: boolean, volume: number, delay = 0) => { tone(high ? 230 : 120, high ? 150 : 55, high ? 0.12 : 0.26, volume, "sine", delay); hiss(high ? 1900 : 500, 0.05, volume * 0.35, delay); };
  const melody = (notes: number[], gap: number, volume: number) => notes.forEach((note, index) => tone(note, note, 0.32, volume, "triangle", index * gap));

  function apply() {
    void (muted || !playing ? context.suspend() : context.resume()).catch(() => undefined);
  }
  return {
    setPlaying(next) { playing = next; apply(); },
    setMuted(next) { muted = next; apply(); },
    update(match) {
      // Khi đang tắt tiếng mà vẫn đặt lịch thì mọi nốt sẽ dồn lại lúc bật lên.
      if (context.state !== "running") return;
      for (const event of match.events) {
        if (event.kind === "hit") { tone(event.big ? 190 : 300, event.big ? 50 : 110, event.big ? 0.24 : 0.13, event.big ? 0.5 : 0.32, "sine"); hiss(event.big ? 700 : 1300, event.big ? 0.16 : 0.08, event.big ? 0.5 : 0.3); }
        else if (event.kind === "guarded") { if (event.big) melody([1175, 1760], 0.05, 0.2); else hiss(2400, 0.06, 0.22); }
        else if (event.kind === "read") melody([659, 880, 1175], 0.06, 0.16);
        else if (event.kind === "swing") hiss(1700, 0.09, 0.09);
        else if (event.kind === "jump") tone(240, 480, 0.12, 0.08);
        else if (event.kind === "shot") { hiss(500, 0.4, 0.3); tone(170, 420, 0.3, 0.12, "sawtooth"); }
        else if (event.kind === "super") { melody([392, 523, 659, 784, 1047], 0.05, 0.16); drum(false, 0.5); }
        else if (event.kind === "fall") drum(false, 0.4);
        else if (event.kind === "round") { drum(true, 0.3); drum(true, 0.3, 0.16); drum(false, 0.5, 0.32); }
        else if (event.kind === "fight") { tone(330, 326, 1.1, 0.26, "sine"); tone(497, 490, 0.8, 0.12, "sine"); }
        else if (event.kind === "ko") melody(event.winner === null ? [440, 440] : [523, 587, 659, 784, 1047], 0.12, 0.17);
      }
      // Trống hội: tùng, cắc cắc, tùng tùng cắc.
      const now = context.currentTime;
      if (match.phase !== "fight") { nextBeat = now + 0.1; return; }
      const gap = match.clock < 600 ? 0.17 : 0.22;
      while (nextBeat < now + 0.1) {
        const hit = "l.hhl.l.l.hhllh."[beat % 16];
        if (hit !== "." && nextBeat >= now) drum(hit === "h", hit === "h" ? 0.055 : 0.13, nextBeat - now);
        beat += 1;
        nextBeat += gap;
      }
    },
    dispose() { void context.close().catch(() => undefined); },
  };
}
