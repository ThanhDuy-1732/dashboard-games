import type { Input } from "./pitch.js";

export type Button = "pass" | "shoot" | "sprint";
export interface Controls {
  press(source: string, button: Button): void;
  release(source: string): void;
  /** Mỗi trục từ -1 đến 1; x là hướng tấn công. */
  stick(x: number, z: number): void;
  /** Gọi đúng một lần cho mỗi bước mô phỏng. */
  read(): Input;
  clear(): void;
}

export function createControls(): Controls {
  const held = new Map<string, Button>();
  // Nút bấm rồi thả trước khi kịp đọc vẫn phải được nhận một lần.
  const tapped = new Set<Button>();
  // Những nút đã báo là đang bấm ở lần đọc trước.
  let last = new Set<Button>();
  let x = 0;
  let z = 0;
  return {
    press(source, button) {
      if (![...held.values()].includes(button)) tapped.add(button);
      held.set(source, button);
    },
    release(source) { held.delete(source); },
    stick(nextX, nextZ) {
      const scale = 1 / Math.max(1, Math.hypot(nextX, nextZ));
      x = nextX * scale;
      z = nextZ * scale;
    },
    read() {
      const on = new Set([...held.values(), ...tapped]);
      // Nhả rồi bấm lại trước khi kịp đọc: báo nhả một lần, lần đọc sau mới báo bấm.
      const again = [...tapped].filter((button) => last.has(button));
      tapped.clear();
      for (const button of again) { on.delete(button); tapped.add(button); }
      last = on;
      return { x, z, pass: on.has("pass"), shoot: on.has("shoot"), sprint: on.has("sprint") };
    },
    clear() { held.clear(); tapped.clear(); x = 0; z = 0; },
  };
}
