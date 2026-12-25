/** Builds the town a street at a time. The streets nearest to the camera stand there in full: the houses people live in, the plots nobody has taken, and what stands in between. Of all others there are silhouettes. */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { COLORS } from "../../render/src/colors.ts";
import { box } from "../../render/src/design/block.ts";
import { chanceFor } from "../src/chance.ts";
import type { House } from "../src/house.ts";
import { RESIDENTS, type Resident } from "../src/residents.ts";
import { doorOf, FRONT, HOUSE_WIDTH, LENGTH, LOTS, plotId, PLOTS, plotX, stretchName, WALKABLE, workspotOf } from "../src/street.ts";
import { dusk, seconds } from "./ambience.ts";
import { Carving, type Pair, type Steps } from "./carving.ts";
import { blob, flat } from "./flats.ts";
import { barrel, bench, bicycle, bunting, cat, crates, flowerPatch, hedge, LAMP_HEIGHT, lampModel, letterBox, PICKET, picketFence, poolsOfLight, stallModel, vegetableBed } from "./furniture.ts";
import { CHIMNEY, DARK_LEAF, DARK_WOOD, FRONT_WALL, IRON, layHouse, LEAF, PERCH, WOOD } from "./houses.ts";
import { manyOf, type Many } from "./many.ts";
import { onMap, streetNear, streetZ } from "./map.ts";
import { asScenery, isInk, outdoors } from "./outdoors.ts";
import { onlyShadow, withoutShadow } from "./shadows.ts";
import { layFarTree, treeModel, type Tree } from "./plants.ts";
import { laySilhouette } from "./silhouettes.ts";
import { discard, fromBlocks, Solids } from "./solids.ts";
import { isLawnTaken, placeCalled } from "../src/places.ts";
import { touchable, touchablePlace, type Touchable } from "./touch.ts";
import { layYard } from "./yards.ts";

const HOUSE_Z = FRONT - FRONT_WALL;
/** Behind where people walk, on the pavement. */
const KERB = -2.55;
/** Behind the houses, up to where the next street begins. */
const [GARDEN, LAST_HEDGE] = [-9.2, -11.3];
const CHALK = "#fbf3e0";
/** How long may be spent on building before a picture. */
const BUILDING_MS = 2.5;
/** From the camera to the houses. A street that stands there in full is kept a little longer. */
const [IN_FULL_WITHIN, KEPT_FOR] = [38, 8];
/** The street that is looked at stands there in full from further away. */
const LOOKED_AT_WITHIN = 62;
const DOOR_HEIGHT = 1.9;
/** So far behind what is looked at, lines and shadows can still be made out. */
const [CLEAR_BEYOND, CLEAR_BEYOND_ON_SMALL] = [42, 16];
/** Metres of a street that are drawn together, so that what is out of the picture is not drawn at all. */
const LENGTHS = 22;

/** Things of one kind that can be pressed one by one, but are drawn together. */
interface Stand { readonly many: Many; readonly each: readonly Touchable[] }
const standOf = (model: THREE.Object3D, each: readonly Touchable[]): Stand => ({ each, many: manyOf(model, each.map(({ root }) => { root.updateMatrix(); return root.matrix.clone(); })) });
const follow = ({ many, each }: Stand) => { const seen = each.filter(({ root }) => root.visible); seen.forEach(({ root }, i) => { root.updateMatrix(); many.place(i, root.matrix); }); many.keep(seen.length); };
const bare = (x: number, z: number, yaw = 0) => { const root = new THREE.Object3D(); root.position.set(x, 0, z); root.rotation.y = yaw; return root; };

