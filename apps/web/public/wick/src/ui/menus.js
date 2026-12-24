// Title, pause and ending screens. Each is a few words over the living sky.
import { EMBERS_NEEDED } from '../config.js';
import { DISCOVERIES } from '../discoveries.js';
import { daysLeft } from '../voyage.js';

const CONTROLS = [
  ['Chuột hoặc A D', 'Lái tàu Moth hoặc xe thăm dò'],
  ['Nhấp hoặc W', 'Đẩy tàu; trên mặt đất, bật phản lực'],
  ['S', 'Phanh'],
  ['Space', 'Quét'],
  ['E', 'Hạ cánh, đào, cất cánh'],
  ['F', 'Giữ để mở buồm thu ánh sáng thành dầu'],
  ['Chạm / nhấp phải', 'Đặt hướng hành trình'],
  ['M, L, N, Esc', 'Bản đồ, nhật ký, âm thanh, dừng'],
];

function openMenu(menu, { title, words, controls = false, choices }) {
  document.body.classList.add('menu-open');
  const heading = document.createElement('h1');
  heading.textContent = title;
  const parts = [heading, ...words.map((text) => Object.assign(document.createElement('p'), { textContent: text }))];
  if (controls) {
    const list = document.createElement('dl');
    for (const [key, does] of CONTROLS) {
      const term = document.createElement('dt');
      term.append(Object.assign(document.createElement('kbd'), { textContent: key }));
      list.append(term, Object.assign(document.createElement('dd'), { textContent: does }));
    }
    parts.push(list);
  }
  const row = document.createElement('div');
  row.className = 'choices';
  choices.forEach(([text, act], i) => {
    const button = Object.assign(document.createElement('button'), { textContent: text, className: i ? 'quiet' : '' });
    button.onclick = () => {
      document.body.classList.remove('menu-open');
      act();
    };
    row.append(button);
  });
  menu.replaceChildren(...parts, row);
  row.firstChild.focus({ preventScroll: true });
  menu.scrollTop = 0;
}

export function showTitle(menu, { onStart, onContinue }) {
  const choices = [['Khởi hành', onStart]];
  if (onContinue) choices.unshift(['Tiếp tục hành trình', onContinue]);
  openMenu(menu, {
    title: 'Hành Trình Cứu Sao',
    words: [`Sao Bấc đang tắt. Lái tàu Moth đến các hành tinh, đào ${EMBERS_NEEDED} tàn lửa và mang về trước ngày cuối.`],
    controls: true,
    choices,
  });
}

export function showPause(menu, { onResume, onRestart }) {
  openMenu(menu, { title: 'Tạm dừng', words: [], controls: true, choices: [['Tiếp tục', onResume], ['Chơi lại', onRestart]] });
}

export function showEnding(menu, voyage, { onRestart }) {
  const found = `Bạn đã tìm thấy ${voyage.log.length}/${DISCOVERIES.length} vật phẩm`;
  if (voyage.relit) {
    const spare = Math.floor(daysLeft(voyage));
    openMenu(menu, {
      title: 'Sao Bấc đã sáng',
      words: ['Ánh sáng trở lại với mọi hành tinh. Chúng sẽ ấm áp thêm mười nghìn năm.', `${found}, còn ${spare} ngày.`],
      choices: [['Bay lại', onRestart]],
    });
    return;
  }
  openMenu(menu, {
    title: 'Sao Bấc đã tắt',
    words: [`Bạn mang về ${voyage.embers}/${EMBERS_NEEDED} tàn lửa. Đèn của tàu Moth là ánh sáng cuối cùng.`, `${found}. Lần sau bạn sẽ biết nơi khai quật.`],
    choices: [['Khởi hành lại', onRestart]],
  });
}
