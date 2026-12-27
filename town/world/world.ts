/** The town in three dimensions, at any moment and from anywhere. */
import * as THREE from "three";
import { clamp } from "../drawing/geometry.ts";
import { fragmentAt } from "../drawing/motion.ts";
import type { ThingDesign } from "../drawing/thing.ts";
import { chanceFor } from "../src/chance.ts";
import type { Look } from "../src/look.ts";
import { housesAt, weatherAt } from "../src/makeovers.ts";
import type { PlaceId } from "../src/places.ts";
import { chosenIn, showpieceOf } from "../src/story.ts";
import { deedCalled } from "../src/deeds.ts";
import { shortName } from "../src/residents.ts";
import { mountainHeight } from "../src/mountain.ts";
import { LENGTH, OUTSKIRTS, plotOf, plotX, stretchAt, type Land } from "../src/street.ts";
import { scenesAt, type Scene, type TownState } from "../src/town.ts";
import { faceOf, topOf } from "./acting.ts";
import type { Steps } from "./carving.ts";
import { createAmusements } from "./amusements.ts";
import { hourOf } from "../src/clock.ts";
import { lifeOf, type Life } from "../src/lives.ts";
import { hasPet } from "../src/shop.ts";
import type { Token } from "../src/beats.ts";
import { changedBy } from "../src/odd-jobs.ts";
import type { Sock } from "../src/socks.ts";
import { createCritters } from "./critters.ts";
import { createPets } from "./pets.ts";
import { createPokes, type PokeSound } from "./pokes.ts";
import { createCamera, type Aim, type Covered, type Watching } from "./camera.ts";
import { listen, type Held, type Spot } from "./controls.ts";
import { createDirector, type Shot } from "./directing.ts";
import type { Burst } from "../src/script.ts";
import { createEffects, type Effect3, type EffectKind } from "./effects.ts";
import { buildFigure, createFigure, type Figure } from "./figure.ts";
import { claimGraphics } from "./graphics.ts";
import { lightAt, type PartOfDay } from "./hours.ts";
import { createLand } from "./island.ts";
import { createLabels, type Box, type Bubble, type Destination, type Labels, type Named, type Pin, type Spot3, type Tag } from "./labels.ts";
import { designOf } from "./handling.ts";
import { groundUnder, mapOf, onMap, onRoad, streetZ } from "./map.ts";
import { heightOf, markersIn } from "./markers.ts";
import { createPace } from "./pace.ts";
import { createSky } from "./sky.ts";
import { discard, fromBlocks, highlight, lamplight, setLineScale, Solids } from "./solids.ts";
import { createShowpiece } from "./showpiece.ts";
import { buildSquare } from "./square.ts";
import { createGliding } from "./gliding.ts";
import { doing, nameIn, placesIn, skyOf, stage, type Shown, type Somebody, type Stroller, type Whoabouts } from "./staging.ts";
import { createSteering } from "./steering.ts";
import { createStreets } from "./streets.ts";
import { layOutSwatches } from "./swatches.ts";
import type { Point, Terrain } from "./terrain.ts";
import { settle, touchable, touchedBy, type Touchable } from "./touch.ts";
import { createTrack } from "./track.ts";
import { createHiddenSocks } from "./hidden-socks.ts";
import { createLooseGoose } from "./loose-goose.ts";
import { createMountain } from "./mountain.ts";
import { createOutskirts } from "./outskirts.ts";
import { createPointer } from "./pointer.ts";
import { createSockShower } from "./sock-shower.ts";
import { createRaisedHands } from "./raised-hands.ts";
import { createTokens } from "./tokens.ts";
import { createWeather } from "./weather.ts";

export type Pressed =
  | { readonly kind: "person" | "plot" | "house" | "critter"; readonly id: string }
  | { readonly kind: "place"; readonly id: PlaceId }
  | { readonly kind: "ground"; /** On the map. */ readonly x: number; readonly z: number }
  /** At the line or at the flag. */
  | { readonly kind: "race"; readonly id: string }
  | { readonly kind: "sign"; readonly choice: number };
