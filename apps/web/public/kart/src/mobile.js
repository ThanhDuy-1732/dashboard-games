// Touch layout: HTML menus replace the canvas menus, and a button pad replaces the HUD.
// Buttons send the same key codes as the keyboard, so the race itself has one input path.
import { compact, bindKeys, button } from '../../arcade/controls.js';
import { ITEMS, LAPS } from './config.js';
import { ROUTES } from './track-data.js';
import { clamp, formatClock, formatTime } from './util.js';
import { cupChampion } from './storage.js';

const menu = document.getElementById('touch-menu');
const controls = document.getElementById('touch-controls');
const status = document.getElementById('mobile-status');

function element(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
const stars = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

export function createMobile(app, actions, resize) {
  let previous = '', last = 0;
  const clear = bindKeys(controls, app.audio.unlock);
  const item = button('Vật phẩm', 'KeyE'), drift = button('Giữ để trượt', 'ShiftLeft', true);
  const left = button('←', 'ArrowLeft', true), right = button('→', 'ArrowRight', true);
  left.setAttribute('aria-label', 'Rẽ trái'); right.setAttribute('aria-label', 'Rẽ phải');
  controls.append(button('Phanh', 'ArrowDown', true), item, left, right, drift, button('Dừng', 'KeyP'));

  const pick = (text, action, arg) => {
    const el = element('button', text);
    el.type = 'button';
    el.onclick = () => { app.audio.unlock(); actions[action](arg); };
    return el;
  };
  function drawRoutes() {
    ROUTES.forEach((route, i) => {
      const open = app.save.unlocked.includes(route.id), best = app.save.best[route.id];
      const el = pick(`${i + 1}. ${route.name}`, 'race', route.id);
      el.disabled = !open;
      el.append(document.createElement('br'), element('small', open
        ? `${stars(best?.stars || 0)} · ${best?.bestTotalMs ? 'Kỷ lục ' + formatTime(best.bestTotalMs) : 'Chưa chạy'} · Chuẩn ${formatTime(route.parMs)}`
        : `Về tốp 3 ở ${ROUTES[i - 1].name} để mở`));
      menu.append(el);
    });
  }
  function drawMenu(screen) {
    menu.replaceChildren();
    const img = document.createElement('img'); img.src = './cover.jpg'; img.alt = ''; menu.append(img);
    const card = app.winCard || app.loseCard;
    if (screen === 'pause') {
      menu.append(element('h1', 'Tạm dừng'), element('p', app.race.route.name), pick('Tiếp tục', 'resume'), pick('Đua lại', 'race', app.race.route.id), pick('Chọn đường đua', 'title'));
    } else if (card) {
      menu.append(element('h1', ['Về nhất!', 'Về nhì!', 'Về ba!'][card.place - 1] || `Hạng ${card.place}`));
      if (app.winCard) menu.append(element('p', stars(card.stars) + (card.newBest ? ' · Kỷ lục mới!' : '')));
      if (card.champion) menu.append(element('p', '★ Vô địch Cúp Thủy Triều'));
      menu.append(element('p', `Thời gian ${formatTime(card.totalMs)} · Chuẩn ${formatTime(card.parMs)} · Vòng nhanh nhất ${formatClock(card.bestLapMs)}`));
      if (app.loseCard) menu.append(element('p', card.tip.replaceAll('\n', ' ')));
      if (card.hasNext) menu.append(pick('Đường kế tiếp', 'race', card.nextId));
      menu.append(pick('Chơi lại', 'race', card.routeId), pick('Chọn đường đua', 'title'));
    } else {
      menu.append(element('h1', 'Đua Xe Thủy Triều'), element('p', 'Xe tự chạy, bạn chỉ cần lái. Giữ nút trượt khi vào cua rồi thả ra để tăng tốc. Nhặt bong bóng để có vật phẩm. Về tốp 3 để mở đường mới.'));
      if (cupChampion(app.save)) menu.append(element('p', '★ Vô địch Cúp Thủy Triều'));
      drawRoutes();
    }
    menu.append(pick(app.save.muted ? 'Bật âm thanh' : 'Tắt âm thanh', 'mute'));
    menu.querySelector('button').classList.add('primary');
    menu.scrollTop = 0;
  }
  compact.addEventListener('change', clear);
  return {
    /** Vertical band left for the canvas during a race. */
    stage() {
      const top = status.offsetHeight;
      const bottom = matchMedia('(orientation: landscape)').matches ? 0 : controls.offsetHeight;
      return { top, height: Math.max(1, window.innerHeight - top - bottom) };
    },
    update() {
      const screen = app.pause ? 'pause' : app.screen, racing = screen === 'race';
      const key = [screen, compact.matches, app.save.muted].join(':');
      if (key !== previous) {
        previous = key; clear();
        app.input.auto = compact.matches;
        document.body.dataset.screen = screen;
        controls.hidden = status.hidden = !compact.matches || !racing;
        menu.hidden = !compact.matches || racing;
        if (!menu.hidden) drawMenu(screen);
        resize();
      }
      if (!racing || !compact.matches || performance.now() - last < 100) return;
      last = performance.now();
      const p = app.race.player, held = p.item ? ITEMS[p.item].name : '';
      const lap = clamp(Math.floor(p.prog / app.race.track.length) + 1, 1, LAPS);
      status.replaceChildren(
        element('span', `Hạng ${p.place}/${app.race.karts.length} · Vòng ${lap}/${LAPS}`),
        element('span', `${formatClock(app.race.time * 1000)} · ${app.race.route.name}`));
      item.textContent = held ? 'Dùng ' + held : 'Chưa có vật phẩm';
      item.disabled = !held;
      drift.dataset.level = p.drift.active ? p.drift.level : 0;
    },
  };
}
