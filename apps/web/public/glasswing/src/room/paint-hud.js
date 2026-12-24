// Everything over the room: top strip (wordmark, countdown, lantern, notes, sound), toast pill, journal ribbon, inventory bar, hover/focus highlight and tooltips.
import { ROOM, PALETTE as P, FONTS as F, TIMING } from '../config.js';
import { HUD_COPY, JOURNAL_ORDER, OBSERVATIONS } from '../story.js';
import { TAU, clamp, formatMoonset, rgba } from '../util.js';
import { gl, grs, glow, rr, ring, moon, check, caps, text } from './paint-brush.js';
import { inventorySlots, paintItemIcon } from '../inventory.js';
import { isLanternAwake } from '../hints.js';
import { hotspotById, hoverVerbFor, ROOM_HOTSPOTS } from './hotspots.js';
export function paintHudTop(c, game) {
  c.fillStyle = gl(c, 0, 0, 0, 46, ['rgba(6,17,27,.96)', 'rgba(5,14,22,.9)', 'rgba(4,11,18,.84)']); c.fillRect(0, 0, 1280, 46);
  c.fillStyle = 'rgba(201,150,63,.62)'; c.fillRect(0, 45, 1280, 1.6);
  c.fillStyle = '#08161f'; c.beginPath(); c.arc(34, 23, 15, 0, TAU); c.fill(); ring(c, 34, 23, 15.5, 12.6);
  c.fillStyle = P.heart; c.beginPath(); c.arc(33, 23, 7.6, 0, TAU); c.fill();
  c.fillStyle = '#08161f'; c.beginPath(); c.arc(36.2, 21.8, 6.4, 0, TAU); c.fill();
  caps(c, HUD_COPY.wordmark, 58, 19, { size: 17, spacing: 2.6, font: F.title, color: P.cream });
  caps(c, HUD_COPY.wordmarkSmall, 60, 35, { size: 8, spacing: 2.2, color: rgba(P.br, 0.85) });
  countdown(c, game.state.timeLeftMs, Boolean(game.zoom) || game.paused || game.notesOpen || game.hintCardTtl > 0 || Boolean(game.transition));
  for (const b of ROOM.hudButtons) paintHudButton(c, b, game);
}
function countdown(c, ms, paused) {
  const cy = 23;
  rr(c, 522, 6, 236, 34, 17, gl(c, 0, 6, 0, 40, ['rgba(10,28,38,.94)', 'rgba(4,13,20,.94)']), rgba(P.br, 0.6), 1.6);
  const urgent = ms <= 60000, f = clamp(ms / TIMING.totalMs, 0, 1);
  moon(c, 544, cy, 10.5, f > 0.82 ? 'full' : f > 0.58 ? 'gibbous' : f > 0.34 ? 'quarter' : f > 0.1 ? 'crescent' : 'new', true, { lit: urgent ? '#ffb3a6' : P.moon, dark: 'rgba(8,20,30,.9)', rim: rgba(P.br, 0.8) });
  c.font = `800 10.5px ${F.ui}`; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = rgba(P.bh, 0.92);
  let cur = 562;
  for (const ch of HUD_COPY.moonset) { c.fillText(ch, cur, cy + 0.5); cur += c.measureText(ch).width + 1.8; }
  cur += 9;
  const time = formatMoonset(ms);
  text(c, time, cur, cy + 1, `800 19px ${F.ui}`, urgent ? '#ff9d90' : '#f8f1df');
  if (paused) { c.fillStyle = 'rgba(156,179,184,.85)'; const px = cur + c.measureText(time).width + 12; c.fillRect(px, cy - 6, 3, 12); c.fillRect(px + 5, cy - 6, 3, 12); }
}
export function paintHudButton(c, b, game) {
  const hov = game.hoverHud === b.id, awake = b.id === 'hint' && isLanternAwake(game.state), x = b.x, y = b.y, w = b.w, h = b.h;
  if (awake) glow(c, x + w / 2, y + h / 2, 46, `rgba(255,184,92,${(0.3 + 0.18 * (0.5 + 0.5 * Math.sin(game.state.animT * 2.2))).toFixed(3)})`);
  rr(c, x, y, w, h, 9, hov ? 'rgba(34,52,60,.95)' : 'rgba(10,24,32,.82)', hov ? '#ffe9a8' : rgba(P.br, 0.5), hov ? 1.8 : 1.3);
  const cx = x + w / 2, cy = y + h / 2;
  if (b.id === 'hint') paintLanternIcon(c, cx, cy, awake, game.state.animT);
  else if (b.id === 'notes') {
    rr(c, cx - 9, cy - 11, 18, 22, 3, '#efe2c4', 'rgba(90,62,34,.8)', 1.4);
    c.fillStyle = 'rgba(70,48,24,.7)'; for (let i = 0; i < 3; i += 1) c.fillRect(cx - 5.5, cy - 5 + i * 4.6, 11, 1.6);
    c.fillStyle = P.crimson; c.beginPath(); c.moveTo(cx + 3, cy - 11); c.lineTo(cx + 7.5, cy - 11); c.lineTo(cx + 7.5, cy - 1); c.lineTo(cx + 5.2, cy - 3.2); c.lineTo(cx + 3, cy - 1); c.closePath(); c.fill();
  } else {
    const m = game.muted;
    c.fillStyle = m ? '#8fa3a8' : P.cream; c.beginPath(); c.moveTo(cx - 10, cy - 3.5); c.lineTo(cx - 5, cy - 3.5); c.lineTo(cx + 1, cy - 8.5); c.lineTo(cx + 1, cy + 8.5); c.lineTo(cx - 5, cy + 3.5); c.lineTo(cx - 10, cy + 3.5); c.closePath(); c.fill();
    c.strokeStyle = m ? P.wrong : P.bh; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath();
    if (m) { c.moveTo(cx + 4, cy - 4.5); c.lineTo(cx + 11, cy + 4.5); c.moveTo(cx + 11, cy - 4.5); c.lineTo(cx + 4, cy + 4.5); } else { c.arc(cx + 2, cy, 5.5, -0.8, 0.8); c.moveTo(cx + 10, cy - 7); c.arc(cx + 2, cy, 9.5, -0.75, 0.75); }
    c.stroke();
  }
}
export function paintLanternIcon(c, cx, cy, awake, t) {
  c.strokeStyle = awake ? P.bh : '#7e6a48'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy - 8, 6.5, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
  rr(c, cx - 7.5, cy - 7, 15, 17, 4, awake ? grs(c, cx, cy + 1, 1, cx, cy + 1, 11, [[0, '#fff6cf'], [0.5, '#ffcf73'], [1, '#c97b28']]) : '#1c2c35');
  if (awake) { c.fillStyle = '#fffbe8'; c.beginPath(); c.ellipse(cx + Math.sin(t * 7) * 0.8, cy + 2.5, 2.4, 4.4 * (0.8 + 0.2 * Math.sin(t * 9)), 0, 0, TAU); c.fill(); }
  rr(c, cx - 9, cy - 10.5, 18, 4.4, 2, awake ? P.bh : '#8a7248'); rr(c, cx - 9, cy + 10, 18, 4, 2, awake ? P.br : '#6f5c3a');
  c.strokeStyle = awake ? P.bh : '#7e6a48'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(cx - 7.5, cy - 6.4); c.lineTo(cx - 7.5, cy + 10); c.moveTo(cx + 7.5, cy - 6.4); c.lineTo(cx + 7.5, cy + 10); c.stroke();
}
export function paintToast(c, state) {
  if (!state.toast || state.toastTtl <= 0) return;
  c.save(); c.globalAlpha = clamp(state.toastTtl / 0.4, 0, 1);
  c.font = `600 16px ${F.ui}`;
  const s = state.toast.text, w = Math.min(900, c.measureText(s).width + 50), x = 640 - w / 2, k = state.toast.kind;
  rr(c, x, 50, w, 30, 15, 'rgba(5,16,24,.93)', k === 'good' ? 'rgba(143,227,163,.85)' : k === 'bad' ? 'rgba(224,100,90,.9)' : 'rgba(246,217,138,.62)', 1.6);
  c.fillStyle = k === 'good' ? P.ok : k === 'bad' ? P.wrong : P.bh; c.beginPath(); c.arc(x + 18, 65, 3.6, 0, TAU); c.fill();
  text(c, s, 644, 66, `600 16px ${F.ui}`, '#f6f0de', 'center');
  c.restore();
}
const JW = { fanlight: 288, frames: 262, rose: 492, tag: 300, urnDry: 320 };
export function journalCards(state) {
  return JOURNAL_ORDER.filter((id) => state.observations[id]).slice(0, 3).map((id) => ({ id, ...OBSERVATIONS[id], width: JW[id] }));
}
export function paintJournalRibbon(c, state) {
  const cards = journalCards(state);
  if (!cards.length) {
    c.font = `600 13.5px ${F.ui}`;
    const w = c.measureText(HUD_COPY.journalEmpty).width + 46;
    rr(c, 640 - w / 2, 661, w, 31, 15.5, 'rgba(5,14,21,.66)', rgba(P.br, 0.32), 1.2);
    text(c, HUD_COPY.journalEmpty, 640, 677, `600 13.5px ${F.ui}`, 'rgba(214,226,228,.82)', 'center');
    return;
  }
  const total = cards.reduce((s, v) => s + v.width, 0) + 8 * (cards.length - 1);
  let x = (1280 - total) / 2;
  for (const v of cards) {
    rr(c, x, 656, v.width, 47, 9, gl(c, x, 656, x + v.width, 703, ['rgba(9,28,38,.93)', 'rgba(5,16,24,.9)']), rgba(P.br, 0.55), 1.4);
    c.fillStyle = rgba(P.br, 0.16); c.beginPath(); c.arc(x + 25, 679.5, 15, 0, TAU); c.fill();
    jIcon(c, v.id, x + 25, 679.5);
    caps(c, v.journalTitle, x + 48, 670.5, { size: 9.5, spacing: 1.6, weight: 800, color: rgba(P.bh, 0.95) });
    const mw = v.width - 58;
    let sz = 15;
    c.font = `700 ${sz}px ${F.ui}`;
    while (c.measureText(v.journalText).width > mw && sz > 12) { sz -= 0.5; c.font = `700 ${sz}px ${F.ui}`; }
    text(c, v.journalText, x + 48, 688, `700 ${sz}px ${F.ui}`, '#f6f0de');
    x += v.width + 8;
  }
}
function jIcon(c, id, x, y) {
  if (id === 'fanlight') moon(c, x, y, 9, 'crescent', false, { lit: P.heart, dark: 'rgba(8,18,26,.9)', rim: 'rgba(255,226,122,.5)' });
  else if (id === 'frames') { c.strokeStyle = P.heart; c.fillStyle = 'rgba(255,226,122,.25)'; for (let i = 0; i < 4; i += 1) { const a = (i / 4) * TAU + 0.4; c.beginPath(); c.ellipse(x + Math.cos(a) * 4.5, y + Math.sin(a) * 4.5, 5, 3.2, a, 0, TAU); c.fill(); c.stroke(); } }
  else if (id === 'rose') { c.fillStyle = P.heart; for (let i = 0; i < 4; i += 1) { const a = (i / 4) * TAU + Math.PI / 4; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 10, a, a + 0.7); c.closePath(); c.fill(); } c.fillStyle = '#0a1c26'; c.beginPath(); c.arc(x, y, 3.2, 0, TAU); c.fill(); }
  else if (id === 'tag') { rr(c, x - 8, y - 9, 16, 18, 3, '#efe2c4'); c.fillStyle = P.crimson; c.fillRect(x - 8, y - 9, 16, 3.5); }
  else { c.fillStyle = P.petal1; c.beginPath(); c.moveTo(x - 4, y + 9); c.quadraticCurveTo(x - 8, y - 2, x, y - 10); c.quadraticCurveTo(x + 8, y - 2, x + 4, y + 9); c.closePath(); c.fill(); c.fillStyle = P.heart; c.beginPath(); c.arc(x, y, 2.6, 0, TAU); c.fill(); }
}
export function paintInventoryBar(c, game) {
  const s = game.state;
  c.fillStyle = gl(c, 0, 710, 0, 800, ['rgba(6,17,26,.95)', 'rgba(4,12,19,.97)', 'rgba(2,7,12,.99)']); c.fillRect(0, 710, 1280, 90);
  c.fillStyle = 'rgba(201,150,63,.62)'; c.fillRect(0, 710, 1280, 1.8);
  c.save(); c.translate(30, 755); c.rotate(-Math.PI / 2); caps(c, HUD_COPY.inventoryTitle, 0, 0, { size: 10, spacing: 2.6, weight: 800, align: 'center', color: rgba(P.bh, 0.9) }); c.restore();
  c.save(); c.translate(1250, 755); c.rotate(Math.PI / 2); caps(c, HUD_COPY.inventoryHint, 0, 0, { size: 9, spacing: 1.9, align: 'center', color: 'rgba(156,179,184,.85)' }); c.restore();
  const inv = ROOM.inventory, slots = inventorySlots(s);
  for (let i = 0; i < 6; i += 1) {
    const { slot, item, status, selected } = slots[i], x = inv.x + i * 188, y = inv.y, w = inv.w, h = inv.h, ready = status === 'ready', used = status === 'used', hov = game.hoverSlot === slot;
    rr(c, x, y, w, h, 11, gl(c, x, y, x, y + h, [selected ? 'rgba(34,52,56,.96)' : hov ? 'rgba(22,44,54,.94)' : 'rgba(13,31,41,.86)', selected ? 'rgba(18,32,36,.96)' : 'rgba(7,18,26,.92)']));
    if (selected) glow(c, x + w / 2, y + h / 2, w * 0.62, 'rgba(255,226,140,.22)');
    rr(c, x + 1, y + 1, w - 2, h - 2, 10, null, selected ? '#ffe9a8' : hov ? 'rgba(246,217,138,.85)' : ready ? 'rgba(201,150,63,.62)' : 'rgba(156,179,184,.26)', selected ? 2.6 : 1.5);
    if (status === 'empty') { c.save(); c.setLineDash([5, 5]); rr(c, x + 12, y + 12, w - 24, h - 24, 7, null, 'rgba(156,179,184,.18)', 1.2); c.restore(); }
    text(c, String(slot), x + 12, y + 15, `800 10.5px ${F.ui}`, ready || used ? 'rgba(246,217,138,.92)' : 'rgba(156,179,184,.6)');
    if (!item) continue;
    if (status === 'empty') { text(c, 'chưa tìm thấy', x + w / 2, y + h / 2, `italic 500 12px ${F.ui}`, 'rgba(156,179,184,.6)', 'center'); continue; }
    paintItemIcon(c, item.id, x + 42, y + 42, 46, used);
    let sz = 12.5, mw = w - 78;
    c.font = `800 ${sz}px ${F.ui}`;
    while (c.measureText(item.short).width > mw && sz > 9.5) { sz -= 0.5; c.font = `800 ${sz}px ${F.ui}`; }
    text(c, item.short, x + 72, y + 31, `800 ${sz}px ${F.ui}`, used ? 'rgba(214,240,222,.92)' : '#f8f2e0');
    if (used) { check(c, x + 78, y + 51, 6, P.ok, 'rgba(8,26,20,.9)'); text(c, item.usedNote, x + 89, y + 52, `600 10.5px ${F.ui}`, 'rgba(143,227,163,.95)'); }
    else if (selected) text(c, 'đã chọn · chạm đích', x + 72, y + 52, `600 10.5px ${F.ui}`, '#ffe9a8');
    else text(c, `nhấn ${slot} hoặc chạm`, x + 72, y + 52, `600 10.5px ${F.ui}`, 'rgba(156,179,184,.9)');
    if (selected) { c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(x + w - 15, y + 15, 4, 0, TAU); c.fill(); }
  }
}
export function paintHotspotGuides(c, game) {
  if (game.screen !== 'room' || game.zoom || game.paused || game.notesOpen || game.hintCardTtl > 0 || game.transition) { hudTip(c, game); return; }
  if (game.focusIndex >= 0 && game.focusIndex < ROOM_HOTSPOTS.length) rim(c, ROOM_HOTSPOTS[game.focusIndex].rect, true, game.state.animT);
  if (game.hoverHotspot) {
    const e = hotspotById(game.hoverHotspot);
    if (e) { rim(c, e.rect, false, game.state.animT); tooltip(c, hoverVerbFor(game.state, game.hoverHotspot), e.rect, game.hoverHotspot); }
  }
  hudTip(c, game);
}
function rim(c, r, focused, t) {
  c.save(); c.shadowColor = 'rgba(255,220,130,.65)'; c.shadowBlur = focused ? 22 : 16;
  rr(c, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12, focused ? 'rgba(255,226,140,.07)' : 'rgba(255,226,140,.1)', focused ? '#ffe9a8' : 'rgba(255,235,170,.92)', focused ? 2.8 : 2.2);
  c.shadowBlur = 0;
  if (focused) {
    c.setLineDash([8, 6]); c.lineDashOffset = -t * 16; rr(c, r.x - 8, r.y - 8, r.w + 16, r.h + 16, 17, null, 'rgba(255,233,168,.75)', 2); c.setLineDash([]);
    c.strokeStyle = '#fff3c8'; c.lineWidth = 4; c.lineCap = 'round';
    for (const [cx, cy, dx, dy] of [[r.x - 2, r.y - 2, 1, 1], [r.x + r.w + 2, r.y - 2, -1, 1], [r.x - 2, r.y + r.h + 2, 1, -1], [r.x + r.w + 2, r.y + r.h + 2, -1, -1]]) { c.beginPath(); c.moveTo(cx + dx * 20, cy); c.lineTo(cx, cy); c.lineTo(cx, cy + dy * 20); c.stroke(); }
  }
  c.restore();
}
function pill(c, s, x, y, w, border) {
  rr(c, x, y, w, 30, 15, 'rgba(4,14,21,.95)', border, 1.5);
  c.fillStyle = '#fff0bd'; c.beginPath(); c.arc(x + 14, y + 15, 3, 0, TAU); c.fill();
  text(c, s, x + 23, y + 16, `600 14.5px ${F.ui}`, '#f8f2e0');
}
function tooltip(c, s, r, id) {
  c.font = `600 14.5px ${F.ui}`;
  const w = c.measureText(s).width + 30;
  let x = r.x + r.w / 2 - w / 2, y = r.y + r.h + 8;
  if (id === 'gate') { x = 1036 - w / 2; y = 640; }
  else { if (y + 30 > 706 || y < 50) y = r.y - 38; if (y < 50) y = Math.min(r.y + 10, 670); }
  pill(c, s, clamp(x, 10, 1270 - w), clamp(y, 50, 674), w, 'rgba(246,217,138,.85)');
}
function hudTip(c, game) {
  const id = game.hoverHud;
  if (!id || game.screen !== 'room') return;
  const awake = isLanternAwake(game.state);
  const s = id === 'hint' ? (awake ? HUD_COPY.hintAwake : HUD_COPY.hintAsleep) : id === 'notes' ? HUD_COPY.notes : game.muted ? HUD_COPY.muteOff : HUD_COPY.muteOn;
  const b = ROOM.hudButtons.find((v) => v.id === id);
  c.font = `600 14px ${F.ui}`;
  const w = c.measureText(s).width + 30;
  pill(c, s, clamp(b.x + b.w / 2 - w / 2, 10, 1270 - w), 50, w, id === 'hint' && awake ? 'rgba(255,196,110,.9)' : 'rgba(246,217,138,.8)');
}
export function paintZoomCloseButton(c, hovered) {
  rr(c, 1182, 76, 58, 34, 17, hovered ? 'rgba(50,66,72,.95)' : 'rgba(9,26,36,.92)', 'rgba(246,217,138,.8)', 1.5);
  text(c, 'Esc', 1199, 94, `700 12.5px ${F.ui}`, P.cream, 'center');
  c.strokeStyle = P.bh; c.lineWidth = 2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(1218, 87); c.lineTo(1228, 97); c.moveTo(1228, 87); c.lineTo(1218, 97); c.stroke();
}