/** What is to be seen of the town, with everybody where they are walked. */
export interface Seen {
  readonly town: TownState; readonly scenes: readonly Scene[]; readonly places: readonly Whoabouts[]; readonly strollers: ReadonlyMap<string, Stroller>;
  /** Everybody whose person is here just now. */ readonly players: ReadonlySet<string>;
  /** Where one's own character was sent, on the map. */ readonly goal?: Point; /** Whom they have walked up to. */ readonly met?: string; readonly terrain: Pick<Terrain, "isUnderSky" | "isOpen" | "heightAt" | "settle">;
  /** What they have let off. */ readonly effects: readonly Effect3[];
}
/** Something that is to be picked up, by what it is. */
export interface Lying extends Point {
  /** Stays the same wherever it goes. */ readonly key: string; readonly token: Token; /** Metres above the ground, and which way it looks. Without that, it looks about. */ readonly up?: number; readonly yaw?: number;
  /** It goes from spot to spot smoothly, and does not leap. */ readonly glides?: boolean; /** Nothing on the ground points it out. */ readonly isTaken?: boolean;
}
/** Something in town says that, so many metres above the ground. */
export interface Said extends Point { readonly name: string; readonly text: string; readonly up: number; /** It does not go about, so whoever hears it looks there. */ readonly standsThere: boolean }
/** A golden sock out of the sky. */
export interface Dropped extends Point { readonly id: string; /** Seconds until it is down, and until it is gone. */ readonly lands: number; readonly left: number }
export interface OnTheRun extends Point { readonly heading: number; /** Somebody has only just let go of it. */ readonly isWary: boolean }
/** Everything there is to pick up or to catch. */
/** Something went off there so many seconds ago. */
export interface Popped extends Point { readonly key: string; readonly burst: Burst | "dust"; readonly since: number }
export interface Quarry { readonly lying: readonly Lying[]; readonly said?: Said; readonly popped?: readonly Popped[]; readonly falling: readonly Dropped[]; readonly goose?: OnTheRun; /** Where the next thing to do is, and the next corner on the way there. */ readonly goal?: Point; readonly corner?: Point }
/** Something that can not walk and needs a hand, where it is to be found. */
export interface Asker extends Point { /** The job it has. */ readonly id: string; readonly title: string }
/** By a thumb: how far to the right and to the bottom of the picture, up to 1. */
export interface Pushed { readonly across: number; readonly back: number; readonly runs: boolean }
/** Which way the keys point on the map, with a length of up to 1. */
export interface Wish extends Point { readonly runs: boolean }
export interface Moment { readonly town: TownState; readonly time: number; readonly seconds: number; readonly wish?: Wish }
/** Whoever knows where people are walked by hand. */
export interface Walked {
  readonly next: (moment: Moment) => Seen;
  /** A scene has somebody there, and that is where they walk on from. */ readonly carried: (id: string, at: Point, yaw: number) => void;
}
/** `focus` is a scene to stay with, whatever else is going on. `own` is the character of whoever watches. */
export interface Wishes { readonly focus?: string; readonly own?: string; readonly walked?: Walked; /** The golden socks they have yet to find. */ readonly socks?: readonly Sock[]; /** What they are after. */ readonly quarry?: Quarry; readonly askers?: readonly Asker[]; /** They run along the street, which is seen from the front all the while. */ readonly isRacing?: boolean }
/** Something of the page's that stays at somebody or something in the town, centred there. */
export interface Ring { readonly element: HTMLElement; readonly around: { readonly kind: Touchable["kind"]; readonly id: string }; /** Pixels to each side. */ readonly half: { readonly across: number; readonly up: number } }
export interface Listeners {
  readonly onPress: (pressed: Pressed | undefined) => void;
  /** Something that was poked made a sound. */ readonly onPoke: (sound: PokeSound) => void;
  readonly onWatching: (watching: Watching) => void; readonly onPartOfDay: (part: PartOfDay) => void;
}
/** Where in the picture somebody stands, from 0 to 1 to the right and to the bottom. */
export interface Portrayed { readonly x: number; readonly head: number; readonly feet: number }
/** Gets the picture while it is there. */
export type Take = (picture: HTMLCanvasElement, somebody: Portrayed) => void;
export interface Drawn { readonly scene?: Scene; readonly caption?: string; /** What can be read in bubbles. */ readonly spoken: readonly { readonly who: string; readonly text: string }[]; /** From 0 in the street to 1 on the map. */ readonly height: number; /** The spot on the road in the middle of the picture. */ readonly x: number; readonly stretch: number }

/** Milliseconds that may be spent on somebody new before a picture. */
const MAKING_MS = 2.5;
/** So many metres outside the picture people can still step into it or throw their shadow there, and scenes still matter to those who are in it. */
const ROOM_AROUND = { person: 7, scene: 14 } as const;
/** Phones draw fewer people, and softer shadows. */
const [SMALL_SCREEN, MOST_ON_SMALL] = [500, 22];
const [MOST_PEOPLE, SHOWN_WITHIN] = [44, 110];
const BUBBLES_AT_ONCE = 5;
/** Metres. What they stand at is named at the bottom of the page already. */
const PINS_FROM = 2.6;
/** Metres above the ground from which nothing down there can be used. */
const OUT_OF_THEIR_HANDS = 3;
/** Metres above the ground from which the camera follows somebody as it follows whoever flies. */
const FLIES_FROM = 1;
/** Metres above the ground up to which a house can be between them and the camera. */
const HOUSES_HIDE_BELOW = 8;
/** A name this close to one's own character, as seen, would lie across their face. */
const CLEAR_OF_FACE = 2.2;
/** Metres from one's own character to the places that are pointed out, and to those that are named, how many of them there are, and how high up. */
const [PINS_WITHIN, NAMED_WITHIN, MOST_PINS, TALLEST_PINNED] = [16, 5, 7, 2.3];
/** Metres above the ground. */
const RING_AT = 1.3;
/** How near one gets to a place that was pressed on the map. */
const LANDS_AT = 26;
/** Metres behind somebody at which the ground may rise, and by how much for each of them it would hide the view from there. */
const [BEHIND, STEEP] = [7, 0.25];
const LOOK_SECONDS = 12;
const FORGOTTEN_AFTER = 20;
/** Seconds and metres of the little hop with which somebody answers a press. */
const [HOPS_FOR, HOPS] = [0.35, 0.25];
/** Seconds, and metres over their head. */
const [RISES_FOR, RISES] = [1.5, 1.5];
const PIXELS = [2, 1.5, 1.25, 1, 0.8] as const;
/** From where on the map each land is seen whole. */
const LAND_VIEWS: Readonly<Record<Land, { readonly at: { readonly x: number; readonly z: number }; readonly distance: number }>> = { woods: { at: OUTSKIRTS.woods, distance: 30 }, riser: { at: { x: OUTSKIRTS.riser.x, z: -37 }, distance: 62 }, point: { at: OUTSKIRTS.point, distance: 30 } };
/** Pixels from top to bottom, and the most from side to side that every device can draw. */
const [PHOTO_TALL, PHOTO_WIDE] = [1800, 4096];
/** Metres. */
const USUAL_HEIGHT = 1.8;
const SHADOW = { near: 14, far: 78 } as const;
/** Metres from the middle of a creature to its side. */
const FILLS_PICTURE = 1.2;
/** How much of the picture things can hide when they stand in front of the camera, at the most: a house can be a tower. */
const HIDES = { house: { radius: 3, height: 9, deep: 2.2 }, tree: { radius: 1.1, height: 4 }, prop: { radius: 0.4, height: 2.6 }, sign: { radius: 2.5, height: 5.6, deep: 0.3 } } as const;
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
/** Lies under one's own character while they fly, wherever there is room to land. */
const landing = () => {
  const mesh = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.6, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#fffdf8", transparent: true, opacity: 0.85, depthWrite: false }));
  mesh.visible = false;
  return mesh;
};

