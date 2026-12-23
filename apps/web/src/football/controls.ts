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
  let x = 0;
  let z = 0;
  return {
    press(source, button) { held.set(source, button); tapped.add(button); },
    release(source) { held.delete(source); },
    stick(nextX, nextZ) {
      const scale = 1 / Math.max(1, Math.hypot(nextX, nextZ));
      x = nextX * scale;
      z = nextZ * scale;
    },
    read() {
      const on = new Set([...held.values(), ...tapped]);
      tapped.clear();
      return { x, z, pass: on.has("pass"), shoot: on.has("shoot"), sprint: on.has("sprint") };
    },
    clear() { held.clear(); tapped.clear(); x = 0; z = 0; },
  };
}
