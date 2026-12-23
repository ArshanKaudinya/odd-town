/** Tall, long-limbed bodies and everything worn on them. Measured in metres, from the feet of a dressmaker's form up. */
import type { Path2D } from "@napi-rs/canvas";
import { COLORS as C } from "../../colors.ts";
import { clamp, type Vec2 } from "../../geometry.ts";
import type { Physique } from "../../pose.ts";
import type { Character, Outfit, Species } from "../../story-spec.ts";
import { band, cornered, curve, joined, open, oval, rounded, slab, type Brush, type Outline } from "./brush.ts";
import { crownOf } from "./head.ts";
import { brightness, mixed } from "./tones.ts";

const LEG_LENGTH = 0.75;
/** Clothes are cut for a dressmaker's form with short legs, then put on whoever wears them. */
export const FORM = { hip: 0.64, neck: 1.2 };
const { hip: HIP, neck: NECK } = FORM;
export const STORYBOOK_PHYSIQUE: Physique = {
  hip: LEG_LENGTH, neck: LEG_LENGTH + NECK - HIP, headWidth: 0.45, headHeight: 0.46, shoulder: 0.34,
  armJoint: [0.172, LEG_LENGTH + 0.45], armLength: 0.64, highestReach: 1.7, headGrowth: 0.55, crownOf,
};

const INK = "#2b1628";
const WHITE = "#fbeed8";
const GOLD = "#f4b93c";
const darker = (color: string, k = 0.25) => mixed(color, INK, k);
const paler = (color: string, k = 0.3) => mixed(color, "#fff4e0", k);
const SIDES = [-1, 1] as const;

export interface Torso {
  readonly brush: Brush; readonly top: string; readonly accent: string; readonly skin: string; readonly species: Species;
  /** How wide the body still looks when it is turned; how wide what is on its front looks, and where the middle of that has gone. */ readonly wide: number; readonly front: number; readonly middle: number;
  readonly facingUs: boolean;
  /** Which way loose cloth trails. */ readonly trailing: Vec2;
  /** 1 while the legs hang down, 0 once they are folded away underneath. */ readonly hang: number;
}
type Draw = (torso: Torso) => void;
/** Worn behind the body, on its front, and all the way round. */
interface Garment { readonly behind?: Draw; readonly front?: Draw; readonly around?: Draw }

const TORSO: Outline = [[0.062, NECK + 0.01], [0.14, NECK - 0.03], [0.203, NECK - 0.09], [0.2, 1.0], [0.158, 0.82], [0.165, HIP - 0.05]];
const outlineOf = (wide: number): Vec2[] => [...TORSO.map(([x, y]): Vec2 => [x * wide, y]), ...[...TORSO].reverse().map(([x, y]): Vec2 => [-x * wide, y])];
const on = ({ front, middle }: Torso, x: number, y: number): Vec2 => [middle + x * front, y];
const flat = (torso: Torso, points: Outline) => points.map(([x, y]) => on(torso, x, y));
const patch = (torso: Torso, points: Outline, color: string, weight = 0.7, shade = 0.025) => torso.brush.mass([{ path: cornered(flat(torso, points), 0.012), color, shade }], weight);

