/** Everything on a neck: skulls, ears and snouts, hair that goes all the way round, and hats. Measured in head heights, from the chin up. */
import { COLORS as C } from "../../colors.ts";
import { clamp, lerp, noise, type Vec2 } from "../../geometry.ts";
import type { Expression } from "../../pose.ts";
import type { Character, FaceWear, Hair, Hat, Mood, Species } from "../../story-spec.ts";
import { band, cornered, curve, drawn, open, oval, rounded, slab, type Brush, type Outline, type Part } from "./brush.ts";
import { drawFace, FEATURES, type Features, type Seat } from "./face.ts";
import { mixed } from "./tones.ts";

const WHITE = "#fbeed8";
const GOLD = "#f4b93c";
const INK = "#2b1628";
const darker = (color: string, k = 0.25) => mixed(color, INK, k);
const paler = (color: string, k = 0.3) => mixed(color, "#fff4e0", k);
const SIDES = [-1, 1] as const;

/** Half a head is this wide, and this deep. */
const HALF = 0.45;
const DEPTH = 0.45;
export interface Turn { /** Radians between the way the head faces and the viewer; positive shows its left side. */ readonly around: number; /** How far we look down on it. */ readonly above: number }
interface Spot { readonly x: number; readonly y: number; /** Towards the viewer. */ readonly front: number }
interface Head {
  readonly brush: Brush; readonly character: Character; readonly skin: string; readonly hair: string; readonly accent: string;
  readonly turn: Turn; readonly at: (x: number, y: number, z: number) => Spot;
  /** Loose ends trail this way. */ readonly trailing: Vec2; readonly t: number; readonly covered: boolean;
}
type Draw = (head: Head) => void;

const mirrored = (right: Outline): Vec2[] => [...right, ...[...right].reverse().filter(([x]) => x !== 0).map(([x, y]): Vec2 => [-x, y])];
const EGG = mirrored([[0, -0.03], [0.21, -0.01], [0.4, 0.13], [0.475, 0.38], [0.48, 0.68], [0.42, 0.93], [0.22, 1.05], [0, 1.06]]);
const WIDE = mirrored([[0, -0.03], [0.26, -0.02], [0.47, 0.12], [0.53, 0.36], [0.5, 0.68], [0.4, 0.9], [0.2, 1.01], [0, 1.02]]);
const SKULLS: Record<Species, Outline> = {
  person: EGG, thing: EGG, monkey: EGG, dinosaur: EGG,
  cat: WIDE, dog: WIDE, bear: WIDE, pig: WIDE, cow: EGG, rabbit: WIDE,
  fox: mirrored([[0, -0.05], [0.14, 0], [0.42, 0.2], [0.56, 0.36], [0.49, 0.7], [0.38, 0.93], [0.2, 1.02], [0, 1.02]]),
  mouse: mirrored([[0, -0.05], [0.18, -0.02], [0.4, 0.14], [0.5, 0.42], [0.47, 0.7], [0.36, 0.92], [0.2, 1.01], [0, 1.02]]),
  bird: mirrored([[0, -0.03], [0.24, -0.01], [0.44, 0.16], [0.5, 0.45], [0.47, 0.76], [0.34, 0.98], [0.16, 1.05], [0, 1.06]]),
  frog: mirrored([[0, -0.03], [0.3, -0.02], [0.54, 0.12], [0.58, 0.34], [0.5, 0.62], [0.36, 0.8], [0.18, 0.86], [0, 0.86]]),
  shark: mirrored([[0, -0.03], [0.24, 0], [0.46, 0.14], [0.52, 0.4], [0.44, 0.72], [0.27, 0.99], [0.1, 1.14], [0, 1.15]]),
  robot: [], alien: mirrored([[0, -0.05], [0.12, -0.03], [0.3, 0.14], [0.52, 0.48], [0.57, 0.76], [0.44, 1.02], [0.2, 1.12], [0, 1.12]]),
  monster: mirrored([[0, -0.04], [0.28, -0.02], [0.5, 0.1], [0.55, 0.4], [0.53, 0.72], [0.42, 0.95], [0.2, 1.04], [0, 1.05]]),
};
const skullOf = (species: Species) => (species === "robot" ? slab(0, 0.5, 0.96, 1.02, 0.13) : rounded(SKULLS[species]));

/** Ears that stand on top slip out sideways from under a hat. */
const earSpot = ({ at, covered }: Head, side: number, x: number, y: number) => (covered ? { ...at(side * 0.5, 0.74, -0.02), lean: side * 0.7 } : { ...at(side * x, y, -0.02), lean: side * 0.12 });
const pointed = (head: Head, size: number, color: string, inner: string, x = 0.31, y = 0.86) => {
  for (const side of SIDES) {
    const ear = earSpot(head, side, x, y);
    const point = (across: number, up: number): Vec2 => { const [c, s] = [Math.cos(ear.lean), Math.sin(ear.lean)]; return [ear.x + across * c + up * s, ear.y - across * s + up * c]; };
    head.brush.mass([{ path: cornered([point(-size * 0.52, -0.1), point(size * 0.52, -0.1), point(side * size * 0.12, size * 1.06)], 0.05), color, shade: 0.05 }]);
    head.brush.fill(cornered([point(-size * 0.27, 0), point(size * 0.27, 0), point(side * size * 0.08, size * 0.7)], 0.03), inner);
  }
};
const roundEars = (head: Head, radius: number, color: string, inner: string, x = 0.42, y = 0.86) => {
  for (const side of SIDES) { const ear = head.covered ? head.at(side * (0.42 + radius * 0.6), 0.6, 0) : head.at(side * x, y, 0); head.brush.mass([{ path: oval(ear.x, ear.y, radius), color, shade: 0.05 }]); head.brush.fill(oval(ear.x + side * 0.01, ear.y - 0.01, radius * 0.58), inner); }
};
const people: Draw = ({ brush, at, skin }) => { for (const side of SIDES) { const ear = at(side * 0.46, 0.42, -0.02); brush.mass([{ path: oval(ear.x, ear.y, 0.075, 0.105), color: skin, shade: 0.03 }]); brush.fill(oval(ear.x + side * 0.008, ear.y, 0.034, 0.058), darker(skin, 0.2)); } };
/** A tail or a pair of horns has a line of its own. */
const horn = ({ brush, at }: Head, side: number, [x, y]: Vec2, [outward, up]: Vec2, color: string) => { const root = at(side * x, y, 0); brush.mass([{ path: band(curve([root.x, root.y], [root.x + side * outward, root.y + up * 0.35], [root.x + side * outward * 0.75, root.y + up]), (k) => 0.065 * (1 - k * 0.8)), color, shade: 0.02 }]); };

