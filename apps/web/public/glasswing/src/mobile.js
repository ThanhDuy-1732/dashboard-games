import { ROOM_HOTSPOTS, hotspotLabel } from './room/hotspots.js';
import { OBSERVATIONS, ZOOM_COPY } from './story.js';
import { ITEMS } from './inventory.js';
import { MOON_PHASES } from './locks/moon-gate.js';
import { formatMoonset } from './util.js';

export function mountMobile(game, action, afterAction) {
  const root = document.getElementById('mobile');
  const compact = matchMedia('(max-width:700px), (pointer:coarse)');
  let previous = '';
  const button = (label, fn, args = [], attrs = '') => {
    const id = actions.length; actions.push(() => action[fn](...args));
    return '<button type="button" data-action="' + id + '" ' + attrs + '>' + label + '</button>';
  };
  const group = (buttons, cls = '') => '<div class="buttons ' + cls + '">' + buttons.join('') + '</div>';
  let actions = [];
  root.addEventListener('click', event => {
    const element = event.target.closest('button[data-action]');
    if (!element) return;
    actions[Number(element.dataset.action)]?.(); afterAction(); refresh();
  });
  function refresh() {
    if (!compact.matches) return;
    const s = game.state; actions = [];
    let body = '';
    if (game.screen === 'title') {
      body = '<h2>Bí Ẩn Nhà Kính</h2><p>Quan sát căn phòng, thu thập vật phẩm và giải ba ổ khóa trước khi trăng lặn.</p>' + group([button(game.hasSave ? 'Tiếp tục' : 'Bắt đầu', 'startGame'), ...(game.hasSave ? [button('Chơi mới', 'restart')] : []), button(game.muted ? 'Bật tiếng' : 'Tắt tiếng', 'toggleMute')]);
    } else if (game.screen !== 'room') {
      body = '<h2>' + (game.screen === 'win' ? 'Bạn đã thoát ra! ★ ' + game.winRecord.stars : 'Trăng đã lặn') + '</h2>' + group([button('Chơi lại', 'startGame'), button('Về tựa game', 'goTitle')]);
    } else if (game.transition) {
      body = '<h2>Cánh cửa đang mở…</h2>';
    } else if (game.paused) {
      body = '<h2>Tạm dừng</h2>' + group([button('Tiếp tục', 'resume'), button('Về tựa game', 'goTitle'), button('Chơi mới', 'restart')]);
    } else if (game.notesOpen || game.hintCardTtl > 0) {
      body = '<h2>' + (game.notesOpen ? 'Sổ ghi chép' : game.hintCard.title) + '</h2>';
      body += game.notesOpen ? (s.clueOrder.map(id => '<p>' + OBSERVATIONS[id].note + '</p>').join('') || '<p>Chưa ghi nhận manh mối nào.</p>') : '<p>' + game.hintCard.text + '</p>';
      body += group([button('Đóng', 'close')]);
    } else {
      const kind = game.zoom?.kind;
      body = '<p>Trăng lặn sau <strong data-countdown></strong></p>';
      if (kind === 'keypad') {
        body += '<h2>' + ZOOM_COPY.keypadTitle + '</h2><p class="value">' + (s.keypad.digits.join('') || '•••') + '</p>' + group([...Array.from({length:9}, (_, i) => button(String(i+1), 'keypadKey', [String(i+1)])), button('Xóa', 'keypadKey', ['back']), button('0', 'keypadKey', ['0']), button('✓ Mở', 'keypadKey', ['enter'])], 'keypad');
      } else if (kind === 'dial') {
        body += '<h2>' + ZOOM_COPY.dialTitle + '</h2><p>' + OBSERVATIONS.frames.journalText + '</p>' + s.seedDial.wheels.map((v, i) => group([button('− ' + ['Lá','Nụ','Hoa'][i], 'dialStep', [i,-1]), '<p class="value">' + v + '</p>', button('+ ' + ['Lá','Nụ','Hoa'][i], 'dialStep', [i,1])])).join('') + group([button('Xoay tay nắm', 'dialHandle')]);
      } else if (kind === 'moon-gate') {
        body += '<h2>' + ZOOM_COPY.gateTitle + '</h2><p class="value">' + MOON_PHASES[s.moonGate.phase].name + '</p>' + group([button('Gắn chìa khóa', 'socketKey'), button('◀ Xoay', 'stepPhase', [-1]), button('Xoay ▶', 'stepPhase', [1]), button('Kéo tay nắm', 'pullHandle')]);
      } else if (kind) {
        body += '<h2>' + OBSERVATIONS[kind].zoomTitle + '</h2><p>' + OBSERVATIONS[kind].note + '</p>';
      } else {
        body += '<h2>Khám phá</h2>' + group(ROOM_HOTSPOTS.map(({ id }) => button(hotspotLabel(id), 'hotspot', [id])));
      }
      if (kind) body += group([button('Về căn phòng', 'closeZoom')]);
      body += '<h2>Vật phẩm</h2>' + group(ITEMS.map(item => button(item.short, 'select', [item.slot], (!s.inventory[item.id] || s.used[item.id] ? 'disabled ' : '') + 'aria-pressed="' + (s.selectedItem === item.id) + '"')));
      body += '<p class="feedback" data-feedback></p>';
      body += group([button('Ghi chép', 'hud', ['notes']), button('Gợi ý', 'hud', ['hint']), button('Tạm dừng', 'pause'), button(game.muted ? 'Bật tiếng' : 'Tắt tiếng', 'toggleMute')]);
    }
    if (body !== previous) { previous = body; root.innerHTML = body; }
    const countdown = root.querySelector('[data-countdown]');
    if (countdown) countdown.textContent = formatMoonset(s.timeLeftMs);
    const feedback = root.querySelector('[data-feedback]');
    if (feedback) feedback.textContent = s.toast?.text || 'Chạm một đồ vật để khám phá.';
  }
  return refresh;
}
