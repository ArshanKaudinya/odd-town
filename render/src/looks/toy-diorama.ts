import * as THREE from "three";
import { develop } from "./lens.ts";
import { cobbles, grit, planks, roofTiles } from "./paint.ts";
import { barrel, block, bunting, house, lamp, mesh, paintedSky, placeCast, scatter, sunlight, texture, townHall, type Kit, type Surface } from "./set.ts";

/** A handmade model town on somebody's desk, photographed with a close-up lens. */
export const toyDiorama = (renderer: THREE.WebGLRenderer) => {
  const scene = new THREE.Scene();
  scene.background = paintedSky((g) => {
    const fade = g.createLinearGradient(0, 0, 0, 1000);
    fade.addColorStop(0, "#2b1c33");
    fade.addColorStop(1, "#8a5347");
    g.fillStyle = fade;
    g.fillRect(0, 0, 1080, 1920);
  });
  const bump = texture(grit(4, 1), false);
  const moulded = (color: string, map?: HTMLCanvasElement) => new THREE.MeshStandardMaterial({ color: map ? "#ffffff" : color, map: map ? texture(map) : null, bumpMap: bump, bumpScale: 1.1, roughness: 0.78 });
  const paint = (color: string) => moulded(color);
  const card = (color: string): Surface => ({ material: paint(color), tile: 2 });
  scene.add(new THREE.HemisphereLight("#ffe6d0", "#6b4a63", 1.25), sunlight("#ffcf94", 4.6, [13, 15, 9], 17, 5));
  const fill = new THREE.DirectionalLight("#ffc48f", 0.75);
  fill.position.set(-6, 6, 14);
  scene.add(fill);
  const kit: Kit = {
    trim: card("#fff0d6"), timber: { material: moulded("", planks("#b97a4c", 3)), tile: 1.5 }, door: { material: moulded("", planks("#2a9d8f", 4)), tile: 1.4 }, dark: card("#c9a98f"),
    litGlass: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffc65c").multiplyScalar(1.7) }), metal: new THREE.MeshStandardMaterial({ color: "#4a3c4f", roughness: 0.45 }), bevel: 0.13,
    wall: card, roof: (color, seed) => ({ material: moulded("", roofTiles(color, seed)), tile: 2.4 }), paint,
  };
  scene.add(block(60, 0.5, 60, { material: new THREE.MeshStandardMaterial({ map: texture(planks("#a5673f", 31)), roughness: 0.42 }), tile: 17 }, [0, -1.25, -6]));
  scene.add(block(17, 0.9, 17.4, { material: moulded("", planks("#d9a56b", 8)), tile: 5 }, [0, -0.55, -5.4], 0.22), block(16.4, 0.12, 16.8, card("#86ab4e"), [0, -0.06, -5.4], 0.05));
  scene.add(block(6.4, 0.12, 15.6, { material: moulded("", cobbles("#ecd2ad", 12, "#b98f74")), tile: 2.6 }, [0, 0, -4.9], 0.05));
  scene.add(scatter(26000, 5, new THREE.ConeGeometry(0.022, 0.13, 3), new THREE.MeshStandardMaterial({ roughness: 1 }), (next, d) => {
    const side = next() > 0.5 ? 1 : -1;
    d.position.set(side * (3.25 + next() * 4.8), 0.05, -13.4 + next() * 16);
    d.rotation.set(next() - 0.5, next() * 6, next() - 0.5);
    return new THREE.Color("#5f8f3a").lerp(new THREE.Color("#c3cf62"), next());
  }));
  const hall = townHall(kit, "#f8dcae", "#8a5cc2");
  hall.position.set(0, 0.04, -8.4);
  hall.scale.setScalar(0.74);
  scene.add(hall);
  for (const [x, z, turn, look] of [
    [-5.9, -7.4, 0.5, { w: 3.9, h: 4, wall: "#ee7a66", roof: "#b04a52", shutters: "#fff0d6", shop: "BAKERY", seed: 1 }],
    [5.9, -7.6, -0.5, { w: 3.9, h: 4.6, wall: "#f6c453", roof: "#2a9d8f", shutters: "#ee7a66", seed: 2 }],
    [-6, -2, 1.35, { w: 3.7, h: 3.7, wall: "#7cc0b5", roof: "#4f5fa8", shutters: "#f6c453", seed: 3 }],
    [6.1, -2.1, -1.35, { w: 3.7, h: 3.9, wall: "#f3a6ad", roof: "#8a5cc2", shutters: "#2a9d8f", shop: "BOOKS", seed: 4 }],
  ] as const) {
    const home = house(kit, look);
    home.position.set(x, 0, z);
    home.rotation.y = turn;
    home.scale.setScalar(0.82);
    scene.add(home);
  }
  const moss = new THREE.MeshStandardMaterial({ roughness: 1, bumpMap: bump, bumpScale: 5 });
  for (const [x, z, size, seed] of [[-3.7, -5.4, 0.8, 1], [3.8, -5.2, 0.9, 2], [-3.75, 0.7, 0.62, 3], [3.9, 0.3, 0.7, 4], [-7.3, -11.6, 1.2, 5], [7.4, -11.8, 1.3, 6]] as const) {
    scene.add(mesh(new THREE.CylinderGeometry(0.1 * size, 0.13 * size, 1.3 * size, 10), kit.timber.material, [x, 0.65 * size, z]));
    scene.add(scatter(420, seed, new THREE.IcosahedronGeometry(0.17 * size, 1), moss, (next, d) => {
      const direction = new THREE.Vector3(next() - 0.5, next() - 0.5, next() - 0.5).normalize().multiplyScalar(0.55 + next() * 0.3);
      d.position.set(x + direction.x * size, 1.95 * size + direction.y * size * 1.05, z + direction.z * size);
      return new THREE.Color("#55833a").lerp(new THREE.Color("#b5c758"), next());
    }));
  }
  const bulb = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd980").multiplyScalar(3) });
  scene.add(lamp(kit, bulb, [-2.6, 0.05, -3.6]), lamp(kit, bulb, [2.65, 0.05, -5]), barrel(kit, [-2.35, 0.06, -1.9], 0.9), barrel(kit, [2.5, 0.06, -1.7], 0.9));
  scene.add(bunting(kit, new THREE.Vector3(-4.4, 4.2, -4.6), new THREE.Vector3(4.6, 4.3, -4.8), 13, 0.7));

  const glazed = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.35 });
  const penPot = new THREE.Group();
  penPot.add(mesh(new THREE.CylinderGeometry(2.1, 2, 4.6, 40), glazed("#f2e4cc")), mesh(new THREE.CylinderGeometry(2.14, 2.1, 1, 40), glazed("#ee6c5b"), [0, 0.7, 0]));
  for (const [x, lean, color] of [[-0.9, 0.2, "#f7c23c"], [0.6, -0.16, "#4fa8c9"]] as const) {
    const pencil = new THREE.Group();
    pencil.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 6, 6), glazed(color)), mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.6, 20), glazed("#c9ced6"), [0, 3.2, 0]), mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.7, 20), glazed("#f59aa2"), [0, 3.8, 0]));
    pencil.position.set(x, 2.6, 0);
    pencil.rotation.z = lean;
    penPot.add(pencil);
  }
  penPot.position.set(4.5, 1.9, -18);
  scene.add(penPot);
  for (let i = 0; i < 16; i++) scene.add(mesh(new THREE.SphereGeometry(0.34, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(["#ffc46b", "#ff9a5c", "#ffe2a8"][i % 3]!).multiplyScalar(5) }), [-17 + ((i * 7.3) % 34), 5.5 + ((i * 3.7) % 9), -40]));

  const camera = new THREE.PerspectiveCamera(33, 1080 / 1920, 0.1, 200);
  camera.position.set(0.7, 5.5, 14.2);
  camera.lookAt(0.12, 1.5, -1);
  camera.updateMatrixWorld();
  placeCast(scene, camera, { paperEdge: true, light: "#fff1df", farLight: "#f4dcc6", brightness: 1.22, floor: 0.06 }, (p) => (p.z < -1 ? { ...p, x: 1.2, z: -4 } : p));
  develop(renderer, scene, camera, { inkWidth: 0, contactShade: 0.95, focus: 15, aperture: 40, maxBlur: 26, glow: 0.5, exposure: 0.86, saturation: 1.16, contrast: 1.05, shadowTint: "#120610", vignette: 0.5 });
};
