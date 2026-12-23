import { teamOf } from "./pitch.js";
import type { Match } from "./pitch.js";

const SOUND_KEY = "nha-choi:football:sound";
const COUNTED = ["kick", "bounce", "tackle", "save", "light"] as const;
export type Cue = (typeof COUNTED)[number] | "goal" | "conceded" | "whistle";
export type Heard = Pick<Match, "counts" | "score" | "phase">;

/** Tiếng cần phát khi trận đấu đổi từ `before` sang `after`. */
export function cues(before: Heard, after: Heard): Cue[] {
  const heard: Cue[] = COUNTED.filter((name) => after.counts[name] > before.counts[name]);
  if (after.score[0] > before.score[0]) heard.push("goal");
  if (after.score[1] > before.score[1]) heard.push("conceded");
  if (after.phase !== before.phase && (after.phase === "over" || before.phase === "kickoff")) heard.push("whistle");
  return heard;
}

export function readMuted(): boolean {
  try { return localStorage.getItem(SOUND_KEY) === "off"; } catch { return false; }
}
export function saveMuted(muted: boolean): void {
  try { localStorage.setItem(SOUND_KEY, muted ? "off" : "on"); } catch { /* Vẫn tắt được trong lần chơi này. */ }
}

export interface FootballSound {
  /** `running` phát đủ tiếng, `ending` chỉ để nốt kết ngân hết, `silent` dừng hẳn. */
  setMode(mode: "running" | "ending" | "silent"): void;
  setMuted(muted: boolean): void;
  update(match: Match): void;
  dispose(): void;
}

/** Phải gọi sau một lần bấm của người chơi. Trả về null nếu thiết bị không có Web Audio. */
export function createFootballSound(startMuted: boolean): FootballSound | null {
  let context: AudioContext;
  try { context = new AudioContext(); } catch { return null; }
  let muted = startMuted;
  let mode: Parameters<FootballSound["setMode"]>[0] = "silent";
  let last: { match: Match; heard: Heard } | undefined;
  let lit = 0;

  const master = context.createGain();
  master.gain.value = 0.8;
  master.connect(context.destination);

  const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;

  // Khán giả là tiếng ồn lọc hẹp, to và sáng dần theo số đèn.
  const crowd = context.createGain();
  crowd.gain.value = 0;
  const voices = context.createBiquadFilter();
  voices.type = "bandpass";
  voices.frequency.value = 500;
  voices.Q.value = 0.7;
  const murmur = context.createBufferSource();
  murmur.buffer = noise;
  murmur.loop = true;
  murmur.connect(voices).connect(crowd).connect(master);
  murmur.start();

  function note(frequency: number, delay: number, length: number, volume: number, type: OscillatorType = "triangle") {
    const at = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    oscillator.connect(gain).connect(master);
    oscillator.start(at);
    oscillator.stop(at + length);
  }
  function hiss(cutoff: number, length: number, volume: number) {
    const at = context.currentTime;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = noise;
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(filter).connect(gain).connect(master);
    source.start(at);
    source.stop(at + length);
  }
  const melody = (pitches: number[], gap: number, length: number) =>
    pitches.forEach((pitch, index) => note(pitch, index * gap, length, 0.17));

  const SCALE = [523, 587, 659, 784, 880];
  const play: Record<Cue, () => void> = {
    kick: () => { hiss(900, 0.08, 0.35); note(130, 0, 0.12, 0.3, "sine"); },
    bounce: () => note(95, 0, 0.14, 0.25, "sine"),
    tackle: () => hiss(1600, 0.16, 0.3),
    save: () => { hiss(600, 0.2, 0.5); note(220, 0, 0.2, 0.15); },
    light: () => note(SCALE[Math.max(0, lit - 1)]!, 0, 0.5, 0.16),
    goal: () => { melody([523, 659, 784, 1047, 1319], 0.1, 0.8); hiss(1400, 1.8, 0.5); },
    conceded: () => melody([392, 330, 262], 0.18, 0.5),
    whistle: () => { note(2350, 0, 0.32, 0.06, "square"); note(2410, 0, 0.32, 0.05, "square"); },
  };

  function apply() {
    const change = muted || mode === "silent" ? context.suspend() : context.resume();
    void change.catch(() => undefined);
    if (mode !== "running") crowd.gain.setTargetAtTime(0, context.currentTime, 0.5);
  }

  return {
    setMode(next) { mode = next; apply(); },
    setMuted(next) { muted = next; apply(); },
    update(match) {
      const heard: Heard = { counts: { ...match.counts }, score: [...match.score], phase: match.phase };
      const before = last?.match === match ? last.heard : heard;
      last = { match, heard };
      lit = match.lights[teamOf(match.ball.owner ?? match.ball.lastTouch)];
      // Khi đang tắt tiếng mà vẫn đặt lịch thì mọi nốt sẽ dồn lại lúc bật lên.
      if (context.state !== "running") return;
      for (const cue of cues(before, heard)) play[cue]();
      crowd.gain.setTargetAtTime(match.phase === "goal" ? 0.3 : 0.05 + lit * 0.025, context.currentTime, 0.3);
      voices.frequency.setTargetAtTime(500 + lit * 90, context.currentTime, 0.3);
    },
    dispose() { void context.close().catch(() => undefined); },
  };
}