const PUFFS_A_CHIMNEY = 5;
const smokeMaterial = new THREE.ShaderMaterial({
  uniforms: { seconds, dusk },
  vertexShader: `attribute vec4 from; uniform float seconds; varying vec3 vFacing;
void main() { float life = fract(seconds * .16 + from.w), size = (.16 + life * .42) * smoothstep(0., .12, life) * smoothstep(1., .7, life); vFacing = normal;
  vec3 at = from.xyz + vec3(life * life * 1.5 + sin(life * 7. + from.w * 20.) * .16, life * 2.7, life * .3) + position * size; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.); }`,
  fragmentShader: "uniform float dusk; varying vec3 vFacing; void main() { gl_FragColor = vec4(mix(vec3(.8, .78, .82), vec3(1., .985, .95), step(0., vFacing.y + vFacing.x * -.4)) * mix(vec3(1.), vec3(.36, .33, .52), dusk), 1.);\n#include <colorspace_fragment>\n}",
});
/** `home` can sink out of the way, and its smoke with it. */
interface Chimney { readonly at: THREE.Vector3; readonly home: THREE.Object3D }
const smokeFrom = (chimneys: readonly Chimney[]) => {
  const shape = new THREE.InstancedBufferGeometry().copy(new THREE.IcosahedronGeometry(1, 1) as unknown as THREE.InstancedBufferGeometry);
  shape.instanceCount = chimneys.length * PUFFS_A_CHIMNEY;
  const from = new THREE.InstancedBufferAttribute(new Float32Array(chimneys.flatMap(({ at: { x, y, z } }, i) => Array.from({ length: PUFFS_A_CHIMNEY }, (_, puff) => [x, y, z, (puff + (i * 0.37) % 1) / PUFFS_A_CHIMNEY]).flat())), 4);
  shape.setAttribute("from", from);
  const smoke = new THREE.Mesh(shape, smokeMaterial);
  smoke.frustumCulled = false;
  const rise = () => chimneys.forEach(({ at, home }, i) => {
    const y = home.visible ? at.y + Math.min(0, home.position.y) * 2 : -30;
    if (Math.abs(from.getY(i * PUFFS_A_CHIMNEY) - y) < 0.01) return;
    for (let puff = 0; puff < PUFFS_A_CHIMNEY; puff++) from.setY(i * PUFFS_A_CHIMNEY + puff, y);
    from.needsUpdate = true;
  });
  return { smoke, rise };
};

const COATS = ["#4a4350", "#e8a052", "#f4ead8", "#8f8a94"] as const;
const freePlot = () => {
  const to = Carving.start();
  for (let i = 0; i < 6; i++) for (const side of [-1.5, 1.5]) to.slab(CHALK, [0.44, 0.05, 0.12], [-2 + i * 0.8, 0.02, side], { bare: true });
  for (let i = 0; i < 4; i++) for (const side of [-2.25, 2.25]) to.slab(CHALK, [0.12, 0.05, 0.42], [side, 0.02, -1.05 + i * 0.7], { bare: true });
  for (const x of [-2.25, 2.25]) for (const z of [-1.5, 1.5]) to.crate(COLORS.tan, [0.11, 0.5, 0.11], [x, 0.25, z]);
  to.bent("#e8604f", [[-2.25, 0.42, -1.5], [0, 0.34, -1.5], [2.25, 0.42, -1.5]], 0.018, { segments: 4, sides: 3, bare: true });
  const stack = to.within([-1.35, 0, -0.55], [0, 0.35, 0]);
  for (let i = 0; i < 5; i++) stack.crate(i % 2 ? "#c89250" : "#b98242", [1.25, 0.1, 0.24], [(i % 3) * 0.05, 0.06 + Math.floor(i / 2) * 0.11, (i % 2) * 0.27 - 0.12]);
  to.crate("#c98a5e", [0.5, 0.26, 0.4], [1.4, 0.13, -0.7]).crate("#d99a6a", [0.44, 0.22, 0.36], [1.42, 0.36, -0.7]);
  for (const side of [-0.42, 0.42]) to.crate("#8a5a43", [0.1, 1.25, 0.1], [0.2 + side, 0.62, 0.5]);
  const [chance, sign] = [chanceFor("wild flowers"), fromBlocks([box("#fff6e2", [1.5, 0.62, 0.1], [0.2, 0.92, 0.6], { text: "FREE" })])];
  for (const [x, z] of [[-1.5, 0.8], [1.3, 0.6], [0.2, -0.9]] as const) flowerPatch(to, x, z, chance);
  return to.done().add(sign);
};