const snout = ({ brush, at }: Head, color: string, [rx, ry]: Vec2, y: number) => { const { x, y: up, front } = at(0, y, 0.52); if (front > -0.1) brush.fill(oval(x, up, rx * lerp(0.75, 1, clamp(front * 2)), ry), color); };
const nose = ({ brush, at }: Head, color: string, [rx, ry]: Vec2, y = 0.33) => {
  const { x, y: up, front } = at(0, y, 0.56);
  if (front < 0.02) return;
  brush.fill(cornered([[x - rx, up + ry], [x + rx, up + ry], [x + rx * 0.5, up - ry * 0.3], [x, up - ry], [x - rx * 0.5, up - ry * 0.3]], rx * 0.5), color);
  brush.fill(oval(x - rx * 0.3, up + ry * 0.45, rx * 0.26, ry * 0.2), paler(color, 0.6));
};
const nostrils = ({ brush, at }: Head, color: string, y: number, apart: number) => { for (const side of SIDES) { const { x, y: up, front } = at(side * apart, y, 0.57); if (front > 0.1) brush.fill(oval(x, up, 0.022, 0.032), color); } };
const cheeks = ({ brush, at }: Head, color: string, x: number, y: number, [rx, ry]: Vec2) => { for (const side of SIDES) { const spot = at(side * x, y, 0.38); if (spot.front > 0.02) brush.fill(oval(spot.x, spot.y, rx * clamp(spot.front * 2.6, 0.2), ry, side * 0.5), color); } };

