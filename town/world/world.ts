/** The town in three dimensions, at any moment and from anywhere. */
import * as THREE from "three";
import { clamp } from "../../render/src/geometry.ts";
import { fragmentAt } from "../../render/src/motion.ts";
import type { ThingDesign } from "../../render/src/design/thing.ts";
import { chanceFor } from "../src/chance.ts";
import type { Look } from "../src/look.ts";
import { housesAt, weatherAt } from "../src/makeovers.ts";
import type { PlaceId } from "../src/places.ts";
import { chosenIn } from "../src/story.ts";
import { LENGTH, onGround, plotOf, plotX, stretchAt } from "../src/street.ts";
import { scenesAt, type Scene, type TownState } from "../src/town.ts";
import { faceOf, topOf } from "./acting.ts";
import type { Steps } from "./carving.ts";
import { createAmusements } from "./amusements.ts";
import { createCamera, type Aim, type Covered, type Watching } from "./camera.ts";
import { listen, type Spot } from "./controls.ts";
import { createDirector, type Shot } from "./directing.ts";
import { createEffects } from "./effects.ts";
import { buildFigure, createFigure, type Figure } from "./figure.ts";
import { lightAt, type PartOfDay } from "./hours.ts";
import { createLand } from "./island.ts";
import { createLabels, type Bubble, type Destination, type Labels, type Spot3, type Tag } from "./labels.ts";
import { designOf } from "./handling.ts";
import { groundUnder, onMap, onRoad, onRoadAt, streetZ } from "./map.ts";
import { heightOf, markersIn } from "./markers.ts";
import { createPace } from "./pace.ts";
import { createSky } from "./sky.ts";
import { discard, fromBlocks, highlight, lamplight, setLineScale, Solids } from "./solids.ts";
import { buildSquare } from "./square.ts";
import { createGliding } from "./gliding.ts";
import { doing, nameIn, placesIn, skyOf, stage, type Shown, type Somebody, type Whoabouts } from "./staging.ts";
import { createSteering } from "./steering.ts";
import { createStreets } from "./streets.ts";
import { layOutSwatches } from "./swatches.ts";
import { settle, touchable, touchedBy, type Touchable } from "./touch.ts";
import { createWeather } from "./weather.ts";

export type Pressed =
  | { readonly kind: "person" | "plot" | "house"; readonly id: string }
  | { readonly kind: "place"; readonly id: PlaceId }
  | { readonly kind: "ground"; /** Along the road. */ readonly x: number; /** How far from the houses. */ readonly z: number }
  | { readonly kind: "sign"; readonly choice: number };
/** `focus` is a scene to stay with, whatever else is going on. `own` is the character of whoever watches. */
export interface Wishes { readonly focus?: string; readonly own?: string }
export interface Listeners {
  readonly onPress: (pressed: Pressed | undefined) => void;
  readonly onWatching: (watching: Watching) => void; readonly onPartOfDay: (part: PartOfDay) => void;
}
export interface Drawn { readonly scene?: Scene; readonly caption?: string; /** What can be read in bubbles. */ readonly spoken: readonly { readonly who: string; readonly text: string }[]; /** From 0 in the street to 1 on the map. */ readonly height: number; /** The spot on the road in the middle of the picture. */ readonly x: number; readonly stretch: number }

