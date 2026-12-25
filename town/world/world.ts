/** The town in three dimensions, at any moment and from anywhere. */
import * as THREE from "three";
import type { Character } from "../../render/src/story-spec.ts";
import type { ThingDesign } from "../../render/src/design/thing.ts";
import { fragmentAt } from "../../render/src/motion.ts";
import { headTop } from "../../render/src/pose.ts";
import { chanceFor } from "../src/chance.ts";
import { LENGTH, plotOf, plotX, stretchAt, stretchName } from "../src/street.ts";
import { scenesAt, type Scene, type TownState } from "../src/town.ts";
import { createCamera, type Covered, type Watching } from "./camera.ts";
import { listen } from "./controls.ts";
import { createFigure, type Figure } from "./figure.ts";
import { lightAt, type PartOfDay } from "./hours.ts";
import { createLabels, type Bubble, type Labels, type Spot3 } from "./labels.ts";
import { BETWEEN_STREETS, onMap, onRoad, streetNear, streetZ } from "./map.ts";
import { discard, fromBlocks, highlight, lamplight, setLineScale } from "./solids.ts";
import { speakingAt } from "./acting.ts";
import { doing, placesIn, skyOf, stage, type Shown, type Somebody, type Staging, type Whoabouts } from "./staging.ts";
import { buildStreet, groundFor, homesOf, lightLamps, type Street } from "./streets.ts";
import { settle, touchable, touchedBy, type Touchable } from "./touch.ts";

export interface Pressed { readonly kind: "person" | "plot"; readonly id: string }
export interface Listeners {
  readonly onPress: (pressed: Pressed | undefined) => void;
  readonly onWatching: (watching: Watching) => void; readonly onPartOfDay: (part: PartOfDay) => void;
}
export interface Drawn { readonly scene?: Scene; readonly caption?: string; /** The spot on the road in the middle of the picture. */ readonly x: number; readonly stretch: number }

/** Phones draw fewer people, and softer shadows. */
const [SMALL_SCREEN, MOST_ON_SMALL] = [500, 22];
const [MOST_PEOPLE, NAMED_FROM, FACES_WITHIN, SHOWN_WITHIN] = [44, 60, 55, 110];
const BUBBLES_AT_ONCE = 3;
const LOOK_SECONDS = 12;
const BUILDING_MS = 10;
const FORGOTTEN_AFTER = 20;
const POKED_FOR = 0.7;
const TALLEST_BUBBLE = 0.35;
const PIXELS = [2, 1.5, 1.25, 1, 0.8] as const;
const [SLOW_FRAME, PATIENCE] = [1 / 34, 90];
const SHADOW = { near: 14, far: 78 } as const;
const worthWatching = (scenes: readonly Scene[]) => [...scenes].sort((a, b) => Number(b.byViewer) - Number(a.byViewer) || a.from - b.from)[0];

