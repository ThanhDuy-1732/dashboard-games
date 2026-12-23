import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry,
  DirectionalLight, Fog, HemisphereLight, IcosahedronGeometry, InstancedMesh, LineBasicMaterial, LineSegments, Material,
  Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PerspectiveCamera, PlaneGeometry, RingGeometry, Scene,
  SphereGeometry, SRGBColorSpace, WebGLRenderer,
} from "three";
import { passTarget } from "./game.js";
import { GOAL_HALF, GOAL_HEIGHT, HALF_LENGTH, HALF_WIDTH, MAX_LIGHTS, clamp, isKeeper, teamOf } from "./pitch.js";
import type { Match } from "./pitch.js";

const SKY = 0x1d2744;
const HOME_SHIRT = 0xd9483b;
const KEEPERS = [0xf0b429, 0x4fae7a];
const SKIN = [0xe8b78f, 0xc98f66, 0xf0c7a0, 0xa9714c];
const WALLS = [0xb98a4c, 0xa8685a, 0x6f8f8a, 0xb6a27c, 0x8a6f94, 0xa07050];
const CROWD = [0xc8574a, 0xd9a441, 0x5b8fa8, 0x7aa06a, 0xb7a6c9, 0xe6d3b0];
const LANTERN_OFF = new Color(0x5e2a2a);
const LANTERN_ON = new Color(0xffb84d);
const BALL_COLD = new Color(0xffffff);
const BALL_HOT = new Color(0xffc861);

type Item = { x: number; y: number; z: number; w?: number; h?: number; d?: number; turn?: number; color?: number };

function paint(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Missing 2D canvas");
  draw(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function radial(inner: string, outer: string) {
  return paint(64, 64, (context) => {
    const gradient = context.createRadialGradient(32, 32, 2, 32, 32, 32);
    gradient.addColorStop(0, inner);
    gradient.addColorStop(1, outer);
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
  });
}

/** Gom mọi khối cùng hình vào một lượt vẽ. */
function batch(geometry: BufferGeometry, material: Material, items: Item[]) {
  const mesh = new InstancedMesh(geometry, material, items.length);
  const at = new Object3D();
  const tint = new Color();
  items.forEach(({ x, y, z, w = 1, h = 1, d = 1, turn = 0, color }, index) => {
    at.position.set(x, y, z);
    at.scale.set(w, h, d);
    at.rotation.y = turn;
    at.updateMatrix();
    mesh.setMatrixAt(index, at.matrix);
    if (color !== undefined) mesh.setColorAt(index, tint.setHex(color));
  });
  mesh.frustumCulled = false;
  return mesh;
}

/** Mặt sân gạch và vạch vôi, vẽ một lần. */
const pitchTexture = () => paint(1280, 768, (context) => {
  const scale = 32;
  context.fillStyle = "#5d4a50";
  context.fillRect(0, 0, 1280, 768);
  for (let row = 0; row < 48; row++) {
    for (let column = -1; column < 40; column++) {
      const shade = (row * 7 + column * 13 + (row * column) % 5) % 6;
      context.fillStyle = ["#a35f4c", "#9a5846", "#a86652", "#93523f", "#a05b49", "#9d6350"][Math.abs(shade)]!;
      context.fillRect(column * 32 + (row % 2) * 16 + 1, row * 16 + 1, 30, 14);
    }
  }
  context.strokeStyle = "#f6e6c8";
  context.lineWidth = 4;
  context.strokeRect(6, 6, 1268, 756);
  context.beginPath();
  context.moveTo(640, 6);
  context.lineTo(640, 762);
  context.moveTo(640 + 3 * scale, 384);
  context.arc(640, 384, 3 * scale, 0, Math.PI * 2);
  context.stroke();
  for (const x of [6, 1274]) {
    context.beginPath();
    context.arc(x, 384, 5.5 * scale, x < 640 ? -Math.PI / 2 : Math.PI / 2, x < 640 ? Math.PI / 2 : Math.PI * 1.5);
    context.stroke();
  }
});

function netLines() {
  const points: number[] = [];
  const line = (...ends: number[]) => points.push(...ends);
  for (const side of [-1, 1]) {
    const front = HALF_LENGTH * side, back = (HALF_LENGTH + 1.4) * side;
    for (let z = -GOAL_HALF; z <= GOAL_HALF + 0.01; z += 0.5) {
      line(back, 0, z, back, GOAL_HEIGHT * 0.8, z, front, GOAL_HEIGHT, z, back, GOAL_HEIGHT * 0.8, z);
    }
    for (let y = 0; y <= GOAL_HEIGHT * 0.8 + 0.01; y += 0.44) {
      line(back, y, -GOAL_HALF, back, y, GOAL_HALF);
      for (const z of [-GOAL_HALF, GOAL_HALF]) line(front, y * 1.25, z, back, y, z);
    }
  }
  return new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(points), 3));
}

