import { compact, bindKeys, button } from '../../arcade/controls.js';
import { MENUS } from './render/screens.js';
import { ROSTER, moveReach } from './roster.js';
import { KEYS } from './config.js';

const menu = document.getElementById('touch-menu');
const controls = document.getElementById('touch-controls');
const status = document.getElementById('mobile-status');
function element(tag, text, cls) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
export function createMobile(choose, pause, resize, wake) {
  let previous = '';
  let last = 0;
  const clear = bindKeys(controls, wake);
  const pick = (text, action) => {
    const el = element('button', text);
    el.onclick = () => { wake(); choose(action); };
    return el;
  };
  function drawMenu(screen, match) {
    menu.replaceChildren();
    const img = document.createElement('img'); img.src = './cover.jpg'; img.alt = ''; menu.append(img);
    if (screen === 'title') {
      menu.append(element('h1', 'Võ Đài Bến Đèn'), element('p', 'Di chuyển, nhảy và phối hợp đòn nhẹ, mạnh, đặc biệt. Lùi ra xa đối thủ để thủ. Đầy năng lượng thì đòn đặc biệt trở thành tuyệt chiêu. Xoay ngang điện thoại để đấu thoải mái hơn.'));
    } else if (screen === 'moves') {
      menu.append(element('h1', 'Bảng chiêu thức'));
      for (const fighter of ROSTER) {
        const box = element('div', '', 'item');
        box.append(element('h2', fighter.name + ' · ' + fighter.title));
        for (const move of Object.values(fighter.moves)) box.append(element('p', move.name + ' · ' + move.damage + ' sát thương · ' + (moveReach(move) === Infinity ? 'toàn màn' : Math.round(moveReach(move)) + ' px') + ' · ' + move.startup + '/' + move.active + '/' + move.recovery + ' khung'));
        menu.append(box);
      }
    } else if (screen === 'pause') menu.append(element('h1', 'Tạm dừng'));
    else if (screen === 'over') menu.append(element('h1', match.fighters[match.matchWinner].def.name + ' thắng!'), element('p', match.wins.join(' – ')));
    for (const item of MENUS[screen] || []) menu.append(pick(item.label, item.id));
  }
  function drawControls(mode) {
    controls.replaceChildren();
    const fighters = element('div', '', 'fighters');
    const add = (side, map) => {
      const row = element('div', '', 'row');
      row.append(element('span', side), button('←', map.left, true), button('→', map.right, true), button('↑', map.up, true), button('Nhẹ', map.light), button('Mạnh', map.heavy), button('Chiêu', map.special));
      fighters.append(row);
    };
    add('P1', KEYS.p1);
    if (mode === 'versus') add('P2', KEYS.p2);
    const pauseButton = element('button', 'Dừng', 'pause');
    pauseButton.onclick = pause;
    controls.append(fighters, pauseButton);
  }
  compact.addEventListener('change', () => { previous = ''; clear(); });
  return {
    clear,
    update(screen, match, mode) {
      const key = screen + ':' + mode + ':' + compact.matches;
      if (key !== previous) {
        previous = key; clear();
        document.body.dataset.screen = screen;
        document.body.dataset.versus = String(mode === 'versus');
        controls.hidden = !compact.matches || screen !== 'fight';
        status.hidden = controls.hidden;
        menu.hidden = !compact.matches || screen === 'fight';
        if (!menu.hidden) drawMenu(screen, match);
        if (!controls.hidden) drawControls(mode);
        resize();
      }
      if (!status.hidden && performance.now() - last > 100) {
        last = performance.now();
        status.replaceChildren(...match.fighters.map(f => element('span', f.def.name + ' · Máu ' + f.health + ' · NL ' + Math.round(f.surge))), element('span', 'Hiệp ' + match.round + ' · ' + Math.ceil(match.clock / 60) + 's · ' + match.wins.join(' – ')));
      }
    }
  };
}
