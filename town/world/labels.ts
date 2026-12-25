/** The words over the picture: what people say, who somebody is, what is going on, and the names of the streets. */
import * as THREE from "three";
import { clamp } from "../../render/src/geometry.ts";
import type { Covered } from "./camera.ts";

export type Spot3 = readonly [x: number, y: number, z: number];
export interface Bubble { readonly who: string; readonly name: string; readonly text: string; readonly at: Spot3 }
export interface Labels {
  readonly bubbles: readonly Bubble[]; readonly tag?: { readonly name: string; readonly note: string; readonly at: Spot3 };
  readonly caption?: { readonly text: string; readonly isIdea: boolean };
  readonly streets: readonly { readonly stretch: number; readonly name: string; readonly at: Spot3 }[]; readonly pin?: { readonly title: string; readonly at: Spot3 };
}
const MARGIN = 12;
const TAIL_ROOM = 40;

export const createLabels = (host: HTMLElement, { onStreet, onPin }: { readonly onStreet: (stretch: number) => void; readonly onPin: () => void }) => {
  const layer = Object.assign(document.createElement("div"), { className: "t3" });
  host.append(layer);
  const bubbles = new Map<string, HTMLElement>();
  const streets = new Map<number, HTMLElement>();
  const add = <T extends HTMLElement>(element: T, className: string) => { element.className = className; element.style.display = "none"; layer.append(element); return element; };
  const titled = (className: string) => { const element = add(document.createElement("div"), className); element.append(document.createElement("b"), document.createElement("span")); return element; };
  const pressable = (className: string, press: () => void) => { const button = add(document.createElement("button"), className); button.type = "button"; button.onclick = press; return button; };
  const [tag, caption, pin] = [titled("t3-tag"), add(document.createElement("div"), "t3-cap"), pressable("t3-pin", onPin)];
  const write = (element: HTMLElement, text: string) => {
    if (element.textContent === text) return;
    element.textContent = text;
    element.classList.remove("is-new"); void element.offsetWidth; element.classList.add("is-new");
  };
  const point = new THREE.Vector3();
  /** Keeps the box on the picture, and its tail on whoever it belongs to. */
  const put = (element: HTMLElement, at: Spot3, lens: THREE.Camera, covered: Covered, hasTail = false) => {
    point.set(...at).project(lens);
    const isSeen = point.z < 1 && Math.abs(point.x) < 1.06 && Math.abs(point.y) < 1.1;
    element.style.display = isSeen ? "" : "none";
    if (!isSeen) return;
    const [width, height] = [layer.clientWidth, layer.clientHeight];
    let [x, y] = [((point.x + 1) / 2) * width, ((1 - point.y) / 2) * height];
    if (hasTail) {
      const half = element.offsetWidth / 2 + MARGIN;
      const inside = clamp(x, half, Math.max(half, width - covered.right - half));
      element.style.setProperty("--tail", `${clamp(x - inside, TAIL_ROOM - half, half - TAIL_ROOM)}px`);
      [x, y] = [inside, Math.max(y, element.offsetHeight + 26 + covered.top)];
    }
    element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
  };
  return {
    show: (labels: Labels, lens: THREE.Camera, covered: Covered) => {
      const speaking = new Set(labels.bubbles.map(({ who }) => who));
      for (const [who, element] of bubbles) if (!speaking.has(who)) { element.remove(); bubbles.delete(who); }
      for (const { who, name, text, at } of labels.bubbles) {
        let element = bubbles.get(who);
        if (!element) bubbles.set(who, (element = titled("t3-say")));
        write(element.children[0] as HTMLElement, name); write(element.children[1] as HTMLElement, text);
        put(element, at, lens, covered, true);
      }
      if (labels.tag) { write(tag.children[0] as HTMLElement, labels.tag.name); write(tag.children[1] as HTMLElement, labels.tag.note); put(tag, labels.tag.at, lens, covered, true); } else tag.style.display = "none";
      caption.style.display = labels.caption ? "" : "none";
      if (labels.caption) { write(caption, labels.caption.text); caption.classList.toggle("is-idea", labels.caption.isIdea); }
      const named = new Set(labels.streets.map(({ stretch }) => stretch));
      for (const [stretch, element] of streets) if (!named.has(stretch)) { element.remove(); streets.delete(stretch); }
      for (const { stretch, name, at } of labels.streets) {
        let element = streets.get(stretch);
        if (!element) { streets.set(stretch, (element = pressable("t3-street", () => onStreet(stretch)))); element.textContent = name; }
        put(element, at, lens, covered);
      }
      if (labels.pin) { write(pin, labels.pin.title); put(pin, labels.pin.at, lens, covered); } else pin.style.display = "none";
    },
    remove: () => layer.remove(),
  };
};
