/** Building kit for the 3D looks: textured blocks, houses, trees and street props. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { FONT } from "../overlay.ts";
import { PALETTE as P } from "../scene.ts";
import { CARD, cartoonCard, type CardLook } from "./cartoon.ts";
import { setInkRole } from "./lens.ts";
import { PLAYERS, type Player } from "./moment.ts";
import { canvas, random } from "./paint.ts";

export interface Surface { readonly material: THREE.Material; /** World units covered by one texture repeat. */ readonly tile: number }

export const texture = (image: HTMLCanvasElement, color = true) => {
  const t = new THREE.CanvasTexture(image);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

export interface Kit {
  readonly trim: Surface; readonly timber: Surface; readonly door: Surface; readonly dark: Surface;
  readonly litGlass: THREE.Material; readonly metal: THREE.Material; readonly bevel: number;
  readonly wall: (color: string, seed: number) => Surface;
  readonly roof: (color: string, seed: number) => Surface;
  readonly paint: (color: string) => THREE.Material;
}

/** Projects the texture along each face's main axis so it never stretches. */
const wrap = (geometry: THREE.BufferGeometry, tile: number) => {
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    const [nx, ny, nz] = [Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i))];
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const [u, v] = ny > nx && ny > nz ? [x, z] : nx > nz ? [z, y] : [x, y];
    uv.set([u / tile, v / tile], i * 2);
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geometry;
};

type Place = readonly [x: number, y: number, z: number];
export const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material, [x, y, z]: Place = [0, 0, 0]) => {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
};
export const block = (w: number, h: number, d: number, { material, tile }: Surface, place: Place, bevel = 0) =>
  mesh(wrap(bevel ? new RoundedBoxGeometry(w, h, d, 3, Math.min(bevel, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d), tile), material, place);

export const gable = (w: number, h: number, d: number, { material, tile }: Surface, place: Place) => {
  const shape = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
  return mesh(wrap(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), tile), material, place);
};

export const sign = (text: string, w: number, h: number, ground: string, ink: string) => {
  const image = canvas(1024, Math.round((1024 * h) / w), (g) => {
    g.fillStyle = ground;
    g.fillRect(0, 0, 1024, g.canvas.height);
    g.strokeStyle = ink;
    g.lineWidth = 10;
    g.strokeRect(18, 18, 988, g.canvas.height - 36);
    let size = g.canvas.height * 0.74;
    g.font = `${size}px "${FONT}"`;
    size *= Math.min(1, 900 / g.measureText(text).width);
    g.font = `${size}px "${FONT}"`;
    g.fillStyle = ink;
    g.textAlign = "center";
    g.fillText(text, 512, g.canvas.height / 2 + size * 0.36);
  });
  return new THREE.MeshLambertMaterial({ map: texture(image) });
};

export const windowAt = (kit: Kit, group: THREE.Group, x: number, y: number, z: number, w = 0.8, h = 1.1, shutters?: string) => {
  const b = kit.bevel * 0.5;
  group.add(block(w + 0.24, h + 0.24, 0.14, kit.trim, [x, y, z + 0.04], b), mesh(new THREE.BoxGeometry(w, h, 0.06), kit.litGlass, [x, y, z + 0.11]));
  group.add(block(0.07, h, 0.08, kit.trim, [x, y, z + 0.13]), block(w, 0.07, 0.08, kit.trim, [x, y + 0.08, z + 0.13]), block(w + 0.42, 0.13, 0.32, kit.trim, [x, y - h / 2 - 0.12, z + 0.12], b));
  if (shutters) for (const side of [-1, 1]) group.add(mesh(new THREE.BoxGeometry(0.34, h + 0.16, 0.08), kit.paint(shutters), [x + side * (w / 2 + 0.32), y, z + 0.08]));
};

