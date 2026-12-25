/** Somebody in front of their house, for choosing how they look, and small pictures of people and houses. */
import * as THREE from "three";
import { clamp, lerp, smooth } from "../../render/src/geometry.ts";
import type { Action, Mood, Thing } from "../../render/src/story-spec.ts";
import { chanceFor } from "../src/chance.ts";
import type { House } from "../src/house.ts";
import type { Look } from "../src/look.ts";
import { HOUSE_WIDTH } from "../src/street.ts";
import { passing } from "./acting.ts";
import { createFigure, type Figure } from "./figure.ts";
import { houseModel } from "./houses.ts";
import { designOf } from "./handling.ts";
import { flowing } from "./layers.ts";
import { discard, fromBlocks, setLineScale, Solids } from "./solids.ts";
import { GOLD, PINK, SNOW } from "./tints.ts";
import { yardModel } from "./yards.ts";

const HOUSE_HEIGHT = 3.4;
const homeOf = (house: House) => new THREE.Group().add(houseModel(house, { width: HOUSE_WIDTH, height: HOUSE_HEIGHT }), yardModel(house.yard, 0));
const lights = (strength: number, from: readonly [number, number, number]) => { const sun = new THREE.DirectionalLight("#fff1d6", strength); sun.position.set(...from); return { sun, fill: new THREE.HemisphereLight("#e6dccb", "#c9a58d", 1.6) }; };
/** Lines so many points wide in a picture that is so many points high. */
const lineScaleFor = ({ fov }: THREE.PerspectiveCamera, points: number, height: number) => (points * 2 * Math.tan(THREE.MathUtils.degToRad(fov / 2))) / (1.7 * height);
/** How far away a lens has to be to see something this wide and high. */
const distanceFor = ({ fov, aspect }: THREE.PerspectiveCamera, wide: number, high: number) => Math.max(high, wide / aspect) / 2 / Math.tan(THREE.MathUtils.degToRad(fov / 2));

interface Extent { readonly left: number; readonly right: number; readonly bottom: number; readonly top: number }
const BUILT = new THREE.Matrix4();
/** How much room something takes up above a height, as it was built and seen from the front. */
const extentOf = (root: THREE.Object3D, above = -Infinity): Extent => {
  let [left, right, bottom, top] = [Infinity, -Infinity, Infinity, -Infinity];
  root.updateMatrixWorld(true);
  root.traverse((one) => {
    if (!(one instanceof THREE.Mesh) || !one.castShadow) return;
    const places = one.geometry.getAttribute("position").array as Float32Array;
    /** Bones hold a figure where it was built, whatever its own matrix says. */
    const [xx, xy, , , yx, yy, , , zx, zy, , , ox, oy] = (one instanceof THREE.SkinnedMesh ? BUILT : one.matrixWorld).elements as unknown as readonly number[];
    for (let i = 0; i < places.length; i += 3) {
      const y = xy! * places[i]! + yy! * places[i + 1]! + zy! * places[i + 2]! + oy!;
      if (y < above) continue;
      const x = xx! * places[i]! + yx! * places[i + 1]! + zx! * places[i + 2]! + ox!;
      if (x < left) left = x; if (x > right) right = x;
      if (y < bottom) bottom = y; if (y > top) top = y;
    }
  });
  return { left, right, bottom, top };
};

interface Act { readonly action: Action; readonly mood: Mood; readonly lasts: number }
const RESTING: Act = { action: "stand", mood: "happy", lasts: 4.5 };
/** What they do while nobody asks for anything. */
const IDLE: readonly Act[] = [
  { action: "wave", mood: "delighted", lasts: 2.6 }, RESTING, { action: "look-up", mood: "calm", lasts: 2.4 }, RESTING, { action: "dance", mood: "delighted", lasts: 3.6 }, RESTING,
  { action: "think", mood: "sly", lasts: 2.8 }, RESTING, { action: "laugh", mood: "delighted", lasts: 2.2 }, RESTING,
];
const ASKED_LASTS = 3.2;
const FLOWS = 0.3;

