import { useEffect, useRef } from "react";
import { currentDirection, levels, routeBlock, stops, tideDepth } from "./game.js";
import type { LevelId, Voyage } from "./game.js";

const width = 760;
const height = 500;

const banks = [
  "M0 0H332C328 57 276 72 208 82C142 95 155 183 81 188L0 210Z",
  "M375 0H760V163C703 142 666 103 615 80C537 41 475 68 418 49Z",
  "M0 311C61 325 114 360 138 412C173 487 261 461 275 500H0Z",
  "M760 340C707 347 684 419 635 440C565 470 500 432 438 456C409 469 418 487 373 500H760Z",
] as const;
const centerBank = "M208 248C249 215 281 199 325 183C386 161 429 153 495 169C549 182 581 215 591 261L558 275C547 304 559 311 582 333C559 356 505 375 460 386C377 405 307 389 265 354C230 328 214 311 199 290Z";
const shoal = "M201 259C263 236 328 245 377 251C448 260 489 231 543 243L581 265L557 300C502 310 450 298 392 303C338 307 292 297 255 304L207 284Z";
const groves = [
  [38, 111, 1], [76, 130, 0.7], [123, 55, 1.25], [155, 68, 0.75], [273, 36, 0.8],
  [487, 24, 0.7], [568, 33, 1.1], [608, 45, 0.72], [717, 83, 1.3],
  [47, 394, 1], [89, 428, 0.8], [154, 473, 1], [450, 472, 0.65], [658, 464, 1.2],
  [711, 402, 1], [734, 419, 0.75], [292, 219, 0.6], [493, 206, 0.8],
  [518, 213, 0.65], [319, 337, 0.8], [367, 352, 1.2], [407, 358, 0.8], [479, 346, 1],
] as const;
const ripples = [[31, 245], [69, 287], [150, 216], [194, 395], [247, 474], [460, 432], [604, 386], [650, 227], [703, 283], [702, 195], [370, 90], [538, 136]] as const;
const floodedRipples = [[329, 274], [461, 285]] as const;
const waterColors = ["#377e7b", "#307d82", "#2f747f", "#296c79", "#246473"];
const frondColors = ["#426b49", "#568352", "#315d47"];
const huts = [[91, 216, "#a95842"], [434, 70, "#9d4b3c"], [674, 315, "#c38a40"], [295, 466, "#9f6042"]] as const;
const bakeryHut = [528, 467, "#a25157"] as const;
const fishHut = [144, 93, "#40728a"] as const;
const saltHut = [729, 152, "#6f738f"] as const;
const potteryHut = [52, 365, "#ad7150"] as const;
const leavesHut = [286, 44, "#47714c"] as const;