/** What a species has behind its skull, and on it under the eyes. */
interface Anatomy { readonly behind?: Draw; readonly on?: Draw; /** What sticks out past the skull. */ readonly beyond?: Draw; readonly features?: Partial<Features>; /** Where it ends above the chin. */ readonly top: number; /** Hair parts around eyes that stand on top, and a hat sits behind them. */ readonly eyesOnTop?: boolean }
const ANATOMY: Record<Species, Anatomy> = {
  thing: { top: 1 },
  person: {
    top: 1.05, behind: people, beyond: ({ brush, at, skin }) => {
      const [bridge, tip, under] = [at(0, 0.49, 0.45), at(0, 0.33, 0.57), at(0, 0.28, 0.46)];
      if (tip.front < -0.05) return;
      const away = tip.x > 0.005 ? 1 : -1;
      const wedge = cornered([[bridge.x - away * 0.012, bridge.y], [tip.x + away * 0.036, tip.y], [under.x - away * 0.03, under.y]], 0.014);
      if (Math.abs(tip.x) > 0.4) brush.mass([{ path: wedge, color: skin }], 0.8);
      brush.fill(wedge, darker(skin, 0.24));
    },
  },
  cat: { top: 1.24, behind: (head) => pointed(head, 0.36, head.skin, C.pink), on: (head) => {
    const { brush, at, skin } = head;
    for (const [x, tall] of [[-0.13, 0.13], [0, 0.18], [0.13, 0.13]] as const) { const top = at(x, 0.98, 0.3); if (top.front > 0) brush.line(open([[top.x, top.y], [top.x * 0.86, top.y - tall]]), 0.042, darker(skin, 0.3)); }
    snout(head, paler(skin, 0.55), [0.18, 0.115], 0.2);
    nose(head, "#e8748a", [0.052, 0.036], 0.29);
    for (const side of SIDES) for (const y of [0.17, 0.25]) { const root = at(side * 0.2, y, 0.44); if (root.front > 0) brush.line(open([[root.x, root.y], [root.x + side * 0.3, root.y + (y - 0.2) * 1.1]]), 0.015); }
  } },
  dog: { top: 1.03, on: (head) => {
    const { brush, at, skin } = head;
    const patch = at(0.22, 0.5, 0.42);
    if (patch.front > 0) brush.fill(oval(patch.x, patch.y, 0.17 * clamp(patch.front * 2.4, 0.2), 0.2), darker(skin, 0.18));
    snout(head, paler(skin, 0.5), [0.21, 0.155], 0.2);
    nose(head, INK, [0.078, 0.052], 0.3);
  }, beyond: ({ brush, at, skin }) => {
    for (const side of SIDES) { const ear = at(side * 0.45, 0.84, 0); brush.mass([{ path: rounded([[ear.x - side * 0.06, ear.y + 0.12], [ear.x + side * 0.12, ear.y + 0.06], [ear.x + side * 0.2, ear.y - 0.3], [ear.x + side * 0.1, ear.y - 0.55], [ear.x - side * 0.05, ear.y - 0.42], [ear.x - side * 0.06, ear.y - 0.1]]), color: darker(skin, 0.34), shade: 0.04 }]); }
  } },
  fox: { top: 1.3, behind: (head) => pointed(head, 0.42, head.skin, INK), on: (head) => { cheeks(head, WHITE, 0.27, 0.16, [0.19, 0.15]); snout(head, WHITE, [0.13, 0.12], 0.13); nose(head, INK, [0.056, 0.04], 0.27); } },
  rabbit: { top: 1.72, behind: (head) => { for (const side of SIDES) {
    const root = head.covered ? head.at(side * 0.44, 0.72, 0) : head.at(side * 0.19, 0.9, -0.02);
    const tip: Vec2 = [root.x + side * (head.covered ? 0.42 : 0.1) + head.trailing[0], root.y + (head.covered ? 0.4 : 0.8)];
    const line = curve([root.x, root.y], [root.x + side * 0.12, root.y + (tip[1] - root.y) * 0.5], tip);
    head.brush.mass([{ path: band(line, (k) => 0.06 + 0.055 * Math.sin(Math.PI * (0.15 + k * 0.7))), color: head.skin, shade: 0.04 }]);
    head.brush.fill(band(line.slice(1, -1), (k) => 0.02 + 0.035 * Math.sin(Math.PI * k)), C.pink);
  } }, on: (head) => { snout(head, WHITE, [0.17, 0.11], 0.2); nose(head, "#e8748a", [0.05, 0.034], 0.29); const teeth = head.at(0, 0.09, 0.5); if (teeth.front > 0.1) head.brush.fill(slab(teeth.x, teeth.y - 0.015, 0.085, 0.08, 0.015), "#fffdf4"); } },
  bear: { top: 1.08, behind: (head) => roundEars(head, 0.165, head.skin, darker(head.skin, 0.3), 0.38, 0.92), on: (head) => { snout(head, paler(head.skin, 0.4), [0.2, 0.15], 0.2); nose(head, INK, [0.075, 0.048], 0.3); } },
  mouse: { top: 1.16, behind: (head) => roundEars(head, 0.27, head.skin, C.pink, 0.48, 0.88), on: (head) => { snout(head, paler(head.skin, 0.45), [0.14, 0.1], 0.17); nose(head, "#e8748a", [0.055, 0.042], 0.28); } },
  pig: { top: 1.12, behind: (head) => pointed(head, 0.27, head.skin, darker(head.skin, 0.2), 0.34, 0.86), on: (head) => { const { x, y, front } = head.at(0, 0.32, 0.56); if (front > 0) { head.brush.mass([{ path: oval(x, y, 0.145 * clamp(front * 2, 0.5), 0.1), color: mixed(head.skin, "#d8566a", 0.3), shade: 0.025 }], 0.55); nostrils(head, "#8a3346", 0.32, 0.052); } }, features: { mouth: 0.13 } },
  cow: { top: 1.22, behind: (head) => { for (const side of SIDES) { horn(head, side, [0.26, 0.93], [0.16, 0.26], WHITE); const ear = head.at(side * 0.56, 0.74, 0); head.brush.mass([{ path: oval(ear.x, ear.y, 0.17, 0.085, side * -0.3), color: head.skin, shade: 0.03 }]); head.brush.fill(oval(ear.x, ear.y, 0.1, 0.045, side * -0.3), C.pink); } }, on: (head) => {
    const patch = head.at(-0.25, 0.62, 0.4);
    if (patch.front > 0) head.brush.fill(oval(patch.x, patch.y, 0.17 * clamp(patch.front * 2.4, 0.2), 0.23, 0.3), darker(head.skin, 0.62));
    snout(head, "#f0b0b0", [0.27, 0.16], 0.17);
    nostrils(head, "#a65868", 0.27, 0.11);
  }, features: { mouth: 0.13 } },
  monkey: { top: 1.05, behind: (head) => roundEars(head, 0.16, head.skin, paler(head.skin, 0.5), 0.52, 0.46), on: (head) => { const pale = paler(head.skin, 0.52); cheeks(head, pale, 0.17, 0.5, [0.2, 0.22]); snout(head, pale, [0.27, 0.18], 0.2); nostrils(head, darker(head.skin, 0.5), 0.31, 0.035); } },
  bird: { top: 1.22, behind: ({ brush, at, skin, trailing }) => { for (const [x, tall] of [[-0.12, 0.2], [0.1, 0.17], [0, 0.26]] as const) { const root = at(x, 0.96, 0); brush.mass([{ path: band([[root.x, root.y], [root.x + x * 0.6 + trailing[0] * 0.5, root.y + tall]], (k) => 0.05 + 0.02 * Math.sin(Math.PI * k)), color: darker(skin, 0.16), shade: 0.02 }]); } }, on: ({ brush, at, skin }) => { const throat = at(0, 0.02, 0.4); if (throat.front > 0) brush.fill(oval(throat.x, throat.y + 0.02, 0.24, 0.1), paler(skin, 0.5)); }, beyond: ({ brush, at }) => {
    const [root, tip] = [at(0, 0.33, 0.42), at(0, 0.26, 0.78)];
    if (tip.front > 0) brush.mass([{ path: cornered([[Math.min(root.x - 0.1, tip.x), root.y + 0.02], [root.x, root.y + 0.1], [Math.max(root.x + 0.1, tip.x), root.y + 0.02], [tip.x, tip.y - 0.03]], 0.03), color: "#f0982e", shade: 0.03 }], 0.6);
  }, features: { mouth: 0.12 } },
  frog: { top: 1.18, eyesOnTop: true, behind: ({ brush, at, skin }) => brush.mass(SIDES.map((side): Part => { const { x, y } = at(side * 0.25, 0.86, 0.2); return { path: oval(x, y, 0.2, 0.22), color: skin, shade: 0.04 }; })), on: (head) => { cheeks(head, paler(head.skin, 0.35), 0.2, 0.05, [0.22, 0.1]); nostrils(head, darker(head.skin, 0.5), 0.52, 0.05); }, features: { eyes: [0.25, 0.86], brows: 1.12, mouth: 0.28 } },
  shark: { top: 1.42, behind: ({ brush, at, skin }) => { const { x } = at(0, 1, -0.2); brush.mass([{ path: rounded([[x - 0.13, 0.98], [x - 0.02, 1.3], [x + 0.16, 1.5], [x + 0.13, 1.2], [x + 0.2, 0.96]]), color: skin, shade: 0.05 }]); }, on: (head) => { snout(head, WHITE, [0.36, 0.2], 0.09); nostrils(head, darker(head.skin, 0.5), 0.35, 0.06); for (const side of SIDES) for (const step of [0, 1, 2]) { const gill = head.at(side * 0.42, 0.24 - step * 0.055, 0.12); if (gill.front > -0.15) head.brush.line(open([[gill.x, gill.y], [gill.x + side * 0.05, gill.y + 0.02]]), 0.016); } } },
  dinosaur: { top: 1.2, behind: ({ brush, at, skin }) => { for (const [y, z] of [[0.62, -0.5], [0.84, -0.36], [1, -0.12], [1.02, 0.14]] as const) { const root = at(0, y, z); const [ox, oy] = [root.x * 0.4, 0.17]; brush.mass([{ path: cornered([[root.x - 0.1, root.y - 0.06], [root.x + 0.1, root.y - 0.06], [root.x + ox, root.y + oy]], 0.03), color: mixed(skin, "#e4572e", 0.55), shade: 0.03 }]); } }, on: (head) => { snout(head, paler(head.skin, 0.3), [0.29, 0.17], 0.17); nostrils(head, darker(head.skin, 0.5), 0.31, 0.07); } },
  robot: { top: 1.36, behind: ({ brush, at, skin, trailing }) => { const root = at(0, 1, 0); const tip: Vec2 = [root.x + trailing[0] * 0.6, 1.26]; brush.line(open([[root.x, 0.98], tip]), 0.06); brush.line(open([[root.x, 0.98], tip]), 0.03, darker(skin, 0.3)); brush.mass([{ path: oval(tip[0], tip[1], 0.075), color: "#f0603c", shade: 0.03 }]); for (const side of SIDES) { const bolt = at(side * 0.52, 0.45, 0); brush.mass([{ path: slab(bolt.x, bolt.y, 0.16, 0.3, 0.05), color: darker(skin, 0.3), shade: 0.03 }]); } }, on: ({ brush, at, skin }) => { const screen = at(0, 0.45, 0.45); if (screen.front > 0.05) brush.fill(slab(screen.x, screen.y, 0.8 * clamp(screen.front * 2.2, 0.3), 0.72, 0.12), paler(skin, 0.28)); for (const side of SIDES) { const rivet = at(side * 0.36, 0.92, 0.42); if (rivet.front > 0) brush.fill(oval(rivet.x, rivet.y, 0.026), darker(skin, 0.35)); } } },
  alien: { top: 1.42, behind: ({ brush, at, trailing }) => { for (const side of SIDES) { const root = at(side * 0.2, 1, 0); const line = curve([root.x, root.y], [root.x + side * 0.03, 1.22], [root.x + side * 0.14 + trailing[0], 1.36], 6); brush.line(open(line), 0.05); brush.line(open(line), 0.022, C.lime); brush.mass([{ path: oval(line.at(-1)![0], line.at(-1)![1], 0.06), color: C.lime, shade: 0.02 }]); } }, on: (head) => cheeks(head, paler(head.skin, 0.25), 0.2, 0.9, [0.1, 0.05]) },
  monster: { top: 1.32, behind: (head) => { for (const side of SIDES) horn(head, side, [0.31, 0.9], [0.2, 0.36], WHITE); }, on: ({ brush, at, skin }) => { for (const [x, y] of [[-0.3, 0.86], [0.32, 0.8], [0.2, 0.95]] as const) { const spot = at(x, y, 0.3); if (spot.front > 0) brush.fill(oval(spot.x, spot.y, 0.055, 0.04), darker(skin, 0.24)); } for (const side of SIDES) { const fang = at(side * 0.1, 0.1, 0.5); if (fang.front > 0) brush.fill(cornered([[fang.x - 0.03, fang.y - 0.04], [fang.x + 0.03, fang.y - 0.04], [fang.x, fang.y + 0.05]], 0.008), WHITE); } } },
};

