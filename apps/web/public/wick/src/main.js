// Boot, the one loop, and the moves between title, flight, ground and endings.
// ?shot=<name> stages a scene for a screenshot instead (see shots.js).
import { createAudio } from './audio.js';
import { DISCOVERIES } from './discoveries.js';
import { createFlightScene } from './flightScene.js';
import { createGroundScene } from './groundScene.js';
import { createInput } from './input.js';
import { worldPosition, worldVelocity } from './orbits.js';
import { worldById } from './worlds.js';
import { compact, background } from '../../arcade/controls.js';
import { createMobile } from './mobile.js';
import { createCamera } from './render/spaceChart.js';
import { createSkyglass } from './render/skyglass.js';
import { stageShot } from './shots.js';
import { showDiscovery } from './ui/cards.js';
import { drawGauges } from './ui/gauges.js';
import { writeLogbook } from './ui/logbook.js';
import { showEnding, showPause, showTitle } from './ui/menus.js';
import { addOil, burnEmber, createVoyage, daysLeft, forgetVoyage, hasFound, loadVoyage, recordDiscovery, saveVoyage } from './voyage.js';

const byId = (id) => document.getElementById(id);
const page = { scene: byId('scene'), gauges: byId('gauges'), logbook: byId('logbook'), place: byId('place'), prompt: byId('prompt'), notice: byId('notice'), card: byId('card'), menu: byId('menu') };
const BOOK_WIDTH = 324;

const view = { ctx: page.scene.getContext('2d'), sky: createSkyglass(byId('sky')), camera: createCamera(), width: 0, height: 0 };
const game = { view, input: createInput(page.scene), audio: createAudio(), say, page, voyage: createVoyage(), mode: 'title', resize, refresh, drawFrame, arrive, step };
game.flight = createFlightScene(game);
game.ground = createGroundScene(game);

let noticeEnds = 0;
let clock = 0;

function say(text, seconds = 3) {
  page.notice.textContent = text;
  noticeEnds = clock + seconds;
}

function resize() {
  view.width = page.scene.clientWidth || window.innerWidth;
  view.height = page.scene.clientHeight || window.innerHeight;
  const sharp = Math.min(window.devicePixelRatio || 1, 2);
  page.scene.width = view.width * sharp;
  page.scene.height = view.height * sharp;
  view.ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
  const open = !compact.matches && !document.body.classList.contains('book-closed') && !document.body.classList.contains('menu-open');
  view.camera.centreX = (view.width - (open ? BOOK_WIDTH : 0)) / 2;
  view.camera.centreY = view.height / 2;
  view.sky.resize(view.width, view.height);
}

/** Everything written in words: the log, where we are and what can be done here. */
function refresh() {
  writeLogbook(page.logbook, game.voyage);
}

function drawWords() {
  const onGround = game.mode === 'ground' || game.mode === 'card';
  const world = onGround && game.ground.expedition?.world;
  const title = world ? world.name : 'Sao Bấc';
  const under = world ? world.epithet : `ngày ${Math.floor(game.voyage.day) + 1}/${game.voyage.lastDay}`;
  if (page.place.dataset.text !== title + under) {
    page.place.dataset.text = title + under;
    page.place.replaceChildren(title, Object.assign(document.createElement('small'), { textContent: under }));
  }
  const hint = game.mode === 'flight' ? game.flight.prompt(game.voyage) : game.mode === 'ground' ? game.ground.prompt() : null;
  const text = hint ? hint.join('|') : '';
  if (page.prompt.dataset.text !== text) {
    page.prompt.dataset.text = text;
    page.prompt.replaceChildren();
    if (hint?.[0]) page.prompt.append(Object.assign(document.createElement('kbd'), { textContent: hint[0] }), ' ');
    if (hint) page.prompt.append(hint[1]);
  }
  if (clock > noticeEnds) page.notice.textContent = '';
}

