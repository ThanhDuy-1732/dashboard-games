import { categories, deal, groups, items, levels, sheets } from "./levels.js";

const scene = document.querySelector("#scene");
const canvas = document.querySelector("canvas");
const tray = document.querySelector("ul");
const count = document.querySelector("strong");
const clock = document.querySelector("time");
const dialog = document.querySelector("dialog");
const picker = document.querySelector("#picker");
const goal = document.querySelector("#goal");
let category = -1;
const play = document.querySelector("#play");
const retry = document.querySelector("#retry");
const notice = document.querySelector("output");
let level = 0;
let total = 0;
let found = 0;
let elapsed = 0;
let started;
let hintTimer;
const images = sheets.map(name => {
  const image = new Image();
  image.src = "./" + name + ".webp";
  return image;
});
let pieces = [];
const surface = new Array(canvas.width * canvas.height);

function tick() {
  const seconds = Math.floor((elapsed + performance.now() - started) / 1000);
  clock.textContent = [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, "0")).join(":");
}

function stopClock() {
  tick();
  elapsed += performance.now() - started;
  started = null;
}

function show(title, note, action, resume) {
  if (dialog.open || started == null) return;
  stopClock();
  dialog.querySelector("h2").textContent = title;
  dialog.querySelector("p").textContent = note;
  play.textContent = action;
  play.onclick = () => {
    dialog.close();
    resume();
  };
  retry.hidden = true;
  dialog.showModal();
}

function start() {
  started = performance.now();
  tick();
}

function pause() {
  if (dialog.open || started == null) return;
  show("Tạm dừng", "Đã tìm được " + found + "/" + total + " món ở màn này.", "Tiếp tục", start);
  retry.hidden = false;
  retry.onclick = () => {
    dialog.close();
    begin(level);
  };
}

function inform(message) {
  notice.textContent = message;
  notice.hidden = !message;
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => {
    scene.querySelector(".hint")?.classList.remove("hint");
    notice.hidden = true;
  }, 3000);
}

function highlight(target, message) {
  scene.querySelector(".hint")?.classList.remove("hint");
  target.scrollIntoView({ inline: "center", block: "nearest" });
  target.classList.add("hint");
  inform(message);
}

function updateLayers() {
  // Painting order is also the removal order at every overlapping pixel.
  surface.fill(null);
  for (const piece of pieces) {
    piece.cover.clear();
    for (const pixel of piece.pixels) {
      const below = surface[pixel];
      if (below) below.cover.add(piece);
      surface[pixel] = piece;
    }
  }
  // A chain of blockers can be cleared only if it leads to a wanted item.
  for (const piece of pieces) piece.needed = piece.wanted;
  for (const piece of pieces) {
    if (!piece.needed) continue;
    for (const above of piece.cover) above.needed = true;
  }
  for (const { target, cover } of pieces) {
    if (cover.size) target.setAttribute("aria-disabled", "true");
    else target.removeAttribute("aria-disabled");
    target.tabIndex = cover.size ? -1 : 0;
  }
}

function collect(piece) {
  if (dialog.open || !piece.target.isConnected || started == null) return;
  if (!piece.needed) {
    inform("Hãy tìm " + categories[category].toLowerCase() + " nhé!");
    return;
  }
  if (piece.cover.size) {
    while (piece.cover.size) piece = piece.cover.values().next().value;
    highlight(piece.target, "Lấy món ở trên trước nhé!");
    return;
  }
  notice.hidden = true;
  const { target, slot } = piece;
  const focused = document.activeElement === target;
  target.remove();
  pieces.splice(pieces.indexOf(piece), 1);
  updateLayers();
  if (focused) scene.querySelector("button:not([aria-disabled])")?.focus({ preventScroll: true });
  if (!piece.wanted) {
    inform("Đã dọn món che phía trên!");
    return;
  }
  if (slot) {
    const remaining = Number(slot.dataset.left) - 1;
    slot.dataset.left = remaining;
    slot.setAttribute("aria-label", slot.title + " còn " + remaining);
    if (!remaining) slot.classList.add("done");
  }
  count.textContent = ++found + "/" + total;
  if (found < total) return;
  if (level + 1 < levels.length) {
    show("Xong màn " + (level + 1) + "!", "Tiếp theo · " + levels[level + 1].name,
      "Màn tiếp theo", () => begin(level + 1));
  } else {
    show("Hoàn thành cả " + levels.length + " màn!", "Tổng thời gian · " + clock.textContent, "Chơi lại", () => begin(0));
  }
}

