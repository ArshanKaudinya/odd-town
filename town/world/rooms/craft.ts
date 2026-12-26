/** What a piece of furniture is made of, how it moves, and what somebody does with it. */
import type { Object3D } from "three";
import { clamp, lerp, smooth } from "../../drawing/geometry.ts";
import type { Action, Mood } from "../../drawing/vocabulary.ts";
import type { Hex } from "../../src/paint.ts";
import { CELL, ROOM } from "../../src/room.ts";
import type { Carving, Pair, Triple } from "../carving.ts";
import { INK } from "../solids.ts";
import type { Layer } from "../layers.ts";
import { WHITE } from "../tints.ts";
import type { Piece as Part } from "../workshop.ts";

export const SIDES = [-1, 1] as const;
/** Metres from the middle of the room to its walls. */
export const [HALF_WIDE, HALF_DEEP] = [(ROOM.wide * CELL) / 2, (ROOM.deep * CELL) / 2];
/** Metres from the floor to where the ceiling would be. */
export const CEILING = 3;
/** Seconds since something that never happened. */
export const NEVER = 1e4;

export interface Moment {
  /** Seconds since somebody last used it, and seconds on the clock. */ readonly since: number; readonly time: number; readonly isOn: boolean; /** How often it was used. */ readonly times: number;
  /** From 0 to 1 while somebody gets onto it. */ readonly taken: number;
  /** Where whoever is in the room has their feet, as the piece sees it, and how high their hat or hair ends above the floor. */ readonly person: Triple; readonly top: number;
  /** By the clock of the town. */ readonly hour: number;
}
export interface Craft {
  /** Solids that move together. `at` is what they turn about, as `on` sees it, which is the piece itself unless it says otherwise. */
  readonly part: (lay: (to: Carving) => void, at?: Triple, on?: Object3D) => Part;
  /** The piece itself, and the room, for what leaves the piece. */ readonly home: Object3D; readonly room: Object3D;
  /** Tips the whole house for one picture, in radians. */ readonly tip: (by: number) => void;
}
/** With their hips, the back of their head or their feet at a point of the piece, turned away from its front by `faces`. */
export interface Stay { readonly how: "sits" | "lies" | "stands"; readonly at: Triple; readonly faces?: number; /** Laid over it. `tall` is how many metres they are with their hat. */ readonly moves?: (since: number, tall: number) => Layer }
export interface Use {
  /** Seconds until all is as before. A switch stays as it is until somebody presses it again. */ readonly lasts: number; readonly isSwitch?: boolean;
  /** The moment to show where nothing may move. */ readonly peak: number;
  /** Without it, they stand beside it. */ readonly stay?: Stay; readonly doing?: readonly [Action, Mood];
  /** Whoever uses it is gone, and comes in again by the front door. */ readonly leadsRound?: boolean;
}
/** It shines while it is on, or always. Whatever is switched on makes it evening, so that it can be seen. */
export interface Light { readonly at: Triple; readonly color: Hex; readonly strength: number; readonly isAlwaysOn?: boolean }
export interface Model { readonly use: Use; readonly light?: Light; readonly build: (craft: Craft) => ((now: Moment) => void) | void }

/** From 0 to 1 between two moments. */
export const share = (now: number, from: number, until: number) => clamp((now - from) / (until - from));
export const eased = (now: number, from: number, until: number) => smooth(share(now, from, until));
/** Up to 1, held there, and back to 0. */
export const held = (now: number, from: number, until: number, soft = 0.3) => eased(now, from, from + soft) * (1 - eased(now, until - soft, until));
/** Trembles and calms down. */
export const ringing = (since: number, often: number, fades: number) => (since < 0 ? 0 : Math.exp(-since * fades) * Math.sin(since * often));
/** Up and down again in an arc. */
export const arc = (k: number) => 4 * k * (1 - k);
export const between = (a: Triple, b: Triple, k: number, up = 0): Triple => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) + up * arc(k), lerp(a[2], b[2], k)];
/** So small that nobody sees it. A solid without any size at all has no sides. */
const NOTHING = 1e-3;
export const grown = (part: Object3D, by: number) => { part.visible = by > NOTHING; part.scale.setScalar(Math.max(NOTHING, by)); };