/** How low hair comes, by the way round the head: 0 is the forehead, half a turn is the nape. */
type Hairline = (around: number) => number;
const swept = (forehead: number, temple: number, nape: number): Hairline => (around) => { const a = Math.abs(around); return a < 1 ? lerp(forehead, temple, (a / 1) ** 3) : a < 1.75 ? temple : lerp(temple, nape, clamp((a - 1.75) / 0.35)); };
const halfTurn = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const REACH = 0.5;
/** Low down, hair follows the jaw. */
const widthAt = (y: number) => REACH * (y > 0.45 ? 1 : lerp(0.62, 1, clamp((y + 0.05) / 0.5) ** 0.6));
/** Hair over the skull, down to its hairline, whichever way the head is turned. */
const capOf = ({ turn: { around }, covered }: Head, line: Hairline, crown: Outline): Outline => {
  const long = line(Math.PI) < 0;
  const edge = Array.from({ length: 23 }, (_, i): Vec2 => { const across = Math.sin((1 - i / 11) * 1.5); const y = line(halfTurn(Math.asin(clamp(across, -1, 1)) + around)); return [across * (long ? REACH : widthAt(y)), y]; });
  return [...(covered ? [[-REACH, 0.84], [REACH, 0.84]] as const : crown), ...edge];
};
const domeTo = (top: number, wide = REACH, low = 0.62): Vec2[] => Array.from({ length: 15 }, (_, i) => { const a = Math.PI * (1 - i / 14); return [Math.cos(a) * wide, low + Math.sin(a) ** 0.75 * (top - low)]; });
const spiked = (top: number, count: number, sharp: number): Vec2[] => Array.from({ length: count * 2 + 1 }, (_, i) => { const a = Math.PI * (1 - i / (count * 2)); const out = i % 2 ? 1 + sharp * (0.7 + 0.6 * noise(i)) : 1; return [Math.cos(a) * 0.5 * out + (i % 2 ? 0.03 : 0), 0.64 + Math.sin(a) * (top - 0.64) * out]; });
const scalloped = (x: number, y: number, rx: number, ry: number, lobes: number): Outline => Array.from({ length: lobes * 6 }, (_, i) => { const a = (i / (lobes * 6)) * Math.PI * 2; const r = 1 + 0.12 * Math.abs(Math.sin((a * lobes) / 2)); return [x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]; });