/** Milliseconds that may be spent on somebody new before a picture. */
const MAKING_MS = 2.5;
/** So many metres outside the picture people can still step into it or throw their shadow there, and scenes still matter to those who are in it. */
const ROOM_AROUND = { person: 7, scene: 14 } as const;
/** Phones draw fewer people, and softer shadows. */
const [SMALL_SCREEN, MOST_ON_SMALL] = [500, 22];
const [MOST_PEOPLE, SHOWN_WITHIN] = [44, 110];
const BUBBLES_AT_ONCE = 5;
/** How near one gets to a place that was pressed on the map. */
const LANDS_AT = 26;
const LOOK_SECONDS = 12;
const FORGOTTEN_AFTER = 20;
const POKED_FOR = 0.7;
const PIXELS = [2, 1.5, 1.25, 1, 0.8] as const;
const SHADOW = { near: 14, far: 78 } as const;
/** How much of the picture things can hide when they stand in front of the camera. */
const HIDES = { house: { radius: 2.2, height: 6 }, tree: { radius: 1.1, height: 4 }, prop: { radius: 0.4, height: 2.6 }, place: { radius: 1.5, height: 1.6 }, sign: { radius: 2.5, height: 5.6, deep: 0.3 } } as const;
const CALM = 2.2;
/** Bubbles stay clear of the heads this near to whoever speaks, as a share of how far away the camera is. */
const BUBBLE_REACH = 0.1;
const keys = new WeakMap<Look, string>();
/** The same for looks that look the same. */
const keyOf = (look: Look) => { let key = keys.get(look); if (!key) keys.set(look, (key = JSON.stringify(look))); return key; };

/** How much room somebody takes up in the picture, how far they sink to be out of it, and how many metres to each side of the stars stay clear. */
const [BYSTANDER, SINKS, BESIDE_STARS] = [{ radius: 0.5, height: 1.9 }, 3, 0.8] as const;
const castOf = ({ script: { cast, newcomers } }: Scene) => [...cast, ...newcomers.map(({ id }) => id)];
/** Seconds. */
const GIVES_UP_AFTER = 3;
interface Body { readonly figure: Figure; readonly touch: Touchable; readonly look: string; lastSeen: number; pokedAt?: number }
interface Standing { readonly design: ThingDesign; readonly root: THREE.Object3D; readonly pieces?: readonly THREE.Object3D[]; /** From 0 to 1: sunk out of the way of the camera. */ duck: number }

/** Floats over the character of whoever watches. */
const marker = () => { const group = new THREE.Group().add(new Solids().cone("#ffc93c", [0.2, 0.36, 4], [0, 0, 0], { turn: [Math.PI, 0, 0] }).done(false)); group.visible = false; return group; };
/** Lies on the ground where that character was sent. */
const target = () => {
  const paint = new THREE.MeshBasicMaterial({ color: "#ffc93c", transparent: true, depthWrite: false });
  const group = new THREE.Group().add(...[[0.42, 0.54], [0, 0.13]].map(([inner, outer]) => new THREE.Mesh(new THREE.RingGeometry(inner, outer, 40).rotateX(-Math.PI / 2), paint)));
  group.visible = false;
  return group;
};

