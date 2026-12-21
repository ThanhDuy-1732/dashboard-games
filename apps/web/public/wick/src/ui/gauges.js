// The ship's instruments: a flask of lamp oil, a candle that burns down with the days, and sockets for the embers.
import { EMBERS_NEEDED, VOYAGE_DAYS } from '../config.js';
import { clamp } from '../random.js';
import { drawSketch } from '../render/sketches.js';
import { daysLeft } from '../voyage.js';

const SERIF = '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';
const INK = '#1d1230';

function label(ctx, x, y, value, unit, color = '#fff0cb') {
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.textAlign = 'left';
  for (const [text, font, down] of [[value, `700 46px ${SERIF}`, 0], [unit, `italic 21px ${SERIF}`, 24]]) {
    ctx.font = font;
    ctx.strokeText(text, x, y + down);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y + down);
  }
}

function drawFlask(ctx, voyage, time) {
  const level = clamp(voyage.oil / voyage.tank, 0, 1);
  const low = level < 0.2 && Math.sin(time * 8) > 0;
  const glass = new Path2D('M26 18 h28 v16 c22 8 26 28 26 52 c0 34 -12 46 -40 46 s-40 -12 -40 -46 c0 -24 4 -44 26 -52 z');
  ctx.save();
  ctx.translate(14, 22);
  ctx.fillStyle = 'rgba(30,18,48,.85)';
  ctx.fill(glass);
  ctx.save();
  ctx.clip(glass);
  const top = 130 - level * 92;
  const oil = ctx.createLinearGradient(0, top, 0, 132);
  oil.addColorStop(0, low ? '#ff6b57' : '#ffd877');
  oil.addColorStop(1, low ? '#b32f35' : '#e8792f');
  ctx.fillStyle = oil;
  ctx.beginPath();
  ctx.moveTo(0, 140);
  for (let x = 0; x <= 80; x += 8) ctx.lineTo(x, top + Math.sin(x / 13 + time * 2.4) * 2.6);
  ctx.lineTo(80, 140);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#fff0cb';
  ctx.lineWidth = 3.5;
  ctx.stroke(glass);
  ctx.fillStyle = '#b8743c';
  ctx.fillRect(22, 6, 36, 13);
  ctx.restore();
  label(ctx, 104, 108, String(Math.round(voyage.oil)), `dầu / ${voyage.tank}`, low ? '#ff9a86' : '#fff0cb');
}

function drawCandle(ctx, voyage, time) {
  const left = daysLeft(voyage);
  const tall = 12 + clamp(left / VOYAGE_DAYS, 0, 1) * 84;
  const x = 222;
  ctx.fillStyle = '#b8743c';
  ctx.fillRect(x - 7, 140, 48, 10);
  ctx.fillRect(x + 3, 134, 28, 8);
  ctx.fillStyle = '#f3e6c6';
  ctx.fillRect(x + 5, 136 - tall, 24, tall);
  ctx.fillStyle = '#d9bf8b';
  ctx.fillRect(x + 21, 136 - tall, 8, tall);
  const tip = 132 - tall;
  const glow = ctx.createRadialGradient(x + 17, tip - 8, 2, x + 17, tip - 8, 34);
  glow.addColorStop(0, 'rgba(255,207,107,.85)');
  glow.addColorStop(1, 'rgba(255,160,70,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 20, tip - 44, 74, 74);
  ctx.fillStyle = '#fff6cf';
  ctx.beginPath();
  ctx.moveTo(x + 17 + Math.sin(time * 9) * 2, tip - 24);
  ctx.quadraticCurveTo(x + 27, tip - 4, x + 17, tip + 2);
  ctx.quadraticCurveTo(x + 7, tip - 4, x + 17 + Math.sin(time * 9) * 2, tip - 24);
  ctx.fill();
  label(ctx, 270, 108, String(Math.ceil(left)), 'ngày còn');
}

/** One socket for each ember the Wick needs; a spare adds another. */
function drawEmbers(ctx, voyage) {
  const sockets = Math.max(EMBERS_NEEDED, voyage.embers);
  for (let i = 0; i < sockets; i++) {
    const x = 32 + i * 37;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, 20, 15, 0, 7);
    ctx.fillStyle = i < voyage.embers ? '#ffe3a6' : 'rgba(30,18,48,.85)';
    ctx.fill();
    ctx.strokeStyle = '#fff0cb';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.clip();
    if (i < voyage.embers) drawSketch(ctx, 'ember', x, 20, 46);
    ctx.restore();
  }
  ctx.font = `italic 21px ${SERIF}`;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  const words = `${voyage.embers}/${EMBERS_NEEDED} tàn lửa`;
  ctx.strokeText(words, 24 + sockets * 37, 27);
  ctx.fillStyle = '#fff0cb';
  ctx.fillText(words, 24 + sockets * 37, 27);
}

export function drawGauges(canvas, voyage, time) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 360, 205);
  drawEmbers(ctx, voyage);
  ctx.translate(0, 40);
  drawFlask(ctx, voyage, time);
  drawCandle(ctx, voyage, time);
}