interface Hairdo { readonly behind?: Draw; readonly over: Draw; readonly top: number }
const cap = (line: Hairline, crown: Outline, radius = 0.03): Draw => (head) => {
  const path = cornered(capOf(head, line, crown), radius);
  head.brush.mass([{ path, color: head.hair, shade: 0.07 }]);
  if (head.covered) return;
  head.brush.inside(path, () => head.brush.line(open(curve([-0.3, 0.83], [-0.16, 1.02], [0.06, 1.03])), 0.035, paler(head.hair, 0.22)));
};
/** Hair that hangs behind the shoulders, or in front of us when the head is turned away. */
const hanging = (bottom: number, wide: number): Draw => ({ brush, hair, trailing, turn: { around } }) => {
  const shift = Math.sin(around) * 0.12;
  const [dx, dy] = trailing;
  brush.mass([{ path: rounded([[-wide * 0.9 + shift, 0.9], [wide * 0.9 + shift, 0.9], [wide * 1.02 + shift, 0.4], [wide + shift + dx * 0.6, bottom + 0.18], [wide * 0.62 + shift + dx, bottom - 0.05 + dy], [shift + dx, bottom + 0.03 + dy], [-wide * 0.62 + shift + dx, bottom - 0.05 + dy], [-wide + shift + dx * 0.6, bottom + 0.18], [-wide * 1.02 + shift, 0.4]]), color: darker(hair, 0.12), shade: 0.09 }]);
};
const HAIRDOS: Record<Hair, Hairdo> = {
  none: { top: 1, over: () => {} },
  short: { top: 1.13, over: cap((a) => swept(0.79, 0.5, 0.12)(a) + 0.05 * Math.sin(a * 2.2 + 0.7), domeTo(1.13)) },
  messy: { top: 1.27, over: cap((a) => swept(0.8, 0.52, 0.12)(a) - 0.1 * Math.abs((((a * 2.1 + 0.3) % 1) + 1) % 1 - 0.5) * 2, spiked(1.13, 6, 0.17), 0.015) },
  ponytail: { top: 1.12, behind: ({ brush, at, hair, trailing }) => { const root = at(0, 0.86, -0.52); const away = Math.sign(root.x) || 1; brush.mass([{ path: band(curve([root.x, root.y], [root.x + away * 0.34 + trailing[0] * 0.4, root.y + 0.08], [root.x + away * 0.26 + trailing[0] * 1.4, root.y - 0.62 + trailing[1]]), (k) => 0.05 + 0.1 * Math.sin(Math.PI * clamp(0.1 + k * 0.85))), color: hair, shade: 0.05 }]); }, over: cap((a) => swept(0.83, 0.54, 0.2)(a) + 0.03 * Math.cos(a * 3), domeTo(1.12)) },
  long: { top: 1.12, behind: hanging(-0.52, 0.55), over: cap((a) => { const k = Math.abs(a); return k < 1.75 ? 0.92 - 0.46 * clamp(k / 1.2) ** 1.6 - 0.2 * clamp((k - 1.15) / 0.4) : -0.2; }, domeTo(1.12, 0.52)) },
  bob: { top: 1.14, behind: hanging(0.06, 0.58), over: cap((a) => (Math.abs(a) < 0.95 ? 0.74 : Math.abs(a) < 1.2 ? 0.3 : 0.06), domeTo(1.14, 0.54), 0.06) },
  bun: { top: 1.42, behind: ({ brush, at, hair, covered }) => { const { x, y } = covered ? at(0, 0.45, -0.52) : at(0, 1.2, -0.1); brush.mass([{ path: oval(x, y, 0.19, 0.18), color: hair, shade: 0.05 }]); brush.line(open(curve([x - 0.1, y - 0.02], [x, y + 0.12], [x + 0.11, y + 0.02])), 0.018, darker(hair, 0.35)); }, over: cap((a) => swept(0.84, 0.55, 0.22)(a), domeTo(1.11)) },
  curly: { top: 1.24, behind: ({ brush, hair }) => brush.mass([{ path: cornered(scalloped(0, 0.64, 0.6, 0.53, 11)), color: hair, shade: 0.1 }]), over: ({ brush, hair, covered, ...head }) => { if (!covered) brush.fill(cornered(capOf({ brush, hair, covered, ...head }, (a) => swept(0.8, 0.5, 0.05)(a) - 0.05 * Math.abs(Math.sin(a * 5)), domeTo(1.12, 0.47))), hair); else cap((a) => swept(0.74, 0.4, 0.05)(a) - 0.05 * Math.abs(Math.sin(a * 5)), domeTo(1))({ brush, hair, covered, ...head }); } },
  mohawk: { top: 1.42, over: ({ brush, at, hair, covered, trailing }) => { if (covered) return; const [front, back] = [at(0, 0.86, 0.42), at(0, 0.7, -0.46)]; const [left, right] = [Math.min(front.x, back.x) - 0.1, Math.max(front.x, back.x) + 0.1]; const spikes = Array.from({ length: 9 }, (_, i): Vec2 => { const x = lerp(left, right, i / 8); return [x + (i % 2 ? trailing[0] * 0.6 : 0), 0.98 - ((x / 0.55) ** 2) * 0.16 + (i % 2 ? 0.42 : 0.2)]; }); brush.mass([{ path: cornered([[left, 0.84], ...spikes, [right, 0.84]], 0.02), color: hair, shade: 0.04 }]); } },
};