function sprite(element, id) {
  element.style.setProperty("--sheet", "url(" + images[Math.floor(id / 12)].src + ")");
  element.style.setProperty("--sprite", (id % 4) * 100 / 3 + "% " + Math.floor(id % 12 / 4) * 50 + "%");
  element.setAttribute("aria-label", items[id]);
}


// Ignore transparent edges, including holes in the keys and gaps between wings.
function pixelsFor({ id, x, y, size, angle }, ctx) {
  const half = Math.ceil(size / Math.SQRT2);
  const side = 2 * half;
  const left = Math.round(x) - half;
  const top = Math.round(y) - half;
  const sheet = images[Math.floor(id / 12)];
  const cell = sheet.width / 4;
  ctx.clearRect(0, 0, side, side);
  ctx.save();
  ctx.translate(half, half);
  ctx.rotate(angle * Math.PI / 180);
  ctx.drawImage(sheet, id % 4 * cell, Math.floor(id % 12 / 4) * cell, cell, cell,
    -size / 2, -size / 2, size, size);
  ctx.restore();
  const rgba = ctx.getImageData(0, 0, side, side).data;
  const pixels = [];
  for (let i = 0; i < side * side; i++) {
    if (rgba[i * 4 + 3] < 128) continue;
    const px = left + i % side;
    const py = top + Math.floor(i / side);
    if (px >= 0 && px < canvas.width && py >= 0 && py < canvas.height) pixels.push(py * canvas.width + px);
  }
  return pixels;
}

function layout() {
  const group = groups[category];
  pieces = deal(level, group);
  for (const piece of pieces) piece.wanted = !group || group.includes(piece.id);
  total = pieces.filter(piece => piece.wanted).length;
  tray.hidden = Boolean(group);
  goal.hidden = !group;
  goal.querySelector("b").textContent = categories[category] || "";
  found = 0;
  count.textContent = "0/" + total;
  scene.replaceChildren(canvas);
  tray.replaceChildren();
  const slots = new Map();
  const types = group ? [] : new Set(pieces.map(piece => piece.id));
  for (const id of types) {
    const slot = document.createElement("li");
    slot.title = items[id];
    sprite(slot, id);
    slot.dataset.left = pieces.filter(piece => piece.id === id).length;
    slot.setAttribute("aria-label", items[id] + " còn " + slot.dataset.left);
    slots.set(id, slot);
    tray.append(slot);
  }
  const scratch = document.createElement("canvas");
  scratch.width = scratch.height = Math.ceil(Math.max(...pieces.map(piece => piece.size))) * 2;
  const ctx = scratch.getContext("2d", { willReadFrequently: true });
  for (const piece of pieces) {
    const { id, x, y, size, angle } = piece;
    const target = document.createElement("button");
    target.className = "target";
    sprite(target, id);
    target.style.setProperty("--angle", angle + "deg");
    target.style.left = x / canvas.width * 100 + "%";
    target.style.top = y / canvas.height * 100 + "%";
    target.style.width = size / canvas.width * 100 + "%";
    target.style.height = size / canvas.height * 100 + "%";
    piece.target = target;
    piece.slot = slots.get(id);
    piece.cover = new Set();
    piece.pixels = pixelsFor(piece, ctx);
    target.onclick = event => {
      if (!event.detail) collect(piece);
    };
    scene.append(target);
  }
  updateLayers();
  const first = scene.querySelector("button:not([aria-disabled])");
  view.scrollLeft = view.clientWidth < scene.clientWidth ? first.offsetLeft - view.clientWidth / 2 : 0;
  updateArrows();
  start();
}