function drawChart(ctx: CanvasRenderingContext2D, voyage: Voyage, level: LevelId) {
  const tide = tideDepth(voyage, level);
  const water = waterColors[tide] ?? "#296c79";
  ctx.fillStyle = water;
  ctx.fillRect(0, 0, width, height);

  for (const [index, outline] of [...banks, centerBank].entries()) {
    const bank = new Path2D(outline);
    ctx.lineJoin = "round";
    ctx.lineWidth = 19;
    ctx.strokeStyle = "#c5d2a766";
    ctx.stroke(bank);
    ctx.lineWidth = 9;
    ctx.strokeStyle = "#bbc285";
    ctx.stroke(bank);
    ctx.fillStyle = index === 4 ? "#a5ae73" : "#aeb77c";
    ctx.fill(bank);
  }

  const flooded = new Path2D(shoal);
  ctx.fillStyle = level !== 1 && tide === 1 ? "#68a09a" : tide > 0 ? water : "#d4be86";
  ctx.fill(flooded);
  ctx.strokeStyle = tide > 0 ? "#a3c6af" : "#c2a66e";
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 6]);
  ctx.stroke(flooded);
  ctx.setLineDash([]);

  // A regular seed gives the paper and water texture a stable pattern between turns.
  for (let i = 0; i < 1100; i++) {
    const x = (i * 127.71) % width;
    const y = (i * 57.31 + Math.floor(i / 21) * 11) % height;
    ctx.fillStyle = i % 4 === 0 ? "#fff4c43b" : "#163c3922";
    ctx.fillRect(x, y, 1 + (i % 4 === 0 ? 2 : 0), 1);
  }

  ctx.strokeStyle = "#d9ece258";
  ctx.lineWidth = 1.4;
  for (const [x, y] of tide > 0 ? [...ripples, ...floodedRipples] : ripples) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 12, y + 4, x + 24, y);
    ctx.moveTo(x + 7, y + 7);
    ctx.quadraticCurveTo(x + 15, y + 9, x + 24, y + 7);
    ctx.stroke();
  }
  for (const [x, y, scale] of groves) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#4c653a36";
    ctx.beginPath();
    ctx.ellipse(5, -2, 22, 8, -0.2, 0, 2 * Math.PI);
    ctx.fill();
    ctx.strokeStyle = "#745736";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-6, -15, -2, -27);
    ctx.stroke();
    for (let frond = 0; frond < 6; frond++) {
      ctx.save();
      ctx.translate(-2, -27);
      ctx.rotate((frond * Math.PI) / 3);
      ctx.fillStyle = frondColors[frond % 3] ?? "#426b49";
      ctx.fill(new Path2D("M0 0Q10 -10 22 0Q10 -2 6 6Z"));
      ctx.restore();
    }
    ctx.restore();
  }

  const levelHuts: (readonly [number, number, string])[] = [...huts];
  if (level >= 2) levelHuts.push(bakeryHut);
  if (level >= 7) levelHuts.push(fishHut);
  if (level >= 8) levelHuts.push(saltHut);
  if (level >= 9) levelHuts.push(potteryHut);
  if (level >= 10) levelHuts.push(leavesHut);
  for (const [x, y, roof] of levelHuts) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#294c4666";
    ctx.fill(new Path2D("M-16 3L24 -2L37 16L-5 21Z"));
    ctx.fillStyle = "#edce92";
    ctx.fill(new Path2D("M-16 -9L20 -9V7L-16 12Z"));
    ctx.fillStyle = roof;
    ctx.fill(new Path2D("M-23 -7L-13 -27L24 -29L30 -10L20 -6Z"));
    ctx.strokeStyle = "#f9d99470";
    ctx.lineWidth = 1.5;
    ctx.stroke(new Path2D("M-19 -13L27 -16M-16 -19L26 -22"));
    ctx.restore();
  }

  ctx.save();
  ctx.translate(278, 184);
  ctx.rotate(0.5);
  ctx.fillStyle = "#254d465c";
  ctx.fillRect(-10, -29, 25, 66);
  ctx.fillStyle = "#cba575";
  ctx.fillRect(-13, -34, 26, 66);
  ctx.strokeStyle = "#785536";
  ctx.lineWidth = 1.5;
  for (let plank = -29; plank <= 27; plank += 6) {
    ctx.beginPath();
    ctx.moveTo(-13, plank);
    ctx.lineTo(13, plank);
    ctx.stroke();
  }
  ctx.fillStyle = "#e4c189";
  ctx.fillRect(-14, -35, 3, 68);
  ctx.fillRect(11, -35, 3, 68);
  ctx.restore();

  for (const route of levels[level].routes) {
    const from = stops[route.from];
    const to = stops[route.to];
    const [a, b, c, d] = route.curve;
    const hasCurrent = route.kind === "current";
    const blocked = !hasCurrent && Boolean(routeBlock(route, voyage, level));
    const adjacent = voyage.at === route.from || voyage.at === route.to;
    ctx.lineWidth = adjacent && !blocked ? 3.5 : 2.5;
    ctx.strokeStyle = hasCurrent ? "#fff1a0" : blocked ? "#70482e" : adjacent ? "#fff2b7" : "#ebf1d49e";
    ctx.setLineDash(blocked ? [2, 8] : [7, 6]);
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.bezierCurveTo(a, b, c, d, to.x, to.y);
    ctx.stroke();
    if (hasCurrent) {
      const x = (from.x + 3 * a + 3 * c + to.x) / 8;
      const y = (from.y + 3 * b + 3 * d + to.y) / 8;
      const angle = Math.atan2(to.y + d - b - from.y, to.x + c - a - from.x);
      const reverse = currentDirection(voyage, level).from !== route.from;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle + (reverse ? Math.PI : 0));
      ctx.setLineDash([]);
      ctx.fillStyle = "#fff1a0";
      ctx.strokeStyle = "#244a47";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -10);
      ctx.lineTo(12, 0);
      ctx.lineTo(-10, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.setLineDash([]);
}

export function Chart({ voyage, level }: { voyage: Voyage; level: LevelId }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    context.setTransform(2, 0, 0, 2, 0, 0);
    drawChart(context, voyage, level);
  }, [voyage, level]);

  return <canvas ref={canvas} width={width * 2} height={height * 2} aria-hidden="true" />;
}