export interface FootballScene {
  render(match: Match, seconds: number, reducedMotion: boolean): void;
  dispose(): void;
}

export function createFootballScene(canvas: HTMLCanvasElement): FootballScene {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const scene = new Scene();
  const camera = new PerspectiveCamera(50, 1, 0.5, 140);
  scene.background = new Color(SKY);
  scene.fog = new Fog(SKY, 45, 105);
  const moon = new DirectionalLight(0xffe2b8, 1.9);
  moon.position.set(-8, 16, 5);
  scene.add(new HemisphereLight(0xc6d0f6, 0x7d5a50, 2.3), moon);

  const ground = pitchTexture();
  const glow = radial("#ffb75c", "#000000");
  const blob = radial("#000a", "#0000");
  const lambert = (color = 0xffffff) => new MeshLambertMaterial({ color });
  const cube = () => new BoxGeometry(1, 1, 1);

  const street = new Mesh(new PlaneGeometry(130, 110).rotateX(-Math.PI / 2), lambert(0x3b3548));
  street.position.y = -0.03;
  const floor = new Mesh(new PlaneGeometry(HALF_LENGTH * 2, HALF_WIDTH * 2).rotateX(-Math.PI / 2), new MeshLambertMaterial({ map: ground }));
  scene.add(street, floor);

  // Tường bao chừa khoảng khung thành.
  const long = HALF_LENGTH * 2 + 0.8;
  const end = HALF_WIDTH - GOAL_HALF;
  const barriers: Item[] = [-1, 1].flatMap((side) => [
    { x: 0, y: 0.45, z: side * (HALF_WIDTH + 0.2), w: long, h: 0.9, d: 0.4, color: 0x8a5560 },
    { x: 0, y: 0.95, z: side * (HALF_WIDTH + 0.2), w: long, h: 0.12, d: 0.5, color: 0xe6c893 },
    ...[-1, 1].flatMap((half) => [
      { x: side * (HALF_LENGTH + 0.2), y: 0.45, z: half * (GOAL_HALF + end / 2), w: 0.4, h: 0.9, d: end, color: 0x8a5560 },
      { x: side * (HALF_LENGTH + 0.2), y: 0.95, z: half * (GOAL_HALF + end / 2), w: 0.5, h: 0.12, d: end, color: 0xe6c893 },
      { x: side * HALF_LENGTH, y: GOAL_HEIGHT / 2, z: half * GOAL_HALF, w: 0.14, h: GOAL_HEIGHT, d: 0.14, color: 0xffffff },
    ]),
    { x: side * HALF_LENGTH, y: GOAL_HEIGHT, z: 0, w: 0.14, h: 0.14, d: GOAL_HALF * 2 + 0.14, color: 0xffffff },
  ]);
  scene.add(batch(cube(), lambert(), barriers));
  scene.add(new LineSegments(netLines(), new LineBasicMaterial({ color: 0xe9e4f0, transparent: true, opacity: 0.45 })));

  // Nhà phố hai bên và sau khung thành đối phương; sau lưng máy quay để trống.
  const houses: Item[] = [];
  const roofs: Item[] = [];
  const windows: Item[] = [];
  const addHouse = (x: number, z: number, turn: number, index: number) => {
    const height = 5 + (index * 37 % 5);
    houses.push({ x, y: height / 2, z, w: 5.6, h: height, d: 5, turn, color: WALLS[index % WALLS.length] });
    roofs.push({ x, y: height + 0.3, z, w: 6.2, h: 0.6, d: 5.6, turn, color: 0x6e3530 });
    const front = { x: Math.sin(turn), z: Math.cos(turn) };
    for (let y = 2; y < height - 0.8; y += 2.2) {
      for (const along of [-1.5, 1.5]) {
        windows.push({
          x: x + front.x * 2.53 + front.z * along, y, z: z + front.z * 2.53 - front.x * along, w: 1.1, h: 1.3, d: 0.06, turn,
          color: (index + Math.round(y) + (along > 0 ? 1 : 0)) % 3 ? 0xffca75 : 0x47405c,
        });
      }
    }
  };
  for (let index = 0; index < 9; index++) {
    addHouse(-22 + index * 6.2, -21, 0, index);
    addHouse(-22 + index * 6.2, 21, Math.PI, index + 4);
  }
  for (let index = 0; index < 5; index++) addHouse(32, -12.4 + index * 6.2, -Math.PI / 2, index + 2);
  scene.add(batch(cube(), lambert(), houses), batch(cube(), lambert(), roofs), batch(cube(), new MeshBasicMaterial(), windows));

  const crowd: Item[] = [];
  for (let index = 0; index < 64; index++) {
    const side = index % 2 ? 1 : -1;
    crowd.push({ x: -19 + Math.floor(index / 2) * 1.24 + (index * 7 % 5) * 0.1, z: side * (14 + (index * 11 % 4) * 0.45), y: 0.75, h: 1 + (index * 5 % 4) * 0.08, color: CROWD[index * 5 % CROWD.length] });
  }
  scene.add(
    batch(new BoxGeometry(0.55, 1.2, 0.4), lambert(), crowd),
    batch(new SphereGeometry(0.22, 8, 6), lambert(), crowd.map((fan, index) => ({ x: fan.x, y: 1.62 + (fan.h! - 1) * 0.6, z: fan.z, color: SKIN[index % SKIN.length] }))),
  );

  // Năm đèn ở mỗi bên và sau khung thành báo số đèn của đội đang có bóng; hàng sau khung thành luôn thấy được khi cầm dọc.
  const spots = [-1, 1].flatMap((side) => Array.from({ length: MAX_LIGHTS }, (_, order) => ({ x: -14 + order * 7, y: 3.5, z: side * (HALF_WIDTH + 0.7), order })));
  for (let order = 0; order < MAX_LIGHTS; order++) spots.push({ x: HALF_LENGTH + 2, y: 4.4, z: -6 + order * 3, order });
  scene.add(batch(new CylinderGeometry(0.07, 0.09, 3.6, 6), lambert(0x4a3a40), spots.map(({ x, y, z }) => ({ x, y: y / 2, z, h: y / 3.6 }))));
  const lanterns = batch(new SphereGeometry(0.62, 14, 10), new MeshBasicMaterial(), spots.map(({ x, y, z }) => ({ x, y, z, h: 0.82, color: 0 })));
  const caps = batch(new CylinderGeometry(0.26, 0.26, 0.16, 10), lambert(0x8c2f28), spots.flatMap(({ x, y, z }) => [{ x, y: y + 0.55, z }, { x, y: y - 0.55, z }]));
  const pools = batch(
    new PlaneGeometry(9, 9).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ map: glow, transparent: true, blending: AdditiveBlending, depthWrite: false, opacity: 0.75 }),
    spots.map(({ x, z }, index) => ({ x: Math.min(x, HALF_LENGTH - 1), y: 0.03 + index * 0.001, z: Math.abs(z) > HALF_WIDTH ? z * 0.88 : z, color: 0 })),
  );
  scene.add(lanterns, caps, pools);

  // Một bộ khung mẫu, dùng lại để tính vị trí từng phần cơ thể của mười cầu thủ.
  const rig = new Object3D();
  const joint = (x: number, y: number, z: number) => { const node = new Object3D(); node.position.set(x, y, z); rig.add(node); return node; };
  const torso = joint(0, 1.05, 0), hips = joint(0, 0.7, 0), head = joint(0, 1.56, 0), hair = joint(0, 1.68, -0.03);
  const legs = [joint(-0.13, 0.66, 0), joint(0.13, 0.66, 0)];
  const arms = [joint(-0.33, 1.28, 0), joint(0.33, 1.28, 0)];
  const parts = (geometry: BufferGeometry, count: number) => {
    const mesh = new InstancedMesh(geometry, lambert(), count);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  const shirts = parts(new BoxGeometry(0.52, 0.62, 0.32), 10);
  const shorts = parts(new BoxGeometry(0.5, 0.26, 0.34), 10);
  const heads = parts(new SphereGeometry(0.2, 12, 9), 10);
  const hairs = parts(new SphereGeometry(0.205, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), 10);
  const legMesh = parts(new BoxGeometry(0.17, 0.62, 0.2).translate(0, -0.33, 0), 20);
  const armMesh = parts(new BoxGeometry(0.13, 0.52, 0.15).translate(0, -0.24, 0), 20);
  const flat = (geometry: BufferGeometry, material: MeshBasicMaterial) => {
    const mesh = new Mesh(geometry.rotateX(-Math.PI / 2), material);
    scene.add(mesh);
    return mesh;
  };
  const shadowPaint = new MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false });
  const shadows = new InstancedMesh(new PlaneGeometry(1.4, 1.4).rotateX(-Math.PI / 2), shadowPaint, 11);
  shadows.frustumCulled = false;
  scene.add(shadows);

  const ringPaint = (color: number, opacity: number) => new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const activeRing = flat(new RingGeometry(0.55, 0.75, 32), ringPaint(0xffe066, 0.95));
  const mateRing = flat(new RingGeometry(0.58, 0.66, 32), ringPaint(0xffffff, 0.8));
  const pointer = new Mesh(new ConeGeometry(0.2, 0.36, 4).rotateX(Math.PI), new MeshBasicMaterial({ color: 0xffe066 }));
  scene.add(pointer);

  const ballPaint = new MeshLambertMaterial({ color: 0xffffff, flatShading: true, emissive: 0x555555 });
  const ball = new Mesh(new IcosahedronGeometry(0.24, 1), ballPaint);
  const aura = flat(new PlaneGeometry(3.4, 3.4), new MeshBasicMaterial({ map: glow, transparent: true, blending: AdditiveBlending, depthWrite: false }));
  scene.add(ball);

  let dressed = "";
  function dress(match: Match) {
    if (dressed === match.rival.id) return;
    dressed = match.rival.id;
    const tint = new Color();
    match.players.forEach((_, index) => {
      const team = teamOf(index);
      const shirt = isKeeper(index) ? KEEPERS[team]! : team === 0 ? HOME_SHIRT : match.rival.color;
      const skin = SKIN[(index * 3) % SKIN.length]!;
      shirts.setColorAt(index, tint.setHex(shirt));
      shorts.setColorAt(index, tint.setHex(team === 0 ? 0xfff1d6 : 0x23273a));
      heads.setColorAt(index, tint.setHex(skin));
      hairs.setColorAt(index, tint.setHex(index % 3 ? 0x2a1d1c : 0x5a3524));
      for (const limb of [index * 2, index * 2 + 1]) {
        legMesh.setColorAt(limb, tint.setHex(team === 0 ? 0xc9705c : 0x5a5f7a));
        armMesh.setColorAt(limb, tint.setHex(skin));
      }
    });
    for (const mesh of [shirts, shorts, heads, hairs, legMesh, armMesh]) if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  let shown = -1;
  function light(count: number) {
    if (count === shown) return;
    shown = count;
    const dark = new Color(0);
    const bright = new Color(0xffffff);
    spots.forEach(({ order }, index) => {
      lanterns.setColorAt(index, order < count ? LANTERN_ON : LANTERN_OFF);
      pools.setColorAt(index, order < count ? bright : dark);
    });
    lanterns.instanceColor!.needsUpdate = true;
    pools.instanceColor!.needsUpdate = true;
  }

  const strides = new Float32Array(10);
  const shade = new Object3D();
  function pose(match: Match, passed: number, reducedMotion: boolean) {
    match.players.forEach((player, index) => {
      strides[index]! += player.speed * passed * 2.4;
      const swing = Math.sin(strides[index]!) * Math.min(1, player.speed / 5) * 0.85;
      rig.position.set(player.x, reducedMotion ? 0 : Math.abs(Math.cos(strides[index]!)) * Math.min(1, player.speed / 5) * 0.07, player.z);
      rig.rotation.set(0, player.heading, 0);
      torso.rotation.x = Math.min(0.22, player.speed * 0.03) + (player.stun > 0 ? 0.5 : 0);
      legs[0]!.rotation.x = swing;
      legs[1]!.rotation.x = -swing;
      const wide = isKeeper(index) ? 0.7 : 0.12;
      arms[0]!.rotation.set(-swing, 0, -wide);
      arms[1]!.rotation.set(swing, 0, wide);
      rig.updateMatrixWorld(true);
      shirts.setMatrixAt(index, torso.matrixWorld);
      shorts.setMatrixAt(index, hips.matrixWorld);
      heads.setMatrixAt(index, head.matrixWorld);
      hairs.setMatrixAt(index, hair.matrixWorld);
      for (const limb of [0, 1]) {
        legMesh.setMatrixAt(index * 2 + limb, legs[limb]!.matrixWorld);
        armMesh.setMatrixAt(index * 2 + limb, arms[limb]!.matrixWorld);
      }
      shade.position.set(player.x, 0.05, player.z);
      shade.scale.setScalar(1);
      shade.updateMatrix();
      shadows.setMatrixAt(index, shade.matrix);
    });
    shade.position.set(match.ball.x, 0.055, match.ball.z);
    shade.scale.setScalar(0.5);
    shade.updateMatrix();
    shadows.setMatrixAt(10, shade.matrix);
    for (const mesh of [shirts, shorts, heads, hairs, legMesh, armMesh, shadows]) mesh.instanceMatrix.needsUpdate = true;
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (width < 1 || height < 1) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = camera.aspect < 1 ? 58 : 46;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  const observer = new ResizeObserver(resize);

  const eye = { x: 0, z: 0, ready: false };
  let last = 0;
  const api: FootballScene = {
    render(match, seconds, reducedMotion) {
      const passed = clamp(seconds - last, 0, 0.1);
      last = seconds;
      dress(match);
      pose(match, passed, reducedMotion);

      const { active, players } = match;
      const ours = match.ball.owner === active;
      const lit = match.lights[teamOf(match.ball.owner ?? match.ball.lastTouch)];
      light(lit);

      const me = players[active]!;
      activeRing.position.set(me.x, 0.07, me.z);
      pointer.position.set(me.x, 2.25 + (reducedMotion ? 0 : Math.sin(seconds * 5) * 0.08), me.z);
      mateRing.visible = ours;
      if (ours) {
        const mate = players[passTarget(match, active, 0, 0)]!;
        mateRing.position.set(mate.x, 0.07, mate.z);
      }

      const { owner, y, vx, vz } = match.ball;
      const holder = owner === null ? undefined : players[owner]!;
      // Vẽ bóng lệch sang chân phải để người giữ bóng không che mất.
      const x = match.ball.x + (holder ? -Math.cos(holder.heading) * 0.32 : 0);
      const z = match.ball.z + (holder ? Math.sin(holder.heading) * 0.32 : 0);
      ball.position.set(x, y + 0.24, z);
      const [rollX, rollZ] = holder ? [Math.sin(holder.heading) * holder.speed, Math.cos(holder.heading) * holder.speed] : [vx, vz];
      ball.rotation.z -= rollX * passed * 3;
      ball.rotation.x += rollZ * passed * 3;
      ballPaint.color.lerpColors(BALL_COLD, BALL_HOT, lit / MAX_LIGHTS);
      aura.position.set(x, 0.09, z);
      (aura.material as MeshBasicMaterial).opacity = lit / MAX_LIGHTS;

      // Máy quay theo bóng từ phía sau, luôn nhìn về khung thành đối phương.
      const smooth = eye.ready && !reducedMotion ? Math.min(1, passed * 5) : 1;
      eye.ready = true;
      eye.x += (clamp(x, -17, 15) - eye.x) * smooth;
      const tall = camera.aspect < 1;
      eye.z += (clamp(z, -HALF_WIDTH, HALF_WIDTH) * (tall ? 0.8 : 0.45) - eye.z) * smooth;
      camera.position.set(eye.x - (tall ? 15 : 14), tall ? 17 : 11.5, eye.z);
      camera.lookAt(eye.x + (tall ? 5 : 4), 0, eye.z);
      renderer.render(scene, camera);
    },
    dispose() {
      observer.disconnect();
      const seen = new Set<{ dispose(): void }>([ground, glow, blob]);
      scene.traverse((object) => {
        if (!(object instanceof Mesh || object instanceof LineSegments)) return;
        seen.add(object.geometry as BufferGeometry);
        for (const material of [object.material].flat()) seen.add(material as Material);
        if (object instanceof InstancedMesh) object.dispose();
      });
      for (const resource of seen) resource.dispose();
      renderer.dispose();
    },
  };
  observer.observe(canvas);
  resize();
  return api;
}