export const createWorld = (host: HTMLElement, { onPress, onWatching, onPartOfDay }: Listeners) => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isSmall = Math.min(screen.width, screen.height) < SMALL_SCREEN;
  const mostPeople = isSmall ? MOST_ON_SMALL : MOST_PEOPLE;
  const canvas = Object.assign(document.createElement("canvas"), { tabIndex: 0 });
  canvas.setAttribute("role", "application");
  canvas.setAttribute("aria-label", "The live town. Arrow keys move along the streets, or turn round whoever is followed. Q and E turn, plus and minus move closer and further.");
  Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block", touchAction: "none", cursor: "grab", outlineOffset: "-4px" });
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  host.append(canvas);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const finest = Math.max(0, PIXELS.findIndex((most) => most <= devicePixelRatio));
  const pace = createPace(PIXELS.length, finest);
  let sharpness = finest;
  renderer.setPixelRatio(Math.min(PIXELS[finest]!, devicePixelRatio));

  const scenery = new THREE.Scene();
  const fog = (scenery.fog = new THREE.Fog("#fff", 95, 230));
  const sun = new THREE.DirectionalLight("#fff", 2.4);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(isSmall ? 1024 : 2048); sun.shadow.bias = -6e-4; sun.shadow.normalBias = 0.04;
  const fill = new THREE.HemisphereLight("#fff", "#c9a58d", 1.5);
  const [ownMarker, ownTarget] = [marker(), target()];
  scenery.add(sun, sun.target, fill, ownMarker, ownTarget, layOutSwatches());
  const [sky, weather, effects, square, director] = [createSky(scenery, { isSmall }), createWeather(scenery, { isSmall }), createEffects(scenery), buildSquare(), createDirector(still)];
  scenery.add(square.root);

  /** Nothing is drawn until the graphics card is ready for all of it, which it gets much sooner without having to draw in between. */
  let isPrepared = false;
  const prepare = () => { renderer.compile(scenery, camera.lens); return renderer.info.programs!.every((one) => (one as unknown as { readonly isReady: () => boolean }).isReady()); };
  let hasShown: () => void;
  const whenShown = new Promise<void>((resolve) => { hasShown = resolve; });

  const camera = createCamera();
  const steering = createSteering(camera, { still, onWatching });
  const { watch, watching } = steering;
  let streets = 1;
  const [land, built] = [createLand({ isSmall }), createStreets({ isSmall })];
  const amusements = createAmusements({ isSmall });
  scenery.add(land.root, built.root, amusements.root);
  const glide = createGliding();
  const bodies = new Map<string, Body>();
  let making: { readonly key: string; readonly look: Look; readonly steps: Steps<Figure> } | undefined;
  const standing = new Map<string, Standing>();
  let pointedAt: Touchable | undefined;
  let picked: { readonly kind: Touchable["kind"]; readonly id: string } | undefined;
  let touchables: readonly Touchable[] = [];
  let lightKey = "";
  let part: PartOfDay | undefined;
  let [lastFrame, missedFor] = [performance.now(), 0];

  const goToPlot = (plot: string) => { const place = plotOf(plot); if (!place) return; const { x, z } = onMap(plotX(place)); steering.goTo({ x, z: z - 3 }, 19); };
  const goToStreet = (stretch: number) => steering.goTo({ x: LENGTH / 2, z: streetZ(stretch) - 3 }, 40, 0.5);
  const lead = (to: Destination) => {
    switch (to.kind) {
      case "person": watch({ kind: "person", who: to.who }); break;
      case "plot": goToPlot(to.plot); break;
      case "street": goToStreet(to.stretch); break;
      case "spot": steering.goTo(to, to.distance); break;
    }
    onPress(undefined);
  };
  const labels = createLabels(host, { onMarker: lead });
  /** So high up that pressing something means going there. */
  const isMap = () => heightOf(camera.now().distance) > 0.5;

  /** Whom a body belongs to: a story can bring copies of somebody. */
  const idOf = ({ id }: Touchable) => id.split("#")[0]!;
  const isPicked = (one: Touchable) => one === pointedAt || (picked?.kind === one.kind && picked.id === one.id);
  const ray = new THREE.Raycaster();
  const touchAt = ({ x, y }: Spot) => { ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), camera.lens); return touchedBy(ray, isMap() ? touchables.filter(({ kind }) => kind === "plot") : touchables); };
  /** The ground at a place in the picture, on the map. */
  const groundAt = ({ x, y }: Spot) => { ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), camera.lens); return groundUnder(ray.ray); };
  /** Somewhere to stand, near where the picture was pressed. */
  const standingAt = (spot: Spot): Pressed | undefined => {
    const place = groundAt(spot);
    if (!place) return undefined;
    const road = onRoadAt(place.x, place.z, streets);
    const { x, z } = onGround(road.x, road.z);
    return { kind: "ground", x, z };
  };
  const point = (one: Touchable | undefined) => {
    if (one === pointedAt) return;
    const before = pointedAt;
    pointedAt = one;
    if (before && !isPicked(before)) highlight(before.root, false);
    if (one) highlight(one.root, true);
    canvas.style.cursor = one ? "pointer" : "grab";
  };
  const press = (spot: Spot) => {
    const one = touchAt(spot);
    if (isMap() && !one) { const place = groundAt(spot); if (place) steering.goTo(place, LANDS_AT); return onPress(undefined); }
    if (one) one.since = 0;
    if (one?.kind === "person") { const body = bodies.get(one.id); if (body) body.pokedAt = performance.now() / 1000; }
    switch (one?.kind) {
      case "plot": goToPlot(one.id); return onPress({ kind: "plot", id: one.id });
      case "house": return onPress({ kind: "house", id: one.id });
      case "place": return onPress({ kind: "place", id: one.id as PlaceId });
      case "person": return onPress({ kind: "person", id: idOf(one) });
      case "sign": return onPress({ kind: "sign", choice: Number(one.id) });
      default: return onPress(standingAt(spot));
    }
  };
  const controls = listen(host, {
    ...steering.hand, zoom: steering.zoom, pointAt: (spot) => point(spot && touchAt(spot)), press,
    pressTwice: (spot) => { const place = groundAt(spot); if (steering.isFollowing()) press(spot); else if (place) steering.comeCloser(place); },
  });
  const resize = () => {
    const [width, height] = [host.clientWidth, host.clientHeight];
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.resize(width, height);
    setLineScale((0.00052 * 900 * 1.05) / Math.max(420, height));
  };
  const sharpen = (wanted: number) => { if (wanted === sharpness) return; sharpness = wanted; renderer.setPixelRatio(Math.min(PIXELS[wanted]!, devicePixelRatio)); resize(); };
  /** A canvas is wiped when its size changes, so that waits for the next picture. */
  let hasNewSize = false;
  const sizes = new ResizeObserver(() => { hasNewSize = true; });
  sizes.observe(host);
  resize();

  const layStreets = (town: TownState, time: number) => {
    land.makeRoomFor(Math.max(0, ...town.settlers.map(({ home }) => plotOf(home)?.stretch ?? 0)) + 2);
    streets = land.streets();
    const { x, z } = camera.now();
    built.update(streets, { houses: housesAt(town, time), settlers: town.settlers }, { lens: camera.lens, x, z });
  };
  const lightUp = (time: number, seconds: number, scene: Scene | undefined) => {
    const brought = scene && skyOf(scene, time);
    const light = lightAt(time, brought);
    if (light.key !== lightKey) {
      lightKey = light.key;
      fog.color.copy(light.sky);
      sun.color.copy(light.sun); sun.intensity = light.strength;
      fill.color.copy(light.shade); fill.intensity = light.fill;
      lamplight.color.set(light.lamps > 0.4 ? "#ffffff" : "#c9c3a6");
    }
    if (part !== light.part) onPartOfDay((part = light.part));
    const { x, z, distance } = camera.now();
    sky.update({ light, sky: brought, time, around: { x, z }, seconds, still });
    fog.near = distance * 1.2 + 40; fog.far = distance * 1.9 + 210;
    const reach = Math.min(SHADOW.far, Math.max(SHADOW.near, distance * 0.75));
    sun.target.position.set(x, 0, z - reach * 0.15);
    sun.position.copy(sun.target.position).addScaledVector(light.from, 1.6);
    const { camera: box } = sun.shadow;
    if (Math.abs(box.right - reach) > 1) { Object.assign(box, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 240 }); box.updateProjectionMatrix(); }
  };
  const embody = (key: string, look: Look, figure: Figure) => {
    const before = bodies.get(key);
    if (before) discard(before.figure.root);
    const body: Body = { figure, look: keyOf(look), touch: touchable("person", key, figure.root, [1, 2.1, 0.9]), lastSeen: performance.now() / 1000 };
    bodies.set(key, body);
    highlight(figure.root, isPicked(body.touch));
    return body;
  };
  /** One after the other, a little for every picture. Until it is their turn they are missing. */
  const makeNewcomers = (shown: readonly Somebody[]) => {
    const until = performance.now() + MAKING_MS;
    do {
      if (!making) {
        const next = shown.find(({ key }) => !bodies.has(key));
        if (!next) return;
        making = { key: next.key, look: next.look, steps: buildFigure(next.look, next.things) };
      }
      const step = making.steps.next();
      if (step.done) { embody(making.key, making.look, step.value); making = undefined; }
    } while (performance.now() < until);
  };
  /** Whoever stands between the camera and those it is there for sinks out of the way, like a house does. */
  const drawPeople = (people: readonly Somebody[], time: number, seconds: number, stars: ReadonlySet<string> | undefined) => {
    const { x, z } = camera.now();
    const [now, away] = [performance.now() / 1000, ({ pose }: Somebody) => Math.hypot(pose.x - x, pose.z - z)];
    const shown = [...people].sort((a, b) => away(a) - away(b)).slice(0, mostPeople);
    makeNewcomers(shown);
    /** One in each picture, at once, because it has to fit the moment. The others look as before until it is their turn. */
    let hasChanged = false;
    for (const { key, id, look, things, pose, held } of shown) {
      let body = bodies.get(key);
      if (!body) continue;
      if (!hasChanged && body.look !== keyOf(look)) { hasChanged = true; body = embody(key, look, createFigure(look, things)); }
      body.lastSeen = now;
      body.figure.pose(pose, { held, time });
      const isInTheWay = stars !== undefined && !stars.has(id) && camera.isBlockedBy(pose, BYSTANDER, BESIDE_STARS);
      body.touch.duck += (Number(isInTheWay) - body.touch.duck) * Math.min(1, seconds * 5);
      body.figure.root.position.y -= amusements.givesAt(pose.x, pose.z) + body.touch.duck * SINKS;
      body.figure.seenFrom(camera.lens.position.distanceTo(body.figure.root.position));
      const poked = body.pokedAt === undefined ? 1 : (now - body.pokedAt) / POKED_FOR;
      if (poked < 1 && !still) { body.figure.root.position.y += Math.sin(poked * Math.PI) * 0.7; body.figure.root.rotation.y += poked * Math.PI * 2; }
    }
    for (const [key, { figure: { root }, lastSeen }] of bodies) {
      root.visible = lastSeen === now;
      if (root.visible !== (root.parent !== null)) { if (root.visible) scenery.add(root); else root.removeFromParent(); }
      if (now - lastSeen > FORGOTTEN_AFTER) { discard(root); bodies.delete(key); }
    }
  };
  /** What is not part of `watched` makes room for it. */
  const drawThings = (things: readonly Shown[], seconds: number, watched?: Scene) => {
    const used = new Map(things.map((one) => [one.key, one]));
    for (const [key, { root, design }] of standing) if (used.get(key)?.design !== design) { discard(root); standing.delete(key); }
    for (const { key, scene, design, at, broken } of used.values()) {
      let one = standing.get(key);
      if (!one) {
        const pieces = broken ? design.blocks.map((block) => fromBlocks([{ ...block, x: 0, y: -block.height / 2, z: 0, tilt: 0 }])) : undefined;
        const root = pieces ? new THREE.Group().add(...pieces) : fromBlocks(design.blocks);
        root.matrixAutoUpdate = false;
        standing.set(key, (one = { design, root, pieces, duck: 0 }));
        scenery.add(root);
      }
      const isInTheWay = watched !== undefined && scene !== watched.id && camera.isBlockedBy({ x: at[3]!, z: at[11]! }, { radius: Math.max(design.width, design.depth) / 2, height: design.height, deep: design.depth / 2 }, BESIDE_STARS);
      one.duck += (Number(isInTheWay) - one.duck) * Math.min(1, seconds * 5);
      one.root.matrix.fromArray([...at, 0, 0, 0, 1]).transpose();
      one.root.matrix.elements[13] -= one.duck * (design.height + 0.5);
      one.pieces?.forEach((piece, i) => { const block = design.blocks[i]!; const now = fragmentAt(block, i, broken); piece.position.set(now.x, now.y + block.height / 2, now.z); piece.rotation.z = -now.tilt; });
    }
  };

  const [picture, room, projection] = [new THREE.Frustum(), new THREE.Sphere(), new THREE.Matrix4()];
  const isInPicture = ({ x, z }: { readonly x: number; readonly z: number }, metres: number) => { room.center.set(x, 1, z); room.radius = metres; return picture.intersectsSphere(room); };
  /** The spots of those who are out of the picture, or further from its middle than the ones there is room for. */
  const spotsUnseen = (places: readonly Whoabouts[], isNearby: (at: { readonly x: number; readonly z: number }, room: number) => boolean): ReadonlySet<object> => {
    const { x, z } = camera.now();
    const outside = places.filter(({ spot }) => !spot.inside).map(({ spot }) => { const at = onMap(spot.x, spot.z); return { spot, away: isNearby(at, ROOM_AROUND.person) ? Math.hypot(at.x - x, at.z - z) : Infinity }; });
    return new Set(outside.sort((a, b) => a.away - b.away).filter(({ away }, i) => i >= mostPeople || away === Infinity).map(({ spot }) => spot));
  };
  const spotOf = (one: Whoabouts) => onMap(one.spot.x, one.spot.z);
  const strollerAt = (places: readonly Whoabouts[], time: number) => {
    const turn = Math.floor(time / LOOK_SECONDS);
    const idle = turn % 4 ? places.filter(({ spot, walking, since }) => !spot.inside && !walking && since > time % LOOK_SECONDS) : [];
    return idle.length ? chanceFor("look", turn).pick(idle) : undefined;
  };

  /** Seen from further away, it has to be bigger. */
  const markerSize = () => clamp(camera.now().distance / 13, 0.6, 3);
  const showOwn = (body: Somebody | undefined, place: Whoabouts | undefined, time: number) => {
    ownMarker.visible = body !== undefined && !isMap();
    if (body) {
      const bounce = still ? 0 : Math.abs(Math.sin(time * 3.4));
      const size = markerSize();
      ownMarker.position.set(body.pose.x, topOf(body) + (0.3 + bounce * 0.16) * size, body.pose.z);
      ownMarker.rotation.y = still ? 0 : time * 1.6;
      ownMarker.scale.set(1 + (1 - bounce) * 0.12, 1 - (1 - bounce) * 0.16, 1 + (1 - bounce) * 0.12).multiplyScalar(size);
    }
    const to = place?.walking?.to;
    ownTarget.visible = to !== undefined && !to.inside;
    if (to) { const { x, z } = onMap(to.x, to.z); ownTarget.position.set(x, 0.09, z); ownTarget.scale.setScalar(still ? 1 : 1 + Math.sin(time * 5) * 0.09); }
  };
  const showSigns = ({ story }: TownState, time: number) => {
    const isOpen = story && story.now.choices.length > 0 && time > story.until && time < story.now.closes;
    square.showSigns(isOpen ? story.now.choices.map(({ label }, i) => ({ label, votes: chosenIn(story)!.counts[i]! })) : undefined);
  };

  return {
    canvas,
    draw: (town: TownState, time: number, { focus, own }: Wishes = {}): Drawn => {
      const at = performance.now();
      const seconds = clamp((at - lastFrame) / 1000, 1e-3, 0.1);
      lastFrame = at;
      if (hasNewSize) { hasNewSize = false; resize(); }
      sharpen(pace(seconds));
      /** Movement needs fine time, and the town's clock has grown too large for that. */
      const t = time % 3600;
      layStreets(town, time);
      camera.keepWithin(streets);
      picture.setFromProjectionMatrix(projection.multiplyMatrices(camera.lens.projectionMatrix, camera.lens.matrixWorldInverse));
      const scenes = scenesAt(town, time);
      const places = placesIn(town, time, scenes);
      steering.byKeys(controls.held(), seconds);
      const given = watching();
      const followed = given.kind === "person" ? places.find(({ resident }) => resident.id === given.who) : undefined;
      /** Somebody can be missing for a moment, while the page hears of them. */
      missedFor = given.kind === "person" && !followed ? missedFor + seconds : 0;
      if (missedFor > GIVES_UP_AFTER) watch({ kind: "action" });
      const { kind } = watching();
      const { x, z, distance } = camera.wanted();
      const isNear = (scene: Scene) => { const spot = onMap(scene.x, scene.z); return Math.abs(spot.x - x) < 9 && Math.abs(spot.z - z) < 9; };
      const main = kind === "person" ? followed?.scene : kind === "free" ? scenes.find(isNear) : scenes.find(({ id }) => id === focus) ?? director.choose(scenes, time, own);
      const idle = kind === "action" && !main ? strollerAt(places, time) : undefined;
      const reach = Math.min(SHOWN_WITHIN, distance + 45);
      /** What has been left behind by the picture before may be needed for this one, so whatever is near the spot that it goes to counts, too. */
      const isNearby = (seen: { readonly x: number; readonly z: number }, room: number) => { const away = Math.hypot(seen.x - x, seen.z - z); return away < reach && (away < distance || isInPicture(seen, room)); };
      const unseen = spotsUnseen(places, isNearby);
      const isInSight = (spot: { readonly x: number; readonly z?: number }) => !unseen.has(spot) && isNearby(onMap(spot.x, spot.z), ROOM_AROUND.scene);
      const staged = stage(town, time, places, scenes, (spot) => isInSight(spot) || Boolean(main && Math.abs(spot.x - main.x) < 12));
      const staging = { ...staged, people: glide(staged.people, seconds, new Set(places.flatMap(({ resident, walking }) => (walking?.flying ? [resident.id] : [])))) };

      const swing = (often: number, wide: number) => (still ? 0 : Math.sin(t * often) * wide);
      if (kind === "map") steering.overlook(seconds);
      else if (kind === "action") {
        const stroller = idle && spotOf(idle);
        const calm = (aim: Aim): Shot => ({ aim, eagerness: CALM });
        const shot = main ? director.film({ scene: main, middle: onMap(main.x, main.z), time, people: staging.people, things: staging.things, frame: camera.frame() })
          : calm(stroller ? { x: stroller.x, y: 1.6, z: stroller.z, distance: 13, pitch: 0.2, yaw: swing(0.05, 0.35) } : { x: LENGTH / 2 + Math.sin(t / 26) * 22, y: 1.8, z: -3, distance: 32, pitch: 0.3, yaw: swing(0.04, 0.4) });
        steering.film(shot, seconds);
      } else if (followed) {
        const body = staging.people.find(({ id }) => id === followed.resident.id);
        const isFlying = Boolean(followed.walking?.flying);
        const at = body?.pose ?? { ...spotOf(followed), y: 0 };
        /** Whoever sits up on something is seen along with it. */
        const under = isFlying ? 0 : Math.max(0, at.y);
        steering.follow({ at: { ...at, y: at.y - under }, height: 1.6 * followed.resident.look.height + under, isWalking: followed.walking !== undefined, isFlying }, seconds);
      } else steering.glide(seconds);
      lightUp(time, seconds, main);
      const falling = weatherAt(town, time);
      weather.show({ falling, design: falling?.of && designOf(falling.of), around: camera.now(), time, still });
      showSigns(town, time);
      square.update(seconds, time, still);
      const inUse = new Map(scenes.flatMap(({ place, from }) => (place ? [[place, time - from] as const] : [])));
      amusements.update(seconds, time, still, inUse, staging.people.map(({ pose }) => pose));
      drawPeople(staging.people, t, seconds, given.kind === "person" ? new Set([given.who, ...(main ? castOf(main) : [])]) : kind === "action" && main ? new Set(castOf(main)) : undefined);
      drawThings(staging.things, seconds, main);
      const height = heightOf(camera.now().distance);
      effects.show(height < 1 ? staging.effects : [], camera.lens);
      const ownBody = own === undefined ? undefined : staging.people.find(({ id, key }) => id === own && bodies.has(key));
      showOwn(ownBody, places.find(({ resident }) => resident.id === own), t);

      const now = camera.now();
      touchables = [...built.touchables(), ...square.touchables, ...amusements.touchables, ...[...bodies.values()].map(({ touch }) => touch)];
      if (pointedAt && !touchables.includes(pointedAt)) pointedAt = undefined;
      for (const one of touchables) if (one.kind !== "person") {
        const isInTheWay = kind !== "map" && one.kind !== "plot" && !inUse.has(one.id as PlaceId) && !isPicked(one) && camera.isBlockedBy(one.root.position, HIDES[one.kind]);
        settle(one, { seconds, time: t, isPointedAt: isPicked(one), isInTheWay, still });
      }
      isPrepared ||= prepare();
      if (isPrepared) { renderer.render(scenery, camera.lens); hasShown(); }

      const near = (one: Bubble) => Math.hypot(one.at[0] - now.x, one.at[2] - now.z);
      const bubbles = height === 1 ? [] : staging.spoken.flatMap(({ who, name, text }): Bubble[] => {
        const speaker = staging.people.find(({ id }) => id === who);
        if (!speaker || !bodies.has(speaker.key)) return [];
        const { x: headX, z: headZ } = speaker.pose;
        const covered = staging.people.filter(({ pose }) => Math.abs(pose.x - headX) < now.distance * BUBBLE_REACH && pose.z >= headZ - 0.5 && pose.z < headZ + 3);
        const top = Math.max(...covered.map((one) => topOf(one) + (one.id === own ? 0.75 : 0.3)));
        return [{ who, name, text, at: [headX, top, headZ] }];
      }).sort((a, b) => near(a) - near(b)).slice(0, BUBBLES_AT_ONCE);
      const told = (one: Whoabouts) => `${one.resident.name} ${doing(one).told}`;
      const caption = height > 0.5 || kind === "map" ? undefined : main?.title ?? (followed ? told(followed) : idle ? told(idle) : undefined);
      const marked = pointedAt ?? touchables.find((one) => one.kind !== "person" && isPicked(one));
      const tagFor = (one: Touchable): Labels["tag"] => {
        const [id, { x: left, y: up, z: deep }] = [one.id.split("#")[0]!, one.root.position];
        if (one.kind === "tree" || one.kind === "prop" || bubbles.some(({ who }) => who === id)) return undefined;
        const who = places.find(({ resident }) => resident.id === id);
        const at: Spot3 = [left, up + (one.kind === "person" ? 2.45 : one.kind === "plot" ? 2 : one.kind === "place" ? 2 * one.box.position.y + 0.35 : 6.4), deep + (one.kind === "house" ? 1.5 : 0)];
        return one.kind === "person" ? { name: who?.resident.name ?? "Somebody new", note: who ? doing(who).told : "", at } : { name: one.name, note: one.note, at };
      };
      const titles = height === 1 ? [] : staging.titled.flatMap(({ who, name, job }): (Tag & { who: string })[] => { const one = staging.people.find(({ id }) => id === who); return one ? [{ who, name, note: job, at: [one.pose.x, topOf(one) + 0.3, one.pose.z] }] : []; });
      const isNamed = ownBody && height < 1 && !bubbles.some(({ who }) => who === own);
      labels.show({
        faces: height === 1 ? [] : staging.people.filter(({ key }) => bodies.has(key)).map(faceOf), bubbles, titles, own: isNamed ? { name: nameIn(town, own!), at: [ownBody.pose.x, topOf(ownBody) + 0.75 * markerSize(), ownBody.pose.z] } : undefined, tag: marked && (height < 0.5 || marked.kind === "plot") ? tagFor(marked) : undefined, caption: caption ? { text: caption, isIdea: main?.form === "idea" } : undefined,
        height, markers: height > 0 ? markersIn({ town, time, scenes, streets, own, ownBody }) : [],
      }, camera.lens, camera.covered(), seconds);

      const middle = main && kind !== "map" ? main.x : onRoad(now.x, now.z, streets);
      return { scene: main, caption, spoken: bubbles, height, x: middle, stretch: stretchAt(middle) };
    },
    /** There is a picture. */
    whenShown,
    watching,
    watch,
    lookAt: (road: number, distance = 24) => steering.goTo(onMap(road), distance),
    lookAtStreet: goToStreet,
    lookAtPlot: goToPlot,
    zoom: (by: number) => steering.zoom(by),
    cover: (covered: Covered) => camera.cover(covered),
    pick: (next: { readonly kind: "person" | "plot"; readonly id: string } | undefined) => {
      picked = next && { kind: next.kind, id: next.kind === "person" ? `${next.id}#0` : next.id };
      for (const one of touchables) if (one.kind === "person" || one.kind === "plot") highlight(one.root, isPicked(one));
    },
    close: () => { controls.stop(); sizes.disconnect(); labels.remove(); sky.close(); weather.close(); effects.close(); discard(square.root); amusements.close(); land.close(); built.close(); bodies.forEach(({ figure }) => discard(figure.root)); renderer.dispose(); canvas.remove(); },
  };
};
export type World = ReturnType<typeof createWorld>;
