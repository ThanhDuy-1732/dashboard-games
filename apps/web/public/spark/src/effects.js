// The short-lived things a hit leaves behind: sparks, shock rings, dust, damage numbers, the combo
// counter, round banners and the screen flash. They live in plain arrays the renderer paints and
// advance every frame, during hit-stop too, so a frozen hit still crackles.

export function createEffects() {
  return { particles: [], rings: [], popups: [], banner: null, flash: 0, combo: [null, null], seed: 12345 };
}

function rand(effects) {
  effects.seed = (effects.seed * 1103515245 + 12345) & 0x7fffffff;
  return effects.seed / 0x7fffffff;
}

function burst(effects, point, color, count, speed, life, kind) {
  for (let i = 0; i < count; i += 1) {
    const angle = rand(effects) * Math.PI * 2;
    const v = speed * (0.35 + rand(effects));
    effects.particles.push({ kind, x: point.x, y: point.y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 1, life, age: 0, color, size: 2 + rand(effects) * 3 });
  }
}

function hitSpark(effects, event) {
  const colors = event.attacker.def.colors;
  const heavy = event.move.weight !== 'light';
  const big = event.move.weight === 'super';
  burst(effects, event.point, colors.spark, big ? 34 : heavy ? 22 : 12, big ? 15 : heavy ? 11 : 8, big ? 30 : 20, 'streak');
  burst(effects, event.point, '#ffffff', heavy ? 8 : 4, 5, 14, 'dot');
  effects.rings.push({ x: event.point.x, y: event.point.y, radius: 8, grow: big ? 9 : heavy ? 6 : 4, life: big ? 24 : 16, age: 0, color: colors.spark, star: true, facing: event.attacker.facing });
  effects.popups.push({ x: event.point.x, y: event.point.y - 30, text: String(event.damage), color: colors.glow, life: 46, age: 0, big: heavy });
}

export function stepEffects(effects, events) {
  for (const event of events) {
    if (event.type === 'hit') {
      hitSpark(effects, event);
      if (event.combo >= 2) effects.combo[event.attacker.side] = { count: event.combo, age: 0, damage: (effects.combo[event.attacker.side]?.damage ?? 0) + event.damage };
      else effects.combo[event.attacker.side] = { count: 1, age: 0, damage: event.damage, hidden: true };
      if (event.move.weight === 'super') effects.flash = 10;
    } else if (event.type === 'block') {
      burst(effects, event.point, '#9fd8ff', 8, 6, 14, 'streak');
      effects.rings.push({ x: event.point.x, y: event.point.y, radius: 26, grow: 1.2, life: 14, age: 0, color: '#9fd8ff', shield: true, facing: -event.attacker.facing });
    } else if (event.type === 'armor') {
      burst(effects, event.point, '#ffffff', 10, 7, 14, 'streak');
      effects.popups.push({ x: event.point.x, y: event.point.y - 30, text: 'ARMOR', color: '#ffffff', life: 40, age: 0, big: false });
    } else if (event.type === 'clash') {
      burst(effects, event.point, '#ffffff', 18, 9, 22, 'streak');
      effects.rings.push({ x: event.point.x, y: event.point.y, radius: 10, grow: 5, life: 18, age: 0, color: '#ffffff' });
    } else if (event.type === 'land' || event.type === 'knockdown') {
      const f = event.fighter;
      burst(effects, { x: f.x, y: f.y - 4 }, 'rgba(210,190,160,0.8)', event.type === 'knockdown' ? 14 : 5, 3, 22, 'dust');
    } else if (event.type === 'surge') {
      effects.flash = 6;
      effects.rings.push({ x: event.fighter.x, y: event.fighter.y - 100, radius: 30, grow: 8, life: 22, age: 0, color: event.fighter.def.colors.glow });
      effects.banner = { text: event.fighter.def.moves.surge.name.toUpperCase(), sub: event.fighter.def.name, age: 0, life: 60, small: true, color: event.fighter.def.colors.main };
    } else if (event.type === 'announce') {
      effects.banner = { text: event.text, age: 0, life: event.text === 'FIGHT' ? 50 : 70 };
    } else if (event.type === 'roundEnd') {
      const text = event.finish === 'time' ? 'TIME' : event.finish === 'double' ? 'DOUBLE K.O.' : 'K.O.';
      effects.banner = { text, age: 0, life: 140, big: true };
      effects.flash = 8;
    }
  }

  for (const p of effects.particles) {
    p.age += 1;
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.9;
    p.vy = p.vy * 0.9 + (p.kind === 'dust' ? -0.05 : 0.25);
  }
  effects.particles = effects.particles.filter((p) => p.age < p.life);
  for (const r of effects.rings) {
    r.age += 1;
    r.radius += r.grow;
  }
  effects.rings = effects.rings.filter((r) => r.age < r.life);
  for (const pop of effects.popups) {
    pop.age += 1;
    pop.y -= 0.8;
  }
  effects.popups = effects.popups.filter((p) => p.age < p.life);
  for (let side = 0; side < 2; side += 1) {
    const combo = effects.combo[side];
    if (combo && (combo.age += 1) > 90) effects.combo[side] = null;
  }
  if (effects.banner && (effects.banner.age += 1) > effects.banner.life) effects.banner = null;
  if (effects.flash > 0) effects.flash -= 1;
}
