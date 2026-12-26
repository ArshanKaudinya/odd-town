/** The words over the picture: what people say, who somebody is and what is going on, and from high up the markers of the map. */
import * as THREE from "three";
import { clamp } from "../drawing/geometry.ts";
import type { Covered } from "./camera.ts";

export type Spot3 = readonly [x: number, y: number, z: number];
export interface Bubble { readonly who: string; readonly name: string; readonly text: string; readonly at: Spot3 }
export interface Tag { readonly name: string; readonly note: string; readonly at: Spot3 }
/** The middle of somebody's face, and half its height. */
export interface Face { readonly at: Spot3; readonly half: number }
/** One's own character, somebody else's, or somebody who lives here anyway. */
export interface Named { readonly who: string; readonly name: string; readonly kind: "own" | "player" | "neighbour"; readonly at: Spot3 }
export interface Labels {
  /** Everybody's, so that no bubble hides one if it can be helped. */ readonly faces: readonly Face[];
  readonly bubbles: readonly Bubble[]; readonly tag?: Tag; /** Whoever has just got another name or job. */ readonly titles: readonly (Tag & { readonly who: string })[];
  /** Over their heads, the most important first. */ readonly names: readonly Named[];
  readonly caption?: { /** Whoever it is about. */ readonly who: string; readonly text: string; readonly isIdea: boolean };
  readonly pins: readonly Pin[]; readonly pinned?: Pinned; readonly waypoint?: Waypoint; readonly rising: readonly Rising[];
  /** The most important first. */ readonly markers: readonly Marker[]; /** From 0 in the street to 1 on the map, where only the markers are left. */ readonly height: number;
}
/** Where the next thing to do is. It stays at the edge of the picture while that is outside of it. */
export interface Waypoint { readonly at: Spot3; readonly label: string; /** Metres on foot, unless they are there. */ readonly away?: number; readonly onPress: () => void }
/** Rises from somebody and fades, `share` from 0 to 1. */
export interface Rising { readonly key: number; readonly text: string; readonly at: Spot3; readonly share: number }
export type Destination = { readonly kind: "person"; readonly who: string } | { readonly kind: "street"; readonly stretch: number } | { readonly kind: "plot"; readonly plot: string } | { readonly kind: "spot"; readonly x: number; readonly z: number; readonly distance: number };
export interface Marker {
  readonly key: string; readonly kind: "own" | "square" | "home" | "street" | "happening"; readonly name: string; readonly note?: string;
  /** The places it may stand at, the best first. */ readonly spots: readonly Spot3[]; readonly leadsTo: Destination;
}
const MARGIN = 12;
const [WAY_MARGIN, ARROW_ROOM] = [22, 5];
const TAIL_ROOM = 40;
/** Between a bubble and whatever is above or below it, with room for its name. */
const [GAP, NAME_ROOM] = [10, 16];
const TAIL = 14;
/** Seconds a bubble takes to make way for another one. */
const GIVES_WAY = 0.12;
/** Pixels of extra room before a word that had to go comes back, so that it does not flicker. */
const COMES_BACK_WITH = 8;

