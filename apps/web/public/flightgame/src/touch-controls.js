export const touch = { steer: 0, lift: 0, boost: false, brake: false };
export const media = matchMedia('(pointer: coarse), (max-width: 700px)');
const joystick = document.getElementById('joystick');
const stick = document.getElementById('stick');
const throttle = [...document.querySelectorAll('[data-hold]')];
let pointer = null;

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

export function attachTouch(action, onChange) {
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
  media.addEventListener('change', () => { clearTouch(); onChange(); });
}