/** Whether a hat sits over the hair, and where its top is. */
interface Hatting { readonly covers: boolean; readonly top: number; readonly behind?: Draw; readonly draw: Draw }
const RIM = 0.84;
const brim = ({ brush, turn: { above } }: Head, half: number, y: number, color: string, thick = 0.05) => brush.mass([{ path: oval(0, y, half, thick + Math.abs(above) * 0.12), color, shade: 0.09 }]);
const HATTINGS: Record<Hat, Hatting> = {
  none: { covers: false, top: 0, draw: () => {} },
  cap: { covers: true, top: 1.2, draw: (head) => { const { brush, at, accent } = head; brush.mass([{ path: cornered([[-0.51, RIM - 0.04], ...domeTo(1.2, 0.51, RIM - 0.02), [0.51, RIM - 0.04]]), color: accent, shade: 0.1 }]); brush.line(open(curve([at(0, 1.18, 0).x, 1.19], [at(0, 1, 0.3).x * 1.1, 1.06], [at(0, RIM, 0.5).x, RIM])), 0.014, darker(accent)); brush.mass([{ path: oval(at(0, 1.2, 0).x, 1.2, 0.05, 0.03), color: darker(accent) }], 0.6); const peak = at(0, RIM - 0.03, 0.62); if (peak.front > -0.2) brush.mass([{ path: rounded([[peak.x * 0.35 - 0.42, RIM + 0.02], [peak.x * 0.35 + 0.42, RIM + 0.02], [peak.x * 1.25 + 0.37, RIM - 0.08], [peak.x * 1.25, RIM - 0.14], [peak.x * 1.25 - 0.37, RIM - 0.08]]), color: darker(accent), shade: 0.06 }]); } },
  beanie: { covers: true, top: 1.42, draw: ({ brush, accent, trailing }) => { const top: Vec2 = [trailing[0] * 0.5, 1.32]; brush.mass([{ path: oval(...top, 0.115), color: WHITE, shade: 0.04 }]); brush.mass([{ path: cornered([[-0.5, RIM], ...domeTo(1.27, 0.5, RIM), [0.5, RIM]]), color: accent, shade: 0.1 }]); brush.mass([{ path: slab(0, RIM + 0.03, 1.08, 0.17, 0.07), color: darker(accent, 0.16), shade: 0.1 }]); for (const x of [-0.36, -0.18, 0, 0.18, 0.36]) brush.line(open([[x, RIM - 0.02], [x, RIM + 0.08]]), 0.014, darker(accent, 0.4)); } },
  chef: { covers: true, top: 1.78, draw: ({ brush, trailing: [sway] }) => { brush.mass([{ path: drawn((p) => { p.moveTo(-0.42, RIM); p.lineTo(-0.44, 1.26); p.bezierCurveTo(-0.84 + sway, 1.24, -0.78 + sway, 1.72, -0.39 + sway, 1.63); p.bezierCurveTo(-0.25 + sway, 1.88, 0.25 + sway, 1.88, 0.39 + sway, 1.63); p.bezierCurveTo(0.78 + sway, 1.72, 0.84 + sway, 1.24, 0.44, 1.26); p.lineTo(0.42, RIM); p.closePath(); }), color: "#fff4df", shade: 0.17 }]); for (const x of [-0.2, 0.06]) brush.line(open(curve([x, 1.1], [x * 1.1, 1.3], [x * 1.4 + sway, 1.45])), 0.016, "#d9b9a4"); brush.mass([{ path: slab(0, RIM + 0.03, 1, 0.2, 0.05), color: "#f3dfc2", shade: 0.15 }]); } },
  "top-hat": { covers: true, top: 1.62, draw: (head) => { const { brush, accent } = head; brush.mass([{ path: cornered([[-0.39, RIM], [0.39, RIM], [0.45, 1.6], [-0.45, 1.6]], 0.04), color: accent, shade: 0.16 }]); brush.fill(cornered([[-0.395, RIM + 0.04], [0.395, RIM + 0.04], [0.41, RIM + 0.2], [-0.41, RIM + 0.2]]), GOLD); brim(head, 0.7, RIM, accent, 0.06); } },
  crown: { covers: true, top: 1.26, draw: ({ brush, at }) => { brush.mass([{ path: cornered([[-0.47, RIM - 0.02], [0.47, RIM - 0.02], [0.52, 1.18], [0.31, 1.02], [0.17, 1.24], [0, 1.03], [-0.17, 1.24], [-0.31, 1.02], [-0.52, 1.18]], 0.02), color: GOLD, shade: 0.12 }]); for (const [x, color] of [[-0.25, "#3aa39a"], [0, "#e4472e"], [0.25, "#3aa39a"]] as const) { const gem = at(x, 0.92, 0.42); if (gem.front > 0.05) brush.mass([{ path: oval(gem.x, 0.92, 0.045), color }], 0.5); } } },
  pirate: { covers: true, top: 1.36, draw: ({ brush, at, accent }) => { const shape: Outline = [[-0.74, 0.86], [-0.8, 1.0], [-0.5, 1.1], [-0.3, 1.34], [0, 1.4], [0.3, 1.34], [0.5, 1.1], [0.8, 1.0], [0.74, 0.86], [0.3, 0.8], [-0.3, 0.8]]; brush.mass([{ path: rounded(shape), color: accent, shade: 0.12 }]); brush.inside(rounded(shape), () => brush.line(open([[-0.74, 1.03], [-0.48, 1.11], [-0.28, 1.31], [0, 1.36], [0.28, 1.31], [0.48, 1.11], [0.74, 1.03]]), 0.04, GOLD)); const skull = at(0, 1.08, 0.4); if (skull.front > 0.1) { brush.fill(oval(skull.x, 1.1, 0.09, 0.08), WHITE); brush.fill(slab(skull.x, 1.02, 0.09, 0.06, 0.02), WHITE); for (const side of SIDES) brush.fill(oval(skull.x + side * 0.034, 1.09, 0.022), INK); } } },
  wizard: { covers: true, top: 1.98, draw: (head) => { const { brush, accent, trailing } = head; const tip: Vec2 = [0.2 + trailing[0] * 1.5, 1.94]; brush.mass([{ path: cornered([[-0.44, RIM], [0.44, RIM], [0.24, 1.42], [0.21, 1.62], tip, [-0.06, 1.72], [-0.2, 1.42]], 0.07), color: accent, shade: 0.12 }]); for (const [x, y, r] of [[-0.1, 1.16, 0.06], [0.16, 1.3, 0.042], [0.03, 1.5, 0.045]] as const) brush.fill(cornered(Array.from({ length: 10 }, (_, i): Vec2 => { const a = (i / 10) * Math.PI * 2 + 0.3; const q = i % 2 ? r * 0.45 : r; return [x + Math.sin(a) * q, y + Math.cos(a) * q]; })), GOLD); brush.fill(slab(0, RIM + 0.07, 0.84, 0.1), GOLD); brim(head, 0.72, RIM, accent, 0.07); } },
  cowboy: { covers: true, top: 1.38, draw: ({ brush, accent }) => { brush.mass([{ path: rounded([[-0.42, 0.84], [-0.44, 1.12], [-0.3, 1.4], [-0.06, 1.28], [0.06, 1.28], [0.3, 1.4], [0.44, 1.12], [0.42, 0.84]]), color: accent, shade: 0.12 }]); brush.fill(slab(0, RIM + 0.09, 0.84, 0.09), darker(accent, 0.5)); brush.mass([{ path: rounded([[-0.96, 1.02], [-0.7, 0.98], [-0.4, 0.9], [0.4, 0.9], [0.7, 0.98], [0.96, 1.02], [0.8, 0.84], [0.4, 0.76], [-0.4, 0.76], [-0.8, 0.84]]), color: accent, shade: 0.08 }]); } },
  "hard-hat": { covers: true, top: 1.27, draw: (head) => { const { brush, accent } = head; const x = head.at(0, 1.1, 0.2).x; brush.mass([{ path: cornered([[-0.52, RIM], ...domeTo(1.25, 0.52, RIM), [0.52, RIM]]), color: accent, shade: 0.12 }]); brush.mass([{ path: cornered([[x - 0.09, RIM], [x * 0.6 - 0.07, 1.27], [x * 0.6 + 0.07, 1.27], [x + 0.09, RIM]], 0.04), color: paler(accent, 0.2) }], 0.6); brim(head, 0.62, RIM, accent, 0.05); } },
  party: { covers: false, top: 1.76, draw: ({ brush, accent, trailing }) => { const tip: Vec2 = [0.06 + trailing[0] * 0.5, 1.64]; const cone: Outline = [[-0.27, 0.98], [0.27, 0.98], tip]; brush.mass([{ path: cornered(cone, 0.02), color: accent, shade: 0.08 }]); brush.inside(cornered(cone), () => { for (const y of [1.06, 1.24, 1.42]) brush.line(open([[-0.4, y - 0.05], [0.4, y + 0.09]]), 0.055, GOLD); }); brush.mass([{ path: cornered(scalloped(...tip, 0.09, 0.09, 6)), color: "#ffe08a" }], 0.7); } },
  halo: { covers: false, top: 1.42, draw: ({ brush, t }) => { const y = 1.32 + Math.sin(t * 2) * 0.015; const ring = oval(0, y, 0.34, 0.085); brush.line(ring, 0.125); brush.line(ring, 0.075, "#ffe48a"); } },
  headphones: { covers: false, top: 1.2, behind: ({ brush, accent }) => { const arc = open(domeTo(1.17, 0.53, 0.55)); brush.line(arc, 0.12); brush.line(arc, 0.075, accent); }, draw: ({ brush, at, accent }) => { for (const side of SIDES) { const cup = at(side * 0.52, 0.45, 0); if (cup.front > -0.42) brush.mass([{ path: slab(cup.x, cup.y, 0.17 + Math.max(0, cup.front) * 0.3, 0.32, 0.08), color: darker(accent, 0.2), shade: 0.04 }]); } } },
  nightcap: { covers: true, top: 1.4, draw: ({ brush, accent, trailing: [sway, lift] }) => { const tip: Vec2 = [0.68 + sway * 1.5, 0.84 + lift]; brush.mass([{ path: rounded([[-0.5, RIM], [-0.44, 1.18], [-0.12, 1.42], [0.28, 1.4], [0.62 + sway, 1.16], [tip[0] + 0.04, tip[1] + 0.06], [tip[0] - 0.1, tip[1] + 0.05], [0.44, 1.06], [0.52, RIM], [0, RIM - 0.04]]), color: accent, shade: 0.09 }]); brush.mass([{ path: oval(...tip, 0.1), color: WHITE, shade: 0.03 }]); brush.mass([{ path: slab(0, RIM + 0.02, 1.1, 0.17, 0.08), color: WHITE, shade: 0.1 }]); } },
  "space-helmet": { covers: false, top: 1.28, behind: ({ brush }) => brush.mass([{ path: oval(0, 0.52, 0.76, 0.75), color: "#d9dfe8", shade: 0.06 }]), draw: ({ brush, at, accent }) => {
    const { pen } = brush;
    const glass = oval(0, 0.52, 0.7, 0.69);
    pen.save(); pen.globalAlpha = 0.16; brush.fill(glass, "#bfeaf5"); pen.restore();
    pen.save(); pen.globalAlpha = 0.6; brush.line(open(curve([-0.56, 0.66], [-0.5, 1.02], [-0.18, 1.12])), 0.055, "#ffffff"); brush.line(open([[-0.6, 0.46], [-0.6, 0.52]]), 0.05, "#ffffff"); pen.restore();
    brush.mass([{ path: slab(0, -0.12, 0.98, 0.15, 0.06), color: "#eef0f2", shade: 0.12 }]);
    for (const side of SIDES) { const port = at(side * 0.74, 0.42, 0); if (port.front > -0.6) brush.mass([{ path: slab(port.x, port.y, 0.12, 0.3, 0.05), color: accent, shade: 0.03 }]); }
  } },
};

