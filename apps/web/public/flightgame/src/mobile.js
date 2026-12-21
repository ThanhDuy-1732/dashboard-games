import { ROUTES, PHYS } from './config.js';

export const touch = { steer: 0, lift: 0, boost: false, brake: false };
const media = matchMedia('(pointer: coarse), (max-width: 700px)');
const menu = document.getElementById('mobile-menu');
const flightPanel = document.getElementById('mobile-flight');
const joystick = document.getElementById('joystick');
const stick = document.getElementById('stick');
const objective = document.getElementById('mobile-objective');
const stats = document.getElementById('mobile-stats');
const throttle = [...document.querySelectorAll('[data-hold]')];
let pointer = null;
let menuKey = '';
let lastStats = 0;

function resetStick() {
  pointer = null;
  touch.steer = 0;
  touch.lift = 0;
  stick.style.transform = '';
}

export function clearTouch() {
  resetStick();
  for (const button of throttle) {
    touch[button.dataset.hold] = false;
    button.classList.remove('held');
  }
}

function moveStick(event) {
  if (event.pointerId !== pointer) return;
  const box = joystick.getBoundingClientRect();
  const radius = box.width * 0.32;
  let x = (event.clientX - box.left - box.width / 2) / radius;
  let y = (event.clientY - box.top - box.height / 2) / radius;
  const length = Math.hypot(x, y);
  if (length > 1) { x /= length; y /= length; }
  touch.steer = Math.abs(x) < 0.12 ? 0 : x;
  touch.lift = Math.abs(y) < 0.12 ? 0 : -y;
  stick.style.transform = `translate(${x * radius}px, ${y * radius}px)`;
}

export function attachMobile(action, resize) {
  joystick.addEventListener('pointerdown', event => {
    if (pointer !== null) return;
    pointer = event.pointerId;
    joystick.setPointerCapture(pointer);
    moveStick(event);
  });
  joystick.addEventListener('pointermove', moveStick);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    joystick.addEventListener(type, event => { if (event.pointerId === pointer) resetStick(); });
  }
  for (const button of throttle) {
    const hold = button.dataset.hold;
    let heldPointer = null;
    button.addEventListener('pointerdown', event => {
      if (heldPointer !== null) return;
      heldPointer = event.pointerId;
      button.setPointerCapture(heldPointer);
      touch[hold] = true;
      button.classList.add('held');
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(type, event => {
        if (event.pointerId !== heldPointer) return;
        heldPointer = null;
        touch[hold] = false;
        button.classList.remove('held');
      });
    }
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (button) action(button.dataset.action);
  });
  media.addEventListener('change', () => { clearTouch(); menuKey = ''; resize(); });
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
