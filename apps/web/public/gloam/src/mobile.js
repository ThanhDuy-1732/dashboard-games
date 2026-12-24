import { compact, bindKeys, button } from '../../arcade/controls.js';
import { LURES } from './gear.js';
import { SPECIES } from './species.js';
import { dayTotals, SHOP_ITEMS } from './ledger.js';
import { formatClock } from './clock.js';

const menu = document.getElementById('touch-menu');
const controls = document.getElementById('touch-controls');
const status = document.getElementById('mobile-status');
function element(tag, text, cls) {
  const el = document.createElement(tag); el.textContent = text; if (cls) el.className = cls; return el;
}

export function createMobile(action, resize, wake) {
  let previous = '', last = 0, castButton, lureButtons, sellButton, retrieveButton, gauge, hint, stats;
  const clear = bindKeys(controls, wake);
  const choose = (label, id, disabled = false) => {
    const el = element('button', label, ['start', 'resume', 'continue', 'nextDay'].includes(id) ? 'primary' : ''); el.disabled = disabled; el.onclick = () => { wake(); action(id); }; return el;
  };
  function drawMenu(state) {
    menu.replaceChildren();
    const img = document.createElement('img'); img.src = './cover.png'; img.alt = ''; menu.append(img);
    if (state.mode === 'title') {
      menu.append(element('h1', 'Vịnh Câu Cá'), element('p', 'Chèo thuyền, giữ nút câu rồi thả khi lực lên cao. Đợi cá cắn, giật ngay. Thu dây khi cá nghỉ, nhả tay khi cá vùng vẫy.'), choose(state.restored ? 'Tiếp tục ngày ' + state.day : 'Bắt đầu câu cá', 'start'));
    } else if (state.mode === 'paused') {
      menu.append(element('h1', 'Tạm dừng'), element('p', 'Tiến độ nghề câu đã được lưu.'), choose('Tiếp tục', 'resume'));
    } else if (state.mode === 'card') {
      const c = state.card;
      menu.append(element('h1', c.sp.name), element('p', c.kg.toFixed(2) + ' kg · ' + c.value + ' xu' + (c.isNew ? ' · Loài mới!' : c.isRecord ? ' · Kỷ lục!' : '')), choose('Câu tiếp', 'continue'));
    } else if (state.mode === 'logbook') {
      menu.append(element('h1', 'Nhật ký cá'));
      for (const sp of SPECIES) {
        const entry = state.log[sp.id];
        menu.append(element('p', sp.name + ' · ' + (entry ? entry.count + ' cá · lớn nhất ' + entry.best.toFixed(2) + ' kg' : 'Chưa câu được'), 'item'));
      }
      menu.append(choose('Quay lại câu cá', 'continue'));
    } else if (state.mode === 'ledger') {
      const total = dayTotals(state.today);
      menu.append(element('h1', 'Kết thúc ngày ' + state.day), element('p', total.count + ' cá · ' + total.value + ' xu bán được · Ví ' + state.coins + ' xu'), element('h2', 'Cửa hàng đồ câu'));
      for (const item of SHOP_ITEMS) {
        const owned = state.gear.owned.has(item.id);
        menu.append(choose(item.name + ' · ' + (owned ? 'Đã sở hữu' : item.price + ' xu') + ' · ' + item.blurb, 'buy:' + item.id, owned || state.coins < item.price));
      }
      menu.append(choose('Sang ngày tiếp theo', 'nextDay'));
    }
    menu.append(choose(state.muted ? 'Bật âm thanh' : 'Tắt âm thanh', 'mute'));
  }
  function drawControls() {
    controls.replaceChildren();
    const row = element('div', '', 'row');
    castButton = button('Giữ để câu', 'Space', true); castButton.className = 'primary-key';
    retrieveButton = button('Thu dây', 'KeyR');
    row.append(button('←', 'KeyA', true), button('→', 'KeyD', true), castButton, retrieveButton);
    const options = element('div', '', 'row');
    lureButtons = LURES.map(l => button(l.name, l.key));
    sellButton = button('Bán cá', 'KeyE');
    options.append(...lureButtons, button('Nhật ký', 'KeyL'), sellButton);
    const actions = element('div', '', 'row');
    actions.append(choose('Dừng', 'pause'), choose('Âm thanh', 'mute'));
    controls.append(row, options, actions);
    status.replaceChildren();
    stats = element('span', ''); hint = element('span', ''); gauge = document.createElement('progress'); gauge.max = 1;
    status.append(stats, hint, gauge);
  }
  compact.addEventListener('change', () => { previous = ''; clear(); });
  return { clear, update(state) {
    const key = state.mode + ':' + compact.matches + (state.mode === 'ledger' ? ':' + state.coins + ':' + state.gear.owned.size : '') + (state.mode !== 'fishing' ? ':' + state.muted : '');
    if (key !== previous) {
      previous = key; clear(); document.body.dataset.mode = state.mode;
      controls.hidden = !compact.matches || state.mode !== 'fishing'; status.hidden = controls.hidden;
      menu.hidden = !compact.matches || state.mode === 'fishing';
      if (!menu.hidden) drawMenu(state);
      if (!controls.hidden) drawControls();
      resize();
    }
    if (status.hidden || performance.now() - last < 90) return;
    last = performance.now();
    const c = state.cast, f = state.fight, fish = c.lure?.engaged;
    stats.textContent = 'Ngày ' + state.day + ' · ' + formatClock(state.hour) + ' · ' + state.today.length + ' cá · ' + state.coins + ' xu';
    let text = 'Giữ để lấy đà, thả để ném mồi', label = 'Giữ để câu';
    gauge.hidden = !f && c.phase !== 'charging';
    gauge.value = f ? Math.min(1, f.tension) : c.power;
    hint.className = f?.tension > .8 || fish?.state === 'bite' ? 'danger' : '';
    if (f) { text = 'Dây ' + Math.round(f.tension * 100) + '% · ' + (f.phase === 'run' ? 'NHẢ TAY!' : 'Kéo dây') + ' · sức cá ' + Math.round(100 * Math.max(0, f.stamina / f.maxStamina)) + '%'; label = 'Giữ kéo'; }
    else if (c.phase === 'charging') { text = 'Lực ném ' + Math.round(c.power * 100) + '% · thả tay để ném'; label = 'Thả để ném'; }
    else if (c.phase === 'waiting' || c.phase === 'flying') { text = fish?.state === 'bite' ? 'CÁ CẮN · GIẬT NGAY!' : fish?.state === 'nibble' ? 'Cá rỉa mồi · chờ cắn' : 'Đợi cá cắn hoặc thu dây'; label = fish?.state === 'bite' ? 'Giật ngay!' : 'Giật / kéo'; }
    hint.textContent = text;
    castButton.textContent = label;
    sellButton.disabled = c.phase !== "idle";
    retrieveButton.disabled = !["flying", "waiting"].includes(c.phase);
    for (const [index, b] of lureButtons.entries()) { b.disabled = c.phase !== 'idle' || !state.gear.owned.has(LURES[index].id); b.setAttribute('aria-pressed', String(state.gear.lure === LURES[index].id)); }
  } };
}