export interface HouseLook { readonly w: number; readonly h: number; readonly wall: string; readonly roof: string; readonly shutters: string; readonly shop?: string; readonly seed: number }
export const house = (kit: Kit, { w, h, wall, roof, shutters, shop, seed }: HouseLook) => {
  const group = new THREE.Group();
  const d = 3.2;
  const front = d / 2;
  const rise = w * 0.55;
  const walls = kit.wall(wall, seed);
  group.add(block(w, h, d, walls, [0, h / 2, 0], kit.bevel), gable(w, rise, d, walls, [0, h - 0.02, 0]), block(w + 0.16, 0.5, d + 0.16, kit.dark, [0, 0.25, 0], kit.bevel));
  const slope = Math.atan2(rise, w / 2);
  const length = Math.hypot(rise, w / 2) + 0.45;
  for (const side of [-1, 1]) {
    const slab = block(length, 0.18, d + 0.7, kit.roof(roof, seed + side), [side * (w / 4 + 0.13), h + rise / 2 - 0.02, 0], kit.bevel * 0.6);
    slab.rotation.z = -side * slope;
    group.add(slab);
  }
  for (const y of [h - 0.05, h * 0.52]) group.add(block(w + 0.1, 0.17, 0.16, kit.timber, [0, y, front + 0.04], kit.bevel * 0.4));
  for (const x of [-w / 2 + 0.08, w / 2 - 0.08]) group.add(block(0.18, h, 0.18, kit.timber, [x, h / 2, front + 0.03], kit.bevel * 0.4));
  for (const x of [-w / 4, w / 4]) windowAt(kit, group, x, h * 0.76, front, 0.72, 0.95, shutters);
  windowAt(kit, group, 0, h + rise * 0.36, front, 0.5, 0.55);
  group.add(block(1.2, 2, 0.14, kit.trim, [w / 4, 1, front + 0.05], kit.bevel * 0.5), block(0.94, 1.84, 0.1, kit.door, [w / 4, 0.92, front + 0.12]));
  if (shop) {
    windowAt(kit, group, -w / 5, 1.2, front, 1.5, 1);
    group.add(mesh(new THREE.BoxGeometry(w * 0.78, 0.5, 0.12), sign(shop, w * 0.78, 0.5, P.cream, P.heroTrim), [0, h * 0.52 + 0.02, front + 0.16]));
    const stripes = 8;
    for (let i = 0; i < stripes; i++) {
      const strip = mesh(new THREE.BoxGeometry((w * 0.9) / stripes, 0.07, 1), kit.paint(i % 2 ? P.cream : P.heroTrim), [-w * 0.45 + ((i + 0.5) * w * 0.9) / stripes, 1.98, front + 0.45]);
      strip.rotation.x = 0.42;
      group.add(strip);
    }
  } else windowAt(kit, group, -w / 4, 1.25, front, 0.72, 0.95, shutters);
  group.add(block(0.55, 1.5, 0.55, walls, [-w * 0.27, h + rise * 0.72, -0.5], kit.bevel));
  return group;
};

export const clock = (kit: Kit, radius: number, place: Place) => {
  const group = new THREE.Group();
  const disc = (r: number, depth: number, material: THREE.Material, z: number) => mesh(new THREE.CylinderGeometry(r, r, depth, 40).rotateX(Math.PI / 2), material, [0, 0, z]);
  group.add(disc(radius * 1.18, 0.16, kit.paint(P.butter), 0), disc(radius, 0.1, kit.paint("#fff6e6"), 0.07));
  for (const [w, h, x, y] of [[0.08, radius * 0.72, 0, radius * 0.3], [radius * 0.5, 0.08, radius * 0.2, 0]] as const) group.add(mesh(new THREE.BoxGeometry(w, h, 0.05), kit.paint(P.ink), [x, y, 0.15]));
  for (let i = 0; i < 12; i++) group.add(mesh(new THREE.BoxGeometry(0.05, 0.05, 0.04), kit.paint(P.ink), [Math.sin((i * Math.PI) / 6) * radius * 0.84, Math.cos((i * Math.PI) / 6) * radius * 0.84, 0.13]));
  group.position.set(...place);
  return group;
};

