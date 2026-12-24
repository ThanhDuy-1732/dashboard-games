import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CapsuleGeometry, Color, ConeGeometry,
  CylinderGeometry, DirectionalLight, DoubleSide, Fog, Group, HemisphereLight, IcosahedronGeometry, InstancedMesh, LatheGeometry,
  LineBasicMaterial, LineSegments, Material,
  Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PerspectiveCamera, PlaneGeometry, RingGeometry, Scene,
  SphereGeometry, SRGBColorSpace, Vector2, WebGLRenderer,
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
const LANTERN_OFF = new Color(0xa8382c);
const LANTERN_ON = new Color(0xffb347);
const BALL_COLD = new Color(0xffffff);
const BALL_HOT = new Color(0xffc861);

type Item = { x: number; y: number; z: number; w?: number; h?: number; d?: number; turn?: number; tilt?: number; color?: number };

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
  items.forEach(({ x, y, z, w = 1, h = 1, d = 1, turn = 0, tilt = 0, color }, index) => {
    at.position.set(x, y, z);
    at.scale.set(w, h, d);
    at.rotation.set(0, turn, tilt);
    at.updateMatrix();
    mesh.setMatrixAt(index, at.matrix);
    if (color !== undefined) mesh.setColorAt(index, tint.setHex(color));
  });
  mesh.frustumCulled = false;
  return mesh;
}

/** Đèn lồng tròn có nan nổi; bán kính 1, tâm ở giữa. */
function lanternShape() {
  const rings = 24;
  return new LatheGeometry(Array.from({ length: rings + 1 }, (_, index) => {
    const angle = 0.2 + index / rings * (Math.PI - 0.4);
    return new Vector2(Math.sin(angle) * (index % 3 === 0 ? 0.95 : 1), -Math.cos(angle));
  }), 20);
}

/** Vỏ ngoài phồng ra theo pháp tuyến, vẽ mặt trong để thành nét viền. */
function inflated(source: BufferGeometry, by: number) {
  const geometry = source.clone();
  const at = geometry.getAttribute("position"), normal = geometry.getAttribute("normal");
  for (let index = 0; index < at.count; index++) {
    at.setXYZ(index, at.getX(index) + normal.getX(index) * by, at.getY(index) + normal.getY(index) * by, at.getZ(index) + normal.getZ(index) * by);
  }
  return geometry;
}

/** Số áo 1–5, mỗi số một ô. */
const numbersTexture = () => paint(320, 64, (context) => {
  context.font = "900 58px system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#fff8e6";
  for (let index = 0; index < 5; index++) context.fillText(String(index + 1), index * 64 + 32, 35);
});

/** Mặt người: nhìn về +z của quả cầu. */
const faceTexture = () => paint(256, 128, (context) => {
  context.fillStyle = "#fff";
  context.fillRect(0, 0, 256, 128);
  context.fillStyle = "#2b1a1c";
  for (const x of [51, 77]) {
    context.beginPath();
    context.ellipse(x, 60, 5, 8, 0, 0, Math.PI * 2);
    context.fill();
  }
  context.fillStyle = "#f2a08c";
  for (const x of [41, 87]) {
    context.beginPath();
    context.ellipse(x, 74, 6, 4, 0, 0, Math.PI * 2);
    context.fill();
  }
  context.strokeStyle = "#7c2f2c";
  context.lineWidth = 4;
  context.lineCap = "round";
  context.beginPath();
  context.arc(64, 72, 9, 0.25, Math.PI - 0.25);
  context.stroke();
});

