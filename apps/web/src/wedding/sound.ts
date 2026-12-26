import type { GameEvent, Step } from "./game.js";

export interface WeddingSound {
  play(step: Step): void;
  setMuted(muted: boolean): void;
  dispose(): void;
}

/** Phải gọi sau một lần bấm của người chơi. Trả về null nếu thiết bị không có Web Audio. */
export function createWeddingSound(startMuted: boolean): WeddingSound | null {
  let context: AudioContext;
  try { context = new AudioContext(); } catch { return null; }
  let muted = startMuted;
  const apply = () => void (muted ? context.suspend() : context.resume()).catch(() => undefined);

  function tone(from: number, to: number, length: number, volume: number, type: OscillatorType = "triangle", delay = 0) {
    const at = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, at);
    oscillator.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at + length);
  }
  const melody = (...notes: number[]) => notes.forEach((note, index) => tone(note, note, 0.2, 0.13, "triangle", index * 0.09));

  apply();
  return {
    play({ run, events }) {
      if (muted) return;
      const has = (kind: GameEvent["kind"]) => events.some((event) => event.kind === kind);
      // Mỗi bước chỉ kêu tiếng quan trọng nhất, cộng tiếng mất tim.
      if (run.phase === "won") melody(523, 659, 784, 1047, 1319);
      else if (run.phase === "lost") melody(392, 330, 262, 196);
      else if (has("leave")) melody(587, 784, 988);
      else if (has("snatch")) tone(720, 180, 0.22, 0.12, "sawtooth");
      else if (has("eat") || has("feed")) { tone(300, 210, 0.1, 0.2, "sine"); tone(280, 190, 0.1, 0.2, "sine", 0.14); }
      else if (has("scare")) tone(330, 520, 0.16, 0.12, "square");
      if (has("hurt")) tone(130, 50, 0.3, 0.4, "sine");
    },
    setMuted(next) { muted = next; apply(); },
    dispose() { void context.close().catch(() => undefined); },
  };
}
