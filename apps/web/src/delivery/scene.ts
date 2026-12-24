import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CapsuleGeometry, Color, ConeGeometry,
  CylinderGeometry, DirectionalLight, DoubleSide, Fog, Group, HemisphereLight, IcosahedronGeometry, InstancedMesh,
  LatheGeometry, LineBasicMaterial, LineSegments, Material, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D,
  PerspectiveCamera, PlaneGeometry, RepeatWrapping, Scene, Shape, ShapeGeometry, SphereGeometry, SRGBColorSpace, Vector2, WebGLRenderer,
} from "three";
import { BLOCKS, PITCH, POND, ROAD_HALF, SHOPS, TEMPLE, WALL, blockRect, carPose, keepOnStreet, target } from "./game.js";
import type { Run, ShiftId, Side } from "./game.js";

const TOWN = BLOCKS * PITCH;
const SKIES = [
  { sky: 0xf6c28f, sun: 0xffd9a0, ground: 0x9a7f6b, light: 2.1, ambient: 1.75 },
  { sky: 0xc9808a, sun: 0xffa987, ground: 0x6d5a78, light: 1.45, ambient: 1.5 },
  { sky: 0x25304f, sun: 0x9db4ee, ground: 0x3a3f5c, light: 0.75, ambient: 1.35 },
] as const;
const WALLS = [0xf3cf73, 0xf0dcb4, 0xe9a27c, 0x9fc6b4, 0xd98873, 0xa9c4d8, 0xf5e6cb, 0xe8b95d];
const CAR_COLORS = [0xf7f3e8, 0xd9483b, 0x2f7d6b, 0xf0b429, 0x46689c, 0x6f7681];
const SHOP_COLORS = [0xc8402f, 0xd98a1f, 0x2f8060, 0xc2527f];
/** Đèn chưa giao tới vẫn đỏ; giao xong một khu thì khu đó chuyển vàng rực. */
const LANTERN_OFF = { day: new Color(0xc9432f), night: new Color(0xe2512f) };
const LANTERN_ON = new Color(0xffc152);
const CLOTHES = [0xd9604a, 0x3f7f8a, 0xe0a83c, 0x6d8f5a, 0x8a6aa8, 0xf0e2c4, 0x46689c];
const FACES = [0xe8b78f, 0xc98f66, 0xf0c7a0, 0xa9714c];

const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);

function part(geometry: BufferGeometry, material: Material, x: number, y: number, z: number) {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  return mesh;
}

/** Gom mọi khối cùng hình vào một lượt vẽ. */
function batch(geometry: BufferGeometry, material: Material, items: { m: Object3D; color?: number }[]) {
  const mesh = new InstancedMesh(geometry, material, items.length);
  const tint = new Color();
  items.forEach(({ m, color }, index) => {
    m.updateMatrix();
    mesh.setMatrixAt(index, m.matrix);
    if (color !== undefined) mesh.setColorAt(index, tint.setHex(color));
  });
  mesh.frustumCulled = false;
  return mesh;
}

function place(x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, turn = 0) {
  const m = new Object3D();
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.rotation.y = turn;
  return m;
}

