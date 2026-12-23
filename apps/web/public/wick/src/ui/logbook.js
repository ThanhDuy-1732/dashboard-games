// The log of what was found: newest page first, each with its ink sketch and what it changed.
import { DISCOVERIES, discoveryById } from '../discoveries.js';
import { sketchCanvas } from '../render/sketches.js';
import { worldById } from '../worlds.js';

function line(tag, text, className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

function entryPage(entry, isNewest) {
  const find = discoveryById[entry.id];
  const page = document.createElement('article');
  const words = document.createElement('div');
  words.append(line('h3', find.name), line('p', `${worldById[find.world].name}, ngày ${entry.day}`, 'where'));
  page.append(sketchCanvas(find.art, isNewest ? 116 : 68), words);
  if (isNewest) {
    page.className = 'fresh';
    page.append(line('p', find.note, 'note'));
  }
  // Older embers say nothing new (the sockets count them), so the page keeps room for finds that changed the ship.
  if (isNewest || find.effect !== 'ember') page.append(line('p', find.gain, 'gain'));
  return page;
}

export function writeLogbook(book, voyage) {
  const pages = voyage.log.map((entry, i) => entryPage(entry, i === 0));
  if (pages.length === 0) {
    const orders = [
      'Chưa tìm thấy gì. Marrow ở gần nhất: đáp xuống, quét mặt đất và đào nơi phát sáng.',
      'Có bảy tàn lửa trong hệ sao. Sao Bấc cần năm.',
      'Thiếu dầu? Mở buồm thu ánh sáng. Bạn sẽ mất thời gian nhưng không tốn dầu.',
    ];
    pages.push(...orders.map((text) => line('p', text, 'blank')));
  }
  book.replaceChildren(line('h2', 'Nhật ký tàu Moth'), line('p', `${voyage.log.length}/${DISCOVERIES.length} khám phá`, 'tally'), ...pages);
  book.scrollTop = 0;
}
