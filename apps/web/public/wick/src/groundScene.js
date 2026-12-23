// One frame on the ground: drive, hop the vents, scan the soil, dig, and climb back aboard.
import { OIL } from './config.js';
import { atLander, createExpedition, driveRover, scanGround, siteInReach } from './expedition.js';
import { createParticles } from './particles.js';
import { drawGround } from './render/groundView.js';
import { burnOil, passTime } from './voyage.js';

export function createGroundScene(game) {
  const { view, input, audio, say } = game;
  const scene = { time: 0, particles: createParticles(), jetting: false };
  let expedition = null;

  function land(world, voyage) {
    expedition = createExpedition(world, voyage);
    scene.particles.clear();
    view.camera.groundX = expedition.rover.x;
    view.camera.groundY = expedition.rover.y;
    return expedition;
  }

  function kickUp(events, dt) {
    const { rover, world } = expedition;
    const dust = [world.ground.edge, world.ground.low];
    // Ground particles live in screen-down space, so height is negated.
    if (events.jetting && Math.random() < dt * 60) scene.particles.spawn(rover.x + (Math.random() - 0.5) * 40, -rover.y + 8, (Math.random() - 0.5) * 60, 150, 0.6, 6, '#ffcf6b');
    if (rover.grounded && Math.abs(rover.vx) > 60 && Math.random() < dt * 30) scene.particles.spawn(rover.x - rover.facing * 30, -rover.y - 2, -rover.vx * 0.2, -30 - Math.random() * 30, 0.9, 6, dust[0]);
    if (events.digging && Math.random() < dt * 50) scene.particles.spawn(rover.x + (Math.random() - 0.5) * 30, -rover.y, (Math.random() - 0.5) * 190, -130 - Math.random() * 120, 0.7, 6, dust[1]);
    if (events.unearthed) scene.particles.burst(rover.x, -rover.y - 30, 60, 420, 1.5, 8, ['#ffcf6b', '#fff0b5', '#ff8a3c']);
    if (events.landed > 220) scene.particles.burst(rover.x, -rover.y, 14, 150, 0.7, 6, dust);
  }

  /** Returns { found } when something is dug up and { leave: true } when the rover boards the Moth. */
  function update(voyage, taps, dt) {
    const { held } = input;
    scene.time += dt;
    passTime(voyage, dt);
    const events = driveRover(expedition, voyage, {
      drive: (held.right ? 1 : 0) - (held.left ? 1 : 0),
      jet: held.up,
      dig: held.use,
    }, dt);
    scene.jetting = events.jetting;
    audio.thrust(events.jetting ? 0.8 : 0);
    if (events.digging && Math.random() < dt * 9) audio.dig();
    if (events.scorched) {
      audio.bump();
      say(`Trúng lỗ phun, mất ${OIL.vent} dầu`);
    }
    events.heard.forEach((site, i) => audio.echo(i));
    if (events.heard.length) say('Có vật phẩm chôn tại đây');
    if ((taps.keys.has('Space') || taps.click) && scanGround(expedition)) audio.scan();
    kickUp(events, dt);
    scene.particles.update(dt);

    const { camera } = view;
    const { rover } = expedition;
    camera.groundX += (rover.x + rover.facing * 60 + rover.vx * 0.3 - camera.groundX) * (1 - Math.exp(-dt * 3));
    camera.groundY += (rover.y - camera.groundY) * (1 - Math.exp(-dt * 3));

    if (events.unearthed) return { found: events.unearthed };
    if (atLander(expedition) && taps.keys.has('KeyE')) {
      burnOil(voyage, OIL.launch);
      return { leave: true };
    }
    return null;
  }

  function prompt() {
    const site = siteInReach(expedition);
    if (site) return ['E', expedition.dig > 0 ? `Đang đào: ${Math.round(expedition.dig * 100)}%` : 'Giữ để đào'];
    if (atLander(expedition)) return ['E', 'Cất cánh'];
    if (!expedition.sites.some((s) => s.heard && !s.dug) && !expedition.sites.every((s) => s.dug)) return ['Space', 'Quét mặt đất'];
    return null;
  }

  return { scene, land, update, prompt, draw: (voyage) => drawGround(view, voyage, expedition, scene), get expedition() { return expedition; } };
}