function begin(index) {
  level = index;
  if (!index) elapsed = 0;
  notice.hidden = true;
  const { name, art } = levels[index];
  const painting = new Image();
  painting.src = "./" + art + ".webp";
  Promise.all([painting.decode(), ...images.map(image => image.decode())]).then(() => {
    document.querySelector("header span").textContent = (level + 1) + "/" + levels.length + " · " + name;
    canvas.setAttribute("aria-label", name);
    document.body.style.backgroundImage = "url(" + painting.src + ")";
    canvas.getContext("2d").drawImage(painting, 0, 0);
    layout();
    if (document.hidden) pause();
  }).catch(() => {
    document.querySelector("#message").textContent = "Không tải được tranh";
    dialog.querySelector("p").textContent = name;
    retry.hidden = true;
    play.textContent = "Thử lại";
    play.onclick = () => {
      dialog.close();
      begin(index);
    };
    dialog.showModal();
  });
}

scene.onclick = event => {
  if (!event.detail) return;
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((event.clientX - rect.left) * canvas.width / rect.width);
  const y = Math.floor((event.clientY - rect.top) * canvas.height / rect.height);
  // Prefer the exact pixel, then the closest painted edge within a fingertip.
  const padding = Math.ceil(8 * canvas.width / rect.width);
  let closest = padding * padding + 1;
  let hit;
  for (let dy = -padding; dy <= padding; dy++) {
    for (let dx = -padding; dx <= padding; dx++) {
      const distance = dx * dx + dy * dy;
      if (distance >= closest || x + dx < 0 || x + dx >= canvas.width) continue;
      const piece = surface[(y + dy) * canvas.width + x + dx];
      if (piece) {
        hit = piece;
        closest = distance;
      }
    }
  }
  if (hit) collect(hit);
};

const view = scene.parentElement;
const [left, right] = document.querySelectorAll("nav button");
function updateArrows() {
  left.disabled = view.scrollLeft <= 1;
  right.disabled = view.scrollLeft + view.clientWidth >= view.scrollWidth - 1;
}
left.onclick = () => view.scrollBy(-view.clientWidth * .75, 0);
right.onclick = () => view.scrollBy(view.clientWidth * .75, 0);
view.onscroll = updateArrows;
window.onresize = updateArrows;

document.querySelector("#hint").onclick = () => {
  const free = pieces.filter(piece => !piece.cover.size);
  const choice = free.find(piece => piece.wanted) || free.find(piece => piece.needed);
  if (choice) highlight(choice.target, choice.wanted ? "" : "Dọn món này để thấy đồ cần tìm.");
};

document.querySelector("#modes").onclick = () => {
  if (started == null) return;
  stopClock();
  picker.querySelectorAll("[data-mode]").forEach(button => {
    button.setAttribute("aria-pressed", String(Number(button.dataset.mode) === category));
  });
  picker.returnValue = "";
  picker.showModal();
};
categories.forEach((name, index) => {
  const button = document.createElement("button");
  button.textContent = name;
  button.dataset.mode = index;
  const icon = document.createElement("i");
  sprite(icon, groups[index][1]);
  icon.setAttribute("aria-hidden", "true");
  button.prepend(icon);
  button.onclick = () => picker.close(String(index));
  document.querySelector("#choices").append(button);
});
const classic = document.querySelector("#classic");
classic.dataset.mode = -1;
classic.onclick = () => picker.close("-1");
document.querySelector("#cancel").onclick = () => picker.close();
picker.onclose = () => {
  const next = picker.returnValue === "" ? category : Number(picker.returnValue);
  if (next === category) {
    start();
    if (document.hidden) pause();
  } else {
    category = next;
    begin(level);
  }
};
document.querySelector("#pause").onclick = pause;
dialog.oncancel = event => event.preventDefault();
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
window.addEventListener("message", event => {
  if (event.source === parent && event.data?.type === "flight-pause") pause();
});

begin(0);
setInterval(() => { if (started != null) tick(); }, 250);