/** Metres a second at which the goose seems to run while nobody can catch it. */
const ON_ITS_GUARD = 2.4;
/** Metres around one's own character in which one hears what others are up to, and knows who everybody is. */
const [HEARS_OF, KNOWS_WITHIN, NAMES_AT_ONCE] = [11, 7, 14];
const listed = (names: readonly string[]) => { const known = names.length > 3 ? [...names.slice(0, 2), `${names.length - 2} others`] : names; return known.length > 1 ? `${known.slice(0, -1).join(", ")} and ${known.at(-1)}` : known[0] ?? ""; };
const middleOfOthers = (cast: readonly string[], who: string, people: readonly Somebody[]): Point | undefined => {
  const others = people.filter(({ id }) => id !== who && cast.includes(id));
  return others.length ? { x: others.reduce((sum, { pose }) => sum + pose.x, 0) / others.length, z: others.reduce((sum, { pose }) => sum + pose.z, 0) / others.length } : undefined;
};
/** Without anybody who is walked by hand. */
const asItIs = (town: TownState, time: number): Partial<Seen> & Omit<Seen, "terrain"> => { const scenes = scenesAt(town, time); return { town, scenes, places: placesIn(town, time, scenes), strollers: new Map(), players: new Set(), effects: [] }; };

/** Metres above the ground, for whatever does not come from over their head. */
const POPS_AT: Partial<Record<EffectKind, number>> = { dust: 0.05, splash: 0.3, fireworks: 0, poof: 0.9 };
/** Metres from which the picture turns to whatever talks to them. */
const LOOKS_THERE_WITHIN = 9;
const NOTHING_CHANGED: ReadonlyMap<PlaceId, number> = new Map();
/** Worked out again only once something has become of them. */
const rememberChanges = () => {
  let [known, changed]: [Life | undefined, ReadonlyMap<PlaceId, number>] = [undefined, NOTHING_CHANGED];
  return (life: Life | undefined) => { if (life !== known) [known, changed] = [life, life ? changedBy(life) : NOTHING_CHANGED]; return changed; };
};
const spokenBy = ({ name, text, x, z, up }: Said, groundAt: (at: Point) => number, isForThem: boolean): Bubble => ({ who: `thing ${name}`, name, text, at: [x, groundAt({ x, z }) + up, z], isForThem });

const GRAPHICS = { antialias: true, powerPreference: "high-performance" } as const;