const collar = (torso: Torso, color: string) => { for (const side of SIDES) patch(torso, [[0, 1.115], [side * 0.03, 1.19], [side * 0.1, 1.185], [side * 0.085, 1.09]], color, 0.6, 0); };
const buttons = (torso: Torso, color: string, x = 0) => { for (const y of [1.03, 0.94, 0.85]) torso.brush.fill(oval(...on(torso, x, y), 0.013), color); };
const necktie = (torso: Torso, color: string) => { patch(torso, [[-0.024, 1.13], [0.024, 1.13], [0.045, 0.83], [0, 0.77], [-0.045, 0.83]], color); patch(torso, [[-0.034, 1.16], [0.034, 1.16], [0.022, 1.1], [-0.022, 1.1]], darker(color, 0.12), 0.6, 0); };
const round = (torso: Torso, y: number, height: number, color: string, weight = 0) => {
  const half = 0.24 * torso.wide;
  const belt = cornered([...curve([-half, y + height / 2], [torso.middle, y + height / 2 - 0.02], [half, y + height / 2], 6), ...curve([half, y - height / 2], [torso.middle, y - height / 2 - 0.02], [-half, y - height / 2], 6)]);
  torso.brush.inside(cornered(outlineOf(torso.wide), 0.05), () => { if (weight) torso.brush.line(belt, 0.022 * weight); torso.brush.fill(belt, color); });
};
/** Cloth that falls from the waist and swings behind the movement. */
const fallen = ({ wide, trailing: [dx, dy], hang }: Torso, top: number, hem: number, halfTop: number, halfHem: number): Vec2[] => {
  const y = HIP - 0.04 - (HIP - 0.04 - hem) * hang;
  const [a, b] = [halfTop * wide, halfHem * (0.4 + 0.6 * wide)];
  return [[-a, top], [a, top], ...curve([b + dx, y + 0.015], [dx, y - 0.045 + dy], [-b + dx, y + 0.015], 8)];
};

