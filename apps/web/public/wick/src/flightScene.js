// One frame of flight: steer, scan, choose a course, land, or give the embers back to the Wick.
import { RELIGHT_RANGE, SCAN } from './config.js';
import { flyShip, landingChoice, sailYield } from './flight.js';
import { chartedWorlds, worldPosition } from './orbits.js';
import { createParticles } from './particles.js';
import { clamp } from './random.js';
import { drawSpace, toScreen, toWorld } from './render/spaceChart.js';
import { createScanner, sendPulse, updateScanner } from './scanner.js';
import { burnOil, canRelight, passTime } from './voyage.js';

const WHOLE_CHART = 0.098;

export function createFlightScene(game) {
  const { view, input, audio, say } = game;
  const scene = { view, time: 0, particles: createParticles(), scanner: createScanner(), flight: {} };
  let near = null;

  function readControls(ship) {
    const { held, mouse } = input;
    const at = toScreen(view.camera, ship.x, ship.y);
    return {
      turn: (held.right ? 1 : 0) - (held.left ? 1 : 0),
      aim: mouse.steering ? Math.atan2(mouse.y - at.y, mouse.x - at.x) : null,
      thrust: held.up || mouse.down,
      brake: held.down,
      sail: held.sail,
    };
  }

  function leaveTrail(ship, dt) {
    if (scene.flight.thrusting && Math.random() < dt * 70) {
      const back = ship.heading + Math.PI + (Math.random() - 0.5) * 0.5;
      scene.particles.spawn(ship.x + Math.cos(back) * 44, ship.y + Math.sin(back) * 44, ship.vx * 0.3 + Math.cos(back) * 130, ship.vy * 0.3 + Math.sin(back) * 130,
        1.6, 7, ['#ffcf6b', '#ff8a3c', '#fff0b5'][Math.floor(Math.random() * 3)]);
    }
    // Wing dust marks the path already flown.
    if (Math.random() < dt * 16) scene.particles.spawn(ship.x + (Math.random() - 0.5) * 40, ship.y + (Math.random() - 0.5) * 40, 0, 0, 5, 4, '#f4d096');
  }

  function plotCourse(voyage, click) {
    const at = toWorld(view.camera, click.x, click.y);
    const reach = 60 / view.camera.zoom;
    const picked = chartedWorlds(voyage)
      .map((world) => ({ world, far: Math.hypot(worldPosition(world, voyage.day).x - at.x, worldPosition(world, voyage.day).y - at.y) - world.radius }))
      .sort((a, b) => a.far - b.far)[0];
    if (picked.far < reach) {
      voyage.course = picked.world.id;
      audio.step();
    }
  }

  function followShip(ship, dt) {
    const { camera } = view;
    const chart = camera.chart;
    const blend = 1 - Math.exp(-dt * 4);
    const wide = WHOLE_CHART * (Math.min(view.width, view.height) / 800);
    camera.zoom += ((chart ? wide : camera.wantZoom) - camera.zoom) * blend;
    camera.x += ((chart ? 0 : ship.x + ship.vx * 0.45) - camera.x) * blend;
    camera.y += ((chart ? 0 : ship.y + ship.vy * 0.45) - camera.y) * blend;
  }

  /** Behind the title and the endings: the Wick sits to the right of the words, with no labels. */
  function restOnWick(blend) {
    const { camera } = view;
    const zoom = 0.72;
    camera.chart = false;
    camera.zoom += (zoom - camera.zoom) * blend;
    camera.x += ((-0.24 * view.width) / zoom - camera.x) * blend;
    camera.y += (0 - camera.y) * blend;
  }

  function update(voyage, taps, dt) {
    const { ship } = voyage;
    scene.time += dt;
    passTime(voyage, dt);
    scene.flight = flyShip(voyage, readControls(ship), dt);
    audio.thrust(scene.flight.thrusting || scene.flight.braking ? 1 : 0);
    if (scene.flight.bumped > 60) {
      audio.bump();
      scene.particles.burst(ship.x, ship.y, 16, 160, 1, 6, ['#ffcf6b', '#cfc3d6']);
    }
    leaveTrail(ship, dt);
    scene.particles.update(dt);

    if (taps.wheel) view.camera.wantZoom = clamp(view.camera.wantZoom * Math.exp(-taps.wheel * 0.0015), 0.2, 1);
    if (taps.keys.has('KeyM')) view.camera.chart = !view.camera.chart;
    if (taps.plot) plotCourse(voyage, taps.plot);
    if (taps.keys.has('Space') && sendPulse(scene.scanner, voyage)) {
      burnOil(voyage, SCAN.cost);
      audio.scan();
    }
    updateScanner(scene.scanner, voyage, dt).forEach((echo, i) => {
      audio.echo(i);
      const spot = worldPosition(echo.world, voyage.day);
      scene.particles.burst(spot.x, spot.y, 14, 190 + echo.world.radius, 1.1, 6, ['#8fe0d0', '#d6fff0']);
      if (echo.isNew) say(`Phát hiện mới trên bản đồ: ${echo.world.name}`);
      else if (echo.count) say(`${echo.world.name}: còn ${echo.count} vật phẩm`);
    });

    near = landingChoice(voyage);
    followShip(ship, dt);
    if (canRelight(voyage) && Math.hypot(ship.x, ship.y) < RELIGHT_RANGE && taps.keys.has('KeyE')) return { relight: true };
    if (near && taps.keys.has('KeyE')) return near;
    return null;
  }

  function prompt(voyage) {
    const { ship } = voyage;
    if (canRelight(voyage) && Math.hypot(ship.x, ship.y) < RELIGHT_RANGE) return ['E', 'Trao tàn lửa cho Sao Bấc'];
    if (near?.barred) return ['', near.world.needs === 'veil' ? `${near.world.name} quá nóng nếu thiếu màn chắn` : `${near.world.name} quá tối nếu thiếu đèn lạnh`];
    if (near && !near.slow) return ['S', `Giảm tốc để đáp xuống ${near.world.name}`];
    if (near?.world.harbour) return ['E', 'Nạp đầy dầu (mất 3 ngày)'];
    if (near) return ['E', near.world.wreck ? 'Lên tàu Ninth Keeper' : `Đáp xuống ${near.world.name}`];
    if (scene.flight.sailing) return ['', `Buồm mở: ${sailYield(ship).toFixed(1)} dầu/giây`];
    if (scene.flight.hot) return ['', 'Quá gần Sao Bấc: dầu đang bay hơi'];
    if (voyage.oil < 12) return ['F', 'Giữ để mở buồm thu dầu'];
    if (canRelight(voyage)) return ['', 'Đủ tàn lửa. Bay về Sao Bấc'];
    return null;
  }

  return { scene, update, prompt, restOnWick, draw: (voyage) => drawSpace(view, voyage, scene) };
}