/** Whoever lives in one of the first houses, or works there. */
const keeperOf = (lot: string) => (RESIDENTS.find(({ home }) => home === lot) ?? RESIDENTS.find(({ work }) => work === lot))!.id;
const capital = (words: string) => `${words[0]!.toUpperCase()}${words.slice(1)}`;
interface Site { readonly place: string; readonly x: number; readonly width: number; readonly height: number; readonly doorAt: number }
const sitesOn = (stretch: number): readonly Site[] => (stretch
  ? Array.from({ length: PLOTS }, (_, number) => { const [place, { x }] = [plotId({ stretch, number }), onMap(plotX({ stretch, number }))]; return { place, x, width: HOUSE_WIDTH, height: chanceFor("plot", stretch, number).between(3, 4.6), doorAt: onMap(doorOf(place).x).x - x }; }).sort((a, b) => a.x - b.x)
  : LOTS.map(({ id, x, width, height }) => ({ place: id, x, width, height, doorAt: doorOf(id).x - x })));

interface Planted { readonly tree: Tree; readonly touch: Touchable }
/** What stands where along a street, from near and from far. */
interface Plan { readonly stretch: number; readonly z: number; readonly sites: readonly Site[]; readonly gaps: readonly Pair[]; /** The gaps between houses that have a lamp. */ readonly lampGaps: readonly number[]; readonly trees: readonly Planted[]; readonly free: readonly Touchable[] }
const LAWN_TREES: readonly Tree[] = ["oak", "blossom", "poplar", "oak", "pine"];
const planOf = (stretch: number): Plan => {
  const [z, chance, sites] = [streetZ(stretch), chanceFor("street", stretch), sitesOn(stretch)];
  const gaps = sites.slice(1).map((site, i): Pair => { const before = sites[i]!; return [before.x + before.width / 2 + 0.06, site.x - site.width / 2 - 0.06]; });
  const trees = sites.flatMap(({ x }, i): Planted[] => {
    if (chance.roll() < 0.35) return [];
    const [tree, size] = [chance.pick(LAWN_TREES), chance.between(0.72, 1.12)];
    const root = bare(x + LENGTH / PLOTS / 2 + chance.between(-0.5, 0.5), z + GARDEN + chance.between(-0.9, 0.7), chance.between(0, 6));
    root.scale.setScalar(size);
    return [{ tree, touch: touchable("tree", `tree-${stretch}-${i}`, root, [2, 4, 2], { size }) }];
  });
  const free = stretch ? sites.map(({ place, x }) => touchable("plot", place, bare(x, z + HOUSE_Z), [4.6, 1.8, 3.1], { name: "Free plot", note: `Build here, ${stretchName(stretch)}`, place })) : [];
  return { stretch, z, sites, gaps, lampGaps: gaps.map((_, i) => i).filter((i) => i % 2 === (stretch % 2 ? 1 : 0)), trees, free };
};
const middleOf = ([from, until]: Pair) => (from + until) / 2;