const GARMENTS: Record<Outfit, Garment> = {
  plain: { front: (torso) => {
    const { top, skin, brush } = torso;
    if (top === skin) return brush.fill(oval(...on(torso, 0, 0.86), 0.105 * torso.wide, 0.19), paler(top, 0.42));
    brush.fill(rounded(flat(torso, [[-0.085, 1.22], [0.085, 1.22], [0.07, 1.13], [0, 1.09], [-0.07, 1.13]])), skin);
    brush.line(open(curve(on(torso, -0.08, 1.2), on(torso, 0, 1.03), on(torso, 0.08, 1.2))), 0.02, darker(top, 0.3));
    brush.line(open(flat(torso, [[0.04, 1.0], [0.11, 1.0], [0.105, 0.93], [0.045, 0.93], [0.04, 1.0]])), 0.011, darker(top, 0.34));
  } },
  apron: {
    front: (torso) => { collar(torso, paler(torso.top, 0.4)); buttons(torso, darker(torso.top, 0.7), -0.03); for (const side of SIDES) torso.brush.line(open(flat(torso, [[side * 0.09, 1.0], [side * 0.1, 1.17]])), 0.024, darker(torso.accent, 0.15)); },
    around: (torso) => {
      if (!torso.facingUs) { for (const side of SIDES) torso.brush.mass([{ path: rounded([[0, 0.78], [side * 0.09, 0.83], [side * 0.1, 0.75]]), color: torso.accent }], 0.6); return; }
      const [dx] = torso.trailing;
      const hem = HIP - (HIP - 0.4) * torso.hang;
      patch(torso, [[-0.11, 1.0], [0.11, 1.0], [0.135, 0.8], [0.16 + dx, hem + 0.03], [0.1 + dx, hem], [-0.1 + dx, hem], [-0.16 + dx, hem + 0.03], [-0.135, 0.8]], torso.accent, 0.9, 0.045);
      torso.brush.fill(cornered(flat(torso, [[-0.137, 0.815], [0.137, 0.815], [0.139, 0.775], [-0.139, 0.775]])), darker(torso.accent, 0.24));
      patch(torso, [[-0.06, 0.72], [0.06, 0.72], [0.055, 0.61], [-0.055, 0.61]], paler(torso.accent, 0.25), 0.5, 0);
    },
  },
  tie: { front: (torso) => { collar(torso, paler(torso.top, 0.55)); necktie(torso, torso.accent); } },
  suit: { front: (torso) => {
    const { top, accent, brush } = torso;
    brush.fill(cornered(flat(torso, [[-0.085, 1.21], [0.085, 1.21], [0.012, 0.8], [-0.012, 0.8]])), WHITE);
    necktie(torso, accent);
    for (const side of SIDES) patch(torso, [[side * 0.07, 1.205], [side * 0.15, 1.09], [side * 0.11, 1.05], [side * 0.125, 1.01], [side * 0.008, 0.78]], darker(top, 0.2), 0.7, 0);
    brush.line(open(flat(torso, [[0, 0.78], [0.01, 0.58]])), 0.014);
    for (const y of [0.73, 0.65]) brush.fill(oval(...on(torso, 0.032, y), 0.012), GOLD);
    patch(torso, [[0.075, 0.98], [0.13, 0.985], [0.12, 1.02], [0.1, 0.995], [0.085, 1.025]], WHITE, 0.4, 0);
  } },
  coat: {
    behind: (torso) => { if (torso.facingUs) torso.brush.mass([{ path: cornered(fallen(torso, 0.9, 0.24, 0.17, 0.25), 0.02), color: darker(torso.accent, 0.34) }]); },
    around: (torso) => {
      const { accent, facingUs, wide, trailing: [dx], hang } = torso;
      if (!facingUs) return torso.brush.mass([{ path: cornered([[-0.07, 1.21], [0.07, 1.21], [0.21 * wide, 1.1], [0.17 * wide, 0.82], ...fallen(torso, 0.8, 0.24, 0.17, 0.26).slice(2), [-0.17 * wide, 0.82], [-0.21 * wide, 1.1]], 0.02), color: accent, shade: 0.06 }]);
      const hem = HIP - 0.04 - (HIP - 0.3) * hang;
      for (const side of SIDES) torso.brush.mass([{ path: cornered([on(torso, side * 0.04, 1.2), [side * 0.15 * wide, 1.18], [side * 0.212 * wide, 1.1], [side * 0.175 * wide, 0.82], [side * 0.26 * wide + dx, hem], on(torso, side * 0.075 + dx, hem - 0.025), on(torso, side * 0.055, 0.82)], 0.015), color: accent, shade: 0.03 }]);
      for (const side of SIDES) patch(torso, [[side * 0.035, 1.21], [side * 0.12, 1.17], [side * 0.115, 1.04], [side * 0.055, 0.96]], darker(accent, 0.24), 0.6, 0);
      for (const y of [0.9, 0.78]) torso.brush.fill(oval(...on(torso, 0.085, y), 0.014), GOLD);
    },
  },
  dress: { around: (torso) => {
    const { top, accent, brush, trailing: [dx] } = torso;
    const skirt = fallen(torso, 0.82, 0.26, 0.155, 0.31);
    brush.mass([{ path: cornered(skirt, 0.02), color: top, shade: 0.07 }]);
    brush.inside(cornered(skirt), () => { for (const x of [-0.17, 0, 0.15]) brush.line(open([[x * 0.4, 0.78], [x + dx, 0.2]]), 0.012, darker(top, 0.28)); });
    round(torso, 0.82, 0.055, accent, 1);
  } },
  stripes: { around: (torso) => { for (const y of [1.1, 0.98, 0.86, 0.74, 0.62]) round(torso, y, 0.058, torso.accent); } },
  overalls: {
    front: (torso) => { for (const side of SIDES) { torso.brush.line(open(flat(torso, [[side * 0.085, 0.99], [side * 0.105, 1.2]])), 0.058); torso.brush.line(open(flat(torso, [[side * 0.085, 0.99], [side * 0.105, 1.2]])), 0.038, torso.accent); } },
    around: (torso) => {
      round(torso, 0.68, 0.26, torso.accent, 1);
      if (!torso.facingUs) return;
      patch(torso, [[-0.115, 1.02], [0.115, 1.02], [0.14, 0.77], [-0.14, 0.77]], torso.accent, 0.8, 0.03);
      patch(torso, [[-0.055, 0.95], [0.055, 0.95], [0.05, 0.86], [-0.05, 0.86]], paler(torso.accent, 0.2), 0.5, 0);
      for (const side of SIDES) torso.brush.fill(oval(...on(torso, side * 0.088, 0.995), 0.017), GOLD);
    },
  },
  belt: { front: (torso) => { collar(torso, paler(torso.top, 0.4)); buttons(torso, paler(torso.top, 0.6)); }, around: (torso) => { round(torso, 0.74, 0.075, torso.accent, 1); if (torso.facingUs) { const buckle = cornered(flat(torso, [[-0.035, 0.765], [0.035, 0.765], [0.035, 0.695], [-0.035, 0.695]]), 0.01); torso.brush.line(buckle, 0.034); torso.brush.line(buckle, 0.018, GOLD); } } },
  sash: { front: (torso) => { const line = flat(torso, [[-0.22, 0.72], [0.17, 1.2]]); torso.brush.inside(cornered(outlineOf(torso.wide), 0.05), () => { torso.brush.line(open(line), 0.115); torso.brush.line(open(line), 0.088, torso.accent); }); torso.brush.mass([{ path: oval(...on(torso, -0.07, 0.9), 0.034), color: GOLD }], 0.6); } },
  cape: {
    behind: (torso) => { const { accent, trailing: [dx, dy], wide, hang } = torso; const hem = HIP - (HIP - 0.2) * hang; torso.brush.mass([{ path: rounded([[-0.1, 1.24], [0.1, 1.24], [0.24 * wide, 1.12], [0.3 * wide + dx * 0.7, 0.7], [0.36 * wide + dx * 1.6, hem + dy], [0.16 * wide + dx * 1.6, hem - 0.05 + dy], [dx * 1.6, hem + 0.03 + dy], [-0.18 * wide + dx * 1.6, hem - 0.05 + dy], [-0.36 * wide + dx * 1.6, hem + dy], [-0.3 * wide + dx * 0.7, 0.7], [-0.24 * wide, 1.12]]), color: accent, shade: 0.06 }]); },
    front: (torso) => { for (const side of SIDES) patch(torso, [[0, 1.12], [side * 0.08, 1.22], [side * 0.19, 1.15], [side * 0.15, 1.08]], torso.accent, 0.7, 0); torso.brush.mass([{ path: oval(...on(torso, 0, 1.12), 0.026), color: GOLD }], 0.6); },
  },
  backpack: {
    behind: ({ brush, accent, middle, wide, facingUs }) => { brush.mass([{ path: rounded([[-0.2, 1.14], [0.2, 1.14], [0.25, 0.94], [0.24, 0.68], [0, 0.64], [-0.24, 0.68], [-0.25, 0.94]].map(([x, y]): Vec2 => [x! * (0.7 + 0.3 * wide) - middle * 2, y!])), color: accent, shade: 0.05 }]); if (!facingUs) brush.mass([{ path: slab(-middle * 2, 0.78, 0.24, 0.15, 0.03), color: darker(accent, 0.2) }], 0.7); },
    front: (torso) => { collar(torso, paler(torso.top, 0.4)); for (const side of SIDES) { const strap = curve(on(torso, side * 0.12, 1.19), on(torso, side * 0.1, 1.0), on(torso, side * 0.16, 0.8)); torso.brush.line(open(strap), 0.06); torso.brush.line(open(strap), 0.04, torso.accent); } },
  },
  armour: { around: (torso) => {
    const { brush, accent, wide } = torso;
    const metal = mixed(accent, "#cfd6e2", 0.35);
    brush.mass([{ path: cornered([[-0.07, 1.215], [0.07, 1.215], [0.205 * wide, 1.12], [0.195 * wide, 0.95], [torso.middle, 0.8], [-0.195 * wide, 0.95], [-0.205 * wide, 1.12]], 0.03), color: metal, shade: 0.05 }], 0.9);
    if (torso.facingUs) brush.line(open(flat(torso, [[0, 1.17], [0, 0.83]])), 0.014, darker(metal, 0.4));
    for (const y of [0.76, 0.68]) round(torso, y, 0.062, darker(metal, 0.12), 0.7);
    for (const side of SIDES) brush.mass([{ path: oval(side * 0.19 * wide, 1.12, 0.085, 0.07), color: paler(metal, 0.2), shade: 0.025 }], 0.9);
  } },
};