export interface Box { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number }
interface Size { readonly width: number; readonly height: number }
const [NO_SIZE, NO_BOX] = [{ width: 0, height: 0 }, { left: 0, right: 0, top: 0, bottom: 0 }];
export interface Wanted { /** Where its tail points to. */ readonly x: number; readonly y: number; readonly width: number; readonly height: number }
export interface Area { readonly left: number; readonly right: number; readonly top: number }
const boxAt = ({ width, height }: Wanted, x: number, y: number): Box => ({ left: x - width / 2 - GAP / 2, right: x + width / 2 + GAP / 2, top: y - height - NAME_ROOM, bottom: y + GAP });
const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
/** How many pixels further away a bubble goes rather than hide a whole face. */
const FACE_IS_WORTH = 260;
/** Finds a place for every bubble, so that none lies over another or under a card of the page, and as few faces as possible are hidden. The first ones get the best places. Answers with the middle of the lower edge of each. */
export const laidOut = (wanted: readonly Wanted[], area: Area, faces: readonly Box[], cards: readonly Box[] = []): readonly { readonly x: number; readonly y: number }[] => {
  const taken: Box[] = [...cards];
  return wanted.map((one) => {
    const half = one.width / 2;
    const inside = (x: number) => clamp(x, area.left + half, Math.max(area.left + half, area.right - half));
    const lowest = (y: number) => Math.max(y, area.top + one.height + NAME_ROOM);
    const ups = [one.y, ...taken.map(({ top }) => Math.min(one.y, top - GAP)), ...taken.map(({ bottom }) => bottom + one.height + NAME_ROOM + 2), ...faces.map(({ top }) => Math.min(one.y, top - GAP))].map(lowest);
    const reach = Math.max(0, half - TAIL_ROOM / 2);
    const sides = [0, -0.5, 0.5, -1, 1].map((k) => inside(one.x + k * reach)).concat(taken.flatMap(({ left, right }) => [inside(left - half - GAP), inside(right + half + GAP)]));
    const best = ups.flatMap((y) => sides.map((x) => {
      const box = boxAt(one, x, y);
      const covered = taken.reduce((sum, other) => sum + overlap(box, other), 0);
      const hidden = faces.reduce((sum, face) => sum + overlap(box, face) / ((face.right - face.left) * (face.bottom - face.top)), 0);
      return { x, y, cost: covered * 100 + hidden * FACE_IS_WORTH + Math.abs(y - one.y) * (y > one.y ? 2.4 : 1) + Math.abs(x - one.x) * 0.55 + Math.max(0, Math.abs(x - one.x) - reach) * 4 };
    })).reduce((least, place) => (place.cost < least.cost - 0.01 ? place : least));
    taken.push(boxAt(one, best.x, best.y));
    return { x: best.x, y: best.y };
  });
};

/** Between two markers, in pixels. One that has a place already may stay a little nearer to another, so that none comes and goes. */
const [APART, APART_STILL] = [10, 2];
const NOWHERE = { x: -Infinity, y: -Infinity } as const;
export interface Room { readonly width: number; readonly height: number; /** Where the middle of its lower edge may be, the best first. */ readonly places: readonly { readonly x: number; readonly y: number }[]; /** Which of them it had. */ readonly had?: number }
/** Gives every marker the first of its places that is free, or none. The first ones choose first, so none ever lies over another. */
export const placed = (wanted: readonly Room[], area: Area & { readonly bottom: number }): readonly (number | undefined)[] => {
  const taken: Box[] = [];
  return wanted.map(({ width, height, places, had }) => {
    const boxOf = ({ x, y }: { readonly x: number; readonly y: number }): Box => ({ left: x - width / 2, right: x + width / 2, top: y - height, bottom: y });
    const isFree = (i: number, apart: number) => {
      const place = places[i];
      if (!place) return false;
      const { left, right, top, bottom } = boxOf(place);
      return left >= area.left && right <= area.right && top >= area.top && bottom <= area.bottom && !taken.some((other) => overlap({ left: left - apart, right: right + apart, top: top - apart, bottom: bottom + apart }, other) > 0);
    };
    const at = had !== undefined && isFree(had, APART_STILL) ? had : places.findIndex((_, i) => isFree(i, APART));
    if (at < 0) return undefined;
    taken.push(boxOf(places[at]!));
    return at;
  });
};

interface Said { readonly element: HTMLElement; readonly lead: HTMLElement; /** How far it stands from where it belongs. */ shifted?: { x: number; y: number } }

/** Something of the page's that belongs to a spot in the picture. It is centred on that and kept clear of the edges by half its size. */
export interface Pinned { readonly element: HTMLElement; readonly at: Spot3; readonly half: { readonly across: number; readonly up: number } }
/** Shows that something can be pressed. The name of what is near is written on it. */
export interface Pin { readonly key: string; readonly name?: string; /** Will not be there for long. */ readonly isPassing: boolean; readonly at: Spot3; readonly onPress: () => void }