const [SAND_STONE, PALE_STONE, WARM_STONE] = ["#cdb68b", "#e8d8b6", "#d3ac86"];
/** Everything that stays as it is. */
const dressing = function* ({ stretch, z, sites, gaps, lampGaps }: Plan, isSmall: boolean): Steps<THREE.Group> {
  const chance = chanceFor("dressing", stretch);
  const lengths = Array.from({ length: Math.ceil(LENGTH / LENGTHS) }, () => Carving.start());
  const at = (x: number) => lengths[Math.min(lengths.length - 1, Math.max(0, Math.floor(x / LENGTHS)))]!;
  gaps.forEach(([from, until], i) => {
    const middle = (from + until) / 2;
    const to = at(middle);
    picketFence(to, from, until, FRONT - 0.12, stretch % 3 === 2 ? "#c89250" : undefined);
    if (lampGaps.includes(i)) return;
    if (i % 4 === 0) barrel(to, middle, KERB, chance.pick(["#e8505b", "#f4c62f", "#f3a0b6"]));
    else if (i % 4 === 1) letterBox(to, middle, KERB, chance.pick(["#5a8fae", "#e8604f", "#6a9c5a"]));
    else if (i % 4 === 2) crates(to, middle, KERB, chance);
    else bicycle(to, [middle, 0, KERB - 0.05], 0, chance.pick(["#e8604f", "#4f9fae", "#f4b03a"]));
    if (chance.roll() < 0.22) cat(to, [middle + 0.3, 0.72, FRONT - 0.12], chance.pick(COATS), 0);
  });
  yield;
  lampGaps.slice(1).forEach((gap, i) => { const [a, b] = [middleOf(gaps[lampGaps[i]!]!), middleOf(gaps[gap]!)]; if (!stretch || (stretch + i) % 3 === 0) bunting(at((a + b) / 2), [a, LAMP_HEIGHT - 0.05, KERB], [b, LAMP_HEIGHT - 0.05, KERB], 0.42); });
  if (!stretch) for (const x of [LOTS[4]!.x - 1.2, LOTS[8]!.x - 1.2, LOTS[10]!.x + 1.35]) bench(at(x), [x, 0, KERB - 0.02]);
  for (let x = 2; x < LENGTH; x += isSmall ? 6 : 2.7) {
    const spot = x + chance.between(-0.8, 0.8);
    if (stretch || !isLawnTaken(spot, 0.5)) flowerPatch(at(x), spot, WALKABLE.front + chance.between(0.45, 0.8), chance, 1.5);
  }
  if (!isSmall) {
    for (const { x } of sites) {
      if (chance.roll() < 0.45) vegetableBed(at(x), x + chance.between(-0.6, 0.6), GARDEN + chance.between(-0.5, 0.2), chance);
      picketFence(at(x), x + LENGTH / PLOTS / 2 - 0.55, x + LENGTH / PLOTS / 2 + 0.2, GARDEN - 1.4, "#c89250");
    }
    for (let x = 0; x < LENGTH - 5; x += 11) hedge(at(x), x + 0.4, x + 9.8, LAST_HEDGE + 0.25, 0.72);
  }
  yield;
  const root = new THREE.Group();
  for (const one of lengths) root.add(asScenery(withoutShadow(yield* one.steps())));
  const stones = new Solids();
  for (const [color, seed] of [[SAND_STONE, 0], [PALE_STONE, 1], [WARM_STONE, 2]] as const) { flat(stones, color, Array.from({ length: isSmall ? 45 : 95 }, () => blob(chance.between(-2, LENGTH + 2), chance.between(-1.4, 5.7), chance.between(0.13, 0.27), 6, 0.16, 1.5)), 0.008 + seed * 0.002); yield; }
  root.add(outdoors(stones.done(false)));
  root.position.z = z;
  return root;
};

/** Who lives in which house. */
interface Home { readonly house: House; readonly owner: string; readonly name: string }
const isSameHouse = (a: House, b: House) => a === b || (Object.keys(a) as (keyof House)[]).every((one) => a[one] === b[one]);
const isSameHome = (a: Home | undefined, b: Home | undefined) => a === b || (a !== undefined && b !== undefined && a.owner === b.owner && a.name === b.name && isSameHouse(a.house, b.house));
const touchHouse = (root: THREE.Object3D, { owner, name }: Home, { place, width, height }: Site, falls = false) => touchable("house", owner, root, [width, height + 1.6, 4], { name, place, falls });
const buildHome = function* ({ house }: Home, { place, width, height, doorAt }: Site): Steps<THREE.Group> {
  const [to, chance] = [Carving.start(), chanceFor("upstairs", place)];
  layHouse(to, house, { width, height, seed: place, doorAt });
  yield;
  const moving = layYard(to, house.yard, place);
  const perch = to.marked(PERCH);
  if (perch && chance.roll() < 0.4) cat(to, [perch.x, perch.y, perch.z], chance.pick(COATS), chance.between(-0.6, 0.6));
  yield;
  const root = yield* to.steps();
  for (const one of moving) root.add(one);
  return root;
};