const tube = (torso: Torso, line: Outline, half: (k: number) => number, color: string) => torso.brush.mass([{ path: band(line, half), color, shade: 0.02 }]);
const curling = (torso: Torso, color: string, width: number, tip?: string) => { const side = torso.middle > 0 ? -1 : 1; const [dx] = torso.trailing; const line = curve([side * 0.08, 0.66], [side * 0.46, 0.5], [side * 0.36 + dx, 0.95], 12); tube(torso, line, (k) => width * (1 - k * 0.35), color); if (tip) torso.brush.fill(band(line.slice(-4), () => width * 0.62), tip); };
const bushy = (torso: Torso, color: string, tip: string) => { const side = torso.middle > 0 ? -1 : 1; const [dx] = torso.trailing; const line = curve([side * 0.08, 0.66], [side * 0.5, 0.52], [side * 0.48 + dx, 0.98], 12); tube(torso, line, (k) => 0.035 + 0.09 * Math.sin(Math.PI * clamp(0.1 + k * 0.82)), color); torso.brush.fill(band(line.slice(-5), (k) => 0.075 * (1 - k * 0.55)), tip); };
const stub = (torso: Torso, color: string, radius: number) => { const side = torso.middle > 0 ? -1 : 1; torso.brush.mass([{ path: oval(side * 0.18, 0.68, radius), color, shade: 0.02 }]); };
const TAILS: Record<Species, Draw | undefined> = {
  person: undefined, thing: undefined, robot: undefined, alien: undefined, frog: undefined,
  cat: (torso) => curling(torso, torso.skin, 0.036, darker(torso.skin, 0.4)), dog: (torso) => curling(torso, torso.skin, 0.04), monkey: (torso) => curling(torso, torso.skin, 0.028),
  mouse: (torso) => curling(torso, "#ee9fae", 0.018), monster: (torso) => curling(torso, torso.skin, 0.045, darker(torso.skin, 0.45)), cow: (torso) => curling(torso, torso.skin, 0.02, darker(torso.skin, 0.6)),
  pig: (torso) => { const side = torso.middle > 0 ? -1 : 1; torso.brush.line(open(Array.from({ length: 15 }, (_, i): Vec2 => [side * (0.16 + i * 0.011) + Math.sin(i * 0.8) * 0.025, 0.7 + Math.cos(i * 0.8) * 0.035])), 0.05); torso.brush.line(open(Array.from({ length: 15 }, (_, i): Vec2 => [side * (0.16 + i * 0.011) + Math.sin(i * 0.8) * 0.025, 0.7 + Math.cos(i * 0.8) * 0.035])), 0.028, torso.skin); },
  fox: (torso) => bushy(torso, torso.skin, WHITE), rabbit: (torso) => stub(torso, WHITE, 0.08), bear: (torso) => stub(torso, torso.skin, 0.065),
  bird: (torso) => { const side = torso.middle > 0 ? -1 : 1; for (const lift of [0.1, 0, -0.1]) tube(torso, [[side * 0.06, 0.7], [side * 0.36, 0.56 + lift]], (k) => 0.03 + k * 0.025, darker(torso.skin, 0.18)); },
  shark: (torso) => { const side = torso.middle > 0 ? -1 : 1; tube(torso, curve([side * 0.06, 0.68], [side * 0.3, 0.6], [side * 0.36, 0.72]), (k) => 0.06 * (1 - k * 0.5), torso.skin); torso.brush.mass([{ path: cornered([[side * 0.33, 0.7], [side * 0.52, 0.92], [side * 0.44, 0.71], [side * 0.5, 0.52]], 0.02), color: torso.skin }]); },
  dinosaur: (torso) => { const side = torso.middle > 0 ? -1 : 1; tube(torso, curve([side * 0.04, 0.68], [side * 0.3, 0.42], [side * 0.62 + torso.trailing[0], 0.46], 12), (k) => 0.11 * (1 - k * 0.82), torso.skin); },
};

