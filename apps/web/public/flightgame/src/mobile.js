import { ROUTES, PHYS } from './config.js';

import { media, attachTouch, clearTouch, touch } from './touch-controls.js';
export { clearTouch, touch };

const menu = document.getElementById('mobile-menu');
const flightPanel = document.getElementById('mobile-flight');
const objective = document.getElementById('mobile-objective');
const stats = document.getElementById('mobile-stats');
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

function drawMenu(app) {
  menu.replaceChildren();
  const image = app.thumbs[app.routeIndex];
  if (image) {
    image.className = 'mobile-cover';
    image.setAttribute('aria-hidden', 'true');
    menu.append(image);
  }
  const actions = element('div', '', 'menu-actions');
  if (app.screen === 'title') {
    menu.append(element('h1', 'Phiêu Lưu Đảo Đèn'), element('p', 'Kéo cần lái để rẽ và đổi độ cao. Giữ tăng tốc hoặc giảm tốc. Xuyên vòng sáng để nạp nhiên liệu, nhặt đèn rồi hạ cánh chậm trên đường băng 36. Xoay ngang để có góc nhìn rộng hơn.'));
    const routes = element('div', '', 'route-list');
    ROUTES.forEach((route, index) => {
      const best = app.bests[route.id];
      const stars = Math.max(0, Math.min(3, Number(best?.stars) || 0));
      const pick = button(`${index + 1}. ${route.name}`, `route:${index}`);
      pick.append(element('small', `${route.meta} · ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}${best?.score ? ` · ${Number(best.score) || 0} điểm` : ''}`));
      routes.append(pick);
    });
    menu.append(routes);
  } else if (app.screen === 'pause') {
    menu.append(element('h1', 'Đã tạm dừng'), element('p', app.world.route.name));
    actions.append(button('Tiếp tục', 'resume', true), button('Bay lại', 'restart'), button('Chọn màn', 'title'));
  } else if (app.screen === 'win') {
    const result = app.winInfo.result;
    menu.append(element('h1', 'Hạ cánh thành công!'), element('p', `${'★'.repeat(result.stars)}${'☆'.repeat(3 - result.stars)} · ${result.total} điểm`), element('p', `Vòng sáng ${result.rings}/${result.ringsTotal} · Đèn ${result.lanterns}/${result.lanternsTotal} · Thân máy bay ${result.hull}/${result.maxHull}`));
    if (app.winInfo.hasNext) actions.append(button('Màn tiếp theo', 'win-next', true));
    actions.append(button('Bay lại', 'win-again'), button('Chọn màn', 'win-title'));
  } else if (app.screen === 'lose') {
    menu.append(element('h1', 'Chuyến bay kết thúc'), element('p', app.flight.crashReason), element('p', `Vòng sáng ${app.flight.ringsPassed}/${app.world.rings.length} · Đèn ${app.flight.lanternsGot}/${app.world.lanterns.length}`), element('p', app.world.route.hint));
    actions.append(button('Thử lại', 'lose-retry', true), button('Chọn màn', 'lose-title'));
  }
  actions.append(button(app.muted ? 'Bật âm thanh' : 'Tắt âm thanh', 'mute'));
  menu.append(actions);
}

export function updateMobile(app, resize) {
  const screen = app.screen;
  if (document.body.dataset.screen !== screen) {
    document.body.dataset.screen = screen;
    clearTouch();
    resize();
  }
  const mobile = media.matches;
  menu.hidden = !mobile || screen === 'flight';
  flightPanel.hidden = !mobile || screen !== 'flight';
  if (!mobile) return;
  if (screen !== 'flight') {
    const key = `${screen}:${app.routeIndex}:${app.muted}:${app.winInfo?.result.total}`;
    if (menuKey !== key) { menuKey = key; drawMenu(app); }
    return;
  }
  menuKey = '';
  const now = performance.now();
  if (now - lastStats < 120) return;
  lastStats = now;
  const f = app.flight;
  const w = app.world;
  const final = f.ringIndex >= w.rings.length;
  const target = final ? { x: w.runway.x, y: w.runway.y, z: w.runway.z0 } : w.rings[f.ringIndex];
  const distance = Math.round(Math.hypot(target.x - f.x, target.z - f.z));
  objective.textContent = final ? `Đường băng 36 · ${distance} m · ${f.speed <= PHYS.landingMaxSpeed ? 'Hạ thấp nhẹ' : 'Giữ giảm tốc'}` : `Vòng ${f.ringIndex + 1}/${w.rings.length} · ${distance} m`;
  const fuel = Math.max(0, Math.round(f.fuel / f.maxFuel * 100));
  stats.textContent = `${Math.round(f.speed * 1.94384)} kt · ${Math.round(f.y)} m · Xăng ${fuel}% · ♥ ${f.hull} · Đèn ${f.lanternsGot}/${w.lanterns.length} · ${f.score} điểm`;
  flightPanel.querySelector('[data-action="mute"]').setAttribute('aria-pressed', String(app.muted));
}