export const createLabels = (host: HTMLElement, { onMarker }: { readonly onMarker: (leadsTo: Destination) => void }) => {
  const layer = Object.assign(document.createElement("div"), { className: "t3" });
  host.append(layer);
  /** Of the page, over the picture. */
  let cards: readonly Box[] = [];
  /** Measured only when one of them changes, because asking in every picture makes the browser lay out the page each time. */
  let [size, waySize, captionBox]: [Size, Size, Box] = [{ width: layer.clientWidth, height: layer.clientHeight }, NO_SIZE, NO_BOX];
  const said = new Map<string, Said>();
  const markers = new Map<string, { readonly element: HTMLButtonElement; had?: number; leadsTo: Destination }>();
  const pins = new Map<string, { readonly element: HTMLButtonElement; onPress: () => void }>();
  const add = <T extends HTMLElement>(element: T, className: string) => { element.className = className; element.style.display = "none"; layer.append(element); return element; };
  const titled = (className: string) => { const element = add(document.createElement("div"), className); element.append(document.createElement("b"), document.createElement("span")); return element; };
  const [tag, caption] = [titled("t3-tag"), titled("t3-cap")];
  const names = new Map<string, HTMLElement>();
  const write = (element: HTMLElement, text: string) => {
    if (element.textContent === text) return;
    element.textContent = text;
    element.classList.remove("is-new"); void element.offsetWidth; element.classList.add("is-new");
  };
  const fill = (element: HTMLElement, name: string, note: string) => { write(element.children[0] as HTMLElement, name); write(element.children[1] as HTMLElement, note); };
  const point = new THREE.Vector3();
  const seenAt = (at: Spot3, lens: THREE.Camera) => {
    point.set(...at).project(lens);
    return point.z < 1 && Math.abs(point.x) < 1.06 && Math.abs(point.y) < 1.1 ? { x: ((point.x + 1) / 2) * size.width, y: ((1 - point.y) / 2) * size.height } : undefined;
  };
  const faceAt = ({ at: [x, y, z], half }: Face, lens: THREE.Camera): readonly Box[] => {
    const [middle, crown] = [seenAt([x, y, z], lens), seenAt([x, y + half, z], lens)];
    if (!middle || !crown) return [];
    const reach = Math.max(1, middle.y - crown.y);
    return [{ left: middle.x - reach, right: middle.x + reach, top: middle.y - reach, bottom: middle.y + reach }];
  };
  const move = (element: HTMLElement, x: number, y: number) => { element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`; };
  /** Fades out rather than lie over something else. Answers what room it takes. */
  const putClearOf = (element: HTMLElement, at: Spot3, lens: THREE.Camera, taken: readonly Box[]): readonly Box[] => {
    const spot = seenAt(at, lens);
    element.style.display = spot ? "" : "none";
    if (!spot) return [];
    move(element, spot.x, spot.y);
    const [half, height] = [element.offsetWidth / 2, element.offsetHeight];
    const room = element.classList.contains("is-hidden") ? COMES_BACK_WITH : 0;
    const isHidden = taken.some(({ left, right, top, bottom }) => spot.x + half + room > left && spot.x - half - room < right && spot.y + room > top - NAME_ROOM && spot.y - height - room < bottom);
    element.classList.toggle("is-hidden", isHidden);
    return isHidden ? [] : [{ left: spot.x - half, right: spot.x + half, top: spot.y - height + NAME_ROOM, bottom: spot.y }];
  };
  /** Keeps the box on the picture, and its tail on whoever it belongs to. Answers what room it takes. */
  const putInside = (element: HTMLElement, at: Spot3, lens: THREE.Camera, covered: Covered): readonly Box[] => {
    const spot = seenAt(at, lens);
    element.style.display = spot ? "" : "none";
    if (!spot) return [];
    const [half, height] = [element.offsetWidth / 2, element.offsetHeight];
    const x = clamp(spot.x, half + MARGIN, Math.max(half + MARGIN, size.width - covered.right - half - MARGIN));
    const y = Math.max(spot.y, height + NAME_ROOM + MARGIN + covered.top);
    move(element, x, y);
    return [{ left: x - half, right: x + half, top: y - height, bottom: y }];
  };
  const makeSaid = (className: string): Said => {
    const [element, lead] = [titled(className), document.createElement("i")];
    lead.className = "t3-lead";
    element.append(lead);
    return { element, lead };
  };
  /** Gives back the room that is taken by what is said. */
  const say = (all: readonly { readonly key: string; readonly className: string; readonly name: string; readonly text: string; readonly at: Spot3 }[], faces: readonly Face[], lens: THREE.Camera, covered: Covered, seconds: number): readonly Box[] => {
    const speaking = new Set(all.map(({ key }) => key));
    for (const [key, { element }] of said) if (!speaking.has(key)) { element.remove(); said.delete(key); }
    const shown = all.flatMap(({ key, className, name, text, at }) => {
      let one = said.get(key);
      if (!one) said.set(key, (one = makeSaid(className)));
      fill(one.element, name, text);
      const spot = seenAt(at, lens);
      one.element.style.display = spot ? "" : "none";
      return spot ? [{ one, spot, wanted: { ...spot, width: one.element.offsetWidth, height: one.element.offsetHeight } }] : [];
    });
    const places = laidOut(shown.map(({ wanted }) => wanted), { left: MARGIN, right: size.width - covered.right - MARGIN, top: covered.top + MARGIN }, faces.flatMap((face) => faceAt(face, lens)), cards);
    return shown.map(({ one, spot, wanted }, i) => {
      const { x, y } = places[i]!;
      const k = 1 - Math.exp(-seconds / GIVES_WAY);
      const before = one.shifted ?? { x: x - spot.x, y: y - spot.y };
      const now = (one.shifted = { x: before.x + (x - spot.x - before.x) * k, y: before.y + (y - spot.y - before.y) * k });
      move(one.element, spot.x + now.x, spot.y + now.y);
      const half = wanted.width / 2;
      one.element.style.setProperty("--tail", `${clamp(-now.x, TAIL_ROOM - half, half - TAIL_ROOM).toFixed(1)}px`);
      /** Where a bubble had to go further up, a line leads down to whoever says it. */
      const lifted = Math.max(0, -now.y - TAIL);
      one.element.style.setProperty("--lift", `${lifted.toFixed(1)}px`);
      one.lead.style.display = lifted > 4 ? "" : "none";
      const [middle, bottom] = [spot.x + now.x, spot.y + now.y];
      return { left: middle - half, right: middle + half, top: bottom - wanted.height, bottom };
    });
  };
  /** Answers with the room that is taken after that. */
  const nameAll = (all: readonly Named[], lens: THREE.Camera, taken: readonly Box[]): readonly Box[] => {
    const wanted = new Set(all.map(({ who }) => who));
    for (const [who, element] of names) if (!wanted.has(who)) { element.remove(); names.delete(who); }
    return all.reduce<readonly Box[]>((room, { who, name, kind, at }) => {
      let element = names.get(who);
      if (!element) { element = document.createElement("div"); layer.append(element); names.set(who, element); }
      if (!element.classList.contains(`is-${kind}`)) element.className = `t3-name is-${kind}`;
      if (element.textContent !== name) element.textContent = name;
      return [...room, ...putClearOf(element, at, lens, room)];
    }, taken);
  };
  const pinFor = ({ key, isPassing, onPress }: Pin) => {
    const known = pins.get(key);
    if (known) { known.onPress = onPress; return known.element; }
    const element = Object.assign(document.createElement("button"), { type: "button", className: `t3-pin${isPassing ? " is-passing" : ""}` });
    element.append(document.createElement("i"), document.createElement("b"));
    layer.append(element);
    const made = { element, onPress };
    element.onclick = () => made.onPress();
    pins.set(key, made);
    return element;
  };
  const pin = (all: readonly Pin[], lens: THREE.Camera, taken: readonly Box[]) => {
    const wanted = new Set(all.map(({ key }) => key));
    for (const [key, { element }] of pins) if (!wanted.has(key)) { element.remove(); pins.delete(key); }
    const nearFirst = all.toSorted((a, b) => Number(b.name !== undefined) - Number(a.name !== undefined));
    nearFirst.reduce<readonly Box[]>((room, one) => {
      const element = pinFor(one);
      element.classList.toggle("is-near", one.name !== undefined);
      if (one.name !== undefined && element.lastElementChild!.textContent !== one.name) { element.lastElementChild!.textContent = one.name; element.setAttribute("aria-label", one.name); }
      return [...room, ...putClearOf(element, one.at, lens, room)];
    }, taken);
  };
  /** Answers what room it takes. */
  const hold = ({ element, at, half }: Pinned, lens: THREE.Camera, covered: Covered): Box => {
    const spot = seenAt(at, lens) ?? { x: size.width / 2, y: size.height / 2 };
    const [left, right] = [half.across + MARGIN, size.width - covered.right - half.across - MARGIN];
    const [top, bottom] = [half.up + covered.top, size.height - covered.bottom - half.up];
    const [x, y] = [clamp(spot.x, left, Math.max(left, right)), clamp(spot.y, Math.min(top, bottom), Math.max(top, bottom))];
    element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    return { left: x - half.across, right: x + half.across, top: y - half.up, bottom: y + half.up };
  };
  const way = Object.assign(add(document.createElement("button"), "t3-way"), { type: "button" });
  way.append(document.createElement("b"), document.createElement("span"), document.createElement("i"));
  const measure = () => {
    size = { width: layer.clientWidth, height: layer.clientHeight };
    waySize = { width: way.offsetWidth, height: way.offsetHeight };
    const { offsetLeft: left, offsetTop: top, offsetWidth: width, offsetHeight: height } = caption;
    captionBox = { left, top, right: left + width, bottom: top + height };
  };
  const changes = new ResizeObserver(measure);
  for (const element of [layer, way, caption]) changes.observe(element);
  let followWay = () => {};
  way.onclick = () => followWay();
  /** Never behind the lens, so that whatever is behind it ends up at the edge on its own side. */
  const BEFORE_LENS = -0.1;
  const showWay = ({ at, label, away, onPress }: Waypoint, lens: THREE.Camera, covered: Covered): Box => {
    followWay = onPress;
    way.style.display = "";
    const [name, note, arrow] = way.children as unknown as readonly [HTMLElement, HTMLElement, HTMLElement];
    if (name.textContent !== label) name.textContent = label;
    const far = away === undefined ? "" : `${Math.round(away)} m`;
    if (note.textContent !== far) note.textContent = far;
    way.classList.toggle("is-near", away === undefined);
    point.set(...at).applyMatrix4(lens.matrixWorldInverse);
    point.z = Math.min(point.z, BEFORE_LENS);
    point.applyMatrix4(lens.projectionMatrix);
    const [seenX, seenY] = [((point.x + 1) / 2) * size.width, ((1 - point.y) / 2) * size.height];
    const [half, height] = [waySize.width / 2, waySize.height];
    let x = clamp(seenX, half + WAY_MARGIN, Math.max(half + WAY_MARGIN, size.width - covered.right - half - WAY_MARGIN));
    const boxAtY = (y: number): Box => ({ left: x - half, right: x + half, top: y - height, bottom: y });
    let y = clamp(seenY, height + WAY_MARGIN, size.height - WAY_MARGIN);
    /** Making way for one card may bring it before the next. */
    const inTheWay = captionBox.right > captionBox.left ? [...cards, captionBox] : cards;
    for (let i = 0; i < inTheWay.length; i++) for (const card of inTheWay) if (overlap(boxAtY(y), card)) y = card.top + card.bottom < size.height ? card.bottom + height + WAY_MARGIN : card.top - WAY_MARGIN;
    /** With a card above and another below, there is only room beside them. */
    const between = inTheWay.filter((card) => overlap(boxAtY(y), card));
    if (between.length) x = x > size.width / 2 ? Math.min(...between.map(({ left }) => left)) - half - WAY_MARGIN : Math.max(...between.map(({ right }) => right)) + half + WAY_MARGIN;
    const [dx, dy] = [seenX - x, seenY - y];
    const isInside = Math.hypot(dx, dy) < WAY_MARGIN;
    way.classList.toggle("is-outside", !isInside);
    /** On the rim of the label, on the side of whatever it leads to. */
    const [across, down] = isInside ? [0, 1] : [dx, dy + height / 2];
    const reach = 1 / Math.max(Math.abs(across) / (half + ARROW_ROOM), Math.abs(down) / (height / 2 + ARROW_ROOM), 1e-6);
    arrow.style.transform = `translate(${across * reach}px, ${down * reach}px) rotate(${Math.atan2(down, across) - Math.PI / 2}rad)`;
    move(way, x, y);
    return boxAtY(y);
  };
  const risen = new Map<number, HTMLElement>();
  const letRise = (all: readonly Rising[], lens: THREE.Camera) => {
    const wanted = new Set(all.map(({ key }) => key));
    for (const [key, element] of risen) if (!wanted.has(key)) { element.remove(); risen.delete(key); }
    for (const { key, text, at, share } of all) {
      let element = risen.get(key);
      if (!element) { element = Object.assign(document.createElement("div"), { className: "t3-rising", textContent: text }); layer.append(element); risen.set(key, element); }
      const spot = seenAt(at, lens);
      element.style.display = spot ? "" : "none";
      element.style.opacity = String(Math.min(1, (1 - share) * 3));
      if (spot) move(element, spot.x, spot.y);
    }
  };
  const markerFor = ({ key, kind, leadsTo }: Marker) => {
    const known = markers.get(key);
    if (known) { known.leadsTo = leadsTo; return known; }
    const element = Object.assign(document.createElement("button"), { type: "button", className: `t3-mark is-${kind}` });
    element.append(document.createElement("b"), document.createElement("span"));
    layer.append(element);
    const made: { readonly element: HTMLButtonElement; had?: number; leadsTo: Destination } = { element, leadsTo };
    element.onclick = () => onMarker(made.leadsTo);
    markers.set(key, made);
    return made;
  };
  const mark = (all: readonly Marker[], lens: THREE.Camera, covered: Covered) => {
    const wanted = new Set(all.map(({ key }) => key));
    for (const [key, { element }] of markers) if (!wanted.has(key)) { element.remove(); markers.delete(key); }
    const area = { left: MARGIN, right: size.width - covered.right - MARGIN, top: covered.top, bottom: size.height - covered.bottom };
    const shown = all.map((one) => {
      const marker = markerFor(one);
      const [name, note] = marker.element.children as unknown as readonly [HTMLElement, HTMLElement];
      if (name.textContent !== one.name) name.textContent = one.name;
      if (note.textContent !== (one.note ?? "")) note.textContent = one.note ?? "";
      const { offsetWidth: width, offsetHeight: height } = marker.element;
      const beside = width + APART * 2;
      const places = one.spots.flatMap((spot) => {
        const seen = seenAt(spot, lens);
        const isInside = seen && seen.x > area.left && seen.x < area.right;
        /** A street's name lies on the road. What goes on stands over its place, and the rest there or right next to it. */
        const shifts = one.kind === "street" ? [[0, height / 2]] as const : one.kind === "happening" ? [[0, 0]] as const : [[0, 0], [beside, 0], [-beside, 0], [0, height + APART]] as const;
        return shifts.map(([x, y]) => (isInside ? { x: clamp(seen.x + x, area.left + width / 2, Math.max(area.left, area.right) - width / 2), y: seen.y + y } : NOWHERE));
      });
      return { marker, room: { width, height, places, had: marker.had } };
    });
    const found = placed(shown.map(({ room }) => room), area);
    shown.forEach(({ marker, room }, i) => {
      marker.had = found[i];
      const place = marker.had === undefined ? undefined : room.places[marker.had];
      marker.element.classList.toggle("is-hidden", !place);
      if (place) move(marker.element, place.x, place.y);
    });
  };
  return {
    show: (labels: Labels, lens: THREE.Camera, covered: Covered, seconds: number) => {
      layer.style.setProperty("--height", labels.height.toFixed(2));
      layer.classList.toggle("is-map", labels.height > 0.5);
      mark(labels.markers, lens, covered);
      const words = say([...labels.bubbles.map(({ who, name, text, at }) => ({ key: `say ${who}`, className: "t3-say", name, text, at })), ...labels.titles.map(({ who, name, note, at }) => ({ key: `title ${who}`, className: "t3-title", name, text: note, at }))], labels.faces, lens, covered, seconds);
      const taken = [...cards, ...words];
      if (labels.waypoint) taken.push(showWay(labels.waypoint, lens, covered)); else way.style.display = "none";
      letRise(labels.rising, lens);
      if (labels.pinned) taken.push(hold(labels.pinned, lens, covered));
      if (labels.tag) { fill(tag, labels.tag.name, labels.tag.note); taken.push(...putInside(tag, labels.tag.at, lens, covered)); } else tag.style.display = "none";
      pin(labels.pins, lens, nameAll(labels.names, lens, taken));
      caption.style.display = labels.caption ? "" : "none";
      if (labels.caption) { fill(caption, labels.caption.who, labels.caption.text); caption.classList.toggle("is-idea", labels.caption.isIdea); }
    },
    /** The caption moves with the cards, once they are in place. */
    keepClearOf: (boxes: readonly Box[]) => { cards = boxes; queueMicrotask(measure); },
    remove: () => { changes.disconnect(); layer.remove(); },
  };
};
