// Each finger has its own held key; release even when the OS cancels a gesture.
export const compact = matchMedia('(pointer: coarse), (max-width: 700px)');
export function bindKeys(root, wake = () => {}) {
  const active = new Map();
  function send(code, type) {
    window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));
  }
  function release(id) {
    const button = active.get(id);
    if (!button) return;
    active.delete(id);
    button.classList.remove('held');
    if (![...active.values()].some(b => b.dataset.key === button.dataset.key)) send(button.dataset.key, 'keyup');
  }
  function clear() { for (const id of active.keys()) release(id); }
  root.addEventListener('pointerdown', event => {
    const button = event.target.closest('button[data-key]');
    if (!button || button.disabled) return;
    event.preventDefault();
    wake();
    button.setPointerCapture(event.pointerId);
    active.set(event.pointerId, button);
    button.classList.add('held');
    send(button.dataset.key, 'keydown');
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(type, event => release(event.pointerId));
  root.addEventListener('click', event => {
    const button = event.target.closest('button[data-key]');
    if (!button || event.detail !== 0) return;
    wake(); send(button.dataset.key, 'keydown'); send(button.dataset.key, 'keyup');
  });
  window.addEventListener('blur', clear);
  return clear;
}
export function button(label, key, hold = false) {
  const el = document.createElement('button');
  el.type = 'button'; el.textContent = label; el.dataset.key = key;
  if (hold) el.classList.add('hold');
  return el;
}
export function background(pause) {
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('blur', pause);
  window.addEventListener('pagehide', pause);
  window.addEventListener('message', event => {
    if (event.source === window.parent && (event.origin === location.origin || !location.protocol.startsWith('http')) && event.data?.type === 'flight-pause') pause();
  });
}
