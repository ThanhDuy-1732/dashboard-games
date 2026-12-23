import { ARENA, createMatch, currentMove, hitbox } from "./game.js";
import type { Fighter, Match } from "./game.js";
import { drawFigure, fighterColor } from "./figures.js";
import { fighter } from "./roster.js";
import type { FighterId } from "./roster.js";

type Ctx = CanvasRenderingContext2D;
export const STAGES = ["Đêm Trung Thu", "Chợ quê", "Sân đình"] as const;
export type StageId = 0 | 1 | 2;

const BACK_W = 1700;
const BACK_H = 1240;
const FLOOR = 760;
const LEFT = -350;
const SKY = [["#131a45", "#3b2f72", "#a2527c"], ["#ffcf8a", "#ffb37a", "#f7e0ae"], ["#7fc6cf", "#bfe3cf", "#fbeec2"]] as const;
const TRAY = [["#8a3b2a", "#5a2020", "#ffb950"], ["#b8763a", "#7b4720", "#ffe2a0"], ["#a14a2c", "#66281b", "#ffd98a"]] as const;

/** Số ngẫu nhiên cố định để sân nào vẽ lại cũng giống nhau. */
const scatter = (index: number, salt: number) => { const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453; return value - Math.floor(value); };
const fillOf = (ctx: Ctx, top: number, bottom: number, colors: readonly string[]) => {
  const gradient = ctx.createLinearGradient(0, top, 0, bottom);
  colors.forEach((color, index) => gradient.addColorStop(index / (colors.length - 1), color));
  return gradient;
};
function poly(ctx: Ctx, points: readonly (readonly [number, number])[], color: string) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}
function disc(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string | CanvasGradient) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
}
function glow(ctx: Ctx, x: number, y: number, r: number, color: string) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, color); light.addColorStop(1, `${color.slice(0, 7)}00`);
  disc(ctx, x, y, r, r, light);
}
function roof(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, edge: string) {
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 44, y - 20);
  ctx.quadraticCurveTo(x - w / 2, y + 4, x - w * 0.36, y - h);
  ctx.lineTo(x + w * 0.36, y - h);
  ctx.quadraticCurveTo(x + w / 2, y + 4, x + w / 2 + 44, y - 20);
  ctx.quadraticCurveTo(x + w / 2, y + 26, x, y + 18);
  ctx.quadraticCurveTo(x - w / 2, y + 26, x - w / 2 - 44, y - 20);
  ctx.fillStyle = color; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.strokeStyle = edge; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.45;
  for (let row = 0; row < 7; row += 1) for (let dx = -w / 2 - 50; dx < w / 2 + 50; dx += 22) { ctx.beginPath(); ctx.arc(x + dx + (row % 2) * 11, y - h + row * h / 5.4, 11, 0.1, Math.PI - 0.1); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = edge; ctx.fillRect(x - w * 0.38, y - h - 9, w * 0.76, 11);
  for (const side of [-1, 1]) { disc(ctx, x + side * w * 0.38, y - h - 12, 11, 11, edge); disc(ctx, x + side * (w / 2 + 42), y - 24, 8, 8, edge); }
}
function star(ctx: Ctx, x: number, y: number, r: number, color: string, turn = -Math.PI / 2) {
  ctx.beginPath();
  for (let index = 0; index < 10; index += 1) { const a = turn + index * Math.PI / 5; const d = index % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}
function starLantern(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.strokeStyle = "#2b1633"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - r * 2.4); ctx.lineTo(x, y); ctx.stroke();
  glow(ctx, x, y, r * 2.8, "#ffc85a66");
  ctx.beginPath(); ctx.arc(x, y, r * 1.12, 0, Math.PI * 2); ctx.lineWidth = r * 0.14; ctx.strokeStyle = "#ffe08a"; ctx.stroke();
  star(ctx, x, y, r, color);
  star(ctx, x, y, r * 0.55, "#ffe9a0");
  ctx.strokeStyle = color; ctx.lineWidth = 3;
  for (const dx of [-5, 0, 5]) { ctx.beginPath(); ctx.moveTo(x + dx, y + r * 1.1); ctx.lineTo(x + dx, y + r * 1.7); ctx.stroke(); }
}
function crowd(ctx: Ctx, tones: readonly string[], hat: string) {
  for (let index = 0; index < 30; index += 1) {
    const x = 30 + index * 58 + scatter(index, 1) * 20, y = FLOOR - 62 - scatter(index, 2) * 26;
    disc(ctx, x, y + 50, 27, 40, tones[index % tones.length]!);
    disc(ctx, x, y, 14, 15, tones[(index + 1) % tones.length]!);
    if (index % 3 === 0) poly(ctx, [[x - 27, y - 4], [x, y - 26], [x + 27, y - 4]], hat);
  }
}

