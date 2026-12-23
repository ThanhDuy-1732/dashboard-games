// What the room gives you: pruning shears, a brass watering can and the moonpetal key. Holds the six-slot inventory rules and paints each vector icon.
import { PALETTE as P } from './config.js';
import { TAU } from './util.js';
import { glow } from './room/paint-brush.js';
export const ITEMS = [
  { id: 'shears', slot: 1, short: 'KÉO', name: 'KÉO CẮT TỈA', verb: 'Cắt dây leo gai', usedNote: 'đã cắt' },
  { id: 'watering_can', slot: 2, short: 'BÌNH TƯỚI', name: 'BÌNH TƯỚI ĐỒNG', verb: 'Tưới chậu hoa trăng', usedNote: 'đã tưới' },
  { id: 'moonpetal_key', slot: 3, short: 'CHÌA HOA TRĂNG', name: 'CHÌA HOA TRĂNG', verb: 'Gắn vào cổng trăng', usedNote: 'đã gắn' },
];
export const SLOT_COUNT = 6;
export const itemById = (id) => ITEMS.find((it) => it.id === id) ?? null;
export const itemForSlot = (slot) => ITEMS.find((it) => it.slot === slot) ?? null;
export function addItem(state, id) { const it = itemById(id); if (!it) return null; state.inventory[id] = true; return it; }
export const hasItem = (state, id) => state.inventory[id] === true;
export const canSelectItem = (state, id) => Boolean(itemById(id)) && state.inventory[id] === true && state.used[id] !== true;
export function selectInventoryItem(state, slotOrId) {
  const it = typeof slotOrId === 'number' ? itemForSlot(slotOrId) : itemById(slotOrId);
  if (!it) return { ok: false, kind: 'empty' };
  if (!state.inventory[it.id]) return { ok: false, kind: 'missing', item: it };
  if (state.used[it.id]) return { ok: false, kind: 'used', item: it };
  if (state.selectedItem === it.id) { state.selectedItem = null; return { ok: true, kind: 'deselected', item: it }; }
  state.selectedItem = it.id;
  return { ok: true, kind: 'selected', item: it };
}
export function deselectItem(state) {
  if (!state.selectedItem) return { ok: false, kind: 'none' };
  const it = itemById(state.selectedItem);
  state.selectedItem = null;
  return { ok: true, kind: 'deselected', item: it };
}
export const selectedItem = (state) => (state.selectedItem ? itemById(state.selectedItem) : null);
export function inventorySlots(state) {
  return [1, 2, 3, 4, 5, 6].map((slot) => {
    const item = itemForSlot(slot);
    const status = item && state.inventory[item.id] ? (state.used[item.id] ? 'used' : 'ready') : 'empty';
    return { slot, item, status, selected: Boolean(item) && state.selectedItem === item.id };
  });
}
export const slotLabel = (item) => (item ? item.short : 'TRỐNG');
export function paintItemIcon(c, id, cx, cy, size, used = false) {
  c.save(); c.translate(cx, cy); c.scale(size / 48, size / 48); c.globalAlpha = used ? 0.86 : 1;
  if (id === 'shears') iconShears(c); else if (id === 'watering_can') iconCan(c); else if (id === 'moonpetal_key') iconKey(c);
  c.restore();
}
function iconShears(c) {
  const g = c.createLinearGradient(-16, -24, 12, 8); g.addColorStop(0, '#f2f7f8'); g.addColorStop(0.5, '#b8c8ce'); g.addColorStop(1, '#6f838c');
  c.lineCap = 'round';
  for (const sd of [-1, 1]) {
    c.save(); c.scale(sd, 1);
    c.beginPath(); c.moveTo(1, 2); c.quadraticCurveTo(4, -12, 15, -26); c.quadraticCurveTo(13, -12, 5, 5); c.closePath();
    c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(20,34,42,.75)'; c.lineWidth = 1.4; c.stroke();
    c.strokeStyle = P.br; c.lineWidth = 4.2; c.beginPath(); c.moveTo(1, 3); c.quadraticCurveTo(5, 12, 12, 14); c.stroke();
    c.beginPath(); c.ellipse(15, 19, 7.5, 6, 0.5, 0, TAU); c.lineWidth = 4.4; c.stroke();
    c.strokeStyle = 'rgba(255,238,180,.6)'; c.lineWidth = 1.3; c.beginPath(); c.ellipse(15, 19, 7.2, 5.7, 0.5, Math.PI * 0.9, Math.PI * 1.9); c.stroke();
    c.restore();
  }
  c.fillStyle = P.bh; c.beginPath(); c.arc(0, 3, 3.1, 0, TAU); c.fill(); c.fillStyle = P.bl; c.beginPath(); c.arc(0, 3, 1.2, 0, TAU); c.fill();
}
function iconCan(c) {
  c.lineCap = 'round';
  c.strokeStyle = P.br; c.lineWidth = 6; c.beginPath(); c.moveTo(8, 2); c.quadraticCurveTo(17, 1, 21, -12); c.stroke();
  c.strokeStyle = P.bh; c.lineWidth = 2; c.beginPath(); c.moveTo(9, 0); c.quadraticCurveTo(16, -1, 20, -13); c.stroke();
  c.save(); c.translate(23, -15); c.rotate(0.5); c.fillStyle = P.br; c.beginPath(); c.ellipse(0, 0, 5.6, 8.4, 0, 0, TAU); c.fill(); c.fillStyle = P.bl;
  for (let i = -1; i <= 1; i += 1) { c.beginPath(); c.arc(i * 2.4, 0, 1.1, 0, TAU); c.fill(); } c.restore();
  const g = c.createLinearGradient(-16, -10, 12, 16); g.addColorStop(0, P.bh); g.addColorStop(0.35, P.br); g.addColorStop(0.75, '#96692a'); g.addColorStop(1, '#5f3f17');
  c.beginPath(); c.moveTo(-14, -9); c.lineTo(11, -9); c.lineTo(8, 14); c.quadraticCurveTo(-2, 17, -11, 14); c.closePath(); c.fillStyle = g; c.fill();
  c.strokeStyle = 'rgba(40,24,8,.8)'; c.lineWidth = 1.5; c.stroke();
  c.beginPath(); c.ellipse(-1.5, -9, 12.5, 3.6, 0, 0, TAU); c.fillStyle = '#e2b458'; c.fill(); c.stroke();
  c.beginPath(); c.ellipse(-1.5, -9, 8.4, 2.1, 0, 0, TAU); c.fillStyle = '#1d2a2e'; c.fill();
  c.strokeStyle = P.br; c.lineWidth = 4.2; c.beginPath(); c.moveTo(-12, -7); c.bezierCurveTo(-27, -12, -25, 10, -10, 9); c.stroke();
  c.strokeStyle = 'rgba(255,238,180,.6)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-13, -8); c.bezierCurveTo(-24, -11, -23, 6, -12, 8); c.stroke();
  c.strokeStyle = 'rgba(255,240,190,.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-8, -4); c.lineTo(-7, 9); c.stroke();
}
function iconKey(c) {
  c.rotate(-0.35);
  const m = c.createLinearGradient(-18, -14, 22, 10); m.addColorStop(0, '#ffffff'); m.addColorStop(0.4, '#e6dcff'); m.addColorStop(0.75, '#b9a4ee'); m.addColorStop(1, '#8a72cf');
  glow(c, -10, 0, 26, 'rgba(185,166,255,.4)');
  c.fillStyle = m; c.strokeStyle = 'rgba(38,28,70,.75)'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(-6, -2.6); c.lineTo(19, -2.6); c.lineTo(19, 2.6); c.lineTo(-6, 2.6); c.closePath(); c.fill(); c.stroke();
  for (const tx of [10, 16]) { c.beginPath(); c.moveTo(tx, 2.4); c.lineTo(tx + 3.2, 2.4); c.lineTo(tx + 3.2, 8); c.lineTo(tx + 0.8, 8); c.lineTo(tx + 0.8, 5); c.lineTo(tx, 5); c.closePath(); c.fillStyle = m; c.fill(); c.stroke(); }
  c.save(); c.translate(-10, 0); c.rotate(-0.55);
  c.beginPath(); c.arc(0, 0, 13, -2.2, 2.2, false); c.arc(-13 * 0.42, 0, 13 * 0.86, 1.72, -1.72, true); c.closePath(); c.fillStyle = m; c.fill(); c.stroke();
  c.fillStyle = P.heart; c.beginPath(); c.arc(5.5, 0, 2.6, 0, TAU); c.fill(); c.restore();
}