/** A street as it is from nearby. Its shadows are those of its silhouettes. */
const buildFull = (plan: Plan, isSmall: boolean) => {
  const { stretch, z, gaps, lampGaps, trees, free } = plan;
  const root = new THREE.Group();
  const lamps = lampGaps.map((gap) => touchable("prop", `lamp-${stretch}-${gap}`, bare(middleOf(gaps[gap]!), z + KERB), [0.7, LAMP_HEIGHT, 0.8]));
  const stall = stretch ? [] : [touchablePlace(placeCalled("lemonade")!, new THREE.Group(), [2.4, 2.9, 1])];
  for (const one of [...lamps, ...stall]) root.add(one.root);
  const stands: Stand[] = [];
  const homes = new Map<string, { readonly home: Home; readonly touch: Touchable }>();
  let smoking: ReturnType<typeof smokeFrom> | undefined;
  let isDressed = false;
  const smokeAgain = () => {
    if (smoking) discard(smoking.smoke);
    const chimneys: Chimney[] = [];
    for (const [place, { touch: { root: home } }] of homes) home.traverse((one) => { if (one.name === CHIMNEY && chanceFor("smoke", place).roll() < 0.7) chimneys.push({ home, at: one.position.clone().add(home.position).setY(one.position.y) }); });
    smoking = smokeFrom(chimneys);
    root.add(smoking.smoke);
  };
  const clear = (place: string) => { const before = homes.get(place); if (before) { discard(before.touch.root); homes.delete(place); } };
  return {
    root, homes,
    isDressed: () => isDressed,
    touchables: (): readonly Touchable[] => [...lamps, ...stall, ...[...homes.values()].map(({ touch }) => touch)],
    dress: function* (): Steps<void> {
      const all = new THREE.Group().add(yield* dressing(plan, isSmall));
      all.add(poolsOfLight(lamps.map(({ root: { position } }): Pair => [position.x, position.z + 0.7])));
      const standing: Stand[] = [standOf(lampModel(), lamps)];
      yield;
      for (const tree of new Set(trees.map((one) => one.tree))) { standing.push(standOf(treeModel(tree, true), trees.filter((one) => one.tree === tree).map(({ touch }) => touch))); yield; }
      if (free.length) { standing.push(standOf(freePlot(), free)); yield; }
      for (const { root: at } of stall) { at.add(stallModel()); at.position.set(workspotOf("stand").x, 0, workspotOf("stand").z + 0.62); }
      for (const { many } of standing) all.add(withoutShadow(many.root));
      stands.push(...standing);
      root.add(all);
      isDressed = true;
    },
    /** What stood there stays until the new house is ready, which is as far out of the way of the camera as that was. A house on a plot that was free drops from the sky if it `falls`. */
    settle: function* (site: Site, home: Home, { falls, before }: { readonly falls: boolean; readonly before: Touchable | undefined }): Steps<void> {
      const house = withoutShadow(yield* buildHome(home, site));
      house.position.set(site.x, 0, z + HOUSE_Z);
      const touch = touchHouse(house, home, site, falls);
      touch.duck = (homes.get(site.place)?.touch ?? before)?.duck ?? 0;
      clear(site.place);
      homes.set(site.place, { home, touch });
      root.add(house);
      smokeAgain();
    },
    leave: (place: string) => { if (homes.has(place)) { clear(place); smokeAgain(); } },
    move: () => { stands.forEach(follow); smoking?.rise(); },
    close: () => discard(root),
  };
};
type Full = ReturnType<typeof buildFull>;

