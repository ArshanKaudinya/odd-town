/** The town in three dimensions, at any moment and from anywhere. */
import * as THREE from "three";
import { clamp } from "../../render/src/geometry.ts";
import { fragmentAt } from "../../render/src/motion.ts";
import type { ThingDesign } from "../../render/src/design/thing.ts";
import { chanceFor } from "../src/chance.ts";
import type { Look } from "../src/look.ts";
import { housesAt, weatherAt } from "../src/makeovers.ts";
import { chosenIn } from "../src/story.ts";
import { LENGTH, onGround, plotOf, plotX, stretchAt, stretchName } from "../src/street.ts";
import { scenesAt, type Scene, type TownState } from "../src/town.ts";
import { faceOf, topOf } from "./acting.ts";
import { createCamera, following, type Aim, type Covered, type Watching } from "./camera.ts";
import { listen } from "./controls.ts";
import { createDirector, type Shot } from "./directing.ts";
import { createEffects } from "./effects.ts";
import { createFigure, type Figure } from "./figure.ts";
import { lightAt, type PartOfDay } from "./hours.ts";
import { createLand } from "./island.ts";
import { createLabels, type Bubble, type Labels, type Spot3, type Tag } from "./labels.ts";
import { groundUnder, onMap, onRoad, onRoadAt, streetNear, streetZ } from "./map.ts";
import { createSky } from "./sky.ts";
import { discard, fromBlocks, highlight, lamplight, setLineScale, Solids } from "./solids.ts";
import { buildSquare } from "./square.ts";
import { designOf, doing, nameIn, placesIn, skyOf, stage, type Shown, type Somebody, type Whoabouts } from "./staging.ts";
import { createStreets } from "./streets.ts";
import { settle, touchable, touchedBy, type Touchable } from "./touch.ts";
import { createWeather } from "./weather.ts";

export type Pressed =
  | { readonly kind: "person" | "plot" | "house"; readonly id: string }
  | { readonly kind: "ground"; /** Along the road. */ readonly x: number; /** How far from the houses. */ readonly z: number }
  | { readonly kind: "sign"; readonly choice: number };
/** `focus` is a scene to stay with, whatever else is going on. `own` is the character of whoever watches. */
export interface Wishes { readonly focus?: string; readonly own?: string }
export interface Listeners {
  readonly onPress: (pressed: Pressed | undefined) => void;
  readonly onWatching: (watching: Watching) => void; readonly onPartOfDay: (part: PartOfDay) => void;
}
export interface Drawn { readonly scene?: Scene; readonly caption?: string; /** The spot on the road in the middle of the picture. */ readonly x: number; readonly stretch: number }

/** Phones draw fewer people, and softer shadows. */
const [SMALL_SCREEN, MOST_ON_SMALL] = [500, 22];
const [MOST_PEOPLE, NAMED_FROM, SHOWN_WITHIN] = [44, 60, 110];
const BUBBLES_AT_ONCE = 5;
const LOOK_SECONDS = 12;
const FORGOTTEN_AFTER = 20;
const POKED_FOR = 0.7;
const PIXELS = [2, 1.5, 1.25, 1, 0.8] as const;
const [SLOW_FRAME, PATIENCE] = [1 / 34, 90];
const SHADOW = { near: 14, far: 78 } as const;
/** The camera walks up to what is near, and cuts to what is further away than this. */
const [CUTS_FROM, CUTS_FROM_TURN] = [15, 0.8];
const [NEAREST, FURTHEST] = [0.55, 5];
/** How much of the picture things can hide when they stand in front of the camera. */
const HIDES = { house: { radius: 2.2, height: 6 }, tree: { radius: 1.1, height: 4 }, prop: { radius: 0.4, height: 2.6 } } as const;
const [CUT, CALM, WITH_SOMEBODY, WITH_A_FLIER, DRAGGED] = [Infinity, 2.2, 4, 7, 16];
/** Bubbles stay clear of the heads this near to whoever speaks, as a share of how far away the camera is. */
const BUBBLE_REACH = 0.1;
const keys = new WeakMap<Look, string>();
/** The same for looks that look the same. */
const keyOf = (look: Look) => { let key = keys.get(look); if (!key) keys.set(look, (key = JSON.stringify(look))); return key; };