interface Body { readonly figure: Figure; readonly touch: Touchable; readonly look: Character; lastSeen: number; pokedAt?: number }
interface Standing { readonly root: THREE.Object3D; readonly pieces?: readonly THREE.Object3D[] }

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
  const background = (scenery.background = new THREE.Color("#fff"));
  const sun = new THREE.DirectionalLight("#fff", 2.4);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(isSmall ? 1024 : 2048); sun.shadow.bias = -6e-4; sun.shadow.normalBias = 0.04;
  const fill = new THREE.HemisphereLight("#fff", "#c9a58d", 1.5);
  scenery.add(sun, sun.target, fill);

  const camera = createCamera();
  let watching: Watching = { kind: "action" };
  let streets = 1;
  let ground: { readonly streets: number; readonly root: THREE.Object3D } | undefined;
  const built = new Map<number, Street>();
  const bodies = new Map<string, Body>();
  const standing = new Map<ThingDesign, Standing>();
  let pointedAt: Touchable | undefined;
  let picked: { readonly kind: Touchable["kind"]; readonly id: string } | undefined;
  let touchables: readonly Touchable[] = [];
  let lightKey = "";
  let part: PartOfDay | undefined;
  let [lastFrame, averageFrame, slowFrames] = [performance.now(), 1 / 60, 0];

  const watch = (next: Watching) => {
    if (next.kind === watching.kind && (next.kind !== "person" || (watching.kind === "person" && watching.who === next.who))) return;
    if (next.kind === "person") camera.aim({ distance: 10.5, pitch: 0.2 });
    watching = next;
    onWatching(next);
  };
  const free = () => { if (watching.kind !== "free") { camera.takeOver(); watch({ kind: "free" }); } };
  const goTo = (x: number, z: number, distance: number) => { watch({ kind: "free" }); camera.aim({ x, y: 1.6, z, distance, pitch: 0.34, yaw: 0 }); };
  const goToPlot = (plot: string) => { const place = plotOf(plot); if (!place) return; const { x, z } = onMap(plotX(place)); goTo(x, z - 3, 19); };
  const goToStreet = (stretch: number) => goTo(LENGTH / 2, streetZ(stretch), 46);
  const labels = createLabels(host, { onStreet: goToStreet, onPin: () => watch({ kind: "action" }) });

  const isPicked = (one: Touchable) => one === pointedAt || (picked?.kind === one.kind && picked.id === one.id);
  const ray = new THREE.Raycaster();
  const touchAt = ({ x, y }: { readonly x: number; readonly y: number }) => { ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), camera.lens); return touchedBy(ray, touchables); };
  const point = (one: Touchable | undefined) => {
    if (one === pointedAt) return;
    const before = pointedAt;
    pointedAt = one;
    if (before && !isPicked(before)) highlight(before.root, false);
    if (one) highlight(one.root, true);
    canvas.style.cursor = one ? "pointer" : "grab";
  };
  const press = (one: Touchable | undefined) => {
    if (one) one.since = 0;
    if (one?.kind === "person") { const body = bodies.get(one.id); if (body) body.pokedAt = performance.now() / 1000; }
    if (one?.kind === "plot") { goToPlot(one.id); onPress({ kind: "plot", id: one.id }); }
    else if (one?.kind === "person" || one?.kind === "house") onPress({ kind: "person", id: one.id.split("#")[0]! });
    else if (!one) onPress(undefined);
  };
  const controls = listen(canvas, {
    pan: (dx, dy) => { free(); camera.pan(dx, dy); }, turn: (yaw, pitch) => { free(); camera.turn(yaw, pitch); },
    zoom: (by) => { if (watching.kind !== "person") free(); camera.zoom(by); }, pointAt: (spot) => point(spot && touchAt(spot)), press: (spot) => press(touchAt(spot)),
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

  const layStreets = (town: TownState) => {
    streets = Math.max(0, ...town.settlers.map(({ home }) => plotOf(home)?.stretch ?? 0)) + 2;
    if (ground?.streets !== streets) { if (ground) discard(ground.root); scenery.add((ground = { streets, root: groundFor(streets) }).root); }
    const { z, distance } = camera.wanted();
    const reach = Math.min(130, Math.max(50, distance * 0.75));
    const wanted = [...Array(streets).keys()].filter((stretch) => streetZ(stretch) < z + reach * 0.6 && streetZ(stretch) > z - reach).sort((a, b) => Math.abs(streetZ(a) - z) - Math.abs(streetZ(b) - z));
    const missing = wanted.find((stretch) => !built.has(stretch));
    if (missing !== undefined) { const street = buildStreet(missing); built.set(missing, street); scenery.add(street.root); }
    const homes = homesOf(town.settlers);
    for (const [stretch, street] of built) if (stretch < streets && Math.abs(streetZ(stretch) - z) < reach + BETWEEN_STREETS * 2) street.update(homes); else { street.close(); built.delete(stretch); }
  };
  const lightUp = (time: number, scene: Scene | undefined) => {
    const light = lightAt(time, scene && skyOf(scene, time));
    if (light.key !== lightKey) {
      lightKey = light.key;
      background.copy(light.sky); fog.color.copy(light.sky);
      sun.color.copy(light.sun); sun.intensity = light.strength;
      fill.color.copy(light.shade); fill.intensity = light.fill;
      lamplight.color.set(light.lamps > 0.4 ? "#ffffff" : "#c9c3a6");
      lightLamps(light.lamps);
    }
    if (part !== light.part) onPartOfDay((part = light.part));
    const { x, z, distance } = camera.now();
    fog.near = distance + 40; fog.far = distance + 210;
    const reach = Math.min(SHADOW.far, Math.max(SHADOW.near, distance * 0.75));
    sun.target.position.set(x, 0, z - reach * 0.15);
    sun.position.copy(sun.target.position).addScaledVector(light.from, 1.6);
    const { camera: box } = sun.shadow;
    if (Math.abs(box.right - reach) > 1) { Object.assign(box, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 240 }); box.updateProjectionMatrix(); }
  };
  const drawPeople = (people: readonly Somebody[]) => {
    const { x, z, distance } = camera.now();
    const [now, away] = [performance.now() / 1000, ({ pose }: Somebody) => Math.hypot(pose.x - x, pose.z - z)];
    const shown = [...people].sort((a, b) => away(a) - away(b)).slice(0, isSmall ? MOST_ON_SMALL : MOST_PEOPLE);
    const until = performance.now() + BUILDING_MS;
    for (const { key, performer: { role }, pose, held } of shown) {
      let body = bodies.get(key);
      if (body && body.look !== role.character && JSON.stringify(body.look) !== JSON.stringify(role.character)) { discard(body.figure.root); bodies.delete(key); body = undefined; }
      if (!body) {
        if (performance.now() > until) continue;
        const figure = createFigure(role);
        body = { figure, look: role.character, touch: touchable("person", key, figure.root, [1, 2.1, 0.9]), lastSeen: now };
        bodies.set(key, body);
        scenery.add(figure.root);
        highlight(figure.root, isPicked(body.touch));
      }
      body.lastSeen = now;
      body.figure.pose(pose, held);
      body.figure.showDetails(distance < FACES_WITHIN);
      const poked = body.pokedAt === undefined ? 1 : (now - body.pokedAt) / POKED_FOR;
      if (poked < 1 && !still) { body.figure.root.position.y += Math.sin(poked * Math.PI) * 0.7; body.figure.root.rotation.y += poked * Math.PI * 2; }
    }
    for (const [key, { figure, lastSeen }] of bodies) { figure.root.visible = lastSeen === now; if (now - lastSeen > FORGOTTEN_AFTER) { discard(figure.root); bodies.delete(key); } }
  };
  const drawThings = (things: readonly Shown[]) => {
    const used = new Map(things.map((one) => [one.design, one]));
    for (const [design, { root }] of standing) if (!used.has(design)) { discard(root); standing.delete(design); }
    for (const { design, at, broken } of used.values()) {
      let one = standing.get(design);
      if (!one) {
        const pieces = broken ? design.blocks.map((block) => fromBlocks([{ ...block, x: 0, y: -block.height / 2, z: 0, tilt: 0 }])) : undefined;
        const root = pieces ? new THREE.Group().add(...pieces) : fromBlocks(design.blocks);
        root.matrixAutoUpdate = false;
        standing.set(design, (one = { root, pieces }));
        scenery.add(root);
      }
      one.root.matrix.fromArray([...at, 0, 0, 0, 1]).transpose();
      one.pieces?.forEach((piece, i) => { const block = design.blocks[i]!; const now = fragmentAt(block, i, broken); piece.position.set(now.x, now.y + block.height / 2, now.z); piece.rotation.z = -now.tilt; });
    }
  };

  const topOf = ({ performer: { role: { build } }, pose }: Somebody) => pose.y + pose.size * headTop(build, pose.headScale);
  const spotOf = (one: Whoabouts) => onMap(one.spot.x, one.spot.z);
  /** Everybody and everything in a scene, with room for a bubble. */
  const frameScene = (scene: Scene, time: number, { people, things }: Staging) => {
    const middle = onMap(scene.x);
    const names = new Set([...scene.script.cast, ...scene.script.newcomers.map(({ id }) => id)]);
    const cast = people.filter(({ id, pose }) => names.has(id) && Math.abs(pose.x - middle.x) < 7);
    const boxes = things.filter(({ scene: owner, at }) => owner === scene.id && Math.abs(at[3]! - middle.x) < 6 && Math.abs(at[11]! - middle.z) < 6 && at[7]! < 6).map(({ design, at }) => ({ left: at[3]! - (design.width * at[0]!) / 2, right: at[3]! + (design.width * at[0]!) / 2, top: at[7]! + design.height * at[5]! }));
    const [left, right] = [Math.min(middle.x, ...cast.map(({ pose }) => pose.x - pose.size * 0.5), ...boxes.map((one) => one.left)), Math.max(middle.x, ...cast.map(({ pose }) => pose.x + pose.size * 0.5), ...boxes.map((one) => one.right))];
    const top = Math.max(2.2, ...cast.map(topOf), ...boxes.map((one) => one.top));
    const half = Math.tan((camera.lens.fov * Math.PI) / 360);
    const speaker = cast.find(({ id }) => id === speakingAt(scene, time - scene.from)?.who);
    const centre = (left + right) / 2;
    const usual = camera.isTall() ? 15 : 12;
    const distance = Math.min(40, Math.max(usual, (right - left + 1.4) / (2 * half * Math.min(1.7, camera.freeAspect())), (top * (1 + TALLEST_BUBBLE) + 1) / (2 * half)));
    return { x: speaker && distance < 15 ? centre * 0.65 + speaker.pose.x * 0.35 : centre, y: Math.max(1.75, top * 0.62), z: middle.z, distance, pitch: 0.17, yaw: still ? 0 : Math.sin(time * 0.07) * 0.26 };
  };
  const strollerAt = (places: readonly Whoabouts[], time: number) => {
    const turn = Math.floor(time / LOOK_SECONDS);
    const idle = turn % 4 ? places.filter(({ spot, walking, since }) => !spot.inside && !walking && since > time % LOOK_SECONDS) : [];
    return idle.length ? chanceFor("look", turn).pick(idle) : undefined;
  };

  return {
    canvas,
    /** `focus` is a scene to stay with, whatever else is going on. */
    draw: (town: TownState, time: number, focus?: string): Drawn => {
      const at = performance.now();
      const seconds = Math.min(0.1, (at - lastFrame) / 1000);
      lastFrame = at;
      layStreets(town);
      camera.keepWithin(streets);
      const scenes = scenesAt(town, time);
      const places = placesIn(town, time, scenes);
      const followed = watching.kind === "person" ? places.find(({ resident }) => watching.kind === "person" && resident.id === watching.who) : undefined;
      if (watching.kind === "person" && !followed) watch({ kind: "action" });
      const { x, z, distance } = camera.wanted();
      const isNear = (scene: Scene) => { const spot = onMap(scene.x); return Math.abs(spot.x - x) < 9 && Math.abs(spot.z - z) < 9; };
      const main = watching.kind === "action" ? scenes.find(({ id }) => id === focus) ?? worthWatching(scenes) : watching.kind === "person" ? followed?.scene : watching.kind === "free" ? scenes.find(isNear) : worthWatching(scenes);
      const idle = watching.kind === "action" && !main ? strollerAt(places, time) : undefined;
      const reach = Math.min(SHOWN_WITHIN, distance + 45);
      const isInSight = (spot: { readonly x: number; readonly z?: number }) => { const seen = onMap(spot.x, spot.z); return Math.hypot(seen.x - x, seen.z - z) < reach; };
      const staging = stage(town, time, places, scenes, (spot) => isInSight(spot) || Boolean(main && Math.abs(spot.x - main.x) < 12));

      if (watching.kind === "map") camera.aim(camera.overTown(streets, streetNear(z, streets)));
      else if (watching.kind === "action") {
        if (main) camera.aim(frameScene(main, time, staging));
        else if (idle) { const spot = spotOf(idle); camera.aim({ x: spot.x, y: 1.6, z: spot.z, distance: 13, pitch: 0.2, yaw: still ? 0 : Math.sin(time * 0.05) * 0.35 }); }
        else camera.aim({ x: LENGTH / 2 + Math.sin(time / 26) * 22, y: 1.8, z: -3, distance: 32, pitch: 0.3, yaw: still ? 0 : Math.sin(time * 0.04) * 0.4 });
      } else if (followed) {
        const body = staging.people.find(({ id }) => id === followed.resident.id);
        const spot = body?.pose ?? spotOf(followed);
        camera.aim({ x: spot.x, z: spot.z, y: 1.35 + (body?.pose.y ?? 0), yaw: still ? 0 : Math.sin(time * 0.08) * 0.3 });
      }
      camera.move(seconds, controls.isDragging() ? 16 : watching.kind === "person" ? 4 : 2.6);
      lightUp(time, main);
      drawPeople(staging.people);
      drawThings(staging.things);

      const now = camera.now();
      touchables = [...[...built.values()].flatMap((street) => street.touchables()), ...[...bodies.values()].map(({ touch }) => touch)];
      if (pointedAt && !touchables.includes(pointedAt)) pointedAt = undefined;
      for (const one of touchables) if (one.kind !== "person") {
        const { z: standsAt } = one.root.position;
        const isInTheWay = watching.kind !== "map" && one.kind !== "plot" && !isPicked(one) && now.pitch < 0.95 && standsAt > now.z + (one.kind === "house" ? 2.5 : 4.2) && standsAt < camera.lens.position.z + 3;
        settle(one, { seconds, time: time % 3600, isPointedAt: isPicked(one), isInTheWay, still });
      }
      renderer.render(scenery, camera.lens);

      const isMap = now.distance > NAMED_FROM;
      const near = (one: Bubble) => Math.hypot(one.at[0] - now.x, one.at[2] - now.z);
      const bubbles = isMap ? [] : staging.spoken.flatMap(({ who, name, text }): Bubble[] => {
        const speaker = staging.people.find(({ id }) => id === who);
        if (!speaker || !bodies.has(speaker.key)) return [];
        const { x: headX, z: headZ } = speaker.pose;
        const top = Math.max(...staging.people.filter(({ pose }) => Math.abs(pose.x - headX) < 1.9 && Math.abs(pose.z - headZ) < 3).map(topOf));
        return [{ who, name, text, at: [headX, top + 0.3, headZ] }];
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
      labels.show({
        bubbles, tag: marked && tagFor(marked), caption: caption ? { text: caption, isIdea: main?.form === "idea" } : undefined,
        streets: isMap ? [...built.keys()].map((stretch) => ({ stretch, name: stretchName(stretch), at: [LENGTH / 2, 0.6, streetZ(stretch) + 2] as const })) : [],
        pin: isMap && main && !camera.isTall() ? { title: main.title, at: [onMap(main.x).x, 6.6, onMap(main.x).z - 2] } : undefined,
      }, camera.lens, camera.covered());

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
    zoom: (by: number) => { if (watching.kind !== "person") free(); camera.zoom(by); },
    cover: (covered: Covered) => camera.cover(covered),
    pick: (next: { readonly kind: "person" | "plot"; readonly id: string } | undefined) => {
      picked = next && { kind: next.kind, id: next.kind === "person" ? `${next.id}#0` : next.id };
      for (const one of touchables) if (one.kind === "person" || one.kind === "plot") highlight(one.root, isPicked(one));
    },
    close: () => { controls.stop(); sizes.disconnect(); labels.remove(); built.forEach((street) => street.close()); bodies.forEach(({ figure }) => discard(figure.root)); renderer.dispose(); canvas.remove(); },
  };
};
export type World = ReturnType<typeof createWorld>;