/** The fences, hedges, lamps and what stands on the pavement, from far away. */
const layFarDressing = (to: Carving, { z, gaps, lampGaps }: Plan) => {
  const street = to.within([0, 0, z]);
  gaps.forEach((gap, i) => {
    street.slab(PICKET, [gap[1] - gap[0], 0.62, 0.06], [middleOf(gap), 0.36, FRONT - 0.12], { bare: true });
    if (!lampGaps.includes(i)) street.slab(WOOD, [0.5, 0.7, 0.4], [middleOf(gap), 0.35, KERB], { bare: true });
  });
  for (let x = 0; x < LENGTH - 5; x += 11) street.slab(DARK_LEAF, [9.4, 0.8, 0.62], [x + 5.1, 0.4, LAST_HEDGE + 0.25]).slab(LEAF, [9.2, 0.14, 0.7], [x + 5.1, 0.84, LAST_HEDGE + 0.25], { bare: true });
  for (const gap of lampGaps) {
    const lamp = street.within([middleOf(gaps[gap]!), 0, KERB]);
    lamp.slab(IRON, [0.12, LAMP_HEIGHT, 0.12], [0, LAMP_HEIGHT / 2, 0], { bare: true }).cone(IRON, [0.3, 0.28, 4], [0, 3.32, 0.5], { bare: true }).pane([0.36, 0.46], [0, 2.96, 0.66]);
  }
};
const layFarPlot = (to: Carving) => {
  for (const side of [-1.5, 1.5]) to.slab(CHALK, [4.6, 0.05, 0.14], [0, 0.03, side], { bare: true });
  for (const side of [-2.25, 2.25]) to.slab(CHALK, [0.14, 0.05, 3], [side, 0.03, 0], { bare: true });
  to.slab("#b98242", [1.3, 0.34, 0.5], [-1.35, 0.17, -0.5]).slab(DARK_WOOD, [0.94, 0.7, 0.08], [0.2, 0.35, 0.5], { bare: true }).slab("#fff6e2", [1.5, 0.62, 0.1], [0.2, 0.92, 0.6]);
};
/** Some of the parts of a street as it is from far away: one mesh for each material, put together again whenever something in it changes. */
const joinedParts = (parts: ReadonlyMap<string, THREE.Group>, { areShadows = false } = {}) => {
  const root = new THREE.Group();
  let shown = "";
  const join = (some: readonly THREE.Group[]) => {
    for (const one of root.children.slice()) discard(one);
    const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
    for (const { children } of some) for (const { material, geometry } of children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) byMaterial.set(material, [...(byMaterial.get(material) ?? []), geometry]);
    for (const [material, geometries] of byMaterial) {
      const isPaint = material instanceof THREE.MeshToonMaterial;
      if (areShadows && !isPaint) continue;
      const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
      mesh.castShadow = mesh.receiveShadow = isPaint;
      if (areShadows) onlyShadow(mesh);
      root.add(mesh);
    }
  };
  return {
    root,
    /** Without `isClear` there are no lines and no shadows. */
    show: (names: readonly string[], isClear: boolean) => {
      const some = names.flatMap((name) => parts.get(name) ?? []);
      const key = some.map(({ id }) => id).join();
      if (key !== shown) join(some);
      shown = key;
      for (const one of root.children as THREE.Mesh[]) if (isInk(one.material)) one.visible = isClear; else one.castShadow = isClear && one.receiveShadow;
    },
  };
};

