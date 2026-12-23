import type { Run } from "./game.js";

const SOUND_KEY = "nha-choi:delivery:sound";
export type Cue = "pickup" | "deliver" | "hit" | "tick" | "won" | "lost";
export type Heard = Pick<Run, "carrying" | "delivered" | "hits" | "timeLeft" | "status">;

/** Tiếng cần phát khi ván chơi đổi từ `before` sang `after`. */
export function cues(before: Heard, after: Heard): Cue[] {
  const heard: Cue[] = [];
  if (after.hits > before.hits) heard.push("hit");
  if (after.status !== before.status && after.status !== "running") return [...heard, after.status];
  if (after.delivered > before.delivered) heard.push("deliver");
  else if (after.carrying && !before.carrying) heard.push("pickup");
  if (after.timeLeft <= 10 && Math.ceil(after.timeLeft) < Math.ceil(before.timeLeft)) heard.push("tick");
  return heard;
}

export function readMuted(): boolean {
  try { return localStorage.getItem(SOUND_KEY) === "off"; } catch { return false; }
}
export function saveMuted(muted: boolean): void {
  try { localStorage.setItem(SOUND_KEY, muted ? "off" : "on"); } catch { /* Vẫn tắt được trong lần chơi này. */ }
}

export interface DeliverySound {
  /** `running` phát đủ tiếng, `ending` chỉ để nốt kết ngân hết, `silent` dừng hẳn. */
  setMode(mode: "running" | "ending" | "silent"): void;
  setMuted(muted: boolean): void;
  update(run: Run, boost: boolean): void;
  dispose(): void;
}

/** Phải gọi sau một lần bấm của người chơi. Trả về null nếu thiết bị không có Web Audio. */
export function createDeliverySound(startMuted: boolean): DeliverySound | null {
  let context: AudioContext;
  try { context = new AudioContext(); } catch { return null; }
  let muted = startMuted;
  let mode: Parameters<DeliverySound["setMode"]>[0] = "silent";
  let last: { run: Run; heard: Heard } | undefined;

  const master = context.createGain();
  master.gain.value = 0.8;
  master.connect(context.destination);

  const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;

  // Tiếng máy: hai dao động lệch nhau một quãng tám, lọc bớt tiếng chói.
  const engine = context.createGain();
  engine.gain.value = 0;
  const muffler = context.createBiquadFilter();
  muffler.type = "lowpass";
  muffler.connect(engine).connect(master);
  const pistons = ([["sawtooth", 1], ["square", 0.5]] as const).map(([type, ratio]) => {
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.connect(muffler);
    oscillator.start();
    return { oscillator, ratio };
  });

  const rain = context.createGain();
  rain.gain.value = 0;
  const drizzle = context.createBiquadFilter();
  drizzle.type = "bandpass";
  drizzle.frequency.value = 1800;
  drizzle.Q.value = 0.4;
  const shower = context.createBufferSource();
  shower.buffer = noise;
  shower.loop = true;
  shower.connect(drizzle).connect(rain).connect(master);
  shower.start();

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
  const melody = (pitches: number[], gap: number, length: number, volume: number) =>
    pitches.forEach((pitch, index) => note(pitch, index * gap, length, volume));

  function thump() {
    const at = context.currentTime;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = noise;
    filter.type = "lowpass";
    filter.frequency.value = 700;
    gain.gain.setValueAtTime(0.5, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.25);
    source.connect(filter).connect(gain).connect(master);
    source.start(at);
    source.stop(at + 0.25);
    note(95, 0, 0.2, 0.3, "sine");
  }

  // Các nốt nằm trong thang ngũ cung Đô Rê Mi Sol La.
  const play: Record<Cue, () => void> = {
    pickup: () => melody([587, 880], 0.09, 0.25, 0.18),
    deliver: () => melody([523, 659, 784, 1047], 0.1, 0.7, 0.18),
    hit: thump,
    tick: () => note(1175, 0, 0.07, 0.1, "square"),
    won: () => melody([523, 587, 659, 784, 880, 1047, 1319], 0.13, 1.1, 0.17),
    lost: () => melody([440, 392, 330, 262], 0.2, 0.6, 0.17),
  };

  function apply() {
    const change = muted || mode === "silent" ? context.suspend() : context.resume();
    void change.catch(() => undefined);
    if (mode === "running") return;
    engine.gain.setTargetAtTime(0, context.currentTime, 0.08);
    rain.gain.setTargetAtTime(0, context.currentTime, 0.4);
  }

  return {
    setMode(next) { mode = next; apply(); },
    setMuted(next) { muted = next; apply(); },
    update(run, boost) {
      const { carrying, delivered, hits, timeLeft, status } = run;
      const heard = { carrying, delivered, hits, timeLeft, status };
      const before = last?.run === run ? last.heard : heard;
      last = { run, heard };
      // Khi đang tắt tiếng mà vẫn đặt lịch thì mọi nốt sẽ dồn lại lúc bật lên.
      if (context.state !== "running") return;
      for (const cue of cues(before, heard)) play[cue]();
      const now = context.currentTime;
      const pace = Math.abs(run.bike.speed);
      const pitch = 62 + pace * 7 + (boost ? 14 : 0);
      for (const { oscillator, ratio } of pistons) oscillator.frequency.setTargetAtTime(pitch * ratio, now, 0.07);
      muffler.frequency.setTargetAtTime(380 + pace * 45 + (boost ? 250 : 0), now, 0.07);
      engine.gain.setTargetAtTime(0.045 + pace * 0.0025, now, 0.08);
      rain.gain.setTargetAtTime(run.shift === 2 ? 0.15 : 0, now, 0.4);
    },
    dispose() { void context.close().catch(() => undefined); },
  };
}
