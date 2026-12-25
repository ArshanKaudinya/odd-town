/** Builds the town a street at a time: the ground, the houses people live in, the plots nobody has taken, and what stands in between. */
import * as THREE from "three";
import { COLORS } from "../../render/src/colors.ts";
import { house, pine, readyMade, tree } from "../../render/src/design/ready-made.ts";
import { scaled } from "../../render/src/design/block.ts";
import { designOf } from "../../render/src/design/thing.ts";
import type { ReadyMade } from "../../render/src/story-spec.ts";
import { chanceFor } from "../src/chance.ts";
import { RESIDENTS, type Resident } from "../src/residents.ts";
import { FRONT, HOUSE_WIDTH, isTurned, LENGTH, LOTS, plotId, plotOf, PLOTS, plotX, stretchName, STRIDE, workspotOf } from "../src/street.ts";
import { BETWEEN_STREETS, CORNER, onMap, streetZ } from "./map.ts";
import { discard, fromBlocks, Solids } from "./solids.ts";
import { remove, touchable, type Touchable } from "./touch.ts";

const [GRASS, EARTH, ROAD, SLAB, WOOD, STONE, CHALK] = ["#9dbb68", "#7d5a41", "#cbb797", "#dcc9a3", "#8a5a43", "#cdbfa6", "#fbf3e0"];
const [LEFT, RIGHT, BEFORE, BEHIND] = [-CORNER - 3.5, LENGTH + CORNER + 3.5, 10, 9];
const HOUSE_Z = FRONT - 1.5;
const SLABS_A_STREET = 210;

const slabs = (z: number) => {
  const shape = new THREE.CapsuleGeometry(0.17, 0.8, 2, 8).rotateZ(Math.PI / 2).scale(1, 0.07, 1);
  const mesh = new THREE.InstancedMesh(shape, new THREE.MeshLambertMaterial({ color: SLAB }), SLABS_A_STREET);
  const chance = chanceFor("slabs", z);
  for (let i = 0; i < SLABS_A_STREET; i++) mesh.setMatrixAt(i, new THREE.Matrix4().makeScale(chance.between(0.6, 1.3), 1, 1).setPosition(chance.between(-3, LENGTH + 3), 0.035, z - 2.5 + Math.floor(chance.between(0, 9)) * 0.66));
  mesh.receiveShadow = true;
  return mesh;
};
export const groundFor = (streets: number) => {
  const [back, front] = [streetZ(streets - 1) - BEHIND, BEFORE];
  const [middle, depth, width, centre] = [(back + front) / 2, front - back, RIGHT - LEFT, (LEFT + RIGHT) / 2];
  const solids = new Solids().box(GRASS, [width, 1.2, depth], [centre, -0.62, middle], { radius: 0.5 }).box(EARTH, [width - 0.5, 2.6, depth - 0.5], [centre, -2.1, middle], { radius: 0.5 });
  for (let stretch = 0; stretch < streets; stretch++) {
    solids.box(ROAD, [LENGTH + CORNER * 2 + 1, 0.06, 6.4], [LENGTH / 2, 0, streetZ(stretch) + 0.2], { radius: 0.03, bare: true });
    if (stretch) solids.box(ROAD, [4.4, 0.055, BETWEEN_STREETS], [isTurned(stretch) ? LENGTH + CORNER + 0.4 : -CORNER - 0.4, 0, streetZ(stretch - 0.5) + 0.2], { radius: 0.027, bare: true });
  }
  const ground = solids.done();
  ground.children.forEach((one) => { one.castShadow = false; });
  return ground;
};

