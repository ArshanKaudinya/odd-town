/** The words over the picture: what people say, who somebody is, what is going on, and the names of the streets. */
import * as THREE from "three";
import { clamp } from "../../render/src/geometry.ts";
import type { Covered } from "./camera.ts";

export type Spot3 = readonly [x: number, y: number, z: number];
export interface Bubble { readonly who: string; readonly name: string; readonly text: string; readonly at: Spot3 }
export interface Tag { readonly name: string; readonly note: string; readonly at: Spot3 }
/** The middle of somebody's face, and half its height. */
export interface Face { readonly at: Spot3; readonly half: number }
export interface Labels {
  /** Everybody's, so that no bubble hides one if it can be helped. */ readonly faces: readonly Face[];
  readonly bubbles: readonly Bubble[]; readonly tag?: Tag; /** Whoever has just got another name or job. */ readonly titles: readonly (Tag & { readonly who: string })[];
  /** Over the character of whoever watches. */ readonly own?: { readonly name: string; readonly at: Spot3 };
  readonly caption?: { readonly text: string; readonly isIdea: boolean };
  readonly streets: readonly { readonly stretch: number; readonly name: string; readonly at: Spot3 }[]; readonly pin?: { readonly title: string; readonly at: Spot3 };
}
const MARGIN = 12;
const TAIL_ROOM = 40;
/** Between a bubble and whatever is above or below it, with room for its name. */
const [GAP, NAME_ROOM] = [10, 16];
const TAIL = 14;
/** Seconds a bubble takes to make way for another one. */
const GIVES_WAY = 0.12;