/** Whatever has them looks back. */
export const eyes = (to: Carving, [x, y, z]: Triple, { size = 0.09, apart = size * 1.15, gaze = [0, 0], iris = INK }: { readonly size?: number; readonly apart?: number; readonly gaze?: Pair; readonly iris?: string } = {}) => {
  for (const side of SIDES) to.ball(WHITE, [size, size * 1.15, size * 0.6], [x + (side * apart) / 2, y, z], { sides: 7, bare: true }).ball(iris, [size * 0.48, size * 0.58, size * 0.3], [x + (side * apart) / 2 + gaze[0] * size * 0.2, y + gaze[1] * size * 0.2, z + size * 0.24], { sides: 5, bare: true });
};
const NOTES = [0, 1, 2] as const;
/** Three notes that rise one after the other for as long as there is music. */
export const notes = ({ part }: Craft, color: string, [x, y, z]: Triple) => {
  const all = NOTES.map(() => part((to) => { to.ball(color, [0.13, 0.1, 0.06], [-0.05, 0, 0], { sides: 6 }).slab(color, [0.025, 0.24, 0.03], [0, 0.11, 0]).slab(color, [0.1, 0.05, 0.03], [0.04, 0.21, 0], { turn: [0, 0, -0.5] }); }, [x, y, z]));
  return (since: number, isPlaying: boolean) => all.forEach((note, i) => {
    const k = ((since / 1.5 + i / NOTES.length) % 1);
    grown(note, isPlaying && since > i * 0.5 ? Math.sin(Math.PI * k) : 0);
    note.position.set(x + (i - 1) * 0.28 + Math.sin(since * 4 + i * 2) * 0.08, y + k * 0.75, z);
    note.rotation.z = Math.sin(since * 5 + i) * 0.25;
  });
};
/** Puffs that rise, grow and are gone. They start `apart` seconds after each other. */
export const puffs = ({ part }: Craft, color: string, count: number, [x, y, z]: Triple, { size = 0.2, rises = 0.7, apart = 0.25, lasts = 1.1, spread = 0.12 } = {}) => {
  const all = Array.from({ length: count }, () => part((to) => { to.ball(color, [1, 0.9, 1], [0, 0, 0], { sides: 7 }); }, [x, y, z]));
  return (since: number) => all.forEach((puff, i) => {
    const k = (since - i * apart) / lasts;
    grown(puff, k > 0 && k < 1 ? size * Math.sin(Math.PI * Math.sqrt(k)) : 0);
    puff.position.set(x + Math.sin(i * 2.4) * spread * (1 + k), y + k * rises, z + Math.cos(i * 2.4) * spread * (1 + k));
  });
};

type Stroke = readonly Pair[];
/** Letters of straight strokes in a box that is 1 high and 0.62 wide, for the few words there are to read. */
const LETTERS: Readonly<Record<string, readonly Stroke[]>> = {
  A: [[[0, 0], [0, 1], [1, 1], [1, 0]], [[0, 0.5], [1, 0.5]]], C: [[[1, 1], [0, 1], [0, 0], [1, 0]]], E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.5], [0.8, 0.5]]], G: [[[1, 1], [0, 1], [0, 0], [1, 0], [1, 0.5], [0.55, 0.5]]],
  K: [[[0, 1], [0, 0]], [[0, 0.5], [0.4, 0.5], [1, 1]], [[0.4, 0.5], [1, 0]]], N: [[[0, 0], [0, 1], [1, 0], [1, 1]]], O: [[[0, 0], [0, 1], [1, 1], [1, 0], [0, 0]]], P: [[[0, 0], [0, 1], [1, 1], [1, 0.5], [0, 0.5]]],
  S: [[[1, 1], [0, 1], [0, 0.5], [1, 0.5], [1, 0], [0, 0]]], W: [[[0, 1], [0, 0], [1, 0], [1, 1]], [[0.5, 0], [0.5, 0.7]]], Y: [[[0, 1], [0, 0.55], [1, 0.55], [1, 1]], [[0.5, 0.55], [0.5, 0]]],
};
const [WIDE, APART] = [0.62, 0.92];
/** Flat in the plane z = 0, with its middle at `at`. */
export const letters = (to: Carving, text: string, color: string, height: number, [x, y, z]: Triple, { thick = 0.2, deep = 0.02, lit = false } = {}) => [...text].forEach((letter, i) => {
  const left = x + ((i - (text.length - 1) / 2) * APART - WIDE / 2) * height;
  for (const stroke of LETTERS[letter] ?? []) for (let j = 1; j < stroke.length; j++) {
    const [[ax, ay], [bx, by]] = [stroke[j - 1]!, stroke[j]!];
    const [dx, dy] = [(bx - ax) * WIDE, by - ay];
    to.slab(color, [(Math.hypot(dx, dy) + thick * 0.95) * height, thick * height, deep], [left + ((ax + bx) / 2) * WIDE * height, y + ((ay + by) / 2 - 0.5) * height, z], { turn: [0, 0, Math.atan2(dy, dx)], bare: true, lit });
  }
});
/** A flat shape with rounded corners, with its middle at zero. */
export const rounded = (w: number, h: number, by: number): readonly Pair[] => ([[1, -1, -Math.PI / 2], [1, 1, 0], [-1, 1, Math.PI / 2], [-1, -1, Math.PI]] as const).flatMap(([x, y, from]) => [0, 1, 2].map((i): Pair => { const angle = from + (i * Math.PI) / 4; return [x * (w / 2 - by) + Math.cos(angle) * by, y * (h / 2 - by) + Math.sin(angle) * by]; }));
export const oval = (w: number, h: number, sides: number): readonly Pair[] => Array.from({ length: sides }, (_, i): Pair => [Math.cos((i / sides) * Math.PI * 2) * (w / 2), Math.sin((i / sides) * Math.PI * 2) * (h / 2)]);
/** Lays what stands upright flat on the floor, with its top to the back. */
export const FLAT: Triple = [-Math.PI / 2, 0, 0];