function drawFrame() {
  if (game.mode === 'ground' || game.mode === 'card' && game.ground.expedition) game.ground.draw(game.voyage);
  else game.flight.draw(game.voyage);
  drawGauges(page.gauges, game.voyage, clock);
  drawWords();
}

function setMode(mode) {
  game.mode = mode;
  document.body.dataset.mode = mode;
  mobile.update(mode);
  game.input.reset();
  game.flight.scene.quiet = mode === 'title' || mode === 'ending';
  game.input.takeTaps();
  game.audio.thrust(0);
  if ((mode === "flight" || mode === "ground") && !compact.matches) page.scene.focus({ preventScroll: true });
  resize();
}

const mobile = createMobile(game.audio.wake, resize);
function saveCheckpoint() {
  if (game.mode === 'flight') saveVoyage(game.voyage);
  else if (game.mode === 'ground' && game.ground.expedition) {
    const expedition = game.ground.expedition;
    saveVoyage({ ...game.voyage, groundCheckpoint: { world: expedition.world.id, rover: { ...expedition.rover }, heard: expedition.sites.filter(site => site.heard).map(site => site.find.id) } });
  }
}
function pauseGame() {
  if (game.mode === 'flight' || game.mode === 'ground') {
    const resumeMode = game.mode;
    saveCheckpoint();
    showPause(page.menu, { onResume: () => { game.audio.wake(); setMode(resumeMode); }, onRestart: restart });
    setMode('pause');
  }
  game.audio.suspend();
}
background(pauseGame);
compact.addEventListener('change', () => {
  if (compact.matches) document.body.classList.add('book-closed');
  mobile.update(game.mode);
  resize();
});

function begin(voyage) {
  const checkpoint = voyage.groundCheckpoint;
  delete voyage.groundCheckpoint;
  game.voyage = voyage;
  game.audio.wake();
  if (compact.matches) document.body.classList.add('book-closed');
  game.ground = createGroundScene(game);
  view.camera.x = voyage.ship.x;
  view.camera.y = voyage.ship.y;
  refresh();
  if (checkpoint && worldById[checkpoint.world]?.ground) {
    const expedition = game.ground.land(worldById[checkpoint.world], voyage);
    for (const key of ['x','y','vx','vy','facing']) if (Number.isFinite(checkpoint.rover?.[key])) expedition.rover[key] = checkpoint.rover[key];
    expedition.rover.grounded = checkpoint.rover?.grounded === true;
    if (Array.isArray(checkpoint.heard)) for (const site of expedition.sites) if (checkpoint.heard.includes(site.find.id)) site.heard = true;
    view.camera.groundX = expedition.rover.x;
    view.camera.groundY = expedition.rover.y;
    setMode('ground');
  } else setMode('flight');
  saveCheckpoint();
  say('Chạm hành tinh hoặc nhấp phải để đặt hướng. Quét để tìm tàn lửa.', 6);
}

const restart = () => {
  forgetVoyage();
  begin(createVoyage());
};

function discover(find, after) {
  recordDiscovery(game.voyage, find.id);
  game.audio.discovery();
  refresh();
  setMode('card');
  showDiscovery(page.card, find, (burn) => {
    if (burn) burnEmber(game.voyage);
    setMode(after);
    saveCheckpoint();
  }).focus();
}

function arrive({ world, slow, barred, relight }) {
  const { voyage, audio } = game;
  if (relight) {
    voyage.relit = true;
    audio.relight();
    game.flight.scene.particles.burst(0, 0, 260, 900, 5, 8, ['#fff0b5', '#ffcf6b', '#ff8a3c']);
    finish();
  } else if (barred || !slow) {
    audio.bump();
  } else if (world.harbour) {
    addOil(voyage, voyage.tank);
    voyage.day += 3;
    audio.discovery();
    say('Lanternhouse nạp đầy dầu');
    saveVoyage(voyage);
  } else if (world.wreck) {
    const find = DISCOVERIES.find((d) => d.world === world.id);
    if (hasFound(voyage, find.id)) say('Không còn gì trên tàu');
    else discover(find, 'flight');
  } else {
    game.ground.land(world, voyage);
    setMode('ground');
    saveCheckpoint();
  }
}