interface Wear { readonly hidesMouth?: boolean; /** Under the eyes and the mouth, or over them. */ readonly under?: Draw; readonly over?: Draw }
const lens = ({ at }: Head, side: number, features: Features) => { const spot = at(side * features.eyes[0] * 1.08, features.eyes[1] - 0.005, 0.44); return { ...spot, k: clamp(spot.front * 2.4) }; };
const wearsOf = (features: Features): Record<FaceWear, Wear> => ({
  none: {},
  glasses: { over: (head) => { const [left, right] = [lens(head, -1, features), lens(head, 1, features)]; for (const { x, y, k } of [left, right]) if (k > 0.1) { const { pen } = head.brush; pen.save(); pen.globalAlpha = 0.16; head.brush.fill(oval(x, y, 0.185 * k, 0.18), "#ffffff"); pen.restore(); head.brush.line(oval(x, y, 0.185 * k, 0.18), 0.036); } if (left.k > 0.1 && right.k > 0.1) head.brush.line(open(curve([left.x + 0.18 * left.k, left.y + 0.02], [(left.x + right.x) / 2, left.y + 0.07], [right.x - 0.18 * right.k, right.y + 0.02], 5)), 0.032); for (const side of SIDES) { const [rim, ear] = [side < 0 ? left : right, head.at(side * 0.46, features.eyes[1] + 0.02, 0)]; if (rim.k > 0.1 && ear.front > -0.3) head.brush.line(open([[rim.x + side * 0.18 * rim.k, rim.y + 0.02], [ear.x, ear.y]]), 0.03); } } },
  sunglasses: { over: (head) => { const [left, right] = [lens(head, -1, features), lens(head, 1, features)]; for (const [side, { x, y, k }] of [[-1, left], [1, right]] as const) if (k > 0.1) { head.brush.mass([{ path: cornered([[x - 0.2 * k, y + 0.12], [x + 0.2 * k, y + 0.12], [x + (side > 0 ? 0.16 : 0.12) * k, y - 0.13], [x - (side > 0 ? 0.12 : 0.16) * k, y - 0.13]], 0.05), color: "#241a30" }], 0.7); head.brush.line(open([[x - 0.1 * k, y + 0.06], [x - 0.02 * k, y - 0.05]]), 0.026, "#7f7aa8"); } if (left.k > 0.1 && right.k > 0.1) head.brush.line(open([[left.x + 0.18 * left.k, left.y + 0.09], [right.x - 0.18 * right.k, right.y + 0.09]]), 0.045); } },
  eyepatch: { over: (head) => { const { brush, at } = head; const { x, y, k } = lens(head, 1, features); const [low, high] = [at(-0.4, 0.62, 0.2), at(0.42, 0.68, 0.16)]; if (low.front > -0.1 || high.front > -0.1) brush.line(open(curve([low.x, low.y + 0.14], [x, y + 0.24], [high.x, high.y])), 0.036, "#241a30"); if (k > 0.1) brush.mass([{ path: rounded([[x - 0.17 * k, y + 0.13], [x + 0.17 * k, y + 0.13], [x + 0.15 * k, y - 0.08], [x, y - 0.18], [x - 0.15 * k, y - 0.08]]), color: "#241a30" }], 0.5); } },
  beard: { under: (head) => { const { brush, at, hair, turn: { around } } = head; const x = at(0, 0, 0.3).x; if (Math.abs(around) > 1.9) return; brush.mass([{ path: rounded([[-0.47, 0.46], [-0.4, 0.33], [x - 0.2, 0.31], [x, 0.345], [x + 0.2, 0.31], [0.4, 0.33], [0.47, 0.46], [0.5, 0.1], [0.32 + x * 0.4, -0.2], [x * 1.3, -0.3], [-0.32 + x * 0.4, -0.2], [-0.5, 0.1]]), color: hair, shade: 0.08 }]); } },
  moustache: { over: ({ brush, at, hair }) => { const { x, y, front } = at(0, 0.265, 0.52); if (front < 0.03) return; const k = clamp(front * 2.4, 0.35); brush.mass([{ path: drawn((p) => { p.moveTo(x, y + 0.045); p.bezierCurveTo(x + 0.1 * k, y + 0.075, x + 0.2 * k, y + 0.03, x + 0.29 * k, y - 0.075); p.bezierCurveTo(x + 0.2 * k, y - 0.03, x + 0.1 * k, y - 0.045, x, y - 0.012); p.bezierCurveTo(x - 0.1 * k, y - 0.045, x - 0.2 * k, y - 0.03, x - 0.29 * k, y - 0.075); p.bezierCurveTo(x - 0.2 * k, y + 0.03, x - 0.1 * k, y + 0.075, x, y + 0.045); p.closePath(); }), color: hair, shade: 0.014 }], 0.7); } },
  mask: { hidesMouth: true, over: ({ brush, at, accent }) => { const { x, front } = at(0, 0.18, 0.48); if (front < 0) return; const k = clamp(front * 2.3, 0.35); for (const side of SIDES) { const ear = at(side * 0.45, 0.4, 0); if (ear.front > -0.3) brush.line(open([[x + side * 0.26 * k, 0.28], [ear.x, ear.y]]), 0.02, WHITE); } brush.mass([{ path: rounded([[x - 0.31 * k, 0.33], [x, 0.39], [x + 0.31 * k, 0.33], [x + 0.29 * k, 0.1], [x + 0.1, 0], [x - 0.1, 0], [x - 0.29 * k, 0.1]]), color: accent, shade: 0.05 }]); for (const y of [0.14, 0.23]) brush.line(open([[x - 0.18 * k, y], [x + 0.18 * k, y]]), 0.014, darker(accent)); } },
});

