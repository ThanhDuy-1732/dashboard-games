import { compact, bindKeys, button } from '../../arcade/controls.js';
const controls = document.getElementById('touch-controls');
export function createMobile(wake, resize) {
  let previous = '';
  const clear = bindKeys(controls, wake);
  function row(items) {
    const el = document.createElement('div'); el.className = 'row';
    el.append(...items.map(([label, key, hold]) => button(label, key, hold)));
    return el;
  }
  return { update(mode) {
    const key = mode + ':' + compact.matches;
    if (key === previous) return;
    previous = key; clear();
    controls.hidden = !compact.matches || !['flight','ground'].includes(mode);
    if (!controls.hidden) {
      const motion = [['←','KeyA',true],['→','KeyD',true],[mode === 'flight' ? 'Đẩy' : 'Nhảy','KeyW',true]];
      const tools = [];
      if (mode === 'flight') {
        motion.push(['Phanh','KeyS',true]);
        tools.push(['Thu sáng','KeyF',true],['Bản đồ','KeyM']);
      }
      controls.replaceChildren(
        row([...motion,['Quét','Space'],[mode === 'flight' ? 'Đáp' : 'Đào / Cất cánh','KeyE',true]]),
        row([...tools,['Nhật ký','KeyL'],['Âm thanh','KeyN'],['Dừng','Escape']])
      );
    }
    resize();
  }};
}