export interface Living { readonly houses: ReadonlyMap<string, House>; readonly settlers: readonly Resident[] }
const DRESSING = "dressing";
const buildStreet = (stretch: number, isSmall: boolean) => {
  const plan = planOf(stretch);
  const { z, sites, trees, free } = plan;
  const parts = new Map<string, THREE.Group>();
  const [far, shadows] = [joinedParts(parts), joinedParts(parts, { areShadows: true })];
  const [root, marks] = [new THREE.Group().add(far.root, shadows.root), new Map<string, { readonly home: Home; readonly touch: Touchable }>()];
  for (const { touch } of trees) root.add(touch.root);
  for (const one of free) root.add(one.root);
  let homes = new Map<string, Home>();
  /** The house of which there is a silhouette. */
  const outlined = new Map<string, House>();
  let full: Full | undefined;
  /** Whether everybody who lived here when it was built has a house, so that whoever comes now is new. */
  let isSettled = false;
  return {
    stretch, root,
    touchables: (): readonly Touchable[] => [...trees.map(({ touch }) => touch), ...free.filter(({ id }) => !homes.has(id)), ...(full?.touchables() ?? []), ...[...marks].flatMap(([place, { touch }]) => (full?.homes.has(place) ? [] : [touch]))],
    /** Who lives here now, and whether it should stand there in full. */
    update: (now: ReadonlyMap<string, Home>, isFull: boolean) => {
      homes = new Map(sites.flatMap(({ place }) => { const home = now.get(place); return home ? [[place, home]] : []; }));
      if (isFull && !full) { full = buildFull(plan, isSmall); root.add(full.root); isSettled = false; }
      if (!isFull && full) {
        for (const [place, { touch }] of full.homes) { const mark = marks.get(place); if (mark) mark.touch.duck = touch.duck; }
        full.close();
        full = undefined;
      }
      for (const site of sites) {
        const [mark, home] = [marks.get(site.place), homes.get(site.place)];
        if (!home) full?.leave(site.place);
        if (isSameHome(mark?.home, home)) continue;
        if (mark) { discard(mark.touch.root); marks.delete(site.place); }
        if (home) { const touch = touchHouse(bare(site.x, z + HOUSE_Z), home, site); marks.set(site.place, { home, touch }); root.add(touch.root); }
      }
    },
    /** The next thing to build here, if there is any: all that can be seen from afar first. */
    next: (): Steps<void> | undefined => {
      const set = function* (name: string, lay: (to: Carving) => void): Steps<void> { const to = Carving.start(); lay(to); const before = parts.get(name); parts.set(name, asScenery(to.done())); if (before) discard(before); };
      if (!parts.has(DRESSING)) return set(DRESSING, (to) => layFarDressing(to, plan));
      for (const { tree, touch } of trees) if (!parts.has(touch.id)) return set(touch.id, (to) => { const { position: { x, y, z: deep }, rotation, scale } = touch.root; layFarTree(to.within([x, y, deep], [0, rotation.y, 0], [scale.x, scale.x, scale.x]), tree); });
      for (const site of sites) {
        const home = homes.get(site.place);
        const before = outlined.get(site.place);
        if (home && !(before && isSameHouse(before, home.house))) { outlined.set(site.place, home.house); return set(site.place, (to) => laySilhouette(to.within([site.x, 0, z + HOUSE_Z]), home.house, site)); }
        if (stretch && !parts.has(freeName(site.place))) return set(freeName(site.place), (to) => layFarPlot(to.within([site.x, 0, z + HOUSE_Z])));
      }
      return undefined;
    },
    nextInFull: (): Steps<void> | undefined => {
      if (!full) return undefined;
      if (!full.isDressed()) return full.dress();
      for (const site of sites) { const home = homes.get(site.place); if (home && !isSameHome(full.homes.get(site.place)?.home, home)) return full.settle(site, home, { falls: isSettled && !full.homes.has(site.place), before: marks.get(site.place)?.touch }); }
      isSettled = true;
      return undefined;
    },
    show: (isClear: boolean) => {
      const isDressed = full?.isDressed() ?? false;
      for (const one of free) one.root.visible = !homes.has(one.id);
      const standing = (all: readonly Touchable[]) => all.filter(({ root: { visible } }) => visible).map(({ id }) => id);
      const dressed = [DRESSING, ...standing(trees.map(({ touch }) => touch)), ...standing(free).map(freeName)];
      const inSilhouette = [...marks].filter(([place, { touch }]) => !full?.homes.has(place) && touch.root.visible).map(([place]) => place);
      const inFull = [...(full?.homes ?? [])].filter(([, { touch }]) => touch.root.visible).map(([place]) => place);
      far.show([...(isDressed ? [] : dressed), ...(isSettled && full ? [] : inSilhouette)], isClear);
      shadows.show([...(isDressed ? dressed : []), ...inFull], isClear);
      full?.move();
    },
    close: () => { full?.close(); for (const one of parts.values()) discard(one); discard(root); },
  };
};
const freeName = (place: string) => `free ${place}`;
type Street = ReturnType<typeof buildStreet>;