const SPARKS = 18;
const SPARKLES_FOR = 0.8;
const star = () => {
  const outline = Array.from({ length: 8 }, (_, i) => { const [angle, out] = [(i * Math.PI) / 4, i % 2 ? 0.3 : 1]; return new THREE.Vector2(Math.sin(angle) * out, Math.cos(angle) * out); });
  return new THREE.ShapeGeometry(new THREE.Shape(outline));
};
/** A handful of stars that fly outwards once, round a middle and as far as it is wide. */
const createSparkles = () => {
  const root = new THREE.InstancedMesh(star(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), SPARKS);
  root.frustumCulled = false;
  const chance = chanceFor("sparkles");
  const sparks = Array.from({ length: SPARKS }, (_, i) => ({ angle: ((i + chance.between(-0.3, 0.3)) / SPARKS) * Math.PI * 2, far: chance.between(0.75, 1.25), size: chance.between(0.05, 0.12), turns: chance.between(-2, 2) }));
  sparks.forEach((_, i) => root.setColorAt(i, new THREE.Color([GOLD, SNOW, PINK][i % 3])));
  const [place, turn, size, matrix] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Matrix4()];
  const forwards = new THREE.Vector3(0, 0, 1);
  return {
    root,
    move: (age: number, middle: THREE.Vector3, [wide, high]: readonly [number, number]) => {
      root.visible = age >= 0 && age < SPARKLES_FOR;
      if (!root.visible) return;
      const k = age / SPARKLES_FOR;
      const out = 0.55 + 0.6 * (1 - (1 - k) ** 3);
      sparks.forEach(({ angle, far, size: large, turns }, i) => {
        place.set(Math.sin(angle) * wide * far * out, Math.cos(angle) * high * far * out - k * k * 0.25, 0).add(middle);
        root.setMatrixAt(i, matrix.compose(place, turn.setFromAxisAngle(forwards, turns * k), size.setScalar(large * Math.sin(Math.PI * Math.sqrt(k)))));
      });
      root.instanceMatrix.needsUpdate = true;
    },
    close: () => { root.geometry.dispose(); root.material.dispose(); root.dispose(); },
  };
};

/** A change makes something bounce, and sparkle unless it still does. */
interface Bounce { changedAt: number; sparkledAt: number }
const bounceBy = (since: number) => Math.exp(-since * 6.5) * Math.sin(since * 19);
const noteChange = (bounce: Bounce, now: number) => { bounce.changedAt = now; if (now - bounce.sparkledAt > SPARKLES_FOR) bounce.sparkledAt = now; };

const [PERSON_X, PERSON_Z] = [0.75, 0.9];
const [HOME_X, HOME_Z] = [-0.75, -2.6];
/** Turned round, they stay so for a while, and then face us again. */
const TURNS_BACK_AFTER = 5;
const HOME_SHOWN_FOR = 4;
/** What the lens looks at, and how much around it has to be seen. */
interface View { readonly x: number; readonly y: number; readonly z: number; readonly wide: number; readonly high: number }
/** How much nearer the lens comes to where it wants to be with every frame. */
const GLIDES = 0.1;