export interface Box { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number }
export interface Wanted { /** Where its tail points to. */ readonly x: number; readonly y: number; readonly width: number; readonly height: number }
export interface Area { readonly left: number; readonly right: number; readonly top: number }
const boxAt = ({ width, height }: Wanted, x: number, y: number): Box => ({ left: x - width / 2 - GAP / 2, right: x + width / 2 + GAP / 2, top: y - height - NAME_ROOM, bottom: y + GAP });
const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
/** How many pixels further away a bubble goes rather than hide a whole face. */
const FACE_IS_WORTH = 260;
/** Finds a place for every bubble, so that none lies over another, and as few faces as possible are hidden. The first ones get the best places. Answers with the middle of the lower edge of each. */
export const laidOut = (wanted: readonly Wanted[], area: Area, faces: readonly Box[]): readonly { readonly x: number; readonly y: number }[] => {
  const taken: Box[] = [];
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

interface Said { readonly element: HTMLElement; readonly lead: HTMLElement; /** How far it stands from where it belongs. */ shifted?: { x: number; y: number } }

export const createLabels = (host: HTMLElement, { onStreet, onPin }: { readonly onStreet: (stretch: number) => void; readonly onPin: () => void }) => {
  const layer = Object.assign(document.createElement("div"), { className: "t3" });
  host.append(layer);
  const said = new Map<string, Said>();
  const streets = new Map<number, HTMLElement>();
  const add = <T extends HTMLElement>(element: T, className: string) => { element.className = className; element.style.display = "none"; layer.append(element); return element; };
  const titled = (className: string) => { const element = add(document.createElement("div"), className); element.append(document.createElement("b"), document.createElement("span")); return element; };
  const pressable = (className: string, press: () => void) => { const button = add(document.createElement("button"), className); button.type = "button"; button.onclick = press; return button; };
  const [tag, own, caption, pin] = [titled("t3-tag"), add(document.createElement("div"), "t3-own"), add(document.createElement("div"), "t3-cap"), pressable("t3-pin", onPin)];
  const write = (element: HTMLElement, text: string) => {
    if (element.textContent === text) return;
    element.textContent = text;
    element.classList.remove("is-new"); void element.offsetWidth; element.classList.add("is-new");
  };
  const fill = (element: HTMLElement, name: string, note: string) => { write(element.children[0] as HTMLElement, name); write(element.children[1] as HTMLElement, note); };
  const point = new THREE.Vector3();
  const seenAt = (at: Spot3, lens: THREE.Camera) => {
    point.set(...at).project(lens);
    return point.z < 1 && Math.abs(point.x) < 1.06 && Math.abs(point.y) < 1.1 ? { x: ((point.x + 1) / 2) * layer.clientWidth, y: ((1 - point.y) / 2) * layer.clientHeight } : undefined;
  };
  const faceAt = ({ at: [x, y, z], half }: Face, lens: THREE.Camera): readonly Box[] => {
    const [middle, crown] = [seenAt([x, y, z], lens), seenAt([x, y + half, z], lens)];
    if (!middle || !crown) return [];
    const reach = Math.max(1, middle.y - crown.y);
    return [{ left: middle.x - reach, right: middle.x + reach, top: middle.y - reach, bottom: middle.y + reach }];
  };
  const move = (element: HTMLElement, x: number, y: number) => { element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`; };
  const put = (element: HTMLElement, at: Spot3, lens: THREE.Camera) => { const spot = seenAt(at, lens); element.style.display = spot ? "" : "none"; if (spot) move(element, spot.x, spot.y); };
  /** Keeps the box on the picture, and its tail on whoever it belongs to. */
  const putInside = (element: HTMLElement, at: Spot3, lens: THREE.Camera, covered: Covered) => {
    const spot = seenAt(at, lens);
    element.style.display = spot ? "" : "none";
    if (!spot) return;
    const half = element.offsetWidth / 2 + MARGIN;
    const x = clamp(spot.x, half, Math.max(half, layer.clientWidth - covered.right - half));
    move(element, x, Math.max(spot.y, element.offsetHeight + NAME_ROOM + MARGIN + covered.top));
  };
  const makeSaid = (className: string): Said => {
    const [element, lead] = [titled(className), document.createElement("i")];
    lead.className = "t3-lead";
    element.append(lead);
    return { element, lead };
  };
  const say = (all: readonly { readonly key: string; readonly className: string; readonly name: string; readonly text: string; readonly at: Spot3 }[], faces: readonly Face[], lens: THREE.Camera, covered: Covered, seconds: number) => {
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
    const places = laidOut(shown.map(({ wanted }) => wanted), { left: MARGIN, right: layer.clientWidth - covered.right - MARGIN, top: covered.top + MARGIN }, faces.flatMap((face) => faceAt(face, lens)));
    shown.forEach(({ one, spot, wanted }, i) => {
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
    });
  };
  return {
    show: (labels: Labels, lens: THREE.Camera, covered: Covered, seconds: number) => {
      say([...labels.bubbles.map(({ who, name, text, at }) => ({ key: `say ${who}`, className: "t3-say", name, text, at })), ...labels.titles.map(({ who, name, note, at }) => ({ key: `title ${who}`, className: "t3-title", name, text: note, at }))], labels.faces, lens, covered, seconds);
      if (labels.tag) { fill(tag, labels.tag.name, labels.tag.note); putInside(tag, labels.tag.at, lens, covered); } else tag.style.display = "none";
      if (labels.own) { write(own, labels.own.name); put(own, labels.own.at, lens); } else own.style.display = "none";
      caption.style.display = labels.caption ? "" : "none";
      if (labels.caption) { write(caption, labels.caption.text); caption.classList.toggle("is-idea", labels.caption.isIdea); }
      const named = new Set(labels.streets.map(({ stretch }) => stretch));
      for (const [stretch, element] of streets) if (!named.has(stretch)) { element.remove(); streets.delete(stretch); }
      /** Seen from far away, only some streets have room for their name. */
      let taken = Infinity;
      for (const { stretch, name, at } of labels.streets) {
        let element = streets.get(stretch);
        if (!element) { streets.set(stretch, (element = pressable("t3-street", () => onStreet(stretch)))); element.textContent = name; }
        put(element, at, lens);
        const y = seenAt(at, lens)?.y;
        const isFree = y !== undefined && taken - y > element.offsetHeight + 4;
        element.style.visibility = isFree ? "" : "hidden";
        if (isFree) taken = y;
      }
      if (labels.pin) { write(pin, labels.pin.title); put(pin, labels.pin.at, lens); } else pin.style.display = "none";
    },
    remove: () => layer.remove(),
  };
};