export const createWorld = (host: HTMLElement, { onPress, onPoke, onWatching, onPartOfDay }: Listeners) => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isSmall = Math.min(screen.width, screen.height) < SMALL_SCREEN;
  const mostPeople = isSmall ? MOST_ON_SMALL : MOST_PEOPLE;
  const canvas = Object.assign(document.createElement("canvas"), { tabIndex: 0 });
  canvas.setAttribute("role", "application");
  canvas.setAttribute("aria-label", "The live town. Arrow keys walk your character about, with shift they run. Q and E turn, plus and minus move closer and further.");
  Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block", touchAction: "none", cursor: "grab", outlineOffset: "-4px" });
  claimGraphics(canvas, GRAPHICS);
  const renderer = new THREE.WebGLRenderer({ canvas, ...GRAPHICS });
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
  const [ownMarker, ownTarget, ownLanding] = [marker(), target(), landing()];
  scenery.add(sun, sun.target, fill, ownMarker, ownTarget, ownLanding, layOutSwatches());
  const [sky, weather, effects, square, director] = [createSky(scenery, { isSmall }), createWeather(scenery, { isSmall }), createEffects(scenery, { still }), buildSquare(), createDirector(still)];
  const showpiece = createShowpiece();
  scenery.add(square.root, showpiece.root);

  /** Nothing is drawn until the graphics card is ready for all of it, which it gets much sooner without having to draw in between. */
  let isPrepared = false;
  const prepare = () => { renderer.compile(scenery, camera.lens); return renderer.info.programs!.every((one) => (one as unknown as { readonly isReady: () => boolean }).isReady()); };
  let hasShown: () => void;
  const whenShown = new Promise<void>((resolve) => { hasShown = resolve; });

  const camera = createCamera();
  const steering = createSteering(camera, { still, onWatching });
  const { watch, watching } = steering;
  let ring: Ring | undefined;
  let streets = 1;
  const [land, built] = [createLand({ isSmall }), createStreets({ isSmall })];
  const [amusements, changesFor] = [createAmusements({ isSmall }), rememberChanges()];
  const [critters, pets, pokes] = [createCritters({ isSmall }), createPets({ isSmall }), createPokes({ still })];
  const [track, hiddenSocks] = [createTrack(), createHiddenSocks()];
  const [mountain, outskirts, tokens, shower, goose, pointer, raisedHands] = [createMountain({ isSmall }), createOutskirts({ isSmall }), createTokens(), createSockShower(), createLooseGoose(), createPointer(), createRaisedHands()];
  /** Where the goose was in the picture before. */
  let gooseBefore: Point | undefined;
  scenery.add(land.root, built.root, amusements.root, critters.root, pets.root, track.root, hiddenSocks.root, mountain.root, outskirts.root, tokens.root, shower.root, goose.root, pointer.root, raisedHands.root);
  const glide = createGliding();
  const bodies = new Map<string, Body>();
  let making: { readonly key: string; readonly look: Look; readonly steps: Steps<Figure> } | undefined;
  const standing = new Map<string, Standing>();
  let pointedAt: Touchable | undefined;
  let picked: { readonly kind: Touchable["kind"]; readonly id: string } | undefined;
  let touchables: readonly Touchable[] = [];
  let lightKey = "";
  let part: PartOfDay | undefined;
  /** A thumb on the glass, which is told apart from the keys by nobody. */
  let stick: Pushed = { across: 0, back: 0, runs: false };
  /** By the town's clock. */
  let hour = 12;
  let [lastFrame, missedFor] = [performance.now(), 0];

  const goToPlot = (plot: string) => { const place = plotOf(plot); if (!place) return; const { x, z } = onMap(plotX(place)); steering.goTo({ x, z: z - 3 }, 19); };
  const goToStreet = (stretch: number) => steering.goTo({ x: LENGTH / 2, z: streetZ(stretch) - 3 }, 40, 0.5);
  const goToLand = (land: Land) => { const { at, distance } = LAND_VIEWS[land]; steering.goTo(at, distance); };
  const lead = (to: Destination) => {
    switch (to.kind) {
      case "person": watch({ kind: "person", who: to.who }); break;
      case "plot": goToPlot(to.plot); break;
      case "street": goToStreet(to.stretch); break;
      case "land": goToLand(to.land); break;
      case "spot": steering.goTo(to, to.distance); break;
    }
    onPress(undefined);
  };
  const labels = createLabels(host, { onMarker: lead });
  /** So high up that pressing something means going there. */
  const isMap = () => heightOf(camera.now().distance) > 0.5;

  /** Whom a body belongs to: a story can bring copies of somebody. */
  const idOf = ({ id }: Touchable) => id.split("#")[0]!;
  const isChosen = (one: Touchable) => picked?.kind === one.kind && picked.id === one.id;
  const isPicked = (one: Touchable) => one === pointedAt || isChosen(one);
  const ray = new THREE.Raycaster();
  const touchAt = ({ x, y }: Spot) => { ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), camera.lens); return touchedBy(ray, isMap() ? touchables.filter(({ kind }) => kind === "plot") : touchables); };
  /** The ground at a place in the picture, on the map. */
  const groundAt = ({ x, y }: Spot) => { ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), camera.lens); return groundUnder(ray.ray); };
  /** Somewhere to stand, near where the picture was pressed. */
  const standingAt = (spot: Spot): Pressed | undefined => {
    const place = groundAt(spot);
    return place && { kind: "ground", x: place.x, z: place.z };
  };
  const point = (one: Touchable | undefined) => {
    if (one === pointedAt) return;
    const before = pointedAt;
    pointedAt = one;
    if (before && !isPicked(before)) highlight(before.root, false);
    if (one) highlight(one.root, true);
    canvas.style.cursor = one ? "pointer" : "grab";
  };
  const hop = (body: Body | undefined) => { if (body) body.pokedAt = performance.now() / 1000; };
  const press = (spot: Spot) => { const one = touchAt(spot); pressOn(one, spot); };
  const pressOn = (one: Touchable | undefined, spot: Spot) => {
    if (isMap() && !one) { const place = groundAt(spot); if (place) steering.goTo(place, LANDS_AT); return onPress(undefined); }
    if (one) one.since = 0;
    const poke = one && pokes.poke(one, hour, performance.now() / 1000);
    if (poke) onPoke(poke.sound);
    if (one?.kind === "person") hop(bodies.get(one.id));
    switch (one?.kind) {
      case "plot": goToPlot(one.id); return onPress({ kind: "plot", id: one.id });
      case "house": return onPress({ kind: "house", id: one.id });
      case "critter": return onPress({ kind: "critter", id: one.id });
      case "place": return onPress({ kind: "place", id: one.id as PlaceId });
      case "person": return onPress({ kind: "person", id: idOf(one) });
      case "sign": return onPress({ kind: "sign", choice: Number(one.id) });
      case "race": return onPress({ kind: "race", id: one.id });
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
  let rising: readonly { readonly key: number; readonly text: string; readonly from: number }[] = [];
  let risenSoFar = 0;
  let takes: Take | undefined;
  /** As sharp as a photo should be, and without the marks for whoever plays. */
  const develop = (take: Take, body: Somebody | undefined) => {
    const marks = [ownMarker, ownTarget, ownLanding].filter(({ visible }) => visible);
    for (const mark of marks) mark.visible = false;
    renderer.setPixelRatio(Math.min(PHOTO_TALL / canvas.clientHeight, PHOTO_WIDE / canvas.clientWidth));
    try {
      renderer.render(scenery, camera.lens);
      const at = body?.pose ?? camera.now();
      const [head, feet] = (body ? [topOf(body), body.pose.y] : [mountainHeight(at) + USUAL_HEIGHT, mountainHeight(at)]).map((y) => new THREE.Vector3(at.x, y, at.z).project(camera.lens));
      take(canvas, { x: (head!.x + 1) / 2, head: (1 - head!.y) / 2, feet: (1 - feet!.y) / 2 });
    } catch (error) {
      console.error("the photo did not turn out:", error);
    } finally {
      renderer.setPixelRatio(Math.min(PIXELS[sharpness]!, devicePixelRatio));
      for (const mark of marks) mark.visible = true;
    }
  };
  /** A canvas is wiped when its size changes, so that waits for the next picture. */
  let hasNewSize = false;
  const sizes = new ResizeObserver(() => { hasNewSize = true; });
  sizes.observe(host);
  resize();

  /** It looks as cross as it gets for as long as it is on its guard. */
  const showGoose = (at: OnTheRun | undefined, t: number, seconds: number, groundAt: (at: Point) => number) => {
    const speed = at && gooseBefore ? Math.hypot(at.x - gooseBefore.x, at.z - gooseBefore.z) / seconds : 0;
    gooseBefore = at;
    goose.update(t, still, at && { x: at.x, y: groundAt(at), z: at.z, heading: at.heading, speed: at.isWary ? Math.max(speed, ON_ITS_GUARD) : speed });
  };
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
    sun.target.position.set(x, mountainHeight({ x, z }), z - reach * 0.15);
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
      const poked = body.pokedAt === undefined ? 1 : (now - body.pokedAt) / HOPS_FOR;
      if (poked < 1 && !still) body.figure.root.position.y += Math.sin(poked * Math.PI) * HOPS;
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
      const isInTheWay = scene !== watched?.id && !isMap() && camera.isBlockedBy({ x: at[3]!, z: at[11]! }, { radius: Math.max(design.width, design.depth) / 2, height: design.height, deep: design.depth / 2 }, BESIDE_STARS);
      one.duck += (Number(isInTheWay) - one.duck) * Math.min(1, seconds * 5);
      one.root.matrix.fromArray([...at, 0, 0, 0, 1]).transpose();
      one.root.matrix.elements[13] -= one.duck * (design.height + 0.5);
      one.pieces?.forEach((piece, i) => { const block = design.blocks[i]!; const now = fragmentAt(block, i, broken); piece.position.set(now.x, now.y + block.height / 2, now.z); piece.rotation.z = -now.tilt; });
    }
  };

  const [picture, room, projection] = [new THREE.Frustum(), new THREE.Sphere(), new THREE.Matrix4()];
  const isInPicture = ({ x, z }: { readonly x: number; readonly z: number }, metres: number) => { room.center.set(x, mountainHeight({ x, z }) + 1, z); room.radius = metres; return picture.intersectsSphere(room); };
  /** The spots of those who are out of the picture, or further from its middle than the ones there is room for. */
  const spotsUnseen = (places: readonly Whoabouts[], isNearby: (at: { readonly x: number; readonly z: number }, room: number) => boolean): ReadonlySet<object> => {
    const { x, z } = camera.now();
    const outside = places.filter(({ spot }) => !spot.inside).map(({ spot }) => { const at = mapOf(spot); return { spot, away: isNearby(at, ROOM_AROUND.person) ? Math.hypot(at.x - x, at.z - z) : Infinity }; });
    return new Set(outside.sort((a, b) => a.away - b.away).filter(({ away }, i) => i >= mostPeople || away === Infinity).map(({ spot }) => spot));
  };
  const spotOf = (one: Whoabouts) => mapOf(one.spot);
  const strollerAt = (places: readonly Whoabouts[], time: number) => {
    const turn = Math.floor(time / LOOK_SECONDS);
    const idle = turn % 4 ? places.filter(({ spot, walking, since }) => !spot.inside && !walking && since > time % LOOK_SECONDS) : [];
    return idle.length ? chanceFor("look", turn).pick(idle) : undefined;
  };

  /** Places come in every size, and may be turned. */
  const roomOf = ({ box: { geometry } }: Touchable) => { const { width, height, depth } = (geometry as THREE.BoxGeometry).parameters; return { radius: Math.max(width, depth) / 2, height }; };
  /** On top of it, or in front of what is so tall that its top is hardly ever seen. */
  const abovePlace = ({ root: { position: { x, y, z } }, box }: Touchable): Spot3 => [x, y + Math.min(2 * box.position.y, TALLEST_PINNED) + 0.35, z];
  /** Where a ring belongs: at the middle of a body, or of a thing that is not too tall for that. */
  const middleOf = ({ around: { kind, id } }: Ring): Spot3 => {
    const one = touchables.find((other) => other.kind === kind && (kind === "person" ? idOf(other) : other.id) === id);
    if (!one) return [camera.now().x, 1, camera.now().z];
    const { x, y, z } = one.root.position;
    return [x, y + Math.min(RING_AT, one.box.position.y), z];
  };
  /** Seen from further away, it has to be bigger. */
  const markerSize = () => clamp(camera.now().distance / 13, 0.6, 3);
  const showOwn = (body: Somebody | undefined, goal: (Point & { readonly y: number }) | undefined, time: number) => {
    ownMarker.visible = body !== undefined && !isMap();
    if (body) {
      const bounce = still ? 0 : Math.abs(Math.sin(time * 3.4));
      const size = markerSize();
      ownMarker.position.set(body.pose.x, topOf(body) + (0.3 + bounce * 0.16) * size, body.pose.z);
      ownMarker.rotation.y = still ? 0 : time * 1.6;
      ownMarker.scale.set(1 + (1 - bounce) * 0.12, 1 - (1 - bounce) * 0.16, 1 + (1 - bounce) * 0.12).multiplyScalar(size);
    }
    ownTarget.visible = goal !== undefined;
    if (goal) { ownTarget.position.set(goal.x, goal.y + 0.09, goal.z); ownTarget.scale.setScalar(still ? 1 : 1 + Math.sin(time * 5) * 0.09); }
  };
  const showLanding = (stroller: Stroller | undefined, terrain: Seen["terrain"] | undefined) => {
    ownLanding.visible = !isMap() && stroller !== undefined && stroller.up > FLIES_FROM && terrain!.isOpen(stroller);
    if (!ownLanding.visible) return;
    ownLanding.position.set(stroller!.x, stroller!.y + 0.08, stroller!.z);
    ownLanding.scale.setScalar(markerSize());
  };
  const showSigns = ({ story }: TownState, time: number) => {
    const isOpen = story && story.now.choices.length > 0 && time > story.until && time < story.now.closes;
    square.showSigns(isOpen ? story.now.choices.map(({ label }, i) => ({ label, votes: chosenIn(story)!.counts[i]! })) : undefined);
  };

  /** With a character of one's own the keys walk it, as they point in the picture. Without one, and on the map, they move the view. */
  const wishFrom = ({ across, back, runs }: Held): Wish | undefined => {
    const long = Math.hypot(across, back);
    if (long < 0.05) return undefined;
    const [{ yaw }, by] = [camera.now(), 1 / Math.max(1, long)];
    return { x: (Math.cos(yaw) * across + Math.sin(yaw) * back) * by, z: (Math.cos(yaw) * back - Math.sin(yaw) * across) * by, runs: runs > 0 };
  };
  const heldNow = (): Held => { const held = controls.held(); return { ...held, across: clamp(held.across + stick.across, -1, 1), back: clamp(held.back + stick.back, -1, 1), runs: held.runs + Number(stick.runs) }; };
  /** What can be used around one's own character, and whoever passes by. */
  const pinsAround = (body: Somebody | undefined, inUse: ReadonlyMap<PlaceId, number>, /** Metres that they are above the ground. */ up: number): Pin[] => {
    const away = ({ root: { position: { x, z } } }: Touchable) => (body ? Math.hypot(x - body.pose.x, z - body.pose.z) : Infinity);
    const isClearOfFace = ({ root: { position: { x, z } } }: Touchable) => {
      if (!body) return true;
      const [ownX, ownZ, toX, toZ] = [body.pose.x - camera.lens.position.x, body.pose.z - camera.lens.position.z, x - camera.lens.position.x, z - camera.lens.position.z];
      return Math.abs(ownX * toZ - ownZ * toX) / Math.hypot(toX, toZ) > CLEAR_OF_FACE;
    };
    const passing = critters.touchables().map((one): Pin => ({ key: one.id, isPassing: true, at: abovePlace(one), name: one.name, onPress: () => pressOn(one, { x: 0.5, y: 0.5 }) }));
    if (up > OUT_OF_THEIR_HANDS) return passing;
    const places = touchables.filter((one) => one.kind === "place" && !inUse.has(one.id as PlaceId) && ring?.around.id !== one.id && away(one) > PINS_FROM && away(one) < PINS_WITHIN && isInPicture(one.root.position, 0.5)).sort((a, b) => away(a) - away(b)).slice(0, MOST_PINS)
      .map((one): Pin => ({ key: `${one.kind} ${one.id}`, isPassing: false, at: abovePlace(one), ...(away(one) < NAMED_WITHIN && isClearOfFace(one) && { name: one.name }), onPress: () => pressOn(one, { x: 0.5, y: 0.5 }) }));
    return [...passing, ...places];
  };

  return {
    canvas,
    draw: (known: TownState, time: number, { focus, own, walked, socks = [], quarry, askers = [], isRacing = false }: Wishes = {}): Drawn => {
      const at = performance.now();
      const seconds = clamp((at - lastFrame) / 1000, 1e-3, 0.1);
      lastFrame = at;
      if (hasNewSize) { hasNewSize = false; resize(); }
      sharpen(pace(seconds));
      /** Movement needs fine time, and the town's clock has grown too large for that. */
      const t = time % 3600;
      hour = hourOf(time);
      layStreets(known, time);
      camera.keepWithin(streets);
      picture.setFromProjectionMatrix(projection.multiplyMatrices(camera.lens.projectionMatrix, camera.lens.matrixWorldInverse));
      const held = heldNow();
      const wish = own !== undefined && walked && watching().kind !== "map" ? wishFrom(held) : undefined;
      const before = watching();
      if (wish && !(before.kind === "person" && before.who === own)) watch({ kind: "person", who: own! });
      steering.byKeys(wish ? { ...held, across: 0, back: 0 } : held, seconds);
      const { town, scenes, places, strollers, players, goal, met, terrain, effects: letOff } = walked?.next({ town: known, time, seconds, wish }) ?? asItIs(known, time);
      const given = watching();
      const followed = given.kind === "person" ? places.find(({ resident }) => resident.id === given.who) : undefined;
      /** Somebody can be missing for a moment, while the page hears of them. */
      missedFor = given.kind === "person" && !followed ? missedFor + seconds : 0;
      if (missedFor > GIVES_UP_AFTER) watch({ kind: "action" });
      const { kind } = watching();
      const { x, z, distance } = camera.wanted();
      const isNear = (scene: Scene) => { const spot = mapOf(scene); return Math.abs(spot.x - x) < 9 && Math.abs(spot.z - z) < 9; };
      const main = kind === "person" ? followed?.scene : kind === "free" ? scenes.find(isNear) : scenes.find(({ id }) => id === focus) ?? director.choose(scenes, time, own);
      const idle = kind === "action" && !main ? strollerAt(places, time) : undefined;
      const reach = Math.min(SHOWN_WITHIN, distance + 45);
      /** What has been left behind by the picture before may be needed for this one, so whatever is near the spot that it goes to counts, too. */
      const isNearby = (seen: { readonly x: number; readonly z: number }, room: number) => { const away = Math.hypot(seen.x - x, seen.z - z); return away < reach && (away < distance || isInPicture(seen, room)); };
      const unseen = spotsUnseen(places, isNearby);
      const isInSight = (spot: { readonly x: number; readonly z?: number; readonly beside?: number }) => !unseen.has(spot) && isNearby(mapOf(spot), ROOM_AROUND.scene);
      const staged = stage(town, time, places, scenes, (spot) => isInSight(spot) || Boolean(main && Math.abs(spot.x - main.x) < 12), strollers, terrain);
      const staging = { ...staged, people: glide(staged.people, seconds, new Set(places.flatMap(({ resident, walking }) => (walking?.flying ? [resident.id] : [])))) };
      if (walked) for (const { script: { cast } } of scenes) for (const id of cast) { const body = staging.people.find(({ key }) => key === `${id}#0`); if (body) walked.carried(id, body.pose, body.pose.yaw); }

      const swing = (often: number, wide: number) => (still ? 0 : Math.sin(t * often) * wide);
      if (kind === "map") steering.overlook(seconds);
      else if (kind === "action") {
        const stroller = idle && spotOf(idle);
        const calm = (aim: Aim): Shot => ({ aim, eagerness: CALM });
        const shot = main ? director.film({ scene: main, middle: mapOf(main), time, people: staging.people, things: staging.things, frame: camera.frame() })
          : calm(stroller ? { x: stroller.x, y: 1.6, z: stroller.z, distance: 13, pitch: 0.2, yaw: swing(0.05, 0.35) } : { x: LENGTH / 2 + Math.sin(t / 26) * 22, y: 1.8, z: -3, distance: 32, pitch: 0.3, yaw: swing(0.04, 0.4) });
        steering.film(shot, seconds);
      } else if (followed) {
        const body = staging.people.find(({ id }) => id === followed.resident.id);
        const stroller = strollers.get(followed.resident.id);
        const isFlying = Boolean(followed.walking?.flying) || (stroller?.up ?? 0) > FLIES_FROM;
        const at = body?.pose ?? { ...spotOf(followed), y: 0 };
        /** Whoever sits up on something is seen along with it. */
        const raised = isFlying ? 0 : mountainHeight(at);
        const under = isFlying ? 0 : Math.max(0, at.y - (terrain?.heightAt(at) ?? 0));
        const isFrontal = !isFlying && mountainHeight({ x: at.x, z: at.z - BEHIND }) > raised + BEHIND * STEEP;
        const keptAt = isRacing && followed.resident.id === own ? 0 : stroller?.isSliding && !still ? stroller.heading + Math.PI : undefined;
        /** Somebody who is told to go straight on, to one side or back is seen from where they were. */
        const curves = wish ? -Math.min(0, held.back) * held.across : undefined;
        const beside = middleOfOthers(followed.scene ? castOf(followed.scene) : met && followed.resident.id === own ? [met] : [], followed.resident.id, staging.people) ?? (followed.resident.id === own && quarry?.said?.standsThere && Math.hypot(quarry.said.x - at.x, quarry.said.z - at.z) < LOOKS_THERE_WITHIN ? { ...quarry.said, talks: true } : undefined);
        steering.follow({ beside, at: { ...at, y: at.y - raised - under }, height: 1.6 * followed.resident.look.height * (stroller?.size ?? 1) + under, size: stroller?.size ?? 1, isWalking: followed.walking !== undefined || (stroller?.speed ?? 0) > 0.5, isFlying, climbs: stroller?.climbs ?? 0, ...(curves !== undefined && { curves }), isFrontal, isSliding: stroller?.isSliding === true, ...(keptAt !== undefined && { keptAt }) }, seconds, (stroller?.up ?? 0) > HOUSES_HIDE_BELOW ? undefined : terrain?.isUnderSky);
      } else steering.glide(seconds);
      lightUp(time, seconds, main);
      const falling = weatherAt(town, time);
      weather.show({ falling, design: falling?.of && designOf(falling.of), around: { ...camera.now(), ground: mountainHeight(camera.now()) }, time, still });
      showSigns(town, time);
      square.update(seconds, time, still);
      showpiece.update(town.story && showpieceOf(town.story, time), seconds, time, still);
      const inUse = new Map(scenes.flatMap(({ place, from }) => (place ? [[place, time - from] as const] : [])));
      amusements.update(seconds, time, still, { inUse, people: staging.people.map(({ pose }) => pose), changed: changesFor(own === undefined ? undefined : lifeOf(town, own)) });
      const poked = pokes.current(performance.now() / 1000);
      critters.update(seconds, time, still, poked.flights);
      const groundAt = (at: Point) => terrain?.heightAt(at) ?? 0;
      pets.update(seconds, t, still, kind === "map" ? [] : staging.people.flatMap(({ id, key, pose }) => {
        if (key !== `${id}#0` || !hasPet(lifeOf(town, id).owns)) return [];
        const ground = groundAt(pose);
        return [{ who: id, x: pose.x, z: pose.z, yaw: pose.yaw, ground, up: Math.max(0, pose.y - ground), away: Math.hypot(pose.x - x, pose.z - z) }];
      }), groundAt);
      const sought = kind === "map" ? undefined : quarry;
      hiddenSocks.update(t, still, kind === "map" ? [] : socks, groundAt);
      mountain.update(t, still);
      outskirts.update(t, still);
      tokens.update(t, still, sought?.lying ?? [], groundAt);
      shower.update(t, still, sought?.falling ?? [], groundAt);
      showGoose(sought?.goose, t, seconds, groundAt);
      drawPeople(staging.people, t, seconds, given.kind === "person" ? new Set([given.who, ...(met && given.who === own ? [met] : []), ...(main ? castOf(main) : [])]) : kind === "action" && main ? new Set(castOf(main)) : undefined);
      drawThings(staging.things, seconds, main);
      const height = heightOf(camera.now().distance);
      effects.show(height < 1 ? [...staging.effects, ...letOff, ...poked.effects, ...(showpiece.cheer ? [showpiece.cheer] : []), ...(sought?.popped ?? []).map((one): Effect3 => ({ key: one.key, burst: one.burst, since: one.since, at: [one.x, groundAt(one) + (POPS_AT[one.burst] ?? 1.7), one.z] }))] : [], camera.lens);
      const ownBody = own === undefined ? undefined : staging.people.find(({ id, key }) => id === own && bodies.has(key));
      const lifted = (at: Point) => ({ x: at.x, y: groundAt(at), z: at.z });
      const goalNow = sought?.goal && lifted(sought.goal);
      pointer.update(t, still, groundAt, goalNow && ownBody && lifted(ownBody.pose), goalNow && lifted(sought?.corner ?? sought!.goal!), goalNow);
      raisedHands.update(t, still, kind === "map" ? [] : askers, camera.lens.position, ownBody?.pose, groundAt);
      showOwn(ownBody, goal && { ...goal, y: terrain?.heightAt(goal) ?? 0 }, t);
      showLanding(own === undefined ? undefined : strollers.get(own), terrain);
      rising = rising.filter(({ from }) => at - from < RISES_FOR * 1000);

      const now = camera.now();
      touchables = [...built.touchables(), ...square.touchables, ...amusements.touchables, ...critters.touchables(), ...(sought?.goose ? [goose.touch] : []), ...track.touchables, ...[...bodies.values()].map(({ touch }) => touch)];
      if (pointedAt && !touchables.includes(pointedAt)) pointedAt = undefined;
      for (const one of touchables) if (one.kind === "critter") {
        /** A whale can fill the whole picture. */
        const room = roomOf(one);
        if (room.radius > FILLS_PICTURE) settle(one, { seconds, time: t, isPointedAt: isPicked(one), isInTheWay: kind !== "map" && camera.isBlockedBy(one.root.position, room), still });
      } else if (one.kind !== "person") {
        const isInTheWay = kind !== "map" && one.kind !== "plot" && !inUse.has(one.id as PlaceId) && !isChosen(one) && camera.isBlockedBy(one.root.position, one.kind === "place" || one.kind === "race" ? roomOf(one) : HIDES[one.kind]);
        settle(one, { seconds, time: t, isPointedAt: isPicked(one), isInTheWay, still });
      }
      isPrepared ||= prepare();
      if (isPrepared && takes) { const take = takes; takes = undefined; develop(take, ownBody); }
      if (isPrepared) { renderer.render(scenery, camera.lens); hasShown(); }

      const near = (one: Bubble) => Math.hypot(one.at[0] - now.x, one.at[2] - now.z);
      const overheard = height === 1 ? [] : staging.spoken.flatMap(({ who, name, text }): Bubble[] => {
        const speaker = staging.people.find(({ id }) => id === who);
        if (!speaker || !bodies.has(speaker.key)) return [];
        const { x: headX, z: headZ } = speaker.pose;
        const covered = staging.people.filter(({ pose }) => Math.abs(pose.x - headX) < now.distance * BUBBLE_REACH && pose.z >= headZ - 0.5 && pose.z < headZ + 3);
        const top = Math.max(...covered.map((one) => topOf(one) + (one.id === own ? 0.75 : 0.3)));
        return [{ who, name, text, at: [headX, top, headZ] }];
      }).concat(poked.bubbles).sort((a, b) => near(a) - near(b));
      const bubbles = [...(sought?.said ? [spokenBy(sought.said, groundAt, ownBody !== undefined && isInPicture(ownBody.pose, 0.5))] : []), ...overheard].slice(0, BUBBLES_AT_ONCE);
      const nameOf = (id: string) => (id === own ? "You" : shortName(nameIn(town, id)));
      /** Whoever walks about sees what others are up to right there. */
      const beside = ownBody && !main ? scenes.map((scene) => { const spot = mapOf(scene); return { scene, away: Math.hypot(spot.x - ownBody.pose.x, spot.z - ownBody.pose.z) }; }).filter(({ away }) => away < HEARS_OF).sort((a, b) => a.away - b.away)[0]?.scene : undefined;
      const told = main ?? (followed?.resident.id === own ? beside : undefined);
      const doer = followed && followed.resident.id !== own ? followed : idle;
      const caption = height > 0.5 || kind === "map" ? undefined : told ? { who: listed(castOf(told).map((id, i) => (id === own && i ? "you" : nameOf(id)))), text: deedCalled(told.deed ?? "")?.label ?? told.title } : doer ? { who: doer.resident.name, text: doing(doer).told } : undefined;
      const isRinged = (one: Touchable) => ring !== undefined && one.kind === ring.around.kind && idOf(one) === ring.around.id;
      const marked = pointedAt ?? touchables.find((one) => one.kind !== "person" && isPicked(one));
      const tagFor = (one: Touchable): Labels["tag"] => {
        const [id, { x: left, y: up, z: deep }] = [one.id.split("#")[0]!, one.root.position];
        if (one.kind === "tree" || one.kind === "prop" || (one.kind === "person" && strollers.get(id)?.isHidden) || bubbles.some(({ who }) => who === id)) return undefined;
        const who = places.find(({ resident }) => resident.id === id);
        const at: Spot3 = [left, up + (one.kind === "person" ? 2.45 : one.kind === "plot" ? 2 : one.kind === "place" || one.kind === "critter" ? 2 * one.box.position.y + 0.35 : 6.4), deep + (one.kind === "house" ? 1.5 : 0)];
        return one.kind === "person" ? { name: who?.resident.name ?? "Somebody new", note: who ? doing(who).told : "", at } : { name: one.name, note: one.note, at };
      };
      const titles = height === 1 ? [] : staging.titled.flatMap(({ who, name, job }): (Tag & { who: string })[] => { const one = staging.people.find(({ id }) => id === who); return one ? [{ who, name, note: job, at: [one.pose.x, topOf(one) + 0.3, one.pose.z] }] : []; });
      /** A bubble has the name on it. */
      const names = height > 0.5 ? [] : staging.people.flatMap((one): (Named & { readonly away: number })[] => {
        const { id, key, pose: { x: left, z: deep } } = one;
        const away = ownBody ? Math.hypot(left - ownBody.pose.x, deep - ownBody.pose.z) : Infinity;
        const role = id === own ? "own" : players.has(id) ? "player" : "neighbour";
        if (key !== `${id}#0` || !bodies.has(key) || (role !== "own" && strollers.get(id)?.isHidden) || bubbles.some(({ who }) => who === id) || (role === "neighbour" && away > KNOWS_WITHIN)) return [];
        return [{ who: id, name: role === "own" ? "You" : shortName(nameIn(town, id)), kind: role, away: role === "own" ? -1 : away, at: [left, topOf(one) + (role === "own" ? 0.75 * markerSize() : 0.22), deep] }];
      }).sort((a, b) => a.away - b.away).slice(0, NAMES_AT_ONCE);
      const overHead = ownBody ? rising.map(({ key, text, from }) => { const share = (at - from) / (RISES_FOR * 1000); return { key, text, share, at: [ownBody.pose.x, topOf(ownBody) + 0.7 + RISES * (1 - (1 - share) ** 2), ownBody.pose.z] as const }; }) : [];
      labels.show({
        faces: height === 1 ? [] : staging.people.filter(({ key }) => bodies.has(key)).map(faceOf), bubbles, titles, names, tag: marked && !isRinged(marked) && (height < 0.5 || marked.kind === "plot") ? tagFor(marked) : undefined, caption: caption && { ...caption, isIdea: told?.form === "idea" },
        pins: height < 0.5 ? pinsAround(ownBody, inUse, (own !== undefined && strollers.get(own)?.up) || 0) : [], rising: overHead, pinned: ring && { element: ring.element, half: ring.half, at: middleOf(ring) },
        height, markers: height > 0 ? markersIn({ town, time, scenes, streets, own, ownBody, askers, goal: quarry?.goal }) : [],
      }, camera.lens, camera.covered(), seconds);

      const middle = main && kind !== "map" ? main.x : onRoad(now.x, now.z, streets);
      return { scene: main, caption: caption && `${caption.who}: ${caption.text}`, spoken: bubbles, height, x: middle, stretch: stretchAt(middle) };
    },
    /** There is a picture. */
    whenShown,
    watching,
    watch,
    lookAt: (road: number, distance = 24) => steering.goTo(onMap(road), distance),
    /** On the map. */ lookAtSpot: (spot: { readonly x: number; readonly z: number }) => steering.goTo(spot, LANDS_AT / 2),
    lookAtStreet: goToStreet,
    lookAtLand: goToLand,
    lookAtPlot: goToPlot,
    zoom: (by: number) => steering.zoom(by),
    push: (by: Pushed) => { stick = by; },
    /** What lies over the picture, and where its cards are. */ cover: (covered: Covered, cards: readonly Box[]) => { camera.cover(covered); labels.keepClearOf(cards); },
    /** Keeps something of the page's around somebody or something. */
    hold: (next: Ring | undefined) => { ring = next; },
    /** The camera is still going to where it was sent. */
    isOnTheWay: () => camera.isTravelling(),
    /** With the next picture. */
    photograph: (take: Take) => { takes = take; },
    /** Which way somebody has to look to face the camera. */
    seenFrom: () => camera.now().yaw,
    /** Lets a few letters rise from one's own character. */
    rise: (text: string) => { rising = [...rising, { key: risenSoFar++, text, from: performance.now() }]; },
    /** They have heard what they are to do. */
    hop: (who: string) => hop(bodies.get(`${who}#0`)),
    pick: (next: { readonly kind: "person" | "plot" | "place" | "house"; readonly id: string } | undefined) => {
      picked = next && { kind: next.kind, id: next.kind === "person" ? `${next.id}#0` : next.id };
      for (const one of touchables) if (one.kind !== "place") highlight(one.root, isPicked(one));
    },
    close: () => { controls.stop(); sizes.disconnect(); labels.remove(); sky.close(); weather.close(); effects.close(); discard(square.root); discard(showpiece.root); amusements.close(); critters.close(); pets.close(); track.close(); hiddenSocks.close(); mountain.close(); outskirts.close(); tokens.close(); shower.close(); goose.close(); pointer.close(); raisedHands.close(); land.close(); built.close(); bodies.forEach(({ figure }) => discard(figure.root)); renderer.dispose(); canvas.remove(); },
  };
};
export type World = ReturnType<typeof createWorld>;