/** Puts the Moth back in space beside the world it was standing on. */
function takeOff() {
  const { ship } = game.voyage;
  const { world } = game.ground.expedition;
  const spot = worldPosition(world, game.voyage.day);
  const drift = worldVelocity(world, game.voyage.day);
  const away = Math.atan2(spot.y, spot.x) + Math.PI / 2;
  Object.assign(ship, { x: spot.x + Math.cos(away) * (world.radius + 60), y: spot.y + Math.sin(away) * (world.radius + 60), vx: drift.x + Math.cos(away) * 90, vy: drift.y + Math.sin(away) * 90, heading: away });
  view.camera.x = ship.x;
  view.camera.y = ship.y;
  game.ground = createGroundScene(game);
  saveVoyage(game.voyage);
  setMode('flight');
}

function finish() {
  forgetVoyage();
  game.ground = createGroundScene(game);
  showEnding(page.menu, game.voyage, { onRestart: restart });
  setMode('ending');
}

function step(taps, dt) {
  const { mode, voyage } = game;
  if (taps.keys.has('KeyL') && (mode === 'flight' || mode === 'ground')) {
    document.body.classList.toggle('book-closed');
    game.input.reset();
    game.audio.thrust(0);
    resize();
  }
  if (taps.keys.has('KeyN')) say(game.audio.toggle() ? 'Tắt âm thanh' : 'Bật âm thanh');
  if (taps.keys.has('Escape') && (mode === 'flight' || mode === 'ground')) {
    pauseGame();
    return;
  }
  if (compact.matches && !document.body.classList.contains('book-closed') && (mode === 'flight' || mode === 'ground')) return;
  if (mode === 'flight') {
    const choice = game.flight.update(voyage, taps, dt);
    if (choice) arrive(choice);
  } else if (mode === 'ground') {
    const result = game.ground.update(voyage, taps, dt);
    if (result?.found) discover(result.found, 'ground');
    if (result?.leave) takeOff();
  } else {
    // Menus and cards sit over a sky that keeps moving.
    const { scene } = game.ground.expedition ? game.ground : game.flight;
    scene.time += dt;
    scene.particles.update(dt);
    if (mode === 'ending') game.flight.restOnWick(1 - Math.exp(-dt * 2));
  }
  if ((game.mode === 'flight' || game.mode === 'ground') && daysLeft(voyage) === 0) {
    game.audio.fail();
    finish();
  }
}

function run() {
  let last = performance.now(), nextSave = 0;
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;
    step(game.input.takeTaps(), dt);
    if (clock >= nextSave) { saveCheckpoint(); nextSave = clock + 4; }
    drawFrame();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

function start() {
  if (!view.sky) {
    page.menu.textContent = 'Không thể khởi tạo đồ họa. Hãy tải lại trò chơi.';
    document.body.classList.add('menu-open');
    return;
  }
  window.addEventListener('resize', resize);
  if (compact.matches) document.body.classList.add('book-closed');
  for (const kind of ['keydown', 'mousedown']) window.addEventListener(kind, game.audio.wake);
  resize();
  refresh();
  const query = new URLSearchParams(location.search);
  const shot = query.get('shot');
  // tools/playtest.mjs reads the voyage here; nothing in the game does.
  window.wickfall = game;
  if (shot) {
    stageShot(shot, game);
    return;
  }
  const saved = loadVoyage();
  showTitle(page.menu, { onStart: restart, onContinue: saved ? () => begin(saved) : null });
  setMode('title');
  game.flight.restOnWick(1);
  run();
}

start();