const glow = (() => {
  let made: THREE.MeshBasicMaterial | undefined;
  return () => {
    if (made) return made;
    const canvas = Object.assign(document.createElement("canvas"), { width: 128, height: 128 });
    const pen = canvas.getContext("2d")!;
    const light = pen.createRadialGradient(64, 64, 4, 64, 64, 62);
    light.addColorStop(0, "rgba(255,214,130,.95)"); light.addColorStop(0.45, "rgba(255,190,110,.42)"); light.addColorStop(1, "rgba(255,170,90,0)");
    pen.fillStyle = light; pen.fillRect(0, 0, 128, 128);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return (made = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  };
})();
/** The pools of light under the lamps. */
export const lightLamps = (lamps: number) => { glow().opacity = lamps * 0.5; glow().visible = lamps > 0.05; };

const standing = (blocks: Parameters<typeof fromBlocks>[0], x: number, z: number) => { const group = new THREE.Group().add(fromBlocks(blocks)); group.position.set(x, 0, z); return group; };
const treeAt = (id: string, x: number, z: number, size: number, isPine = false) => touchable("tree", id, standing(isPine ? pine(size * 1.6) : tree(size * 1.6), x, z), [2 * size, 3.6 * size, 2 * size]);
const propAt = (id: string, name: ReadyMade, x: number, z: number, color?: string, size = 1) => {
  const { blocks, height } = designOf(name, readyMade(name, color, ""));
  const root = standing(size === 1 ? blocks : scaled(blocks, size), x, z);
  if (name === "street-lamp") { const pool = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4), glow()); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.075, 0.7); pool.renderOrder = 2; root.add(pool); }
  return touchable("prop", id, root, [1.4, height * size, 1]);
};
interface HousePlan { readonly wall: string; readonly roof: string; readonly width: number; readonly height: number; readonly sign: string }
const houseAt = (who: string, label: string, x: number, z: number, { wall, roof, width, height, sign }: HousePlan, falls = false) => {
  const root = standing(house({ wall, roof, width, height, text: sign }), x, z + HOUSE_Z);
  const extras = new Solids().box(WOOD, [0.5, 1.3, 0.5], [width * 0.2, height + width * 0.34, -0.35]).box(STONE, [1.7, 0.16, 0.7], [sign ? width / 4 : 0, 0.08, 1.8]);
  for (const side of [-1, 1]) extras.box("#efe6d2", [0.06, 1, 0.8], [(side * width) / 2, height * 0.62, 0], { bare: true }).box("#ffcf7a", [0.08, 0.8, 0.6], [(side * width) / 2, height * 0.62, 0], { bare: true, lit: true });
  root.add(extras.done());
  return touchable("house", who, root, [width, height + 1.6, 3], { name: label, falls });
};
const freePlotAt = (id: string, street: string, x: number, z: number) => {
  const chalk = new Solids();
  for (let i = 0; i < 6; i++) for (const side of [-1.55, 1.55]) chalk.box(CHALK, [0.44, 0.06, 0.12], [-2 + i * 0.8, 0.04, side], { bare: true });
  for (let i = 0; i < 5; i++) for (const side of [-2.3, 2.3]) chalk.box(CHALK, [0.12, 0.06, 0.4], [side, 0.04, -1.3 + i * 0.65], { bare: true });
  const root = new THREE.Group().add(chalk.done(), fromBlocks(designOf("signpost", readyMade("signpost", COLORS.tan, "FREE")).blocks));
  root.position.set(x, 0, z + HOUSE_Z);
  return touchable("plot", id, root, [4.6, 1.8, 3.1], { name: "Free plot", note: `Build here, ${street}` });
};