export const torsoColor = ({ top }: Character) => C[top];
/** A tail and whatever is carried on the back. */
export const hasBack = ({ species, outfit }: Character) => (TAILS[species] ?? GARMENTS[outfit].behind) !== undefined;
export const drawBack = (torso: Torso, { species, outfit }: Character) => { TAILS[species]?.(torso); GARMENTS[outfit].behind?.(torso); };
export const drawTorso = (torso: Torso, { outfit }: Character) => {
  const { brush, wide, skin, top, facingUs } = torso;
  brush.mass([{ path: slab(0, NECK, 0.105, 0.16, 0.03), color: darker(skin, 0.2) }]);
  brush.mass([{ path: cornered(outlineOf(wide), 0.05), color: top, shade: 0.055 }]);
  const { front, around } = GARMENTS[outfit];
  if (facingUs && front) brush.inside(joined([cornered(outlineOf(wide), 0.05), slab(0, NECK + 0.02, 0.24, 0.06)]), () => front(torso));
  around?.(torso);
};

/** Trousers and shoes. `points` run from the hip over the knee to the ankle. */
export const drawLeg = (brush: Brush, [hip, knee, ankle]: readonly [Vec2, Vec2, Vec2], leg: Path2D, toe: Vec2, colors: { readonly leg: string; readonly shoe: string }, slim: number) => {
  brush.mass([{ path: leg, color: colors.leg, shade: 0.03 * slim }]);
  const bent = Math.hypot((hip[0] + ankle[0]) / 2 - knee[0], (hip[1] + ankle[1]) / 2 - knee[1]);
  if (bent > 0.06) brush.inside(leg, () => brush.line(open([[knee[0] - 0.03, knee[1] + 0.012], [knee[0] + 0.022, knee[1] - 0.004]]), 0.012, darker(colors.leg, 0.4)));
  const [x, y] = ankle;
  const [tx, ty] = toe;
  const side = Math.sign(tx) || 1;
  brush.mass([{ path: rounded([[x - side * 0.055 * slim, y + 0.035], [x + side * 0.045 * slim, y + 0.045], [x + side * 0.075 * slim + tx * 0.6, y + 0.005 + ty * 0.4], [x + side * 0.07 * slim + tx, y - 0.03 + ty], [x + tx * 0.5, y - 0.055 + ty], [x - side * 0.075 * slim, y - 0.05]]), color: colors.shoe, shade: 0.018 }]);
};
export const shoeColor = (legs: string) => (brightness(legs) < 70 ? mixed(legs, "#8a5a44", 0.45) : darker(legs, 0.62));

