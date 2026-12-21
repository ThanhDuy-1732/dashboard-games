import { media, attachTouch, clearTouch, touch } from '../../flightgame/src/touch-controls.js';
import { MISSIONS } from './missions.js';
import { CRAFT } from './config.js';
import { KT, DEG, wrapPi } from './util.js';

export { clearTouch, touch };
export const isCompact = () => media.matches;
export const isPortrait = () => media.matches && matchMedia('(orientation: portrait)').matches;
const menu = document.getElementById('mobile-menu');
const panel = document.getElementById('mobile-flight');
const objective = document.getElementById('mobile-objective');
const stats = document.getElementById('mobile-stats');
const landing = document.getElementById('mobile-landing');
let menuKey = '';
let lastStats = 0;

export function attachMobile(action, resize) {
  attachTouch(action, () => { menuKey = ''; resize(); });
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function button(text, action, primary = false) {
  const node = element('button', text, primary ? 'primary' : undefined);
  node.type = 'button';
  node.dataset.action = action;
  return node;
}
function drawMenu(state, save, thumbs) {
  menu.replaceChildren();
  const image = thumbs[state.routeIndex];
  if (image) {
    image.className = 'mobile-cover';
    image.setAttribute('aria-hidden', 'true');
    menu.append(image);
  }
  const actions = element('div', '', 'menu-actions');
  if (state.mode === 'title') {
    menu.append(element('h1', 'Bưu Điện Trên Không'), element('p', 'Kéo cần lái để đổi hướng và độ cao. Giữ nút tăng hoặc giảm tốc. Bay qua vòng sáng để nạp xăng, vượt bão và hạ cánh thẳng đường băng. Xoay ngang để có góc nhìn rộng hơn.'));
    const routes = element('div', '', 'route-list');
    MISSIONS.forEach((mission, index) => {
      const best = save.best[mission.id];
      const stars = Math.max(0, Math.min(3, Math.trunc(best?.stars || 0)));
      const pick = button((index + 1) + '. ' + mission.name, 'route:' + index);
      pick.append(element('small', mission.segments.length + ' vòng · ' + (mission.mode === 'storm' ? 'Vượt bão' : mission.mode === 'night' ? 'Xăng 76%' : 'Bay đưa thư') + ' · ' + '★'.repeat(stars) + '☆'.repeat(3 - stars) + (best?.score ? ' · ' + best.score + ' điểm' : '')));
      routes.append(pick);
    });
    menu.append(routes);
  } else if (state.mode === 'paused') {
    menu.append(element('h1', 'Đã tạm dừng'), element('p', state.mission.name));
    actions.append(button('Tiếp tục', 'resume', true), button('Bay lại', 'restart'), button('Chọn màn', 'title'));
  } else if (state.mode === 'won') {
    const f = state.f;
    const stars = f.stars.filter(Boolean).length;
    menu.append(element('h1', 'Giao thư thành công!'), element('p', '★'.repeat(stars) + '☆'.repeat(3 - stars) + ' · ' + f.score + ' điểm'), element('p', 'Vòng sáng ' + f.ringsHit + '/' + state.world.rings.length + ' · Thân máy bay ' + f.hull + '/3 · Xăng ' + Math.round(f.fuel) + '%'));
    if (state.routeIndex < MISSIONS.length - 1) actions.append(button('Màn tiếp theo', 'next', true));
    actions.append(button('Bay lại', 'restart'), button('Chọn màn', 'title'));
  } else if (state.mode === 'lost') {
    menu.append(element('h1', 'Chuyến bay kết thúc'), element('p', state.f.outcome?.title || 'Máy bay gặp sự cố'), element('p', state.f.outcome?.detail || state.mission.tip), element('p', state.mission.tip));
    actions.append(button('Thử lại', 'restart', true), button('Chọn màn', 'title'));
  }
  actions.append(button(save.muted ? 'Bật âm thanh' : 'Tắt âm thanh', 'mute'));
  menu.append(actions);
}

export function updateMobile(state, save, thumbs, resize) {
  const mode = state.mode === 'fly' ? 'flight' : state.mode;
  if (document.body.dataset.screen !== mode) {
    document.body.dataset.screen = mode;
    clearTouch();
    resize();
  }
  const mobile = media.matches;
  menu.hidden = !mobile || mode === 'flight';
  panel.hidden = !mobile || mode !== 'flight';
  if (!mobile) return;
  if (mode !== 'flight') {
    const key = mode + ':' + state.routeIndex + ':' + save.muted + ':' + (state.f?.score || 0);
    if (menuKey !== key) { menuKey = key; drawMenu(state, save, thumbs); }
    return;
  }
  menuKey = '';
  const now = performance.now();
  if (now - lastStats < 100) return;
  lastStats = now;
  const f = state.f, w = state.world, m = state.mission;
  const ring = w.rings[f.activeRing];
  const target = ring || w.runway;
  const distance = Math.round(Math.hypot(target.x - f.x, target.z - f.z));
  const error = wrapPi(Math.atan2(target.x - f.x, target.z - f.z) - f.hdg) / DEG;
  const direction = Math.abs(error) < 6 ? '↑ thẳng' : (error < 0 ? '← ' : '→ ') + Math.round(Math.abs(error)) + '°';
  objective.textContent = (ring ? 'Vòng ' + (f.activeRing + 1) + '/' + w.rings.length : 'Đường băng ' + w.runway.number) + ' · ' + distance + ' m · ' + direction + (m.mode === 'storm' ? ' · Bão ' + Math.ceil(f.stormLeft) + 's' : '');
  stats.textContent = Math.round(f.speed * KT) + ' kt · ' + Math.round(f.y) + ' m · Xăng ' + Math.max(0, Math.round(f.fuel)) + '% · ♥ ' + f.hull + ' · ' + f.score + ' điểm';
  landing.hidden = !!ring;
  if (!ring) {
    const rw = w.runway;
    const aligned = Math.abs((f.x - rw.x) * rw.rightX + (f.z - rw.z) * rw.rightZ) <= rw.width * 0.42 && Math.abs(wrapPi(f.hdg - rw.hdg) / DEG) <= 14;
    const speed = f.speed * KT <= m.landing.maxKt;
    const sink = -f.vy <= CRAFT.landMaxSink && f.vy < 0.5;
    landing.textContent = (speed ? '✓ Đủ chậm' : 'Giảm dưới ' + m.landing.maxKt + ' kt') + ' · ' + (aligned ? '✓ Đúng hướng' : 'Căn đường băng') + ' · ' + (sink ? '✓ Hạ nhẹ' : 'Hạ từ từ');
  }
  panel.querySelector('[data-action="mute"]').setAttribute('aria-pressed', String(save.muted));
}