export const openFittingRoom = (host: HTMLElement) => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.createElement("canvas");
  Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", touchAction: "pan-y", cursor: "grab" });
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Your character in front of the house");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  host.append(canvas);
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const room = new THREE.Scene();
  room.background = new THREE.Color("#c9e0d8");
  const lens = new THREE.PerspectiveCamera(24, 1.6, 0.1, 80);
  const { sun, fill } = lights(2.9, [-7, 12, 12]);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 7, bottom: -5 });
  const lawn = new Solids().tube("#9dbb68", [7.4, 7.4, 0.5], [0, -0.26, -1.6], { sides: 56 }).tube("#dccba6", [0.95, 0.95, 0.05], [PERSON_X, 0, PERSON_Z], { sides: 32, bare: true }).done();
  const [personSparkles, homeSparkles] = [createSparkles(), createSparkles()];
  room.add(sun, fill, lawn, personSparkles.root, homeSparkles.root);

  let who: { readonly key: string; readonly look: Look; readonly figure: Figure; readonly top: number } | undefined;
  let home: { readonly key: string; readonly root: THREE.Object3D; readonly top: number } | undefined;
  const [personBounce, homeBounce]: readonly [Bounce, Bounce] = [{ changedAt: -9, sparkledAt: -9 }, { changedAt: -9, sparkledAt: -9 }];
  let act: Act & { readonly from: number } = { ...RESTING, from: 0 };
  let before: Act & { readonly from: number } = act;
  let turnOfIdle = 0;
  let [turned, wanted, turnedAt] = [0, 0, -9];
  let dragged: number | undefined;
  let view: View | undefined;
  let running = 0;
  const openedAt = performance.now();
  const clock = () => (performance.now() - openedAt) / 1000;

  const begin = (next: Act, now: number) => { before = act; act = { ...next, from: now }; };
  const poseAt = (look: Look, now: number) => {
    const played = ({ action, mood, from }: typeof act) => passing({ look }, { x: PERSON_X, z: PERSON_Z }, { t: now % 3600, action, mood, since: now - from }).performers[0].pose;
    return flowing(played(before), played(act), smooth((now - act.from) / FLOWS));
  };
  /** Whoever stands there, with as much of the house as there is room for; or the whole house, while it is being changed. */
  const wantedView = (top: number, now: number): View => {
    if (home && now - homeBounce.changedAt < HOME_SHOWN_FOR && homeBounce.changedAt > personBounce.changedAt) return { x: HOME_X, y: home.top * 0.47, z: HOME_Z + 1.5, wide: HOUSE_WIDTH + 1, high: home.top * 1.16 };
    const high = Math.max(2.05, top + 0.22) + 0.28 + clamp((host.clientHeight - 360) / 500, 0, 0.6);
    const spare = Math.max(1.9, high * lens.aspect) - 2.6;
    return { x: PERSON_X - clamp(spare * 0.32, 0, 0.95), y: high / 2 - 0.24, z: PERSON_Z, wide: 1.9, high };
  };
  const photograph = (next: View) => {
    view = view && !still ? { x: lerp(view.x, next.x, GLIDES), y: lerp(view.y, next.y, GLIDES), z: lerp(view.z, next.z, GLIDES), wide: lerp(view.wide, next.wide, GLIDES), high: lerp(view.high, next.high, GLIDES) } : next;
    const distance = distanceFor(lens, view.wide, view.high);
    lens.position.set(view.x + distance * 0.06, view.y + distance * 0.09, view.z + distance);
    lens.lookAt(view.x, view.y, view.z);
    const restore = setLineScale(lineScaleFor(lens, 2.1, host.clientHeight));
    renderer.render(room, lens);
    restore();
  };
  const frame = () => {
    running = requestAnimationFrame(frame);
    if (!who || !host.clientHeight || document.hidden) return;
    const now = clock();
    if (now - act.from > act.lasts) begin(still ? RESTING : IDLE[turnOfIdle++ % IDLE.length]!, now);
    if (dragged === undefined && now - turnedAt > TURNS_BACK_AFTER) wanted = Math.round(wanted / (Math.PI * 2)) * Math.PI * 2;
    turned = still ? wanted : lerp(turned, wanted, dragged === undefined ? 0.08 : 0.35);
    const pose = poseAt(who.look, now);
    const bounce = still ? 0 : bounceBy(now - personBounce.changedAt);
    who.figure.pose({ ...pose, yaw: pose.yaw + turned, stretch: pose.stretch + bounce * 0.26 }, { time: now });
    personSparkles.move(still ? -1 : now - personBounce.sparkledAt, new THREE.Vector3(PERSON_X, who.top * 0.52, PERSON_Z + 0.35), [0.72, who.top * 0.5]);
    if (home) {
      const shake = still ? 0 : bounceBy(now - homeBounce.changedAt) * 0.09;
      home.root.scale.set(1 - shake * 0.5, 1 + shake, 1 - shake * 0.5);
      homeSparkles.move(still ? -1 : now - homeBounce.sparkledAt, new THREE.Vector3(HOME_X, HOUSE_HEIGHT * 0.6, HOME_Z + 2), [HOUSE_WIDTH * 0.5, HOUSE_HEIGHT * 0.5]);
    }
    photograph(wantedView(who.top, now));
  };
  const resize = () => {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    lens.aspect = width / height;
    lens.updateProjectionMatrix();
  };
  const sizes = new ResizeObserver(resize);
  sizes.observe(host);
  resize();
  canvas.onpointerdown = ({ clientX, pointerId }) => { dragged = clientX; canvas.setPointerCapture(pointerId); canvas.style.cursor = "grabbing"; };
  canvas.onpointermove = ({ clientX }) => { if (dragged === undefined) return; wanted += (clientX - dragged) * 0.014; dragged = clientX; };
  canvas.onpointerup = canvas.onpointercancel = () => { dragged = undefined; turnedAt = clock(); canvas.style.cursor = "grab"; };
  running = requestAnimationFrame(frame);
  return {
    show: ({ look, house }: { readonly look: Look; readonly house: House }) => {
      const now = clock();
      const [lookKey, homeKey] = [JSON.stringify(look), JSON.stringify(house)];
      if (who?.key !== lookKey) {
        const { things } = passing({ look }, { x: 0, z: 0 }, { t: 0, ...RESTING, since: 0 }).performers[0];
        const figure = createFigure(look, things, { isCloseUp: true });
        if (who) { discard(who.figure.root); noteChange(personBounce, now); }
        who = { key: lookKey, look, figure, top: extentOf(figure.root).top * look.height };
        room.add(figure.root);
      }
      if (home?.key !== homeKey) {
        const root = homeOf(house);
        const { top } = extentOf(root);
        root.position.set(HOME_X, 0, HOME_Z);
        if (home) { discard(home.root); noteChange(homeBounce, now); }
        home = { key: homeKey, root, top };
        room.add(root);
      }
    },
    /** Does something once, and then goes on as before. */
    play: (action: Action) => begin({ action, mood: "delighted", lasts: ASKED_LASTS }, clock()),
    close: () => { cancelAnimationFrame(running); sizes.disconnect(); personSparkles.close(); homeSparkles.close(); for (const root of [lawn, who?.figure.root, home?.root]) if (root) discard(root); sun.dispose(); renderer.dispose(); canvas.remove(); },
  };
};
export type FittingRoom = ReturnType<typeof openFittingRoom>;