export type Grip = "open" | "fist" | "relaxed" | "point";
/** A mitten of a hand with fingers that say what it is doing. `along` points away from the wrist, `inward` to the side of the thumb. */
export const drawHand = (brush: Brush, [x, y]: Vec2, [dx, dy]: Vec2, inward: 1 | -1, grip: Grip, skin: string, slim: number) => {
  const size = 0.052 * slim;
  const spot = (forward: number, across: number): Vec2 => [x + (dx * forward - dy * across * -inward) * size, y + (dy * forward + dx * across * -inward) * size];
  const finger = (fromAcross: number, toForward: number, toAcross: number, width = 0.3) => band([spot(0.2, fromAcross), spot(toForward, toAcross)], () => width * size);
  const palm = rounded([spot(-1, -0.7), spot(-0.2, -1.02), spot(0.8, -0.85), spot(1.08, 0), spot(0.8, 0.85), spot(-0.2, 1.02), spot(-1, 0.7)]);
  const thumb = finger(0.7, grip === "open" ? 0.9 : 0.75, grip === "open" ? 1.75 : 1.25, 0.31);
  const fingers = grip === "open" ? [finger(0.6, 1.95, 0.72), finger(0, 2.1, 0), finger(-0.6, 1.85, -0.78)] : grip === "point" ? [finger(0.45, 2.3, 0.4, 0.33)] : grip === "relaxed" ? [finger(0.25, 1.35, 0.3, 0.42), finger(-0.4, 1.25, -0.32, 0.42)] : [];
  brush.mass([...fingers, palm, thumb].map((path) => ({ path, color: skin, shade: 0.012 })), 0.9);
  if (grip === "fist") for (const across of [-0.35, 0.3]) brush.line(open([spot(0.95, across), spot(0.25, across)]), 0.011 * slim, darker(skin, 0.45));
};