/** Whoever lives in one of the first houses, or works there. */
const keeperOf = (lot: string) => (RESIDENTS.find(({ home }) => home === lot) ?? RESIDENTS.find(({ work }) => work === lot))!.id;
const FLOWERS = ["#cf3f34", "#6f4a9e", "#e88132"] as const;
const mainStreet = (): Touchable[] => [
  ...LOTS.map((lot) => houseAt(keeperOf(lot.id), `${lot.name[0]!.toUpperCase()}${lot.name.slice(1)}`, lot.x, 0, lot)),
  ...LOTS.slice(1).map((lot, i) => { const [x, z] = [lot.x - lot.width / 2 - 0.75, FRONT + 0.4]; return i % 3 === 1 ? propAt(`lamp-${i}`, "street-lamp", x, z) : i % 3 === 2 ? treeAt(`tree-${i}`, x, z, 0.72) : propAt(`flowers-${i}`, "flowers", x, z, FLOWERS[(i / 3) % 3]); }),
  ...[LOTS[4]!, LOTS[8]!].map(({ x }, i) => propAt(`bench-${i}`, "bench", x - 1.3, FRONT + 0.9)),
  propAt("stand", "counter", workspotOf("stand").x, workspotOf("stand").z + 0.55, COLORS.yellow, 0.6),
];
const furtherStreet = (stretch: number): Touchable[] => {
  const [z, chance] = [streetZ(stretch), chanceFor("street", stretch)];
  return [...Array(PLOTS + 1).keys()].flatMap((i) => {
    const { x } = onMap(stretch * STRIDE + 1 + (i * (STRIDE - 2)) / PLOTS);
    if (chance.roll() < 0.3) return [];
    if ((i + stretch) % 3 === 0) return [propAt(`lamp-${stretch}-${i}`, "street-lamp", x, z - 2.5)];
    if ((i + stretch) % 3 === 1) return [treeAt(`tree-${stretch}-${i}`, x, z - 3.6, chance.between(0.6, 0.95), i % 2 === 1)];
    return [propAt(`flowers-${stretch}-${i}`, "flowers", x, z - 2.6, FLOWERS[i % 3])];
  });
};
const backTrees = (stretch: number): Touchable[] => [...Array(7).keys()].map((i) => { const chance = chanceFor("back-tree", stretch, i); return treeAt(`back-${stretch}-${i}`, -3 + i * 11 + chance.between(-3, 3), streetZ(stretch) - chance.between(7.6, 8.6), chance.between(0.7, 1.2), chance.roll() < 0.5); });

export interface Street { readonly stretch: number; readonly touchables: () => readonly Touchable[]; readonly root: THREE.Group; /** Builds and clears plots to match who lives here. */ readonly update: (homes: ReadonlyMap<string, Resident>) => void; readonly close: () => void }
export const buildStreet = (stretch: number): Street => {
  const root = new THREE.Group().add(slabs(streetZ(stretch)));
  const fixed = [...(stretch ? furtherStreet(stretch) : mainStreet()), ...backTrees(stretch)];
  const plots = new Map<string, { readonly key: string; readonly touchable: Touchable }>();
  root.add(...fixed.map((one) => one.root));
  let isOpen = false;
  return {
    stretch, root, touchables: () => [...fixed, ...[...plots.values()].map((one) => one.touchable)],
    update: (homes) => {
      for (let number = 0; stretch && number < PLOTS; number++) {
        const id = plotId({ stretch, number });
        const owner = homes.get(id);
        const key = owner?.house ? [owner.id, ...Object.values(owner.house)].join() : "";
        const before = plots.get(id);
        if (before?.key === key) continue;
        if (before) remove(before.touchable);
        const { x, z } = onMap(plotX({ stretch, number }));
        const built = owner?.house
          ? houseAt(owner.id, owner.house.sign ? `${owner.name}’s, “${owner.house.sign}”` : `${owner.name}’s house`, x, z, { wall: COLORS[owner.house.wall], roof: COLORS[owner.house.roof], sign: owner.house.sign, width: HOUSE_WIDTH, height: chanceFor("plot", stretch, number).between(3, 4.6) }, isOpen)
          : freePlotAt(id, stretchName(stretch), x, z);
        plots.set(id, { key, touchable: built });
        root.add(built.root);
      }
      isOpen = true;
    },
    close: () => discard(root),
  };
};
export const homesOf = (settlers: readonly Resident[]) => new Map(settlers.flatMap((one) => (plotOf(one.home) ? [[one.home, one] as const] : [])));