/** How much higher a hat goes when it sits behind eyes that stand on top, for those that would cover them. */
const raisedBehindEyes = ({ species, hat }: Character) => (!ANATOMY[species].eyesOnTop ? undefined : HATTINGS[hat].covers ? 0.16 : hat === "party" ? -0.08 : undefined);
export const crownOf = (character: Character): number => {
  const { species, hair, hat } = character;
  const { covers, top } = HATTINGS[hat];
  return Math.max(1, top + (raisedBehindEyes(character) ?? 0), covers ? 0 : HAIRDOS[hair].top, covers ? 0 : ANATOMY[species].top);
};

export interface Portrait { readonly character: Character; readonly expression: Expression; readonly mood: Mood; readonly turn: Turn; readonly trailing: Vec2; readonly t: number }
const FLATTEST = 0.55;
const headFor = (brush: Brush, { character, turn, trailing, t }: Portrait): Head => {
  const [c, s, tip] = [Math.cos(turn.around), Math.sin(turn.around), Math.sin(clamp(turn.above, -FLATTEST, FLATTEST))];
  return {
    brush, character, turn, trailing, t, skin: C[character.skin], hair: C[character.hairColor], accent: C[character.accent], covered: HATTINGS[character.hat].covers,
    at: (x, y, z) => { const front = x * s + z * c; return { x: x * c - z * s, y: y - front * tip * 0.55, front }; },
  };
};
/** Features sit on a cylinder, so that they slide round the head as it turns and thin out near its edge. */
export const seatOn = ({ around, above }: Turn) => (x: number, y: number): Seat => {
  const rest = Math.asin(clamp(x / HALF, -0.95, 0.95));
  const now = rest - around;
  return { x: Math.sin(now) * HALF, y: y - Math.cos(now) * DEPTH * Math.sin(clamp(above, -FLATTEST, FLATTEST)) * 0.55, k: Math.min(1, Math.cos(now) / Math.cos(rest)) };
};
/** Whatever hangs down behind the neck. */
export const hairFallsBehind = ({ hair }: Character) => HAIRDOS[hair].behind !== undefined;
export const drawBehindHead = (brush: Brush, portrait: Portrait) => HAIRDOS[portrait.character.hair].behind?.(headFor(brush, portrait));
export const drawHead = (brush: Brush, portrait: Portrait) => {
  const head = headFor(brush, portrait);
  const { character, expression, mood, turn } = portrait;
  const { species, hair, hat, face, hairColor } = character;
  const { behind, on, beyond, eyesOnTop, features: own } = ANATOMY[species];
  const features: Features = { ...FEATURES, ...own };
  const wear = wearsOf(features)[face];
  const skull = skullOf(species);
  const { pen } = brush;
  const raised = raisedBehindEyes(character);
  HATTINGS[hat].behind?.(head);
  if (raised !== undefined) { pen.save(); pen.translate(0, raised); HATTINGS[hat].draw(head); pen.restore(); }
  behind?.(head);
  brush.mass([{ path: skull, color: head.skin, shade: 0.11 }]);
  brush.inside(skull, () => on?.(head));
  beyond?.(head);
  wear.under?.(head);
  if (eyesOnTop) HAIRDOS[hair].over(head);
  if (eyesOnTop && hair !== "none") behind?.(head);
  drawFace(brush, { expression, mood, skin: head.skin, features, seat: seatOn(turn), brows: hair === "none" ? darker(head.skin, 0.72) : darker(C[hairColor], 0.35), hidesMouth: wear.hidesMouth ?? false });
  if (!eyesOnTop) HAIRDOS[hair].over(head);
  wear.over?.(head);
  if (raised === undefined) HATTINGS[hat].draw(head);
};