function paint(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context) draw(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Đèn lồng tròn có nan nổi; bán kính 1, tâm ở giữa. */
function lanternShape() {
  const rings = 18;
  return new LatheGeometry(Array.from({ length: rings + 1 }, (_, index) => {
    const angle = 0.22 + index / rings * (Math.PI - 0.44);
    return new Vector2(Math.sin(angle) * (index % 3 === 0 ? 0.94 : 1), -Math.cos(angle));
  }), 16);
}

/** Vỏ lụa: giữa sáng, hai đầu và đường nan đậm hơn. Màu thật do từng đèn quyết định. */
const silkTexture = () => paint(128, 64, (context) => {
  const silk = context.createLinearGradient(0, 0, 0, 64);
  silk.addColorStop(0, "#b98a80");
  silk.addColorStop(0.5, "#ffffff");
  silk.addColorStop(1, "#b98a80");
  context.fillStyle = silk;
  context.fillRect(0, 0, 128, 64);
  context.fillStyle = "#8a4a3a66";
  for (let x = 0; x < 128; x += 16) context.fillRect(x, 0, 2, 64);
});

/** Mặt đường nhựa; đêm mưa có vũng nước loang ánh đèn. */
function roadTexture(wet: boolean) {
  const texture = paint(256, 256, (context) => {
    context.fillStyle = wet ? "#c3c8dc" : "#efe9e6";
    context.fillRect(0, 0, 256, 256);
    let seed = 11;
    const chance = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    if (wet) for (let index = 0; index < 9; index++) {
      const x = 40 + chance() * 176, y = 40 + chance() * 176, width = 16 + chance() * 24;
      const puddle = context.createRadialGradient(x, y, 2, x, y, width);
      puddle.addColorStop(0, index % 3 ? "#ffffffcc" : "#ffcf9acc");
      puddle.addColorStop(1, "#ffffff00");
      context.fillStyle = puddle;
      context.fillRect(x - width, y - width * 0.6, width * 2, width * 1.2);
    }
    for (let index = 0; index < 1500; index++) {
      context.fillStyle = index % 2 ? "#ffffff3c" : "#4b465030";
      context.fillRect(chance() * 256, chance() * 256, 1 + chance() * 2, 1 + chance() * 2);
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

function createBike() {
  const lambert = (color: number) => new MeshLambertMaterial({ color });
  const red = lambert(0xc93a2e), dark = lambert(0x2a2a30), skin = lambert(0xe2ac83);
  const shirt = lambert(0x2f7d6b), straw = lambert(0xf0d79a), crate = lambert(0xf2a93b), jeans = lambert(0x3d4c70);
  const body = new Group();
  const wheel = new CylinderGeometry(0.33, 0.33, 0.13, 14).rotateZ(Math.PI / 2);
  body.add(
    part(wheel, dark, 0, 0.33, 0.68), part(wheel, dark, 0, 0.33, -0.62),
    part(box(0.28, 0.24, 0.95), red, 0, 0.5, -0.1), part(box(0.42, 0.62, 0.1), red, 0, 0.68, 0.45),
    part(box(0.3, 0.13, 0.72), dark, 0, 0.77, -0.3), part(box(0.1, 0.62, 0.1), dark, 0, 0.82, 0.55),
    part(box(0.72, 0.07, 0.07), dark, 0, 1.12, 0.5),
    part(new SphereGeometry(0.12, 10, 8), new MeshBasicMaterial({ color: 0xfff2c0 }), 0, 1, 0.62),
    part(box(0.2, 0.09, 0.05), new MeshBasicMaterial({ color: 0xff5140 }), 0, 0.7, -0.68),
    part(box(0.42, 0.62, 0.28), shirt, 0, 1.17, -0.14), part(new SphereGeometry(0.17, 12, 10), skin, 0, 1.62, -0.08),
    part(new ConeGeometry(0.44, 0.27, 18), straw, 0, 1.82, -0.08),
  );
  for (const side of [-1, 1]) {
    const arm = part(box(0.11, 0.1, 0.6), shirt, side * 0.27, 1.24, 0.2);
    arm.rotation.x = 0.2;
    body.add(arm, part(box(0.14, 0.15, 0.52), jeans, side * 0.17, 0.86, 0.08), part(box(0.13, 0.42, 0.14), jeans, side * 0.19, 0.6, 0.3));
  }
  const parcel = new Group();
  parcel.add(part(box(0.62, 0.56, 0.56), crate, 0, 1.13, -0.7), part(box(0.64, 0.08, 0.58), red, 0, 1.36, -0.7));
  body.add(parcel);
  return { body, parcel };
}

function createCar(color: number, shadow: Material) {
  const car = new Group();
  const paintwork = new MeshLambertMaterial({ color });
  const dark = new MeshLambertMaterial({ color: 0x2b3440 });
  car.add(
    part(box(1.85, 0.62, 4.2), paintwork, 0, 0.66, 0), part(box(1.62, 0.6, 2.2), dark, 0, 1.24, -0.2),
    part(box(1.66, 0.1, 2.1), paintwork, 0, 1.57, -0.2),
    part(box(1.5, 0.16, 0.06), new MeshBasicMaterial({ color: 0xfff3cd }), 0, 0.72, 2.1),
    part(box(1.6, 0.14, 0.06), new MeshBasicMaterial({ color: 0xd8372f }), 0, 0.74, -2.1),
  );
  const axle = new CylinderGeometry(0.36, 0.36, 1.95, 12).rotateZ(Math.PI / 2);
  car.add(part(axle, dark, 0, 0.36, 1.3), part(axle, dark, 0, 0.36, -1.3));
  const blob = new Mesh(new PlaneGeometry(3, 5.4).rotateX(-Math.PI / 2), shadow);
  blob.position.y = 0.035;
  car.add(blob);
  return car;
}

function createTown(night: boolean, glow: CanvasTexture) {
  const town = new Group();
  const plain = () => new MeshLambertMaterial({ color: 0xffffff });
  const walls: Parameters<typeof batch>[2] = [], roofs: typeof walls = [], awnings: typeof walls = [];
  const windows: typeof walls = [], doors: typeof walls = [], trunks: typeof walls = [], leaves: typeof walls = [];
  const paths: typeof walls = [], lines: typeof walls = [], posts: typeof walls = [];
  const bodies: typeof walls = [], heads: typeof walls = [], hats: typeof walls = [], shades: typeof walls = [], bulbs: typeof walls = [];
  let pick = 7;
  const chance = () => (pick = (pick * 48271) % 2147483647) / 2147483647;

  /** Một dãy nhà ống; mặt tiền quay theo hướng `turn`. */
  function row(cx: number, cz: number, turn: number, length: number, skip?: (offset: number) => boolean) {
    const count = Math.round(length / 4.4);
    const width = length / count;
    const fx = Math.sin(turn), fz = Math.cos(turn);
    for (let index = 0; index < count; index++) {
      const offset = (index + 0.5) * width - length / 2;
      if (skip?.(offset)) continue;
      const height = 4.6 + Math.floor(chance() * 3) * 2.3 + chance() * 0.7;
      const at = (side: number, y: number, out: number, sx: number, sy: number, sz: number) =>
        place(cx + fz * (offset + side) + fx * out, y, cz - fx * (offset + side) + fz * out, sx, sy, sz, turn);
      walls.push({ m: at(0, height / 2, -2.75, width - 0.06, height, 5.5), color: WALLS[Math.floor(chance() * WALLS.length)]! });
      roofs.push({ m: at(0, height + 0.12, -2.65, width + 0.04, 0.26, 5.9), color: chance() > 0.4 ? 0xa84d38 : 0x6f7f79 });
      awnings.push({ m: at(0, 2.75, 0.5, width * 0.86, 0.14, 1.2), color: [0xc8483a, 0x3f7f6a, 0xe0a13c, 0x4e6fa3][Math.floor(chance() * 4)]! });
      doors.push({ m: at(0, 1.25, 0.03, width * 0.62, 2.3, 0.08), color: chance() > 0.5 ? 0x5a4032 : 0x39584f });
      for (let y = 4; y < height - 0.7; y += 2.3) {
        for (const side of [-0.95, 0.95]) windows.push({
          m: at(side, y, 0.03, 0.95, 1.25, 0.08), color: chance() > (night ? 0.35 : 0.65) ? 0xffd98a : 0x50646e,
        });
      }
    }
  }
  function tree(x: number, z: number, size = 1) {
    trunks.push({ m: place(x, 1.2 * size, z, size, size, size) });
    leaves.push({ m: place(x, 3.2 * size, z, 1.6 * size, 1.35 * size, 1.6 * size, chance() * 3), color: chance() > 0.5 ? 0x5f8f4e : 0x47794f });
    leaves.push({ m: place(x + 0.7 * size, 2.7 * size, z + 0.4 * size, size, size, size), color: 0x6f9d54 });
  }

  /** Người đứng sát tường nhà, ngoài tầm xe chạy. */
  function person(x: number, z: number) {
    const size = 0.9 + chance() * 0.16;
    bodies.push({ m: place(x, 0.14 + 0.62 * size, z, size, size, size), color: CLOTHES[Math.floor(chance() * CLOTHES.length)]! });
    heads.push({ m: place(x, 0.14 + 1.4 * size, z, size, size, size), color: FACES[Math.floor(chance() * FACES.length)]! });
    if (chance() > 0.45) hats.push({ m: place(x, 0.14 + 1.62 * size, z, size, size, size), color: 0xf0d79a });
    else heads.push({ m: place(x, 0.14 + 1.5 * size, z, size * 1.06, size * 0.8, size * 1.06), color: 0x2a1d1c });
  }

  const lanternSpots: { x: number; y: number; z: number; block: number }[] = [];
  for (let block = 0; block < BLOCKS * BLOCKS; block++) {
    const { x0, x1, z0, z1 } = blockRect(block);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, size = x1 - x0;
    paths.push({ m: place(cx, 0.07, cz, size + 4, 0.14, size + 4), color: 0xc9b9a2 });
    if (block === POND || block === TEMPLE) {
      paths.push({ m: place(cx, 0.16, cz, size, 0.12, size), color: block === POND ? 0x7fa267 : 0xb98d6c });
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) tree(cx + sx * 9, cz + sz * 9, 1.35);
      if (block === POND) {
        const water = part(new CylinderGeometry(7.6, 7.6, 0.1, 40), new MeshLambertMaterial({ color: 0x4c93a0 }), cx, 0.2, cz);
        town.add(water);
        for (let index = 0; index < 16; index++) {
          const angle = index * 2.4, reach = 1.4 + (index % 6);
          const px = cx + Math.cos(angle) * reach, pz = cz + Math.sin(angle) * reach;
          leaves.push({ m: place(px, 0.28, pz, 0.62, 0.05, 0.62), color: 0x4f8b58 });
          if (index % 3 === 0) leaves.push({ m: place(px, 0.55, pz, 0.24, 0.32, 0.24), color: 0xf08fae });
        }
      } else {
        walls.push({ m: place(cx, 2.1, cz, 11, 4, 8), color: 0xa9432f });
        for (const [y, w] of [[4.3, 15], [6.6, 9.5]] as const) {
          const roof = part(new ConeGeometry(w * 0.62, 1.9, 4, 1).rotateY(Math.PI / 4), new MeshLambertMaterial({ color: 0x8a3a2c }), cx, y + 0.8, cz);
          roof.scale.z = 0.78;
          town.add(roof);
        }
        walls.push({ m: place(cx, 5.8, cz, 6, 1.6, 4.5), color: 0xd9b46a });
        for (let x = -4.5; x <= 4.5; x += 3) for (const z of [-5, 5]) posts.push({ m: place(cx + x, 2.1, cz + z, 3, 1, 3), color: 0x7a2f22 });
      }
    } else {
      // Dãy phía bắc/nam chiếm hết góc; dãy đông/tây lấp phần giữa.
      row(cx, z1, 0, size);
      row(cx, z0, Math.PI, size);
      row(x1, cz, Math.PI / 2, size - 11);
      row(x0, cz, -Math.PI / 2, size - 11);
    }
    for (const side of [0, 1, 2, 3] as Side[]) {
      const [nx, nz] = ([[1, 0], [0, 1], [-1, 0], [0, -1]] as const)[side];
      for (const along of [-10, -6, -2, 2, 6, 10]) {
        lanternSpots.push({ x: cx + nx * 12 - nz * along, z: cz + nz * 12 + nx * along, y: 3.65 - (Math.abs(along) === 6 ? 0.28 : 0), block });
      }
      for (const along of [-12, 12]) posts.push({ m: place(cx + nx * 12 - nz * along, 2, cz + nz * 12 + nx * along), color: 0x4b3a33 });
      lines.push({ m: place(cx + nx * 12, 3.98, cz + nz * 12, nx ? 0.04 : 24, 0.04, nx ? 24 : 0.04), color: 0x3c3230 });
      if (block !== POND && block !== TEMPLE) {
        const spot = (along: number, out: number) => [cx + nx * out - nz * along, cz + nz * out + nx * along] as const;
        for (const along of [-7.6, -6.9, -0.6, 0.5, 4.8, 8.6]) if (chance() > 0.35) person(...spot(along + chance() * 0.4, 11.34));
        if ((block + side) % 2 === 0) {
          // Sạp hàng: bàn thấp sát tường, dù tròn, đèn dây.
          const [sx, sz] = spot(2.6, 11.3);
          walls.push({ m: place(sx, 0.55, sz, nx ? 0.55 : 1.9, 0.82, nx ? 1.9 : 0.55), color: 0x9a6a44 });
          for (let fruit = -3; fruit <= 3; fruit++) {
            const [fx, fz] = spot(2.6 + fruit * 0.25, 11.3);
            heads.push({ m: place(fx, 1.04, fz, 0.72, 0.72, 0.72), color: [0xe8743b, 0xf2c14e, 0x7fae57][(fruit + 3) % 3]! });
          }
          shades.push({ m: place(sx, 2.35, sz), color: CLOTHES[(block + side) % 4]! });
          posts.push({ m: place(sx, 1.2, sz, 0.6, 0.55, 0.6), color: 0x6d4f3b });
          for (const at of [-0.7, 0, 0.7]) { const [bx, bz] = spot(2.6 + at, 11.75); bulbs.push({ m: place(bx, 2.02, bz), color: 0xffe2a0 }); }
        }
      }
      if (block % 3 !== side) tree(cx + nx * 12.2 - nz * 8, cz + nz * 12.2 + nx * 8, 0.72);
    }
  }
  // Vành nhà ngoài cùng khép kín khu phố.
  for (let index = 0; index < BLOCKS; index++) {
    const mid = index * PITCH + PITCH / 2;
    row(mid, -WALL, 0, PITCH);
    row(mid, TOWN + WALL, Math.PI, PITCH);
    row(-WALL, mid, Math.PI / 2, PITCH);
    row(TOWN + WALL, mid, -Math.PI / 2, PITCH);
  }
  // Vạch tim đường và vạch qua đường.
  for (let road = 0; road <= BLOCKS; road++) {
    for (let at = -4; at <= TOWN + 4; at += 4) {
      const cross = Math.abs(at - Math.round(at / PITCH) * PITCH) < ROAD_HALF + 2;
      if (cross) continue;
      lines.push({ m: place(road * PITCH, 0.02, at, 0.16, 0.02, 1.9), color: 0xf2e3bd }, { m: place(at, 0.02, road * PITCH, 1.9, 0.02, 0.16), color: 0xf2e3bd });
    }
    for (let other = 0; other <= BLOCKS; other++) for (const side of [-1, 1]) for (let bar = -4; bar <= 4; bar += 1.35) {
      lines.push({ m: place(road * PITCH + bar, 0.02, other * PITCH + side * 6.1, 0.6, 0.02, 1.5), color: 0xe9e0cd });
      lines.push({ m: place(other * PITCH + side * 6.1, 0.02, road * PITCH + bar, 1.5, 0.02, 0.6), color: 0xe9e0cd });
    }
  }

  const unit = box(1, 1, 1);
  const silk = silkTexture(), road = roadTexture(night);
  road.repeat.set((TOWN + 60) / 9, (TOWN + 60) / 9);
  const spotsAt = (geometry: BufferGeometry, material: Material, drop: number, color: number, lift = 0) =>
    batch(geometry, material, lanternSpots.map(({ x, y, z }) => ({ m: place(x, lift || y + drop, z), color })));
  const lanterns = spotsAt(lanternShape().scale(0.42, 0.44, 0.42), new MeshBasicMaterial({ map: silk }), 0, 0xffffff);
  const glowing = (opacity: number) => new MeshBasicMaterial({ map: glow, transparent: true, blending: AdditiveBlending, depthWrite: false, opacity });
  const pools = spotsAt(new PlaneGeometry(7, 7).rotateX(-Math.PI / 2), glowing(night ? 0.7 : 0.4), 0, 0, 0.17);
  // Hai tấm bắt chéo nên quầng sáng thấy được từ mọi hướng phố.
  const halos = [0, Math.PI / 2].map((turn) => spotsAt(new PlaneGeometry(2.5, 2.5).rotateY(turn), glowing(night ? 0.75 : 0.35), 0, 0));
  // Đường ướt kéo bóng đèn thành vệt dài về phía lòng đường.
  const streaks = night ? [batch(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), glowing(0.55), lanternSpots.map(({ x, z, block }) => {
    const { x0, x1, z0, z1 } = blockRect(block);
    const dx = x - (x0 + x1) / 2, dz = z - (z0 + z1) / 2;
    const alongX = Math.abs(Math.abs(dx) - 12) < 0.01;
    return { m: place(x + (alongX ? Math.sign(dx) * 3 : 0), 0.05, z + (alongX ? 0 : Math.sign(dz) * 3), alongX ? 6.5 : 1.3, 1, alongX ? 1.3 : 6.5), color: 0 };
  }))] : [];
  const lit = [pools, ...halos, ...streaks];
  const gold = new MeshLambertMaterial({ color: 0xe6b04c });
  town.add(
    spotsAt(new CylinderGeometry(0.16, 0.16, 0.09, 10), gold, 0.45, 0xffffff), spotsAt(new CylinderGeometry(0.16, 0.16, 0.09, 10), gold, -0.45, 0xffffff),
    spotsAt(new ConeGeometry(0.08, 0.42, 7), gold, -0.7, 0xffffff), ...halos, ...streaks,
    batch(new CapsuleGeometry(0.23, 0.72, 4, 10), plain(), bodies), batch(new SphereGeometry(0.19, 12, 9), plain(), heads),
    batch(new ConeGeometry(0.4, 0.24, 16), plain(), hats), batch(new ConeGeometry(1.25, 0.5, 10), plain(), shades),
    batch(new SphereGeometry(0.075, 8, 6), new MeshBasicMaterial(), bulbs),
  );
  town.add(
    part(new PlaneGeometry(TOWN + 60, TOWN + 60).rotateX(-Math.PI / 2), new MeshLambertMaterial({ map: road, color: night ? 0x6c7494 : 0x958a87 }), TOWN / 2, 0, TOWN / 2),
    batch(unit, plain(), paths), batch(unit, plain(), walls), batch(unit, plain(), roofs), batch(unit, plain(), awnings),
    batch(unit, plain(), doors), batch(unit, new MeshBasicMaterial(), windows), batch(unit, plain(), lines),
    batch(new CylinderGeometry(0.06, 0.08, 4, 6), plain(), posts),
    batch(new CylinderGeometry(0.14, 0.2, 2.4, 6), new MeshLambertMaterial({ color: 0x6d4f3b }), trunks),
    batch(new IcosahedronGeometry(1, 1), plain(), leaves), lanterns, pools,
  );

  const textures: CanvasTexture[] = [silk, road];
  SHOPS.forEach((shop, index) => {
    const turn = [Math.PI / 2, 0, -Math.PI / 2, Math.PI][shop.side]!;
    const texture = paint(512, 112, (context) => {
      context.fillStyle = `#${SHOP_COLORS[index]!.toString(16)}`;
      context.fillRect(0, 0, 512, 112);
      context.strokeStyle = "#ffe5a8";
      context.lineWidth = 7;
      context.strokeRect(9, 9, 494, 94);
      context.fillStyle = "#fff6dd";
      context.font = "800 56px system-ui, sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(shop.name.toLocaleUpperCase("vi"), 256, 60, 460);
    });
    textures.push(texture);
    const sign = new Group();
    const out = PITCH / 2 - WALL;
    sign.position.set(
      (shop.block % BLOCKS + 0.5) * PITCH + Math.sin(turn) * out, 0,
      (Math.floor(shop.block / BLOCKS) + 0.5) * PITCH + Math.cos(turn) * out,
    );
    sign.rotation.y = turn;
    const board = new MeshBasicMaterial({ map: texture });
    const face = part(new PlaneGeometry(7.4, 1.62), board, 0, 4.85, 0.82);
    sign.add(face, part(box(7.6, 1.8, 0.3), new MeshLambertMaterial({ color: 0x3a2b27 }), 0, 4.85, 0.64));
    sign.add(part(box(8, 0.2, 2), new MeshLambertMaterial({ color: SHOP_COLORS[index]! }), 0, 3, 0.9));
    town.add(sign);
  });
  return { town, lanterns, lit, lanternSpots, textures };
}

export interface DeliveryScene {
  render(run: Run, seconds: number, reducedMotion: boolean): void;
  dispose(): void;
}

export function createDeliveryScene(canvas: HTMLCanvasElement, shift: ShiftId): DeliveryScene {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const scene = new Scene();
  const camera = new PerspectiveCamera(60, 1, 0.2, 190);
  const theme = SKIES[shift];
  const night = shift === 2;
  scene.background = new Color(theme.sky);
  scene.fog = new Fog(theme.sky, 38, 150);
  const sun = new DirectionalLight(theme.sun, theme.light);
  sun.position.set(-6, 9, 4);
  scene.add(new HemisphereLight(night ? 0x93a4dc : 0xfff0da, theme.ground, theme.ambient), sun);

  const glow = paint(128, 128, (context) => {
    const gradient = context.createRadialGradient(64, 64, 2, 64, 64, 64);
    gradient.addColorStop(0, "#ffb75c");
    gradient.addColorStop(0.45, "#6e3b18");
    gradient.addColorStop(1, "#000000");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
  });
  const blob = paint(64, 64, (context) => {
    const gradient = context.createRadialGradient(32, 32, 4, 32, 32, 32);
    gradient.addColorStop(0, "#0009");
    gradient.addColorStop(1, "#0000");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
  });
  const shadow = new MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false });
  const { town, lanterns, lit: lights, lanternSpots, textures } = createTown(night, glow);
  scene.add(town);

  const bike = new Group();
  const { body, parcel } = createBike();
  bike.add(body, part(new PlaneGeometry(1.7, 2.6).rotateX(-Math.PI / 2), shadow, 0, 0.04, 0));
  const beam = part(new PlaneGeometry(6, 9).rotateX(-Math.PI / 2), new MeshBasicMaterial({
    map: glow, transparent: true, blending: AdditiveBlending, depthWrite: false, opacity: night ? 0.7 : 0.08,
  }), 0, 0.05, 4.4);
  bike.add(beam);
  scene.add(bike);

  const cars = Array.from({ length: BLOCKS * BLOCKS }, (_, index) => {
    const car = createCar(CAR_COLORS[index % CAR_COLORS.length]!, shadow);
    car.visible = false;
    scene.add(car);
    return car;
  });

  const beaconPaint = new MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.32, side: DoubleSide, depthWrite: false, fog: false });
  const beacon = new Group();
  const ring = part(new CylinderGeometry(2.6, 2.6, 0.5, 32, 1, true), beaconPaint, 0, 0.3, 0);
  const pin = part(new ConeGeometry(0.75, 1.5, 4).rotateX(Math.PI), new MeshBasicMaterial({ color: 0xffd34d, fog: false }), 0, 5.6, 0);
  beacon.add(ring, part(new CylinderGeometry(0.9, 0.9, 40, 16, 1, true), beaconPaint, 0, 20, 0), pin);
  scene.add(beacon);

  // Mũi tên to, nghiêng mặt về máy quay để nhìn hướng nào cũng rõ.
  const compass = new Group();
  const compassPaint = new MeshBasicMaterial({ color: 0xffd34d, fog: false, side: DoubleSide, depthTest: false, transparent: true });
  const arrow = new Shape([[0, 0.95], [0.72, 0.1], [0.28, 0.1], [0.28, -0.7], [-0.28, -0.7], [-0.28, 0.1], [-0.72, 0.1]].map(([px, py]) => new Vector2(px, py)));
  const needle = new Group();
  const rimmed = part(new ShapeGeometry(arrow).scale(1.24, 1.18, 1), new MeshBasicMaterial({ color: 0x2b1d2c, fog: false, side: DoubleSide, depthTest: false, transparent: true }), 0, 0, 0);
  const fill = part(new ShapeGeometry(arrow), compassPaint, 0, 0, 0);
  rimmed.renderOrder = 3;
  fill.renderOrder = 4;
  for (const flat of [rimmed, fill]) flat.rotation.x = Math.PI / 2;
  needle.add(rimmed, fill);
  needle.scale.setScalar(0.72);
  compass.add(needle);
  scene.add(compass);

  let rain: LineSegments | undefined;
  if (night) {
    const points = new Float32Array(420 * 6);
    for (let index = 0; index < 420; index++) {
      const x = ((index * 7.31) % 34) - 17, y = (index * 3.77) % 14, z = ((index * 11.93) % 34) - 17;
      points.set([x, y, z, x + 0.05, y + 0.6, z], index * 6);
    }
    rain = new LineSegments(
      new BufferGeometry().setAttribute("position", new BufferAttribute(points, 3)),
      new LineBasicMaterial({ color: 0xaec3ee, transparent: true, opacity: 0.4 }),
    );
    rain.frustumCulled = false;
    scene.add(rain);
  }

  let lit = "";
  function light(run: Run) {
    const blocks = new Set(run.orders.slice(0, run.delivered).map(({ home }) => home.block));
    const key = [...blocks].join();
    if (key === lit && lanterns.userData.ready) return;
    lit = key;
    lanterns.userData.ready = true;
    const off = night ? LANTERN_OFF.night : LANTERN_OFF.day;
    // Ban đêm đèn đỏ vẫn tỏa sáng nhẹ, khu đã giao thì sáng hẳn.
    const faint = new Color(night ? 0x7a3324 : 0);
    const white = new Color(0xffffff);
    lanternSpots.forEach(({ block }, index) => {
      const on = blocks.has(block);
      lanterns.setColorAt(index, on ? LANTERN_ON : off);
      for (const mesh of lights) mesh.setColorAt(index, on ? white : faint);
    });
    lanterns.instanceColor!.needsUpdate = true;
    for (const mesh of lights) mesh.instanceColor!.needsUpdate = true;
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (width < 1 || height < 1) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = camera.aspect < 1 ? 74 : 60;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  const observer = new ResizeObserver(resize);

  let follow: number | undefined;
  let last = 0;
  const api: DeliveryScene = {
    render(run, seconds, reducedMotion) {
      const passed = Math.min(0.1, Math.max(0, seconds - last));
      last = seconds;
      const { x, z, heading, lean, speed } = run.bike;
      bike.position.set(x, 0, z);
      bike.rotation.y = heading;
      body.rotation.z = reducedMotion ? 0 : lean * Math.min(1, Math.abs(speed) / 8) * 0.36;
      body.position.y = reducedMotion ? 0 : Math.abs(Math.sin(seconds * 17)) * 0.02 * Math.min(1, Math.abs(speed) / 6);
      body.visible = reducedMotion || run.hitCooldown === 0 || Math.floor(run.hitCooldown * 12) % 2 === 0;
      parcel.visible = run.carrying;

      cars.forEach((car, index) => {
        const data = run.cars[index];
        car.visible = Boolean(data);
        if (!data) return;
        const pose = carPose(data);
        car.position.set(pose.x, 0, pose.z);
        const turn = Math.atan2(Math.sin(pose.heading - car.rotation.y), Math.cos(pose.heading - car.rotation.y));
        car.rotation.y += turn * (passed ? Math.min(1, passed * 9) : 1);
      });

      const stop = target(run);
      beacon.visible = Boolean(stop) && run.status === "running";
      compass.visible = beacon.visible;
      if (stop) {
        beacon.position.set(stop.x, 0, stop.z);
        const color = run.carrying ? 0x7dffb0 : 0xffd34d;
        beaconPaint.color.setHex(color);
        compassPaint.color.setHex(color);
        (pin.material as MeshBasicMaterial).color.setHex(color);
        if (!reducedMotion) {
          pin.position.y = 5.6 + Math.sin(seconds * 3.4) * 0.35;
          pin.rotation.y = seconds * 1.6;
        }
        const view = follow ?? heading;
        compass.position.set(x, 2.85, z);
        compass.rotation.set(-0.75, view, 0, "YXZ");
        needle.rotation.y = Math.atan2(stop.x - x, stop.z - z) - view;
      }
      light(run);

      // Máy quay theo sau và quay chậm hơn xe một nhịp, không chui vào nhà.
      if (follow === undefined || reducedMotion) follow = heading;
      follow += Math.atan2(Math.sin(heading - follow), Math.cos(heading - follow)) * Math.min(1, passed * 4.5);
      const eye = keepOnStreet(x - Math.sin(follow) * 7.4, z - Math.cos(follow) * 7.4, 0.8);
      camera.position.set(eye.x, 4.5, eye.z);
      camera.lookAt(x + Math.sin(follow) * 4.5, 1.3, z + Math.cos(follow) * 4.5);
      if (rain) {
        rain.visible = !reducedMotion;
        rain.position.set(x, -((seconds * 15) % 3.77), z);
      }
      renderer.render(scene, camera);
    },
    dispose() {
      observer.disconnect();
      const seen = new Set<{ dispose(): void }>();
      scene.traverse((object) => {
        if (!(object instanceof Mesh || object instanceof LineSegments)) return;
        seen.add(object.geometry);
        for (const material of [object.material].flat()) seen.add(material as Material);
        if (object instanceof InstancedMesh) object.dispose();
      });
      for (const resource of [...seen, ...textures, glow, blob]) resource.dispose();
      renderer.dispose();
    },
  };
  observer.observe(canvas);
  resize();
  return api;
}
