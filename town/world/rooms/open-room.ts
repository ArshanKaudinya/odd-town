/** Somebody's room, seen like a doll's house. They walk about in it, use what is there, and move it round if it is theirs. */
import * as THREE from "three";
import { clamp, lerp } from "../../drawing/geometry.ts";
import { hourOf, townTime } from "../../src/clock.ts";
import type { Look } from "../../src/look.ts";
import { fits, furnitureCalled, type FurnitureId, type Placed } from "../../src/room.ts";
import type { Triple } from "../carving.ts";
import { listen, type Spot as Seen } from "../controls.ts";
import { setLineScale } from "../solids.ts";
import type { Piece as Part } from "../workshop.ts";
import type { Floor, Paper } from "./coverings.ts";
import { HALF_DEEP, HALF_WIDE, NEVER, ringing, type Craft, type Moment, type Stay } from "./craft.ts";
import { createDweller } from "./dweller.ts";
import { createLighting, type Shining } from "./lighting.ts";
import { createMarks } from "./marks.ts";
import { MODELS } from "./models.ts";
import { placedAt, standsIn } from "./placing.ts";
import { createShell, DOORSTEP, FRONT } from "./shell.ts";
import { createShowroom, plainMaterials } from "./showroom.ts";
import { createView } from "./view.ts";
import { cellAt, isFree, middleOf, nearestFree, standsAt, takenBy, wayTo, type Cell, type Spot, type Taken } from "./ways.ts";

/** One that stands here. It keeps its number for as long as it does. */
export interface Settled extends Placed { readonly id: number }
export interface Shown { readonly look: Look; readonly paper: Paper; readonly floor: Floor; readonly pieces: readonly Settled[] }
export interface RoomListeners {
  readonly onUse: (id: number) => void;
  /** What a finger, the mouse or somebody on foot is at. */ readonly onNear: (id: number | undefined) => void;
  /** While somebody furnishes. */ readonly onChoose: (id: number | undefined) => void; readonly onMoved: (id: number, x: number, z: number) => void; /** Somebody let go of it where it does not fit. */ readonly onRefused: (id: number) => void;
  readonly onLeave: () => void; readonly onSound?: ((sound: "step" | "found" | "tap") => void) | undefined;
}

type Mutable<T> = { -readonly [Key in keyof T]: T[Key] };
interface Standing { placed: Settled; readonly root: THREE.Group; readonly parts: readonly Part[]; readonly update: ((now: Moment) => void) | undefined; usedAt: number; isOn: boolean; times: number; taken: number; glow: number; changedAt: number; cameAt: number; readonly moment: Mutable<Moment> & { person: [number, number, number] } }

/** Pictures a second while everybody only breathes. */
const QUIET = 1 / 30;
const [LONGEST_FRAME, SETTLES] = [0.05, 14];
/** How far beside something a finger may come down, in pixels. */
const NEARBY = [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12], [20, 14], [-20, 14], [20, -14], [-20, -14]] as const;
/** On a narrow screen it comes closer to whatever is being used. */
const [NARROW, CLOSER] = [0.95, 1.55];
const REACH = 1.15;
const THUMB = { size: 168, field: 20, around: "#efe4cd" } as const;
const TURN = Math.PI / 2;
/** Turned away further than this, all one sees of them is the back of their head. */
const SHOWS_FACE = 0.5;
/** Their eyes are here when somebody looks at a piece. */
const [EYES, DUSKY] = [1.1, 0.7];
const pictures = new Map<FurnitureId, string>();
const [ray, spot, local, beside] = [new THREE.Raycaster(), new THREE.Vector2(), new THREE.Ray(), new THREE.Vector3()];
const [GROUND, WALL] = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Plane(new THREE.Vector3(0, 0, 1), HALF_DEEP)];
const DOOR = new THREE.Box3(new THREE.Vector3(-HALF_WIDE - 0.1, 0, FRONT - 1.05), new THREE.Vector3(-HALF_WIDE + 0.15, 2.15, FRONT - 0.05));
const [hit, inverse] = [new THREE.Vector3(), new THREE.Matrix4()];