/** Mặt sân gạch và vạch vôi, vẽ một lần. */
const pitchTexture = () => paint(1280, 768, (context) => {
  const scale = 32;
  context.fillStyle = "#a96d57";
  context.fillRect(0, 0, 1280, 768);
  for (let row = 0; row < 48; row++) {
    for (let column = -1; column < 40; column++) {
      const shade = (row * 7 + column * 13 + (row * column) % 5) % 6;
      context.fillStyle = ["#bd7a60", "#b8755b", "#c18066", "#b37058", "#bb785e", "#b97c64"][Math.abs(shade)]!;
      context.fillRect(column * 32 + (row % 2) * 16 + 1, row * 16 + 1, 30, 14);
    }
  }
  // Dải sáng tối xen kẽ như sân cắt cỏ, giúp thấy khoảng cách mà không rối mắt.
  context.fillStyle = "#6e33280f";
  for (let band = 0; band < 10; band += 2) context.fillRect(band * 128, 0, 128, 768);
  context.fillStyle = "#ffe3b01c";
  context.beginPath();
  context.arc(640, 384, 3 * scale, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "#fff0d2";
  context.lineWidth = 5;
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
  const face = faceTexture();
  const numbers = numbersTexture();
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

  // Khán giả chia hai nhóm, nhún so le nhau.
  const fanBody = new CapsuleGeometry(0.27, 0.62, 4, 10), fanHead = new SphereGeometry(0.27, 16, 12).rotateY(-Math.PI / 2);
  const fanHair = new SphereGeometry(0.285, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), fanArm = new CapsuleGeometry(0.075, 0.42, 3, 6).translate(0, 0.25, 0);
  const flagCloth = new PlaneGeometry(0.72, 0.46).translate(0.38, 1.15, 0), flagPole = new CylinderGeometry(0.025, 0.025, 1.4, 5).translate(0, 0.7, 0);
  const cloth = lambert(), faces = new MeshLambertMaterial({ map: face }), flags = new MeshLambertMaterial({ side: DoubleSide });
  const stands = [0, 1].map((half) => {
    const stand = new Group();
    const fans = Array.from({ length: 34 }, (_, slot) => {
      const index = slot * 2 + half;
      const side = slot % 2 ? 1 : -1;
      const row = Math.floor(index / 4) % 2;
      return {
        index, side, turn: side > 0 ? Math.PI : 0,
        x: -19.5 + Math.floor(index / 4) * 2.3 + (index % 4) * 0.5 + (index * 7 % 5) * 0.06, y: 0.62 + row * 0.42, z: side * (13.6 + row * 0.95),
      };
    });
    const arms = fans.flatMap(({ index, x, y, z, turn }) => [-1, 1].map((arm) => ({
      x: x + arm * 0.27, y: y + 0.32, z, turn, tilt: (turn ? 1 : -1) * arm * (index % 3 ? 0.55 : 2.5), color: CROWD[index * 5 % CROWD.length],
    })));
    const waving = fans.filter(({ index }) => index % 5 === 0);
    stand.add(
      batch(fanBody, cloth, fans.map(({ x, y, z, index }) => ({ x, y, z, color: CROWD[index * 5 % CROWD.length] }))),
      batch(fanHead, faces, fans.map(({ x, y, z, turn, index }) => ({ x, y: y + 0.8, z, turn, color: SKIN[index % SKIN.length] }))),
      batch(fanHair, cloth, fans.map(({ x, y, z, side, index }) => ({ x, y: y + 0.84, z: z + side * 0.03, color: index % 4 ? 0x2a1d1c : 0x6b3d26 }))),
      batch(fanArm, cloth, arms),
      batch(flagPole, cloth, waving.map(({ x, y, z, index }) => ({ x: x + 0.45, y: y + 0.45, z, tilt: index % 2 ? 0.15 : -0.15, color: 0xe6c893 }))),
      batch(flagCloth, flags, waving.map(({ x, y, z, index }) => ({ x: x + 0.45, y: y + 0.45, z, tilt: index % 2 ? 0.15 : -0.15, color: index % 2 ? HOME_SHIRT : 0xffd166 }))),
    );
    scene.add(stand);
    return stand;
  });
  // Bậc đứng cho hàng sau.
  scene.add(batch(cube(), lambert(), [-1, 1].map((side) => ({ x: 0, y: 0.2, z: side * 14.7, w: long, h: 0.42, d: 1.2, color: 0x5b4658 }))));

  // Năm đèn ở mỗi bên và sau khung thành báo số đèn của đội đang có bóng; hàng sau khung thành luôn thấy được khi cầm dọc.
  const spots = [-1, 1].flatMap((side) => Array.from({ length: MAX_LIGHTS }, (_, order) => ({ x: -14 + order * 7, y: 3.5, z: side * (HALF_WIDTH + 0.7), order })));
  for (let order = 0; order < MAX_LIGHTS; order++) spots.push({ x: HALF_LENGTH + 2, y: 4.4, z: -6 + order * 3, order });
  scene.add(batch(new CylinderGeometry(0.07, 0.09, 3.6, 6), lambert(0x4a3a40), spots.map(({ x, y, z }) => ({ x, y: y / 2, z, h: y / 3.6 }))));
  const lanterns = batch(lanternShape(), new MeshBasicMaterial(), spots.map(({ x, y, z }) => ({ x, y, z, w: 0.68, h: 0.6, d: 0.68, color: 0 })));
  const caps = batch(new CylinderGeometry(0.24, 0.24, 0.14, 12), lambert(0xe6b85c), spots.flatMap(({ x, y, z }) => [{ x, y: y + 0.6, z }, { x, y: y - 0.6, z }]));
  const tassels = batch(new ConeGeometry(0.11, 0.55, 8), lambert(0xf0b64a), spots.map(({ x, y, z }) => ({ x, y: y - 0.92, z })));
  // Quầng sáng luôn quay mặt về máy quay vì máy quay chỉ nhìn theo +x.
  const halos = batch(
    new PlaneGeometry(4.4, 4.4).rotateY(-Math.PI / 2),
    new MeshBasicMaterial({ map: glow, transparent: true, blending: AdditiveBlending, depthWrite: false, opacity: 0.5 }),
    spots.map(({ x, y, z }) => ({ x: x + 0.8, y, z, color: 0 })),
  );
  const pools = batch(
    new PlaneGeometry(9, 9).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ map: glow, transparent: true, blending: AdditiveBlending, depthWrite: false, opacity: 0.75 }),
    spots.map(({ x, z }, index) => ({ x: Math.min(x, HALF_LENGTH - 1), y: 0.03 + index * 0.001, z: Math.abs(z) > HALF_WIDTH ? z * 0.88 : z, color: 0 })),
  );
  scene.add(lanterns, caps, tassels, halos, pools);

  // Một bộ khung mẫu, dùng lại để tính vị trí từng phần cơ thể của mười cầu thủ.
  const rig = new Object3D();
  const joint = (x: number, y: number, z: number) => { const node = new Object3D(); node.position.set(x, y, z); rig.add(node); return node; };
  rig.scale.setScalar(1.22);
  const torso = joint(0, 0.98, 0), hips = joint(0, 0.68, 0), head = joint(0, 1.54, 0.02), hair = joint(0, 1.58, -0.02);
  const badge = new Object3D();
  badge.position.set(0, 0.06, -0.262);
  badge.rotation.y = Math.PI;
  torso.add(badge);
  const legs = [joint(-0.13, 0.62, 0), joint(0.13, 0.62, 0)];
  const arms = [joint(-0.29, 1.2, 0), joint(0.29, 1.2, 0)];
  const ink = new MeshBasicMaterial({ color: 0x2a1626, side: BackSide });
  const parts = (geometry: BufferGeometry, count: number, material: Material = lambert(), inked = true) => {
    const mesh = new InstancedMesh(geometry, material, count);
    mesh.frustumCulled = false;
    scene.add(mesh);
    if (!inked) return mesh;
    const outline = new InstancedMesh(inflated(geometry, 0.032), ink, count);
    outline.instanceMatrix = mesh.instanceMatrix;
    outline.frustumCulled = false;
    scene.add(outline);
    return mesh;
  };
  const shirts = parts(new CapsuleGeometry(0.25, 0.26, 6, 16).scale(1.05, 1, 0.86), 10);
  const shorts = parts(new CapsuleGeometry(0.23, 0.08, 5, 14).scale(1.08, 0.9, 0.95), 10);
  const heads = parts(new SphereGeometry(0.245, 20, 14).rotateY(-Math.PI / 2), 10, new MeshLambertMaterial({ map: face }));
  const hairs = parts(new SphereGeometry(0.262, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.47).rotateX(-0.35), 10, lambert(), false);
  const legMesh = parts(new CapsuleGeometry(0.095, 0.36, 4, 10).translate(0, -0.26, 0), 20);
  const shoes = parts(new CapsuleGeometry(0.085, 0.14, 4, 10).rotateX(Math.PI / 2).translate(0, -0.54, 0.06), 20);
  const armMesh = parts(new CapsuleGeometry(0.075, 0.34, 4, 10).translate(0, -0.2, 0), 20);
  const numberPaint = new MeshBasicMaterial({ map: numbers, transparent: true, depthWrite: false });
  const badges = Array.from({ length: 10 }, (_, index) => {
    const geometry = new PlaneGeometry(0.3, 0.3);
    const uv = geometry.getAttribute("uv");
    for (let corner = 0; corner < uv.count; corner++) uv.setX(corner, (uv.getX(corner) + index % 5) / 5);
    const mesh = new Mesh(geometry, numberPaint);
    mesh.matrixAutoUpdate = false;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  });
  const flat = (geometry: BufferGeometry, material: MeshBasicMaterial) => {
    const mesh = new Mesh(geometry.rotateX(-Math.PI / 2), material);
    scene.add(mesh);
    return mesh;
  };
  const shadowPaint = new MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false });
  const shadows = new InstancedMesh(new PlaneGeometry(1.75, 1.75).rotateX(-Math.PI / 2), shadowPaint, 11);
  shadows.frustumCulled = false;
  scene.add(shadows);

  const ringPaint = (color: number, opacity: number) => new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const activeRing = flat(new RingGeometry(0.66, 0.88, 40), ringPaint(0xffe066, 0.95));
  const mateRing = flat(new RingGeometry(0.7, 0.79, 40), ringPaint(0xffffff, 0.8));
  const pointer = new Mesh(new ConeGeometry(0.2, 0.36, 4).rotateX(Math.PI), new MeshBasicMaterial({ color: 0xffe066 }));
  scene.add(pointer);

  const ballPaint = new MeshLambertMaterial({ color: 0xffffff, flatShading: true, emissive: 0x555555 });
  const ball = new Mesh(new IcosahedronGeometry(0.28, 1), ballPaint);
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
        legMesh.setColorAt(limb, tint.setHex(team === 0 ? 0xfff1d6 : 0x4a5273));
        shoes.setColorAt(limb, tint.setHex(team === 0 ? 0x7a2430 : 0xf2efe6));
        armMesh.setColorAt(limb, tint.setHex(skin));
      }
    });
    for (const mesh of [shirts, shorts, heads, hairs, legMesh, shoes, armMesh]) if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  let shown = -1;
  function light(count: number) {
    if (count === shown) return;
    shown = count;
    const dark = new Color(0);
    const bright = new Color(0xffffff);
    spots.forEach(({ order }, index) => {
      lanterns.setColorAt(index, order < count ? LANTERN_ON : LANTERN_OFF);
      for (const mesh of [pools, halos]) mesh.setColorAt(index, order < count ? bright : dark);
    });
    halos.instanceColor!.needsUpdate = true;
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
      badges[index]!.matrix.copy(badge.matrixWorld);
      for (const limb of [0, 1]) {
        legMesh.setMatrixAt(index * 2 + limb, legs[limb]!.matrixWorld);
        shoes.setMatrixAt(index * 2 + limb, legs[limb]!.matrixWorld);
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
    for (const mesh of [shirts, shorts, heads, hairs, legMesh, shoes, armMesh, shadows]) mesh.instanceMatrix.needsUpdate = true;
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
      const cheer = match.phase === "goal" ? 0.34 : 0.1;
      stands.forEach((stand, half) => { stand.position.y = reducedMotion ? 0 : Math.abs(Math.sin(seconds * 4.5 + half * 1.6)) * cheer; });

      const { active, players } = match;
      const ours = match.ball.owner === active;
      const lit = match.lights[teamOf(match.ball.owner ?? match.ball.lastTouch)];
      light(lit);

      const me = players[active]!;
      activeRing.position.set(me.x, 0.07, me.z);
      pointer.position.set(me.x, 2.6 + (reducedMotion ? 0 : Math.sin(seconds * 5) * 0.08), me.z);
      mateRing.visible = ours;
      if (ours) {
        const mate = players[passTarget(match, active, 0, 0)]!;
        mateRing.position.set(mate.x, 0.07, mate.z);
      }

      const { owner, y, vx, vz } = match.ball;
      const holder = owner === null ? undefined : players[owner]!;
      // Vẽ bóng lệch sang chân phải để người giữ bóng không che mất.
      const x = match.ball.x + (holder ? -Math.cos(holder.heading) * 0.42 : 0);
      const z = match.ball.z + (holder ? Math.sin(holder.heading) * 0.42 : 0);
      ball.position.set(x, y + 0.28, z);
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
      const seen = new Set<{ dispose(): void }>([ground, glow, blob, face, numbers]);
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