/** What the town is seen through, and the spot on the ground that is looked at. */
export interface Viewpoint { readonly lens: THREE.PerspectiveCamera; readonly x: number; readonly z: number }
const homesIn = ({ houses, settlers }: Living) => {
  const homes = new Map<string, Home>();
  LOTS.forEach(({ id, name }) => { const house = houses.get(id); if (house) homes.set(id, { house, owner: keeperOf(id), name: capital(name) }); });
  for (const { id, name, home } of settlers) { const house = houses.get(home); if (house) homes.set(home, { house, owner: id, name: house.sign ? `${name}’s, “${house.sign}”` : `${name}’s house` }); }
  return homes;
};
/** All the streets of the town. A phone gets one of them in full, and a computer two. */
export const createStreets = ({ isSmall = false }: { readonly isSmall?: boolean } = {}) => {
  const root = new THREE.Group();
  const streets: Street[] = [];
  let inFull: readonly number[] = [];
  let job: { readonly street: Street; readonly steps: Steps<void> } | undefined;
  /** From the camera to the houses. */
  const awayFrom = ({ position: { x, y, z } }: THREE.PerspectiveCamera, stretch: number) => Math.hypot(Math.max(-x, x - LENGTH, 0), y, streetZ(stretch) + HOUSE_Z - z);
  const [picture, doors] = [new THREE.Frustum(), new THREE.Box3()];
  /** The street that is looked at comes first, then those nearest to the camera whose doors are in the picture. */
  const nearest = ({ lens, z }: Viewpoint): readonly number[] => {
    const looked = streetNear(z, streets.length);
    picture.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse));
    const seen = streets.flatMap(({ stretch }) => {
      const [away, front] = [awayFrom(lens, stretch), streetZ(stretch) + FRONT];
      doors.min.set(0, 0, front); doors.max.set(LENGTH, DOOR_HEIGHT, front);
      const isNear = away < (stretch === looked ? LOOKED_AT_WITHIN : IN_FULL_WITHIN) + (inFull.includes(stretch) ? KEPT_FOR : 0);
      return isNear && (stretch === looked || picture.intersectsBox(doors)) ? [{ stretch, away: stretch === looked ? 0 : away }] : [];
    });
    return seen.sort((a, b) => a.away - b.away).slice(0, isSmall ? 1 : 2).map(({ stretch }) => stretch);
  };
  return {
    root,
    touchables: (): readonly Touchable[] => streets.flatMap((street) => street.touchables()),
    /** Builds and clears to match who lives here and what their houses look like. Call it for every picture: it does a little each time. */
    update: (amount: number, living: Living, from: Viewpoint) => {
      while (streets.length < amount) { const street = buildStreet(streets.length, isSmall); streets.push(street); root.add(street.root); }
      while (streets.length > amount) streets.pop()!.close();
      inFull = nearest(from);
      const homes = homesIn(living);
      for (const street of streets) street.update(homes, inFull.includes(street.stretch));
      const until = performance.now() + BUILDING_MS;
      while (performance.now() < until) {
        if (!job) for (const next of [(one: Street) => one.next(), (one: Street) => one.nextInFull()]) for (const street of [...inFull.map((stretch) => streets[stretch]!), ...streets]) { if (job) break; const steps = next(street); if (steps) job = { street, steps }; }
        if (!job) break;
        if (job.steps.next().done) job = undefined;
      }
      const clearUntil = (isSmall ? CLEAR_BEYOND_ON_SMALL : CLEAR_BEYOND) + from.lens.position.distanceTo(new THREE.Vector3(from.x, 0, from.z));
      for (const street of streets) street.show(awayFrom(from.lens, street.stretch) < clearUntil);
    },
    close: () => { for (const street of streets) street.close(); },
  };
};
