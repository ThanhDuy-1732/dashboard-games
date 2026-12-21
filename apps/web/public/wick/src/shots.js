// Stages real game states for screenshots: ?shot=flight, ground, discovery or relight.
// Every scene is drawn by the same code, from a voyage the game's own rules produced.
import { discoveryById } from './discoveries.js';
import { worldPosition } from './orbits.js';
import { sendPulse, updateScanner } from './scanner.js';
import { scanGround } from './expedition.js';
import { showDiscovery } from './ui/cards.js';
import { createVoyage, recordDiscovery } from './voyage.js';
import { worldById } from './worlds.js';

function sail(game, day, finds) {
  const voyage = createVoyage();
  finds.forEach((id, i) => {
    voyage.day = (day * (i + 1)) / (finds.length + 0.5);
    recordDiscovery(voyage, id);
  });
  voyage.day = day;
  game.voyage = voyage;
  game.refresh();
  return voyage;
}

/** Flies the real update for a while with the given controls, so trails and dust are genuine. */
function simulate(update, seconds) {
  for (let t = 0; t < seconds; t += 1 / 60) update(1 / 60);
}

const NO_TAPS = { keys: new Set(), wheel: 0, plot: null, click: false };

const SHOTS = {
  flight(game) {
    const voyage = sail(game, 30.7, ['marrow-ember', 'vell-chimes', 'vell-ember', 'vell-veil']);
    game.mode = 'flight';
    voyage.oil = 74;
    voyage.course = 'cinderpan';
    Object.assign(voyage.ship, { x: 900, y: -195, vx: -40, vy: -10, heading: -2.88 });
    game.view.camera.wantZoom = 0.38;
    game.input.held.up = true;
    simulate((dt) => game.flight.update(voyage, NO_TAPS, dt), 1.1);
    sendPulse(game.flight.scene.scanner, voyage);
    simulate((dt) => updateScanner(game.flight.scene.scanner, voyage, dt), 0.75);
  },
  ground(game) {
    const voyage = sail(game, 14, ['harrow-seep', 'harrow-lung', 'marrow-seep', 'marrow-sextant']);
    game.mode = 'ground';
    const trip = game.ground.land(worldById.marrow, voyage);
    trip.rover.x = 1250;
    trip.rover.y = trip.terrain.height(1250);
    game.input.held.right = true;
    scanGround(trip);
    simulate((dt) => game.ground.update(voyage, NO_TAPS, dt), 0.8);
  },
  discovery(game) {
    const voyage = sail(game, 45, ['marrow-ember', 'vell-ember', 'tolly-tank', 'harrow-lung', 'harrow-ember']);
    game.mode = 'card';
    const trip = game.ground.land(worldById.harrow, voyage);
    trip.rover.x = 1230;
    trip.rover.y = trip.terrain.height(1230);
    simulate((dt) => game.ground.update(voyage, NO_TAPS, dt), 0.6);
    showDiscovery(game.page.card, discoveryById['harrow-ember'], () => {});
  },
  chart(game) {
    const voyage = sail(game, 60, ['marrow-sextant', 'marrow-ember', 'vell-ember', 'harrow-ember', 'tolly-chart', 'keeper-ear']);
    game.mode = 'flight';
    voyage.course = 'hush';
    Object.assign(voyage.ship, { x: 1750, y: -1750, heading: 2 });
    game.view.camera.chart = true;
    sendPulse(game.flight.scene.scanner, voyage);
    simulate((dt) => game.flight.update(voyage, NO_TAPS, dt), 1.6);
  },
  relight(game) {
    const voyage = sail(game, 61, ['marrow-ember', 'vell-ember', 'harrow-ember', 'sunder-lamp', 'tolly-ember', 'hush-ember']);
    game.mode = 'flight';
    const spot = worldPosition(worldById.cinderpan, voyage.day);
    Object.assign(voyage.ship, { x: spot.x * 0.6, y: spot.y * 0.6, vx: 0, vy: 0, heading: 2 });
    simulate((dt) => game.flight.update(voyage, NO_TAPS, dt), 0.5);
    game.arrive({ relight: true });
    simulate((dt) => game.flight.scene.particles.update(dt), 1.1);
    Object.assign(voyage.ship, { x: 250, y: 240, heading: -2.3 });
    game.flight.restOnWick(1);
  },
};

export function stageShot(name, game) {
  SHOTS[name](game);
  const { camera } = game.view;
  if (game.mode === 'flight' && !camera.chart) Object.assign(camera, { x: game.voyage.ship.x, y: game.voyage.ship.y, zoom: camera.wantZoom });
  game.resize();
  let painted = 0;
  const paint = () => {
    game.drawFrame();
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
}