export type Framing = "face" | "head" | "body";
type Size = readonly [width: number, height: number];
const PICTURES: Readonly<Record<Framing | "house" | "thing", { readonly size: Size; readonly line: number }>> = {
  face: { size: [176, 176], line: 2.6 }, head: { size: [208, 208], line: 2.6 }, body: { size: [300, 380], line: 3 }, house: { size: [256, 232], line: 2 }, thing: { size: [208, 208], line: 2.6 },
};
const MOST_PICTURES = 400;
const pictures = new Map<string, string>();
/** The ones used longest ago make room for new ones. */
const kept = (key: string, draw: () => string) => {
  const picture = pictures.get(key) ?? draw();
  pictures.delete(key);
  pictures.set(key, picture);
  if (pictures.size > MOST_PICTURES) pictures.delete(pictures.keys().next().value!);
  return picture;
};
interface Studio { readonly renderer: THREE.WebGLRenderer; readonly room: THREE.Scene; readonly lens: THREE.PerspectiveCamera }
let studio: Studio | undefined;
const openStudio = (): Studio => {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setClearColor(0, 0);
  const { sun, fill } = lights(2.6, [-4, 6, 7]);
  return { renderer, room: new THREE.Scene().add(sun, fill), lens: new THREE.PerspectiveCamera(16, 1, 0.1, 120) };
};
/** Takes a picture of what stands within these edges, a little from above. `front` is how far it reaches towards us. */
const photographed = (root: THREE.Object3D, kind: keyof typeof PICTURES, { left, right, bottom, top }: Extent, { above, front }: { readonly above: number; readonly front: number }) => {
  const { renderer, room, lens } = (studio ??= openStudio());
  const { size: [width, height], line } = PICTURES[kind];
  const canvas = renderer.domElement;
  if (canvas.width !== width || canvas.height !== height) renderer.setSize(width, height, false);
  lens.aspect = width / height;
  lens.updateProjectionMatrix();
  const [x, y] = [(left + right) / 2, (bottom + top) / 2];
  const distance = distanceFor(lens, right - left, top - bottom);
  lens.position.set(x, y + distance * above, front + distance);
  lens.lookAt(x, y, front);
  room.add(root);
  const restore = setLineScale(lineScaleFor(lens, line, height));
  renderer.render(room, lens);
  restore();
  discard(root);
  return canvas.toDataURL();
};

