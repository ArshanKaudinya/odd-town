/** The house without its front: a floor, three walls and a door, with papers and coverings of any kind. */
import * as THREE from "three";
import { CELL, ROOM } from "../../src/room.ts";
import type { Triple } from "../carving.ts";
import { Carving } from "../carving.ts";
import { BRASS, WOOD } from "../houses.ts";
import { discard } from "../solids.ts";
import { tileOf, type Floor, type Paper } from "./coverings.ts";
import { CEILING, HALF_DEEP, HALF_WIDE, SIDES } from "./craft.ts";
import type { Spot } from "./ways.ts";

/** Where the floor ends in front, one row behind the furniture. */
export const FRONT = HALF_DEEP + CELL;
const [THICK, TRIM, DEEP] = [0.16, "#fbf6ea", FRONT + HALF_DEEP];
/** Whoever comes in stands here first. */
export const DOORSTEP: Spot = { x: -HALF_WIDE + CELL / 2, z: HALF_DEEP + CELL / 2 };
const [DOOR_WIDE, DOOR_HIGH, DOOR_Z] = [0.86, 2.05, FRONT - 0.56];

/** A sheet that shows its covering in its true size, seen from one side only. */
const sheet = (wide: number, high: number, turn: Triple, at: Triple, paint: THREE.MeshToonMaterial) => {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), paint.clone());
  mesh.rotation.set(...turn);
  mesh.position.set(...at);
  mesh.receiveShadow = true;
  return { mesh, wide, high };
};
type Sheet = ReturnType<typeof sheet>;
const papered = ({ mesh, wide, high }: Sheet, covering: Paper | Floor, most: number) => {
  const { canvas, wide: across, high: up } = tileOf(covering);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(wide / across, high / up);
  map.anisotropy = most;
  mesh.material.map?.dispose();
  mesh.material.map = map;
  mesh.material.needsUpdate = true;
};

export const createShell = (paint: THREE.MeshToonMaterial, sharpness: number) => {
  const plain = paint.clone();
  plain.vertexColors = false;
  const middle = (FRONT - HALF_DEEP) / 2;
  const floor = sheet(ROOM.wide * CELL, DEEP, [-Math.PI / 2, 0, 0], [0, 0, middle], plain);
  const walls = [
    sheet(ROOM.wide * CELL, CEILING, [0, 0, 0], [0, CEILING / 2, -HALF_DEEP], plain),
    ...SIDES.map((x) => sheet(DEEP, CEILING, [0, (-x * Math.PI) / 2, 0], [x * HALF_WIDE, CEILING / 2, middle], plain)),
  ];
  const to = Carving.start();
  const wide = HALF_WIDE * 2 + THICK * 2;
  /** What it stands on, the tops of the walls, and the boards along the floor. */
  to.crate(WOOD, [wide, 0.24, DEEP + THICK], [0, -0.13, middle - THICK / 2], { bevel: 0.03 }).crate(TRIM, [wide, 0.12, THICK], [0, CEILING + 0.05, -HALF_DEEP - THICK / 2], { bevel: 0.02 }).slab(TRIM, [HALF_WIDE * 2, 0.14, 0.035], [0, 0.07, -HALF_DEEP + 0.018]);
  for (const x of SIDES) {
    to.crate(TRIM, [THICK, 0.12, DEEP], [x * (HALF_WIDE + THICK / 2), CEILING + 0.05, middle], { bevel: 0.02 }).crate(TRIM, [THICK, CEILING + 0.1, 0.1], [x * (HALF_WIDE + THICK / 2), CEILING / 2, FRONT - 0.03], { bevel: 0.02 });
    const [from, until] = [-HALF_DEEP, x < 0 ? DOOR_Z - DOOR_WIDE / 2 - 0.08 : FRONT];
    to.slab(TRIM, [0.035, 0.14, until - from], [x * (HALF_WIDE - 0.018), 0.07, (from + until) / 2]);
  }
  /** What is outside is somebody else's business. */
  to.slab("#ffe7b0", [0.02, DOOR_HIGH, DOOR_WIDE], [-HALF_WIDE + 0.012, DOOR_HIGH / 2, DOOR_Z], { bare: true, lit: true });
  for (const z of SIDES) to.crate(TRIM, [0.09, DOOR_HIGH + 0.08, 0.09], [-HALF_WIDE + 0.03, DOOR_HIGH / 2 + 0.04, DOOR_Z + z * (DOOR_WIDE / 2 + 0.03)], { bevel: 0.015 });
  to.crate(TRIM, [0.11, 0.12, DOOR_WIDE + 0.24], [-HALF_WIDE + 0.03, DOOR_HIGH + 0.08, DOOR_Z], { bevel: 0.02 });
  const frame = to.done();
  const leaf = Carving.start();
  leaf.crate("#3f8f8a", [0.06, DOOR_HIGH, DOOR_WIDE], [0, DOOR_HIGH / 2, DOOR_WIDE / 2], { bevel: 0.012 }).ball(BRASS, [0.09, 0.09, 0.09], [0.06, 0.95, DOOR_WIDE - 0.12], { sides: 7 }).slab(BRASS, [0.02, 0.05, 0.28], [0.035, 1.12, DOOR_WIDE / 2], { bare: true });
  for (const y of [0.55, 1.58]) leaf.slab("#357a76", [0.02, 0.62, DOOR_WIDE - 0.26], [0.028, y, DOOR_WIDE / 2], { bare: true });
  const door = leaf.done();
  door.position.set(-HALF_WIDE + 0.05, 0.01, DOOR_Z - DOOR_WIDE / 2);
  /** Nobody wants the shadow of a wall across the bed. */
  for (const one of [...frame.children, ...door.children]) one.castShadow = false;
  const root = new THREE.Group().add(floor.mesh, ...walls.map(({ mesh }) => mesh), frame, door);
  const shown = { paper: "", floor: "" };
  return {
    root,
    cover: (paper: Paper, covering: Floor) => {
      const [onWalls, onFloor] = [JSON.stringify(paper), JSON.stringify(covering)];
      if (shown.paper !== onWalls) for (const wall of walls) papered(wall, paper, sharpness);
      if (shown.floor !== onFloor) papered(floor, covering, sharpness);
      const hasChanged = shown.paper !== onWalls || shown.floor !== onFloor;
      Object.assign(shown, { paper: onWalls, floor: onFloor });
      return hasChanged;
    },
    /** From 0 to 1. It opens into the room. */
    open: (by: number) => { door.rotation.y = by * 1.75; },
    close: () => { for (const { mesh } of [floor, ...walls]) { mesh.material.map?.dispose(); mesh.material.dispose(); } plain.dispose(); discard(root); },
  };
};
export type Shell = ReturnType<typeof createShell>;