export const townHall = (kit: Kit, wall: string, roof: string) => {
  const group = new THREE.Group();
  const [w, h, d] = [7.4, 4.7, 3.4];
  const front = d / 2;
  const walls = kit.wall(wall, 90);
  group.add(block(w, h, d, walls, [0, h / 2, 0], kit.bevel), block(w + 0.8, 0.3, d + 1.7, kit.trim, [0, 0.15, 0.5], kit.bevel), block(w + 1.4, 0.16, d + 2.5, kit.trim, [0, 0.08, 0.6], kit.bevel));
  for (const x of [-0.72, 0.72]) {
    group.add(block(1.34, 2.6, 0.16, kit.trim, [x, 1.5, front + 0.04], kit.bevel * 0.6), block(1.08, 2.32, 0.12, kit.door, [x, 1.42, front + 0.12]));
    group.add(mesh(new THREE.SphereGeometry(0.075, 14, 10), kit.metal, [x * 0.45, 1.4, front + 0.24]));
  }
  for (const x of [-2.6, 2.6]) windowAt(kit, group, x, 2.2, front, 0.95, 1.7);
  for (const x of [-3.4, -1.68, 1.68, 3.4]) {
    group.add(mesh(new THREE.CylinderGeometry(0.2, 0.24, h - 0.7, 20), kit.trim.material, [x, 0.3 + (h - 0.7) / 2, front + 0.75]));
    for (const y of [0.42, h - 0.38]) group.add(block(0.66, 0.24, 0.66, kit.trim, [x, y, front + 0.75], kit.bevel * 0.7));
  }
  group.add(block(w + 0.5, 0.42, d + 1.5, kit.trim, [0, h - 0.05, 0.42], kit.bevel), gable(w + 0.3, 2.3, d + 1.1, walls, [0, h + 0.14, 0.42]));
  const slope = Math.atan2(2.3, w / 2 + 0.15);
  for (const side of [-1, 1]) {
    const slab = block(4.75, 0.24, d + 1.8, kit.roof(roof, 93 + side), [side * 2.02, h + 1.37, 0.42], kit.bevel);
    slab.rotation.z = -side * slope;
    group.add(slab);
  }
  group.add(clock(kit, 0.62, [0, h + 0.98, 0.42 + (d + 1.1) / 2 + 0.05]));
  group.add(mesh(new THREE.BoxGeometry(3.1, 0.66, 0.14), sign("TOWN HALL", 3.1, 0.66, P.ink, P.butter), [0, h - 0.62, front + 0.9]));
  return group;
};

export const lamp = (kit: Kit, bulb: THREE.Material, place: Place) => {
  const group = new THREE.Group();
  group.add(mesh(new THREE.CylinderGeometry(0.055, 0.08, 2.7, 12), kit.metal, [0, 1.35, 0]), mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.24, 12), kit.metal, [0, 0.12, 0]));
  group.add(mesh(new THREE.CylinderGeometry(0.23, 0.15, 0.42, 6), bulb, [0, 2.92, 0]), mesh(new THREE.ConeGeometry(0.33, 0.26, 6), kit.metal, [0, 3.26, 0]));
  group.position.set(...place);
  return group;
};

export const barrel = (kit: Kit, place: Place, size = 1) => {
  const group = new THREE.Group();
  const profile = [[0, 0], [0.27, 0], [0.35, 0.3], [0.35, 0.5], [0.27, 0.8], [0, 0.8]].map(([x, y]) => new THREE.Vector2(x, y));
  group.add(mesh(wrap(new THREE.LatheGeometry(profile, 22), kit.timber.tile * 0.5), kit.timber.material));
  for (const y of [0.17, 0.63]) group.add(mesh(new THREE.TorusGeometry(0.325, 0.026, 8, 26).rotateX(Math.PI / 2), kit.metal, [0, y, 0]));
  group.position.set(...place);
  group.scale.setScalar(size);
  return group;
};