const TURNED = 0.3;
const FULL_HEAD = 0.74;
/** Everybody is seen from equally near, unless what they wear needs more room. */
const edgesOf = (root: THREE.Object3D, framing: Framing, chin: number, head: number): Extent => {
  const middle = chin + head / 2;
  if (framing === "face") return { left: -head * 0.62, right: head * 0.62, bottom: middle - head * 0.62, top: middle + head * 0.62 };
  const { left, right, top } = extentOf(root, framing === "head" ? chin : undefined);
  const wide = Math.max(framing === "head" ? FULL_HEAD * 0.72 : 0.62, right, -left) + 0.05;
  return framing === "head" ? { left: -wide, right: wide, bottom: chin - 0.16, top: Math.max(chin + FULL_HEAD * 1.2, top + 0.05) } : { left: -wide, right: Math.max(wide, right + 0.05), bottom: -0.08, top: Math.max(1.95, top + 0.06) };
};
/** A small picture of somebody, as an address for an image. */
export const pictureOf = (look: Look, framing: Framing): string => kept(framing + JSON.stringify({ ...look, id: "" }), () => {
  const { role: { build }, pose, things } = passing({ look }, { x: 0, z: 0 }, { t: 3.1, action: "stand", mood: "happy", since: 9 }).performers[0];
  const figure = createFigure(look, things, { isCloseUp: framing !== "body" });
  const edges = edgesOf(figure.root, framing, build.neck, build.headHeight);
  figure.pose({ ...pose, yaw: TURNED, headYaw: 0, headPitch: 0, headRoll: 0, size: 1 }, { time: 3.1 });
  return photographed(figure.root, framing, edges, { above: 0.05, front: 0.3 });
});
export const pictureOfThing = (thing: Thing): string => kept(`thing ${thing.id}`, () => {
  const root = new THREE.Group().add(fromBlocks(designOf(thing).blocks));
  root.rotation.set(0, 0.7, 0);
  const { left, right, bottom, top } = extentOf(root);
  const half = Math.max(right - left, top - bottom) / 2 + 0.05;
  const [x, y] = [(left + right) / 2, (bottom + top) / 2];
  return photographed(root, "thing", { left: x - half, right: x + half, bottom: y - half, top: y + half }, { above: 0.12, front: half });
});
export const pictureOfHouse = (house: House): string => kept(JSON.stringify(house), () => {
  const root = homeOf(house);
  const { left, right, top } = extentOf(root);
  root.rotation.y = -0.28;
  return photographed(root, "house", { left: Math.min(-2.4, left) - 0.15, right: Math.max(2.4, right) + 0.15, bottom: -0.1, top: Math.max(4.4, top + 0.2) }, { above: 0.14, front: 2 });
});