function paintStage(stage: StageId): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = BACK_W; canvas.height = BACK_H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = fillOf(ctx, 0, FLOOR, SKY[stage]);
  ctx.fillRect(0, 0, BACK_W, BACK_H);
  if (stage === 0) {
    for (let index = 0; index < 110; index += 1) disc(ctx, scatter(index, 3) * BACK_W, scatter(index, 4) * 480, 1 + scatter(index, 5) * 1.6, 1 + scatter(index, 5) * 1.6, "#ffeccb");
    glow(ctx, 850, 330, 300, "#ffe9b055"); disc(ctx, 850, 330, 112, 112, "#ffefc0");
    for (const [x, y, r] of [[812, 300, 24], [880, 360, 32], [890, 285, 14]] as const) disc(ctx, x, y, r, r, "#f3d99a");
    for (let index = 0; index < 9; index += 1) disc(ctx, index * 220, FLOOR - 40, 190, 130 + scatter(index, 6) * 60, "#352762");
    for (const [x, w, h] of [[170, 260, 190], [480, 220, 150], [1230, 240, 165], [1530, 270, 200]] as const) {
      ctx.fillStyle = "#2a1c4d"; ctx.fillRect(x - w / 2, FLOOR - h, w, h);
      roof(ctx, x, FLOOR - h, w, 62, "#41275e", "#1e123d");
      for (let dx = -w / 2 + 22; dx < w / 2 - 30; dx += 50) { glow(ctx, x + dx + 14, FLOOR - h + 62, 50, "#ffb94a55"); ctx.fillStyle = "#ffc65e"; ctx.fillRect(x + dx, FLOOR - h + 40, 28, 44); ctx.fillStyle = "#7c3b45"; ctx.fillRect(x + dx + 12, FLOOR - h + 40, 4, 44); }
    }
    ctx.strokeStyle = "#1e123d"; ctx.lineWidth = 3;
    for (const y of [420, 480]) { ctx.beginPath(); ctx.moveTo(0, y - 70); ctx.quadraticCurveTo(425, y + 60, 850, y - 40); ctx.quadraticCurveTo(1275, y + 60, 1700, y - 70); ctx.stroke(); }
    for (const [index, x] of [90, 270, 450, 630, 1070, 1250, 1430, 1610].entries()) starLantern(ctx, x, 505 + (index % 2) * 45, 32, ["#ff4f45", "#ff9d2e", "#39b88a", "#f05a9d"][index % 4]!);
    crowd(ctx, ["#24183f", "#2f1f4d", "#3a2557"], "#4b3268");
  } else if (stage === 1) {
    glow(ctx, 1230, 330, 320, "#fff3c488"); disc(ctx, 1230, 330, 74, 74, "#fff5cf");
    for (let index = 0; index < 8; index += 1) disc(ctx, index * 250, FLOOR - 70, 210, 120 + scatter(index, 7) * 80, "#d99a5b");
    for (let index = 0; index < 6; index += 1) {
      const x = 120 + index * 300, h = 330 + scatter(index, 8) * 90;
      ctx.strokeStyle = "#7d5128"; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(x, FLOOR); ctx.quadraticCurveTo(x + 26, FLOOR - h / 2, x + 8, FLOOR - h); ctx.stroke();
      ctx.strokeStyle = "#5f8a3a"; ctx.lineWidth = 13; ctx.lineCap = "round";
      for (const a of [-2.9, -2.4, -1.8, -1.2, -0.6, -0.15]) { ctx.beginPath(); ctx.moveTo(x + 8, FLOOR - h); ctx.quadraticCurveTo(x + 8 + Math.cos(a) * 62, FLOOR - h + Math.sin(a) * 62, x + 8 + Math.cos(a) * 118, FLOOR - h + Math.sin(a) * 50 + 34); ctx.stroke(); }
    }
    for (let index = 0; index < 5; index += 1) {
      const x = 170 + index * 340, w = 250, y = FLOOR - 205;
      const [cloth, light] = [["#c8452f", "#ffe6ba"], ["#2f8072", "#fff0c9"], ["#d98a1f", "#fff3d2"], ["#8b3f72", "#ffe3cf"], ["#3a72a8", "#fdf0d0"]][index]!;
      ctx.fillStyle = "#6f4322"; ctx.fillRect(x - w / 2 + 8, y, 9, 205); ctx.fillRect(x + w / 2 - 17, y, 9, 205);
      ctx.fillStyle = "#8c5a30"; ctx.fillRect(x - w / 2, FLOOR - 92, w, 92);
      ctx.fillStyle = "#a9713e"; ctx.fillRect(x - w / 2 - 8, FLOOR - 100, w + 16, 14);
      for (let item = 0; item < 9; item += 1) disc(ctx, x - 98 + item * 24, FLOOR - 111 - (item % 2) * 9, 15, 14, ["#e8512f", "#f2b233", "#6ba23a", "#b93d62"][(item + index) % 4]!);
      for (let strip = 0; strip < 8; strip += 1) poly(ctx, [[x - w / 2 + strip * w / 8, y - 42], [x - w / 2 + (strip + 1) * w / 8, y - 42], [x - w / 2 - 18 + (strip + 1) * (w + 36) / 8, y + 22], [x - w / 2 - 18 + strip * (w + 36) / 8, y + 22]], strip % 2 ? light! : cloth!);
      for (let strip = 0; strip < 8; strip += 1) disc(ctx, x - w / 2 - 18 + (strip + 0.5) * (w + 36) / 8, y + 22, (w + 36) / 16, 11, strip % 2 ? light! : cloth!);
    }
    crowd(ctx, ["#7d4a35", "#9a6040", "#6a4a55"], "#f2d694");
  } else {
    for (const [x, y, w] of [[260, 190, 130], [760, 130, 170], [1350, 220, 150]] as const) for (const [dx, dy, k] of [[-0.6, 8, 0.6], [0, 0, 0.8], [0.6, 10, 0.55]] as const) disc(ctx, x + dx * w, y + dy, w * k, 28 * k + 8, "#fffdf0cc");
    for (let index = 0; index < 8; index += 1) disc(ctx, index * 240, FLOOR - 60, 200, 130 + scatter(index, 9) * 70, "#7db58a");
    ctx.fillStyle = "#e9cf9e"; ctx.fillRect(400, FLOOR - 260, 900, 260);
    for (let x = 420; x <= 1260; x += 120) { ctx.fillStyle = "#9c2f22"; ctx.fillRect(x, FLOOR - 260, 24, 260); ctx.fillStyle = "#d9b04c"; ctx.fillRect(x - 4, FLOOR - 24, 32, 24); }
    for (let x = 456; x < 1240; x += 120) { ctx.fillStyle = "#7b3a22"; ctx.fillRect(x, FLOOR - 206, 76, 206); ctx.fillStyle = "#b8763a"; for (let y = 0; y < 5; y += 1) ctx.fillRect(x + 6, FLOOR - 196 + y * 25, 64, 5); }
    roof(ctx, 850, FLOOR - 250, 960, 128, "#b5482f", "#6f2519");
    roof(ctx, 850, FLOOR - 384, 560, 86, "#c4553a", "#6f2519");
    disc(ctx, 850, FLOOR - 484, 25, 25, "#ffd45e");
    for (const x of [130, 1580]) {
      poly(ctx, [[x - 38, FLOOR], [x - 20, FLOOR - 260], [x + 22, FLOOR - 260], [x + 46, FLOOR]], "#76543a");
      for (let index = 0; index < 13; index += 1) disc(ctx, x + (scatter(index, x) - 0.5) * 310, FLOOR - 320 + (scatter(index, x + 1) - 0.5) * 190, 78, 64, ["#3f8552", "#4f9a5c", "#346f49"][index % 3]!);
      ctx.strokeStyle = "#5d4330"; ctx.lineWidth = 4; for (const dx of [-90, -60, 70, 100]) { ctx.beginPath(); ctx.moveTo(x + dx, FLOOR - 260); ctx.lineTo(x + dx + 5, FLOOR - 130); ctx.stroke(); }
    }
    for (const [index, x] of [330, 1370, 60, 1660].entries()) {
      ctx.fillStyle = "#7a5030"; ctx.fillRect(x, FLOOR - 330, 7, 330);
      for (const [k, color] of ["#2e8f6d", "#ffd24a", "#e0432f"].entries()) poly(ctx, [[x + 7, FLOOR - 330 + k * 13], [x + 98 - k * 24, FLOOR - 276], [x + 7, FLOOR - 222 - k * 13]], [color, "#2a69ab", "#e0432f", "#ffd24a"][(k ? 0 : index % 2) as 0 | 1]!);
    }
    crowd(ctx, ["#5d7f63", "#8a5c48", "#4d6f7a"], "#f3dda2");
  }
  // Mâm gỗ: mặt mâm, vành và mặt trước.
  const [wood, front, rim] = TRAY[stage];
  ctx.fillStyle = "#0000002e"; ctx.fillRect(0, FLOOR - 34, BACK_W, 14);
  ctx.fillStyle = fillOf(ctx, FLOOR - 26, FLOOR + 58, [wood, front]);
  ctx.fillRect(0, FLOOR - 24, BACK_W, BACK_H);
  ctx.strokeStyle = "#00000026"; ctx.lineWidth = 2;
  for (let index = 0; index < 26; index += 1) { const x = index * 70 - 20; ctx.beginPath(); ctx.moveTo(x + 24, FLOOR - 24); ctx.lineTo(x, FLOOR + 50); ctx.stroke(); }
  ctx.fillStyle = rim; ctx.fillRect(0, FLOOR + 46, BACK_W, 9);
  ctx.fillStyle = fillOf(ctx, FLOOR + 55, FLOOR + 330, [front, "#1d1020"]); ctx.fillRect(0, FLOOR + 55, BACK_W, BACK_H);
  for (let x = 40; x < BACK_W; x += 96) { ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(x, FLOOR + 90, 17, Math.PI, 0); ctx.arc(x + 25, FLOOR + 90, 8, Math.PI, 0, true); ctx.lineWidth = 5; ctx.strokeStyle = rim; ctx.stroke(); ctx.globalAlpha = 1; }
  return canvas;
}