export const bunting = (kit: Kit, from: THREE.Vector3, to: THREE.Vector3, flags: number, sag: number) => {
  const group = new THREE.Group();
  const curve = new THREE.QuadraticBezierCurve3(from, from.clone().add(to).multiplyScalar(0.5).setY((from.y + to.y) / 2 - sag * 2), to);
  group.add(mesh(new THREE.TubeGeometry(curve, 40, 0.016, 5), kit.paint(P.ink)));
  const colors = [P.coral, P.butter, P.teal, P.cream, P.violet];
  for (let i = 0; i < flags; i++) {
    const at = curve.getPoint((i + 0.5) / flags);
    const shape = new THREE.Shape([new THREE.Vector2(-0.17, 0), new THREE.Vector2(0, -0.42), new THREE.Vector2(0.17, 0)]);
    group.add(mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false }), kit.paint(colors[i % colors.length]!), [at.x, at.y, at.z]));
  }
  return group;
};

/** Leaves or blades scattered as thousands of small triangles. */
export const scatter = (count: number, seed: number, geometry: THREE.BufferGeometry, material: THREE.Material, put: (next: () => number, dummy: THREE.Object3D) => THREE.Color) => {
  const instances = new THREE.InstancedMesh(geometry, material, count);
  const next = random(seed);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    const color = put(next, dummy);
    dummy.updateMatrix();
    instances.setMatrixAt(i, dummy.matrix);
    instances.setColorAt(i, color);
  }
  instances.castShadow = instances.receiveShadow = true;
  return instances;
};

const blob = (() => {
  let map: THREE.Texture | undefined;
  return () => (map ??= texture(canvas(128, 128, (g) => {
    const fade = g.createRadialGradient(64, 64, 6, 64, 64, 62);
    fade.addColorStop(0, "rgba(40,16,60,0.6)");
    fade.addColorStop(1, "rgba(40,16,60,0)");
    g.fillStyle = fade;
    g.fillRect(0, 0, 128, 128);
  })));
})();

export interface CastLook extends CardLook { readonly light: string; readonly farLight: string; readonly brightness: number; readonly floor: number }
export const placeCast = (scene: THREE.Scene, camera: THREE.Camera, look: CastLook, move: (player: Player) => Player = (p) => p) => {
  for (const player of PLAYERS.map(move)) {
    const map = texture(cartoonCard(player, look));
    const material = new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, alphaToCoverage: true, color: new THREE.Color(player.z < -1 ? look.farLight : look.light).multiplyScalar(look.brightness), side: THREE.DoubleSide });
    const card = mesh(new THREE.PlaneGeometry(CARD.width, CARD.height).translate(0, CARD.height / 2 - CARD.ground, 0), material, [player.x, look.floor, player.z]);
    card.rotation.y = Math.atan2(camera.position.x - player.x, camera.position.z - player.z);
    setInkRole(card, "card");
    const contact = mesh(new THREE.PlaneGeometry(1.25 * player.height, 0.6 * player.height).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blob(), transparent: true, depthWrite: false }), [player.x, look.floor + 0.012, player.z + 0.02]);
    contact.castShadow = false;
    setInkRole(contact, "ignored");
    scene.add(card, contact);
  }
};

export const sunlight = (color: string, strength: number, from: Place, reach: number, softness: number) => {
  const sun = new THREE.DirectionalLight(color, strength);
  sun.position.set(...from);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 90 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = softness;
  return sun;
};

/** The sky is painted straight onto the frame, behind everything. */
export const paintedSky = (draw: Parameters<typeof canvas>[2]) => texture(canvas(1080, 1920, draw));
export const puff = (g: CanvasRenderingContext2D, x: number, y: number, size: number, light: string, shade: string, seed: number) => {
  const next = random(seed);
  const lobes = Array.from({ length: 9 }, (_, i) => ({ dx: (i / 8 - 0.5) * 2.6, dy: -Math.sin((i / 8) * Math.PI) * 0.7 * (0.6 + next() * 0.6), r: 0.38 + next() * 0.3 }));
  for (const [color, drop] of [[shade, 0.16], [light, 0]] as const) {
    g.fillStyle = color;
    g.beginPath();
    for (const { dx, dy, r } of lobes) { g.moveTo(x + dx * size, y + (dy + drop) * size); g.arc(x + dx * size, y + (dy + drop) * size, r * size, 0, 7); }
    g.rect(x - 1.3 * size, y + (drop - 0.1) * size, 2.6 * size, 0.42 * size);
    g.fill();
  }
};