export const openRoom = (host: HTMLElement, listeners: RoomListeners) => {
  const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.createElement("canvas");
  Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", touchAction: "none" });
  canvas.setAttribute("aria-hidden", "true");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  host.append(canvas);
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const { paint } = plainMaterials();
  const [showroom, shell, marks, lighting, view] = [createShowroom(), createShell(paint, Math.min(8, renderer.capabilities.getMaxAnisotropy())), createMarks(), createLighting(scene), createView(isStill)];
  const inside = new THREE.Group();
  scene.add(shell.root, showroom.root, marks.root, inside);
  const dweller = createDweller(inside, { isStill, onStep: () => listeners.onSound?.("step") });

  const all = new Map<number, Standing>();
  let taken: Taken = takenBy([]);
  let [isFurnishing, tipped, last, lastDrawn, needed] = [false, 0, 0, -1, true];
  let [chosen, near, pointed]: (number | undefined)[] = [];
  /** Used right now, by whoever sits on it or stands beside it. */
  let using: { readonly id: number; readonly until: number; readonly onEnd?: () => void } | undefined;
  let seatedOn: number | undefined;
  let round: { readonly id: number; readonly from: number } | undefined;
  let entersAt = 0;
  let doorway = 0;
  let dragged: { readonly id: number; readonly dx: number; readonly dz: number; wanted: Settled; isMoved: boolean; x: number; z: number } | undefined;
  let grabbed: { readonly id: number; readonly at: Seen } | undefined;
  let isByHand = false;
  let toolbar: HTMLElement | undefined;
  let running = 0;
  let quietUntil = 0;
  const focus = new THREE.Vector3(0, 1, 0);
  const waiting: { readonly kind: FurnitureId; readonly done: (picture: string) => void }[] = [];
  const openedAt = performance.now();
  const clock = () => (performance.now() - openedAt) / 1000;
  const wake = () => { needed = true; quietUntil = clock() + 0.6; };

  /** Lays a model. Its parts have the same names every time, so what is known already is not built again. */
  const build = (kind: FurnitureId, parent: THREE.Object3D) => {
    const root = new THREE.Group();
    const parts: Part[] = [];
    parent.add(root);
    const craft: Craft = { home: root, room: inside, tip: (by) => { tipped += by; }, part: (lay, at = [0, 0, 0], on = root) => { const part = showroom.part(`${kind} ${parts.length}`, lay, at, on); parts.push(part); return part; } };
    const update = MODELS[kind].build(craft) ?? undefined;
    return { root, parts, update };
  };
  const at = ({ kind, turns, ...one }: Placed) => { const { x, z } = standsIn({ kind, turns, ...one }); return { x, z: furnitureCalled(kind).hangs ? -HALF_DEEP : z }; };
  const facing = ({ turns }: Placed) => turns * TURN;
  const add = (placed: Settled, now: number) => {
    const made = build(placed.kind, inside);
    const { x, z } = at(placed);
    made.root.position.set(x, 0, z);
    made.root.rotation.y = facing(placed);
    made.root.updateMatrixWorld(true);
    all.set(placed.id, { ...made, placed, usedAt: -NEVER, isOn: false, times: 0, taken: 0, glow: 0, changedAt: isFurnishing ? now : -9, cameAt: isFurnishing ? now : -9, moment: { since: NEVER, time: 0, isOn: false, times: 0, taken: 0, person: [0, 0, 0], top: 0, hour: 0 } });
  };
  const remove = (id: number) => { const one = all.get(id); if (!one) return; showroom.remove(one.parts); one.root.removeFromParent(); all.delete(id); if (seatedOn === id) { dweller.drop(); seatedOn = undefined; } if (using?.id === id) using = undefined; };

  const here = (): Cell => cellAt(dweller.where());
  /** Gets off whatever they are on, and is on the floor from now on. */
  const getUp = (now: number) => { if (seatedOn === undefined) return; const one = all.get(seatedOn); seatedOn = undefined; if (one) dweller.leave(middleOf(nearestFree(taken, cellAt(spotOn(one, MODELS[one.placed.kind].use.stay!)))), now); };
  const spotOn = ({ root }: Standing, { at: on }: Stay): Spot => { const { x, z } = beside.set(...on).applyMatrix4(root.matrixWorld); return { x, z }; };
  /** Where nothing else stands on the rug. */
  const clearOf = (one: Standing, stay: Stay): Triple => {
    const cell = cellAt(spotOn(one, stay));
    if (isFree(taken, cell)) return stay.at;
    const { x, z } = middleOf(nearestFree(taken, cell));
    one.root.worldToLocal(beside.set(x, 0, z));
    return [beside.x, stay.at[1], beside.z];
  };
  const walk = (to: Cell, then?: () => void) => { const now = clock(); getUp(now); dweller.rest(now); dweller.look(undefined); if (isStill) { dweller.put(middleOf(to), 0); then?.(); wake(); } else dweller.follow(wayTo(taken, nearestFree(taken, here()), to), then); };
  /** Half towards what they are at, and half towards whoever watches. */
  const openTo = ({ root }: Standing) => { const { x, z } = dweller.where(); const [dx, dz] = [root.position.x - x, root.position.z - z]; return clamp(Math.atan2(dx, dz), -SHOWS_FACE, SHOWS_FACE); };
  const start = (one: Standing) => {
    const now = clock();
    const { use } = MODELS[one.placed.kind];
    [one.usedAt, one.isOn] = [now, use.isSwitch ? !one.isOn : one.isOn];
    one.times++;
    listeners.onSound?.(one.placed.kind === "bookcase" || use.leadsRound ? "found" : "tap");
    listeners.onUse(one.placed.id);
    if (use.stay) {
      dweller.stay(furnitureCalled(one.placed.kind).lies ? { ...use.stay, at: clearOf(one, use.stay) } : use.stay, one.root, facing(one.placed), now);
      seatedOn = one.placed.id;
    } else if (use.doing) { dweller.play(...use.doing, now); dweller.turn(openTo(one)); }
    if (use.leadsRound) round = { id: one.placed.id, from: now };
    using = { id: one.placed.id, until: now + use.lasts, onEnd: () => { dweller.look(undefined); dweller.rest(clock()); if (use.stay?.how === "stands") getUp(clock()); } };
    wake();
  };
  const goAndUse = (id: number) => {
    const one = all.get(id);
    if (!one || round) return;
    if (seatedOn === id) { start(one); return; }
    using = undefined;
    walk(standsAt(taken, one.placed, here()), () => start(one));
  };

  const cast = ({ x, y }: Seen) => { spot.set(x * 2 - 1, 1 - y * 2); ray.setFromCamera(spot, view.lens); return ray.ray; };
  const isShownIn = (part: THREE.Object3D, root: THREE.Object3D): boolean => part.visible && (part.parent === root || (part.parent !== null && part.parent !== inside && isShownIn(part.parent, root)));
  /** What a line from the eye meets first. What lies flat is only meant if nothing else is. */
  const meets = (seen: Seen): Standing | undefined => {
    const line = cast(seen);
    let [found, nearest]: [Standing | undefined, number] = [undefined, Infinity];
    for (const one of all.values()) {
      const flat = furnitureCalled(one.placed.kind).lies ? 100 : 0;
      for (const part of one.parts) {
        if (!isShownIn(part, one.root)) continue;
        const { extent } = part.userData as { readonly extent: THREE.Box3 };
        if (!local.copy(line).applyMatrix4(inverse.copy(part.matrixWorld).invert()).intersectBox(extent, hit)) continue;
        const far = hit.applyMatrix4(part.matrixWorld).distanceTo(line.origin) + flat;
        if (far < nearest) [found, nearest] = [one, far];
      }
    }
    return found;
  };
  const pieceAt = ({ x, y }: Seen) => { const { clientWidth: wide, clientHeight: high } = host; for (const [dx, dy] of NEARBY) { const one = meets({ x: x + dx / wide, y: y + dy / high }); if (one) return one; } return undefined; };
  const onPlane = (seen: Seen, plane: THREE.Plane): Spot | undefined => { const met = cast(seen).intersectPlane(plane, hit); return met ? { x: met.x, z: met.z } : undefined; };

  const nextNear = (id: number | undefined) => {
    if (near === id) return;
    for (const [one, isPicked] of [[near, false], [id, true]] as const) { const piece = one === undefined ? undefined : all.get(one); if (piece && one !== chosen) showroom.pick(piece.parts, isPicked); }
    near = id;
    listeners.onNear(id);
    wake();
  };
  const choose = (id: number | undefined) => {
    if (chosen === id) return;
    for (const [one, isPicked] of [[chosen, false], [id, true]] as const) { const piece = one === undefined ? undefined : all.get(one); if (piece) showroom.pick(piece.parts, isPicked); }
    chosen = id;
    const piece = id === undefined ? undefined : all.get(id);
    dweller.look(piece && at(piece.placed));
    marks.footprint(piece?.placed);
    wake();
  };
  const press = (seen: Seen) => {
    const one = pieceAt(seen);
    if (isFurnishing) { choose(one?.placed.id); listeners.onChoose(one?.placed.id); if (one) listeners.onSound?.("tap"); return; }
    if (one) { nextNear(one.placed.id); goAndUse(one.placed.id); return; }
    if (cast(seen).intersectsBox(DOOR)) { leave(); return; }
    const to = onPlane(seen, GROUND);
    nextNear(undefined);
    if (!to || round || Math.abs(to.x) > HALF_WIDE + 0.4 || to.z > FRONT + 0.6) return;
    const cell = nearestFree(taken, cellAt(to));
    using?.onEnd?.();
    using = undefined;
    marks.goal(middleOf(cell), clock());
    walk(cell);
  };
  const leave = () => { using = undefined; walk(cellAt(DOORSTEP), () => { entersAt = clock(); listeners.onLeave(); }); };

  const footprint = () => { if (!dragged) return; const others = [...all.values()].flatMap(({ placed }) => (placed.id === dragged!.id ? [] : [placed])); marks.footprint(dragged.wanted, fits(dragged.wanted, others)); return fits(dragged.wanted, others); };
  const pull = (seen: Seen) => {
    const one = all.get(dragged!.id);
    const to = one && onPlane(seen, furnitureCalled(one.placed.kind).hangs ? WALL : GROUND);
    if (!one || !to) return;
    const [x, z] = [clamp(to.x + dragged!.dx, -HALF_WIDE, HALF_WIDE), clamp(to.z + dragged!.dz, -HALF_DEEP, HALF_DEEP)];
    Object.assign(dragged!, { x, z, isMoved: true, wanted: placedAt(one.placed, x, z) });
    dweller.look({ x, z });
    footprint();
    wake();
  };
  const letGo = () => {
    grabbed = undefined;
    if (!dragged) return;
    const [{ id, wanted, isMoved }, one] = [dragged, all.get(dragged.id)];
    const isGood = footprint();
    dragged = undefined;
    if (one) one.changedAt = clock();
    if (one && isMoved && isGood && (wanted.x !== one.placed.x || wanted.z !== one.placed.z)) { one.placed = wanted; listeners.onMoved(id, wanted.x, wanted.z); }
    if (isMoved && !isGood) listeners.onRefused(id);
    marks.footprint(one?.placed);
    if (isMoved) listeners.onSound?.("tap");
    wake();
  };
  const stops = new AbortController();
  /** Before anybody else hears of it: whether this drag will be about a piece. */
  host.addEventListener("pointerdown", ({ clientX, clientY, isPrimary, button }) => {
    grabbed = undefined;
    if (!isFurnishing || !isPrimary || button) return;
    const { left, top, width, height } = host.getBoundingClientRect();
    const seen = { x: (clientX - left) / width, y: (clientY - top) / height };
    const one = pieceAt(seen);
    if (one) grabbed = { id: one.placed.id, at: seen };
  }, { capture: true, signal: stops.signal });
  const controls = listen(host, {
    touch: () => { isByHand = false; }, letGo, goesRound: () => false,
    drag: (from, to) => {
      if (grabbed && !dragged) {
        const one = all.get(grabbed.id)!;
        const begun = onPlane(grabbed.at, furnitureCalled(one.placed.kind).hangs ? WALL : GROUND) ?? at(one.placed);
        const { x, z } = at(one.placed);
        choose(grabbed.id); listeners.onChoose(grabbed.id);
        dragged = { id: grabbed.id, dx: x - begun.x, dz: z - begun.z, wanted: one.placed, isMoved: false, x, z };
      }
      if (dragged) { pull(to); return; }
      view.turn((from.x - to.x) * 1.7, (to.y - from.y) * 1.3);
      wake();
    },
    turn: (yaw, pitch) => { if (dragged) return; view.turn(yaw * 0.6, pitch * 0.6); wake(); },
    pinch: (by) => { view.nearer(1 / by); wake(); }, zoom: (by) => { view.nearer(1 / by); wake(); },
    pointAt: (seen) => { const one = seen && pieceAt(seen); pointed = one?.placed.id; host.style.cursor = one ? (isFurnishing ? "grab" : "pointer") : ""; nextNear(pointed); },
    press, pressTwice: press,
  });

  /** One picture of a piece by itself, taken with the same furniture and the same light, away from the house. */
  const photograph = (kind: FurnitureId) => {
    const studio = new THREE.Group();
    studio.position.set(200, 0, 0);
    scene.add(studio);
    const { root, parts, update } = build(kind, studio);
    root.rotation.y = furnitureCalled(kind).hangs ? 0.15 : -0.45;
    const was = tipped;
    update?.({ since: MODELS[kind].use.isSwitch ? 9 : NEVER, time: 1.3, isOn: Boolean(MODELS[kind].use.isSwitch), times: 0, taken: 0, person: [0.6, 0, 3], top: 1.6, hour: 10.1 });
    tipped = was;
    studio.updateMatrixWorld(true);
    const [box, one] = [new THREE.Box3(), new THREE.Box3()];
    for (const part of parts) if (isShownIn(part, root)) box.union(one.copy((part.userData as { readonly extent: THREE.Box3 }).extent).applyMatrix4(part.matrixWorld));
    const { center, radius } = box.getBoundingSphere(new THREE.Sphere());
    const lens = new THREE.PerspectiveCamera(THUMB.field, 1, 0.5, 40);
    const far = (radius * 0.94) / Math.sin(THREE.MathUtils.degToRad(THUMB.field / 2));
    lens.position.set(center.x, center.y + far * 0.4, center.z + far * 0.92);
    lens.lookAt(center);
    showroom.settle();
    const { size } = THUMB;
    const ratio = renderer.getPixelRatio();
    lighting.byDay(() => {
      const restore = setLineScale((2.4 * 2 * Math.tan(THREE.MathUtils.degToRad(THUMB.field / 2))) / (1.7 * (size / ratio)));
      renderer.setViewport(0, 0, size / ratio, size / ratio);
      renderer.setScissor(0, 0, size / ratio, size / ratio);
      renderer.setScissorTest(true);
      renderer.render(scene, lens);
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, host.clientWidth, host.clientHeight);
      restore();
    }, THUMB.around);
    const picture = document.createElement("canvas");
    picture.width = picture.height = size;
    picture.getContext("2d")!.drawImage(canvas, 0, canvas.height - size, size, size, 0, 0, size, size);
    showroom.remove(parts);
    studio.removeFromParent();
    return picture.toDataURL();
  };

  /** Goes in by the small door, and comes back by the large one. */
  const goesRound = (now: number) => {
    const one = round && all.get(round.id);
    if (!round || !one) { round = undefined; return; }
    const since = now - round.from;
    const { x, z } = dweller.where();
    if (since < 1.5) { const k = clamp((since - 0.45) / 0.8); dweller.grow(1 - 0.82 * k); dweller.put({ x: lerp(x, one.root.position.x, k * k * 0.3), z: lerp(z, -HALF_DEEP + 0.1, k * k * 0.3) }, Math.PI); return; }
    if (since < 2.3) { dweller.grow(0); return; }
    dweller.grow(1);
    round = undefined;
    dweller.put(DOORSTEP, Math.PI / 2);
    entersAt = now;
    using?.onEnd?.();
    using = undefined;
    dweller.follow(wayTo(taken, cellAt(DOORSTEP), nearestFree(taken, { x: 3, z: 10 })));
  };
  const move = (seconds: number, now: number) => {
    const { across, back, round: turns, up, closer } = controls.held();
    if (turns || up) view.turn(-turns * seconds * 1.4, up * seconds);
    if (closer) view.nearer(Math.exp(closer * seconds * 1.5));
    const isHeld = (across || back) && !round && !isFurnishing;
    if (isHeld) {
      isByHand = true;
      if (seatedOn !== undefined) { getUp(now); using = undefined; }
      if (using) { using.onEnd?.(); using = undefined; }
      const yaw = view.yaw();
      dweller.stroll(across * Math.cos(yaw) + back * Math.sin(yaw), back * Math.cos(yaw) - across * Math.sin(yaw), isStill ? seconds * 1.2 : seconds, ({ x, z }) => Math.abs(x) < HALF_WIDE - 0.18 && z > 0.2 - HALF_DEEP && z < FRONT - 0.12 && (isFree(taken, cellAt({ x, z })) || !isFree(taken, here())));
    } else if (isByHand) dweller.stops();
    goesRound(now);
    dweller.move(seconds, isStill ? 3.1 : now);
    if (using && now > using.until) { const { onEnd } = using; using = undefined; onEnd?.(); }
    const { x, z, top } = dweller.where();
    if (isByHand) { const [reach] = [...all.values()].map((one) => ({ id: one.placed.id, far: Math.hypot(one.root.position.x - x, one.root.position.z - z) - Math.min(one.root.position.z > -HALF_DEEP ? 0.4 : 0, 1) })).sort((a, b) => a.far - b.far); nextNear(reach && reach.far < REACH ? reach.id : undefined); }
    doorway += clamp(Number(now - entersAt < 1.2 && now > entersAt) - doorway, -seconds * 3, seconds * 5);
    shell.open(isStill ? 0 : doorway);

    let [evening, isBusy] = [0, false];
    tipped = 0;
    const hour = hourOf(townTime(Date.now()));
    for (const one of all.values()) {
      const { placed, root, moment, update } = one;
      const { use: { lasts, isSwitch, peak }, light } = MODELS[placed.kind];
      const isDragged = dragged?.id === placed.id && dragged.isMoved;
      const to = isDragged ? { x: dragged!.x, z: furnitureCalled(placed.kind).hangs ? -HALF_DEEP : dragged!.z } : at(placed);
      const k = isStill ? 1 : 1 - Math.exp(-SETTLES * seconds * (isDragged ? 2 : 1));
      root.position.set(lerp(root.position.x, to.x, k), lerp(root.position.y, isDragged && !furnitureCalled(placed.kind).hangs ? 0.16 : 0, k), lerp(root.position.z, to.z, k));
      const turned = facing(placed) - root.rotation.y;
      root.rotation.y += Math.atan2(Math.sin(turned), Math.cos(turned)) * k;
      const [settles, comes] = [isStill ? 0 : ringing(now - one.changedAt, 19, 7) * 0.12, isStill ? 1 : clamp((now - one.cameAt) / 0.16)];
      root.scale.set(comes * (1 - settles * 0.5), comes * (1 + settles) || 1e-3, comes * (1 - settles * 0.5));
      if (one.taken !== Number(seatedOn === placed.id)) one.taken = isStill ? Number(seatedOn === placed.id) : clamp(one.taken + (seatedOn === placed.id ? 1 : -1) * seconds * 2.6);
      const since = now - one.usedAt;
      if (since < lasts) isBusy = true;
      const shines = light && (light.isAlwaysOn || (isSwitch ? one.isOn : since < lasts));
      one.glow = isStill ? Number(Boolean(shines)) : clamp(one.glow + (shines ? 1 : -1) * seconds * 2.5);
      if (light && (isSwitch ? one.isOn : since < lasts)) evening = Math.max(evening, isSwitch ? 1 : DUSKY);
      if (!update) continue;
      root.updateMatrixWorld();
      const { x: px, y: py, z: pz } = root.worldToLocal(beside.set(x, 0, z));
      [moment.person[0], moment.person[1], moment.person[2]] = [px, py, pz];
      Object.assign(moment, { since: isStill ? (isSwitch ? NEVER : since < lasts ? peak : NEVER) : Math.min(NEVER, since), time: isStill ? 1.3 : now, isOn: one.isOn, times: one.times, taken: one.taken, top, hour });
      update(moment);
    }
    view.tip(tipped);
    const shining: Shining[] = [...all.values()].flatMap((one) => { const { light } = MODELS[one.placed.kind]; return light && one.glow > 0 ? [{ light, root: one.root, glow: one.glow, usedAt: one.usedAt }] : []; }).sort((a, b) => b.usedAt - a.usedAt);
    const isTurning = lighting.move(isStill ? 9 : seconds, evening, shining);
    marks.move(isStill ? now + 9 : now);
    const inFocus = chosen === undefined ? undefined : all.get(chosen);
    const used = using && all.get(using.id);
    const isNarrow = host.clientWidth / host.clientHeight < NARROW;
    if (inFocus) focus.set(inFocus.root.position.x, 0.9, inFocus.root.position.z); else if (used && isNarrow) focus.set(lerp(x, used.root.position.x, 0.6), EYES + 0.15, lerp(z, used.root.position.z, 0.6)); else focus.set(x, EYES, z);
    const isLooking = view.move(seconds, focus, used && isNarrow && !isFurnishing && !isStill ? CLOSER : 1);
    if (isHeld || isBusy || isTurning || isLooking || dweller.isBusy() || dragged) quietUntil = now + 0.5;
  };
  const place = () => {
    const one = chosen === undefined ? undefined : all.get(chosen);
    if (!toolbar || !one) return;
    const { x, z } = one.root.position;
    const { x: across, y: down } = view.onScreen(beside.set(x, furnitureCalled(one.placed.kind).hangs ? 1.15 : 0, z + (furnitureCalled(one.placed.kind).hangs ? 0 : 0.3)));
    const { offsetWidth: wide, offsetHeight: high } = toolbar;
    toolbar.style.visibility = dragged?.isMoved ? "hidden" : "";
    toolbar.style.transform = `translate(${Math.round(clamp(across - wide / 2, 8, host.clientWidth - wide - 8))}px, ${Math.round(clamp(down + 14, over.top + 8, host.clientHeight - over.bottom - high - 8))}px)`;
  };
  const draw = () => {
    scene.updateMatrixWorld();
    showroom.settle();
    const restore = setLineScale(view.lineScale(1.9));
    renderer.render(scene, view.lens);
    restore();
  };
  const frame = () => {
    running = requestAnimationFrame(frame);
    const now = clock();
    if (document.hidden || !host.clientHeight) { last = now; return; }
    if (isStill ? !needed && !controls.held().across && !controls.held().back && now > quietUntil && !using : now > quietUntil && now - lastDrawn < QUIET - 0.002) return;
    const seconds = Math.min(LONGEST_FRAME, now - last);
    [last, lastDrawn, needed] = [now, now, false];
    move(seconds, now);
    const next = waiting.shift();
    if (next) { scene.updateMatrixWorld(); const picture = pictures.get(next.kind) ?? photograph(next.kind); pictures.set(next.kind, picture); next.done(picture); if (waiting.length) wake(); }
    draw();
    place();
  };
  let over = { top: 0, bottom: 0 };
  const resize = () => { const { clientWidth: width, clientHeight: height } = host; if (!width || !height) return; renderer.setSize(width, height, false); view.resize(width, height, over); wake(); };
  const sizes = new ResizeObserver(resize);
  sizes.observe(host);
  resize();
  running = requestAnimationFrame(frame);

  let isFirst = true;
  return {
    show: ({ look, paper, floor, pieces }: Shown) => {
      const now = clock();
      dweller.show(look);
      shell.cover(paper, floor);
      const kept = new Set(pieces.map(({ id }) => id));
      for (const id of [...all.keys()]) if (!kept.has(id)) remove(id);
      for (const placed of pieces) {
        const one = all.get(placed.id);
        if (!one) add(placed, now);
        else if (one.placed !== placed) { if (one.placed.x !== placed.x || one.placed.z !== placed.z || one.placed.turns !== placed.turns) one.changedAt = now; one.placed = placed; }
      }
      taken = takenBy(pieces);
      if (chosen !== undefined) marks.footprint(all.get(chosen)?.placed);
      if (isFirst) { isFirst = false; entersAt = now + 0.05; if (isStill) dweller.put(middleOf(nearestFree(taken, { x: 4, z: 9 })), 0.3); else dweller.follow(wayTo(taken, cellAt(DOORSTEP), nearestFree(taken, { x: 4, z: 9 })), () => { dweller.turn(0.2); dweller.play("wave", "delighted", clock()); using = { id: -1, until: clock() + 1.6, onEnd: () => dweller.rest(clock()) }; }); }
      /** Something was put down where they stand. */
      else if (seatedOn === undefined && !round && !isFree(taken, here())) { const to = nearestFree(taken, here()); if (isStill) dweller.put(middleOf(to), 0); else dweller.follow([{ ...middleOf(to), isLeap: true }], () => dweller.turn(0)); }
      wake();
    },
    furnish: (on: boolean) => { isFurnishing = on; marks.grid(on); nextNear(undefined); if (on) { const now = clock(); using?.onEnd?.(); using = undefined; getUp(now); dweller.halt(); } else { choose(undefined); dweller.look(undefined); } wake(); },
    choose, use: goAndUse,
    /** Uses what somebody on foot stands at. */
    useNearest: () => { if (near !== undefined) goAndUse(near); },
    /** Shows which piece is meant, for whoever goes through them by key. */
    pointOut: (id: number | undefined) => { isByHand = false; nextNear(id); },
    leave,
    /** Pixels that something lies over. */
    inset: (next: { readonly top: number; readonly bottom: number }) => { over = next; resize(); },
    /** Keeps an element under the piece that is chosen. */
    follow: (element: HTMLElement | undefined) => { toolbar = element; wake(); },
    pictureOf: (kind: FurnitureId): Promise<string> => { const known = pictures.get(kind); return known ? Promise.resolve(known) : new Promise((done) => { waiting.push({ kind, done }); wake(); }); },
    /** For whoever wants to know what it costs. */
    costs: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }),
    close: () => { cancelAnimationFrame(running); stops.abort(); controls.stop(); sizes.disconnect(); dweller.close(); showroom.close(); shell.close(); marks.close(); lighting.close(); paint.dispose(); renderer.dispose(); canvas.remove(); },
  };
};
export type OpenRoom = ReturnType<typeof openRoom>;