interface Crumb { x: number; y: number; vx: number; vy: number; r: number; life: number; color: string }
interface Burst { x: number; y: number; t: number; big: boolean; kind: "hit" | "guard" | "parry" }
interface Label { x: number; y: number; t: number; text: string }
export interface Painter { step(match: Match): void; render(match: Match, time: number, still: boolean): void; resize(): void }

export function createPainter(canvas: HTMLCanvasElement, stage: StageId): Painter {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Thiếu Canvas 2D");
  const back = paintStage(stage);
  let crumbs: Crumb[] = [];
  let bursts: Burst[] = [];
  let labels: Label[] = [];
  const squash = [0, 0];
  let shake = 0;
  let dim = 0;
  let camera = { x: ARENA / 2, width: 640 };
  let framed: Match | undefined;
  let size = { w: 1, h: 1, ratio: 1 };

  function resize() {
    const { clientWidth, clientHeight } = canvas;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    size = { w: Math.max(1, clientWidth), h: Math.max(1, clientHeight), ratio };
    canvas.width = Math.round(size.w * ratio);
    canvas.height = Math.round(size.h * ratio);
  }
  resize();

  function crumble(x: number, y: number, count: number, color: string, force: number) {
    for (let index = 0; index < count; index += 1) {
      const a = Math.random() * Math.PI * 2, v = (0.4 + Math.random()) * force;
      crumbs.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 2, r: 2.5 + Math.random() * 5, life: 60 + Math.random() * 40, color });
    }
    if (crumbs.length > 160) crumbs = crumbs.slice(-160);
  }

  return {
    resize,
    step(match) {
      for (const event of match.events) {
        if (event.kind === "hit" || event.kind === "guarded") {
          const target = event.kind === "hit" ? match.fighters[event.side === 0 ? 1 : 0] : match.fighters[event.side];
          bursts.push({ x: event.x, y: event.y, t: 0, big: event.big, kind: event.kind === "hit" ? "hit" : event.big ? "parry" : "guard" });
          if (event.kind === "hit") {
            crumble(event.x, event.y, event.big ? 16 : 7, fighterColor(target.def.id), event.big ? 7 : 4.5);
            labels.push({ x: event.x, y: event.y + 30, t: 0, text: `${event.damage}` });
            squash[target.side] = event.big ? 0.3 : 0.17;
            shake = event.big ? 9 : 3;
          } else squash[target.side] = 0.09;
        } else if (event.kind === "fall") { const f = match.fighters[event.side]; crumble(f.x, 6, 8, "#e9cfa0", 3); squash[event.side] = 0.22; shake = 5; }
        else if (event.kind === "super") dim = 1;
        else if (event.kind === "round") { crumbs = []; labels = []; }
      }
      for (const crumb of crumbs) {
        crumb.x += crumb.vx; crumb.y += crumb.vy; crumb.vy -= 0.45; crumb.life -= 1;
        if (crumb.y < 3) { crumb.y = 3; crumb.vy *= -0.3; crumb.vx *= 0.7; }
      }
      crumbs = crumbs.filter(({ life }) => life > 0);
      for (const item of [...bursts, ...labels]) item.t += 1;
      bursts = bursts.filter(({ t }) => t < 16);
      labels = labels.filter(({ t }) => t < 42);
      for (const side of [0, 1] as const) squash[side] = Math.abs(squash[side]!) < 0.01 ? 0 : squash[side]! * -0.8;
      shake *= 0.84;
      if (match.freeze === 0) dim = Math.max(0, dim - 0.06);
    },
    render(match, time, still) {
      const [a, b] = match.fighters;
      const portrait = size.h > size.w;
      const floorY = size.h * (portrait ? 0.6 : size.h < 480 ? 0.8 : 0.83);
      const want = Math.min(portrait ? 760 : 1120, Math.max(portrait ? 430 : 700, Math.abs(a.x - b.x) + (portrait ? 190 : 380)));
      const snap = framed !== match;
      framed = match;
      camera.width += (want - camera.width) * (snap ? 1 : 0.08);
      const scale = Math.max(size.w / BACK_W, size.h / BACK_H, Math.min(size.w / camera.width, floorY / 330));
      const seen = size.w / scale;
      const middle = Math.min(LEFT + BACK_W - seen / 2, Math.max(LEFT + seen / 2, (a.x + b.x) / 2));
      camera = { x: camera.x + (middle - camera.x) * (snap ? 1 : 0.14), width: camera.width };
      const jolt = still || shake < 0.4 ? 0 : Math.sin(time * 90) * shake;
      const { ratio } = size;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.fillStyle = SKY[stage][0]; ctx.fillRect(0, 0, size.w, floorY);
      ctx.fillStyle = "#1d1020"; ctx.fillRect(0, floorY, size.w, size.h - floorY);
      // Gốc toạ độ nằm trên mặt sân, y hướng xuống.
      ctx.translate(size.w / 2, floorY + jolt * 0.6);
      ctx.scale(scale, scale);
      ctx.translate(-camera.x + jolt * 0.4, 0);
      ctx.drawImage(back, LEFT, -FLOOR);

      if (dim > 0) { ctx.fillStyle = `rgba(18,6,30,${dim * 0.62})`; ctx.fillRect(LEFT, -FLOOR, BACK_W, BACK_H); }
      for (const f of match.fighters) { ctx.globalAlpha = Math.max(0.1, 0.34 - f.y / 700); disc(ctx, f.x, 4, f.def.half * 1.5, 9, "#12061e"); ctx.globalAlpha = 1; }
      // Bên đang đánh vẽ sau để tay chân không bị che.
      const order: Fighter[] = a.state === "attack" && b.state !== "attack" ? [b, a] : [a, b];
      for (const f of order) {
        drawFigure(ctx, f, time, { squash: squash[f.side], second: f.side === 1 });
        const move = currentMove(f);
        if (move && f.move === "super" && hitbox(f)) {
          glow(ctx, f.x + f.facing * 50, -f.y - 60, 130, "#ffd45e55");
          if (move.box!.w > 200) for (let wave = 0; wave < 5; wave += 1) {
            const x = f.x + f.facing * (60 + wave * 58), h = 52 + Math.sin(time * 26 + wave) * 14 + wave * 7;
            ctx.beginPath(); ctx.moveTo(x - 38 * f.facing, 4); ctx.quadraticCurveTo(x, -h * 1.6, x + 44 * f.facing, -h * 0.7); ctx.quadraticCurveTo(x + 14 * f.facing, -h * 0.5, x + 32 * f.facing, 4); ctx.closePath();
            ctx.fillStyle = wave % 2 ? "#6fd3e8" : "#3fa9d6"; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = "#17597e"; ctx.stroke();
          }
        }
        if (f.state === "stagger") for (let index = 0; index < 3; index += 1) star(ctx, f.x + Math.cos(time * 5 + index * 2.1) * 32, -f.def.height - 18 + Math.sin(time * 5 + index * 2.1) * 8, 9, "#ffd94d", time * 3);
      }
      for (const shot of match.shots) {
        const dir = Math.sign(shot.vx);
        glow(ctx, shot.x, -shot.y, shot.size * 2.4, "#ff9a3c88");
        for (const [k, color] of ["#d9341f", "#ff8a26", "#ffd84d", "#fff6c9"].entries()) {
          const r = shot.size * (1 - k * 0.22);
          ctx.beginPath(); ctx.arc(shot.x, -shot.y, r, -Math.PI / 2, Math.PI / 2, dir < 0);
          ctx.quadraticCurveTo(shot.x - dir * r * 0.9, -shot.y + r * 0.9, shot.x - dir * r * (2 + Math.sin(shot.age * 0.9 + k) * 0.35), -shot.y + Math.sin(shot.age * 0.7) * r * 0.3);
          ctx.quadraticCurveTo(shot.x - dir * r * 0.9, -shot.y - r * 0.9, shot.x, -shot.y - r);
          ctx.fillStyle = color; ctx.fill();
        }
      }
      for (const crumb of crumbs) { ctx.globalAlpha = Math.min(1, crumb.life / 20); disc(ctx, crumb.x, -crumb.y, crumb.r, crumb.r * 0.85, crumb.color); }
      ctx.globalAlpha = 1;
      for (const { x, y, t, big, kind } of bursts) {
        const k = t / 16, r = (big ? 66 : 38) * (0.5 + k * 0.8);
        ctx.globalAlpha = 1 - k;
        if (kind === "hit") { star(ctx, x, -y, r, "#ff8a26", t * 0.05); star(ctx, x, -y, r * 0.62, "#fff3bd", -t * 0.08); }
        else { ctx.beginPath(); ctx.arc(x, -y, r, 0, Math.PI * 2); ctx.lineWidth = (kind === "parry" ? 12 : 6) * (1 - k) + 1; ctx.strokeStyle = kind === "parry" ? "#ffe56b" : "#a9e2ff"; ctx.stroke(); if (kind === "parry") star(ctx, x, -y, r * 0.7, "#fff9d9", t * 0.1); }
      }
      ctx.textAlign = "center"; ctx.lineJoin = "round";
      for (const { x, y, t, text } of labels) {
        ctx.globalAlpha = Math.min(1, (42 - t) / 14); ctx.font = "800 26px -apple-system, 'Segoe UI', sans-serif";
        ctx.lineWidth = 6; ctx.strokeStyle = "#3a1420"; ctx.strokeText(text, x, -y - t * 0.9); ctx.fillStyle = "#fff4cf"; ctx.fillText(text, x, -y - t * 0.9);
      }
      ctx.globalAlpha = 1;
    },
  };
}

/** Ảnh nhỏ của một đấu sĩ cho màn chọn. */
export function drawPortrait(canvas: HTMLCanvasElement, id: FighterId) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const [f] = createMatch([fighter(id), fighter(id)]).fighters;
  f.x = 0;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const scale = canvas.height / 196;
  ctx.setTransform(scale, 0, 0, scale, canvas.width / 2 - 2 * scale, canvas.height - 12 * scale);
  drawFigure(ctx, f, 0.4);
}