/** In shares of the picture, from its top left. */
interface InPicture { readonly x: number; readonly y: number }
interface Body { readonly figure: Figure; readonly touch: Touchable; readonly look: string; lastSeen: number; pokedAt?: number }
interface Standing { readonly design: ThingDesign; readonly root: THREE.Object3D; readonly pieces?: readonly THREE.Object3D[] }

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
  const canvas = Object.assign(document.createElement("canvas"), { tabIndex: 0 });
  canvas.setAttribute("role", "application");
  canvas.setAttribute("aria-label", "The live town. Arrow keys move along the streets, plus and minus move closer and further.");
  Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block", touchAction: "none", cursor: "grab", outlineOffset: "-4px" });
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  host.append(canvas);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  let quality = Math.max(0, PIXELS.findIndex((most) => most <= devicePixelRatio));
  renderer.setPixelRatio(Math.min(PIXELS[quality]!, devicePixelRatio));

  const scenery = new THREE.Scene();
  const fog = (scenery.fog = new THREE.Fog("#fff", 95, 230));
  const sun = new THREE.DirectionalLight("#fff", 2.4);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(isSmall ? 1024 : 2048); sun.shadow.bias = -6e-4; sun.shadow.normalBias = 0.04;
  const fill = new THREE.HemisphereLight("#fff", "#c9a58d", 1.5);
  const [ownMarker, ownTarget] = [marker(), target()];
  scenery.add(sun, sun.target, fill, ownMarker, ownTarget);
  const [sky, weather, effects, square, director] = [createSky(scenery, { isSmall }), createWeather(scenery, { isSmall }), createEffects(scenery), buildSquare(), createDirector(still)];
  scenery.add(square.root);

  const camera = createCamera();
  let watching: Watching = { kind: "action" };
  let streets = 1;
  const [land, built] = [createLand({ isSmall }), createStreets({ isSmall })];
  scenery.add(land.root, built.root);
  const bodies = new Map<string, Body>();
  const standing = new Map<string, Standing>();
  let pointedAt: Touchable | undefined;
  let picked: { readonly kind: Touchable["kind"]; readonly id: string } | undefined;
  let touchables: readonly Touchable[] = [];
  let lightKey = "";
  let part: PartOfDay | undefined;
  let [lastFrame, averageFrame, slowFrames] = [performance.now(), 1 / 60, 0];

  const watch = (next: Watching) => {
    if (next.kind === watching.kind && (next.kind !== "person" || (watching.kind === "person" && watching.who === next.who))) return;
    if (next.kind === "person") followedFrom = 1;
    watching = next;
    onWatching(next);
  };
  /** How far from somebody who is followed, as a share of the usual distance. */
  let followedFrom = 1;
  const free = () => { if (watching.kind !== "free") { camera.takeOver(); watch({ kind: "free" }); } };
  const zoom = (by: number, around?: { readonly x: number; readonly z: number }) => {
    if (watching.kind === "person") { followedFrom = clamp(followedFrom * by, NEAREST, FURTHEST); return; }
    free();
    camera.zoom(by, around);
  };
  const goTo = (x: number, z: number, distance: number) => { watch({ kind: "free" }); camera.aim({ x, y: 1.6, z, distance, pitch: 0.34, yaw: 0 }); };
  const goToPlot = (plot: string) => { const place = plotOf(plot); if (!place) return; const { x, z } = onMap(plotX(place)); goTo(x, z - 3, 19); };
  const goToStreet = (stretch: number) => goTo(LENGTH / 2, streetZ(stretch), 46);
  const labels = createLabels(host, { onStreet: goToStreet, onPin: () => watch({ kind: "action" }) });

  /** Whom a body belongs to: a story can bring copies of somebody. */
  const idOf = ({ id }: Touchable) => id.split("#")[0]!;
  const isPicked = (one: Touchable) => one === pointedAt || (picked?.kind === one.kind && picked.id === one.id);
  const ray = new THREE.Raycaster();
  const touchAt = ({ x, y }: InPicture) => { ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), camera.lens); return touchedBy(ray, touchables); };
  /** The ground at a place in the picture, on the map. */
  const groundAt = ({ x, y }: InPicture) => { ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), camera.lens); return groundUnder(ray.ray); };
  /** Somewhere to stand, near where the picture was pressed. */
  const standingAt = (spot: InPicture): Pressed | undefined => {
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
  const press = (spot: InPicture) => {
    const one = touchAt(spot);
    if (one) one.since = 0;
    if (one?.kind === "person") { const body = bodies.get(one.id); if (body) body.pokedAt = performance.now() / 1000; }
    switch (one?.kind) {
      case "plot": goToPlot(one.id); return onPress({ kind: "plot", id: one.id });
      case "house": return onPress({ kind: "house", id: one.id });
      case "person": return onPress({ kind: "person", id: idOf(one) });
      case "sign": return onPress({ kind: "sign", choice: Number(one.id) });
      default: return onPress(standingAt(spot));
    }
  };
  const controls = listen(canvas, {
    pan: (dx, dy) => { free(); camera.pan(dx, dy); }, fling: camera.fling, turn: (yaw, pitch) => { free(); camera.turn(yaw, pitch); },
    zoom: (by, at) => zoom(by, at && groundAt(at)), pointAt: (spot) => point(spot && touchAt(spot)), press,
    pressTwice: (spot) => { const place = groundAt(spot); if (place) { free(); camera.flyTo(place); } },
  });
  const resize = () => {
    const [width, height] = [host.clientWidth, host.clientHeight];
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.resize(width, height);
    setLineScale((0.00052 * 900 * 1.05) / Math.max(420, height));
  };
  const sizes = new ResizeObserver(resize);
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
  const drawPeople = (people: readonly Somebody[], time: number) => {
    const { x, z } = camera.now();
    const [now, away] = [performance.now() / 1000, ({ pose }: Somebody) => Math.hypot(pose.x - x, pose.z - z)];
    const shown = [...people].sort((a, b) => away(a) - away(b)).slice(0, isSmall ? MOST_ON_SMALL : MOST_PEOPLE);
    /** One in each picture, so that none takes long. Until it is their turn newcomers are missing, and whoever changes looks as before. */
    let hasBuilt = false;
    for (const { key, look, things, pose, held } of shown) {
      let body = bodies.get(key);
      if (!hasBuilt && body?.look !== keyOf(look)) {
        hasBuilt = true;
        if (body) discard(body.figure.root);
        const figure = createFigure(look, things);
        body = { figure, look: keyOf(look), touch: touchable("person", key, figure.root, [1, 2.1, 0.9]), lastSeen: now };
        bodies.set(key, body);
        scenery.add(figure.root);
        highlight(figure.root, isPicked(body.touch));
      }
      if (!body) continue;
      body.lastSeen = now;
      body.figure.pose(pose, { held, time });
      body.figure.seenFrom(camera.lens.position.distanceTo(body.figure.root.position));
      const poked = body.pokedAt === undefined ? 1 : (now - body.pokedAt) / POKED_FOR;
      if (poked < 1 && !still) { body.figure.root.position.y += Math.sin(poked * Math.PI) * 0.7; body.figure.root.rotation.y += poked * Math.PI * 2; }
    }
    for (const [key, { figure, lastSeen }] of bodies) { figure.root.visible = lastSeen === now; if (now - lastSeen > FORGOTTEN_AFTER) { discard(figure.root); bodies.delete(key); } }
  };
  const drawThings = (things: readonly Shown[]) => {
    const used = new Map(things.map((one) => [one.key, one]));
    for (const [key, { root, design }] of standing) if (used.get(key)?.design !== design) { discard(root); standing.delete(key); }
    for (const { key, design, at, broken } of used.values()) {
      let one = standing.get(key);
      if (!one) {
        const pieces = broken ? design.blocks.map((block) => fromBlocks([{ ...block, x: 0, y: -block.height / 2, z: 0, tilt: 0 }])) : undefined;
        const root = pieces ? new THREE.Group().add(...pieces) : fromBlocks(design.blocks);
        root.matrixAutoUpdate = false;
        standing.set(key, (one = { design, root, pieces }));
        scenery.add(root);
      }
      one.root.matrix.fromArray([...at, 0, 0, 0, 1]).transpose();
      one.pieces?.forEach((piece, i) => { const block = design.blocks[i]!; const now = fragmentAt(block, i, broken); piece.position.set(now.x, now.y + block.height / 2, now.z); piece.rotation.z = -now.tilt; });
    }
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
    ownMarker.visible = body !== undefined;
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
      const seconds = Math.min(0.1, (at - lastFrame) / 1000);
      lastFrame = at;
      /** Movement needs fine time, and the town's clock has grown too large for that. */
      const t = time % 3600;
      layStreets(town, time);
      camera.keepWithin(streets);
      const scenes = scenesAt(town, time);
      const places = placesIn(town, time, scenes);
      const followed = watching.kind === "person" ? places.find(({ resident }) => watching.kind === "person" && resident.id === watching.who) : undefined;
      if (watching.kind === "person" && !followed) watch({ kind: "action" });
      const { x, z, distance } = camera.wanted();
      const isNear = (scene: Scene) => { const spot = onMap(scene.x); return Math.abs(spot.x - x) < 9 && Math.abs(spot.z - z) < 9; };
      const main = watching.kind === "person" ? followed?.scene : watching.kind === "free" ? scenes.find(isNear) : scenes.find(({ id }) => id === focus) ?? director.choose(scenes, time, own);
      const idle = watching.kind === "action" && !main ? strollerAt(places, time) : undefined;
      const reach = Math.min(SHOWN_WITHIN, distance + 45);
      const isInSight = (spot: { readonly x: number; readonly z?: number }) => { const seen = onMap(spot.x, spot.z); return Math.hypot(seen.x - x, seen.z - z) < reach; };
      const staging = stage(town, time, places, scenes, (spot) => isInSight(spot) || Boolean(main && Math.abs(spot.x - main.x) < 12));

      const swing = (often: number, wide: number) => (still ? 0 : Math.sin(t * often) * wide);
      let eagerness = CALM;
      if (watching.kind === "map") camera.aim(camera.overTown(streets, streetNear(z, streets)));
      else if (watching.kind === "action") {
        const stroller = idle && spotOf(idle);
        const calm = (aim: Aim): Shot => ({ aim, eagerness: CALM });
        const shot = main ? director.film({ scene: main, middle: onMap(main.x), time, people: staging.people, things: staging.things, frame: camera.frame() })
          : calm(stroller ? { x: stroller.x, y: 1.6, z: stroller.z, distance: 13, pitch: 0.2, yaw: swing(0.05, 0.35) } : { x: LENGTH / 2 + Math.sin(t / 26) * 22, y: 1.8, z: -3, distance: 32, pitch: 0.3, yaw: swing(0.04, 0.4) });
        const from = camera.now();
        const turned = Math.abs(Math.sin((shot.aim.yaw - from.yaw) / 2)) * 2;
        eagerness = Math.hypot(shot.aim.x - from.x, shot.aim.z - from.z) > CUTS_FROM || turned > CUTS_FROM_TURN ? CUT : shot.eagerness;
        camera.aim(shot.aim);
      } else if (followed) {
        const body = staging.people.find(({ id }) => id === followed.resident.id);
        const isFlying = followed.walking?.flying;
        eagerness = isFlying ? WITH_A_FLIER : WITH_SOMEBODY;
        const aim = following({ ...(body?.pose ?? spotOf(followed)), height: 1.6 * followed.resident.look.height }, { frame: camera.frame(), into: t, still });
        camera.aim({ ...aim, distance: aim.distance * followedFrom * (isFlying ? 1.8 : 1) });
      }
      camera.move(Math.max(seconds, 1e-3), controls.isDragging() ? DRAGGED : eagerness);
      lightUp(time, seconds, main);
      const falling = weatherAt(town, time);
      weather.show({ falling, design: falling?.of && designOf(falling.of), around: camera.now(), time, still });
      showSigns(town, time);
      square.update(seconds, time, still);
      drawPeople(staging.people, t);
      drawThings(staging.things);
      effects.show(staging.effects, camera.lens);
      const ownBody = own === undefined ? undefined : staging.people.find(({ id, key }) => id === own && bodies.has(key));
      showOwn(ownBody, places.find(({ resident }) => resident.id === own), t);

      const now = camera.now();
      touchables = [...built.touchables(), ...square.touchables, ...[...bodies.values()].map(({ touch }) => touch)];
      if (pointedAt && !touchables.includes(pointedAt)) pointedAt = undefined;
      for (const one of touchables) if (one.kind !== "person") {
        const isInTheWay = watching.kind !== "map" && one.kind !== "plot" && one.kind !== "sign" && !isPicked(one) && camera.isBlockedBy(one.root.position, HIDES[one.kind]);
        settle(one, { seconds, time: t, isPointedAt: isPicked(one), isInTheWay, still });
      }
      renderer.render(scenery, camera.lens);

      const isMap = now.distance > NAMED_FROM;
      const near = (one: Bubble) => Math.hypot(one.at[0] - now.x, one.at[2] - now.z);
      const bubbles = isMap ? [] : staging.spoken.flatMap(({ who, name, text }): Bubble[] => {
        const speaker = staging.people.find(({ id }) => id === who);
        if (!speaker || !bodies.has(speaker.key)) return [];
        const { x: headX, z: headZ } = speaker.pose;
        const top = Math.max(...staging.people.filter(({ pose }) => Math.abs(pose.x - headX) < now.distance * BUBBLE_REACH && pose.z >= headZ - 0.5 && pose.z < headZ + 3).map(topOf));
        return [{ who, name, text, at: [headX, top + (who === own ? 0.75 : 0.3), headZ] }];
      }).sort((a, b) => near(a) - near(b)).slice(0, BUBBLES_AT_ONCE);
      const told = (one: Whoabouts) => `${one.resident.name} ${doing(one).told}`;
      const caption = isMap || watching.kind === "map" ? undefined : main?.title ?? (followed ? told(followed) : idle ? told(idle) : undefined);
      const marked = pointedAt ?? touchables.find((one) => one.kind !== "person" && isPicked(one));
      const tagFor = (one: Touchable): Labels["tag"] => {
        const [id, { x: left, y: up, z: deep }] = [one.id.split("#")[0]!, one.root.position];
        if (one.kind === "tree" || one.kind === "prop" || bubbles.some(({ who }) => who === id)) return undefined;
        const who = places.find(({ resident }) => resident.id === id);
        const at: Spot3 = [left, up + (one.kind === "person" ? 2.45 : one.kind === "plot" ? 2 : 6.4), deep + (one.kind === "house" ? 1.5 : 0)];
        return one.kind === "person" ? { name: who?.resident.name ?? "Somebody new", note: who ? doing(who).told : "", at } : { name: one.name, note: one.note, at };
      };
      const titles = isMap ? [] : staging.titled.flatMap(({ who, name, job }): (Tag & { who: string })[] => { const one = staging.people.find(({ id }) => id === who); return one ? [{ who, name, note: job, at: [one.pose.x, topOf(one) + 0.3, one.pose.z] }] : []; });
      const isNamed = ownBody && (isMap || !bubbles.some(({ who }) => who === own));
      labels.show({
        faces: isMap ? [] : staging.people.filter(({ key }) => bodies.has(key)).map(faceOf), bubbles, titles, own: isNamed ? { name: nameIn(town, own!), at: [ownBody.pose.x, topOf(ownBody) + 0.75 * markerSize(), ownBody.pose.z] } : undefined, tag: marked && tagFor(marked), caption: caption ? { text: caption, isIdea: main?.form === "idea" } : undefined,
        streets: isMap ? Array.from({ length: streets }, (_, stretch) => ({ stretch, name: stretchName(stretch), at: [LENGTH / 2, 0.6, streetZ(stretch) + 2] as const })) : [],
        pin: isMap && main && !camera.isTall() ? { title: main.title, at: [onMap(main.x).x, 6.6, onMap(main.x).z - 2] } : undefined,
      }, camera.lens, camera.covered(), seconds);

      averageFrame += (seconds - averageFrame) * 0.05;
      slowFrames = averageFrame > SLOW_FRAME && !document.hidden ? slowFrames + 1 : 0;
      if (slowFrames > PATIENCE && quality < PIXELS.length - 1) { slowFrames = 0; renderer.setPixelRatio(PIXELS[++quality]!); resize(); }
      const middle = main && watching.kind !== "map" ? main.x : onRoad(now.x, now.z, streets);
      return { scene: main, caption, x: middle, stretch: stretchAt(middle) };
    },
    watching: () => watching,
    watch,
    lookAt: (road: number, distance = 24) => { const { x, z } = onMap(road); goTo(x, z, distance); },
    lookAtStreet: goToStreet,
    lookAtPlot: goToPlot,
    zoom: (by: number) => zoom(by),
    cover: (covered: Covered) => camera.cover(covered),
    pick: (next: { readonly kind: "person" | "plot"; readonly id: string } | undefined) => {
      picked = next && { kind: next.kind, id: next.kind === "person" ? `${next.id}#0` : next.id };
      for (const one of touchables) if (one.kind === "person" || one.kind === "plot") highlight(one.root, isPicked(one));
    },
    close: () => { controls.stop(); sizes.disconnect(); labels.remove(); sky.close(); weather.close(); effects.close(); discard(square.root); land.close(); built.close(); bodies.forEach(({ figure }) => discard(figure.root)); renderer.dispose(); canvas.remove(); },
  };
};
export type World = ReturnType<typeof createWorld>;
