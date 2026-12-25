/** Every hat there is. Each is cut to the head it sits on, whatever shape that has. */
import type { Vec3 } from "../../render/src/geometry.ts";
import type { Hat, Look } from "../src/look.ts";
import { HEAD, onSkull, seatOf, skullcap, type Anatomy, type Skull } from "./anatomy.ts";
import { SIDES, type Wearer } from "./body.ts";
import type { Covering } from "./heads.ts";
import type { Joint } from "./puppet.ts";
import { bowLoop, cord, sheet } from "./sheets.ts";
import { INK, type Solids } from "./solids.ts";
import { against, darker, GOLD, IRON, LEAF, lighter, partner, PINK, RED, SNOW, STEEL, YELLOW } from "./tints.ts";

const BARE = { bare: true } as const;
const [ACROSS, WHOLE] = [Math.PI / 2, Math.PI * 2];

interface Fitting {
  readonly wearer: Wearer; readonly color: string; readonly skull: Skull;
  /** Solids as the neck sees them. */ readonly s: Solids;
  /** How much wider this head is than an ordinary one. */ readonly k: number;
  /** A joint where a hat that stands comes to rest, and how wide it is there. It wobbles a little. */ readonly stand: (tilt: number) => { readonly s: Solids; readonly joint: Joint; readonly r: number };
}
interface HatDesign {
  readonly covering: Covering; /** For hats that stand: how wide they are where they rest, as a share of the head. */ readonly seat?: number;
  /** How high its top is above where it rests, or above the top of the bare head. */ readonly rises: number;
  readonly draw: (fitting: Fitting) => void;
}

/** How low a close hat comes: above the brows in front and down to the neck behind. */
const brimAt = (front: number, back: number) => (around: number) => (front + back) / 2 + ((front - back) / 2) * Math.cos(around);
const LOW = brimAt(0.64, 0.06);
const dome = ({ s, skull }: Fitting, color: string, { edge = LOW, out = 0.05, ribs = 0, puff = 0 } = {}) =>
  s.add(skullcap(skull, edge, { out: (around, rise) => out + (ribs ? Math.abs(Math.cos(around * ribs)) * 0.011 : 0) + puff * Math.max(0, Math.sin(rise)) ** 2, thick: 0.035, across: ribs ? ribs * 4 : 18 }), color, [0, 0, 0]);
/** A strip around the head along the edge of a close hat. */
const band = ({ s, skull }: Fitting, color: string, { edge = LOW, high = 0.2, out = 0.075, thick = 0.05, ribs = 0 } = {}) =>
  s.add(sheet((u, v) => { const around = u * WHOLE; const round = Math.sin(v * Math.PI) * 0.014; return onSkull(skull, around, edge(around) - 0.05 + high * (1 - v), out + round + (ribs ? Math.abs(Math.cos(around * ribs)) * 0.012 : 0)); }, { across: ribs ? ribs * 4 : 18, down: 2, thick, round: true }), color, [0, 0, 0]);
/** What sticks out over the eyes: `long` forward of a close hat, between two sides. */
const peak = ({ s, skull }: Fitting, color: string, { edge = LOW, out = 0.04, long = 0.23, half = 1, drop = 0.055, round = false } = {}) =>
  s.add(sheet((u, v) => {
    const around = round ? u * WHOLE : (u - 0.5) * 2 * half;
    const [x, y, z] = onSkull(skull, around, edge(around), out);
    const far = v * long * (round ? 1 : Math.cos((u - 0.5) * Math.PI) ** 0.5);
    return [x + Math.sin(around) * far * (round ? 1 : 0.35), y - drop * v * v + 0.012, z + Math.cos(around) * far * (round ? 1 : 1.1)];
  }, { across: round ? 18 : 10, down: 2, thick: 0.028, round, isLined: true }), color, [0, 0, 0]);
/** A brim around a standing hat, curled up by `curl` at the sides and by `front` in front. */
const brim = (s: Solids, color: string, r: number, wide: number, { curl = 0, front = 0, thick = 0.03, squeeze = 1 } = {}) =>
  s.add(sheet((u, v) => { const around = u * WHOLE; const [x, z] = [Math.sin(around), Math.cos(around)]; const far = r * 0.7 + (wide - r * 0.7) * v; return [x * far, 0.015 + (curl * x * x + front * z * z) * v * v, z * far * squeeze]; }, { across: 18, down: 2, thick, round: true, isLined: true }), color, [0, 0, 0]);
/** Something round that rises from a ring: a radius for each height. */
const turned = (s: Solids, color: string, outline: readonly (readonly [radius: number, y: number])[], { thick = 0.02 } = {}) =>
  s.add(sheet((u, v) => {
    const at = v * (outline.length - 1);
    const i = Math.min(outline.length - 2, Math.floor(at));
    const k = at - i;
    const [[r0, y0], [r1, y1]] = [outline[i]!, outline[i + 1]!];
    const around = u * WHOLE;
    const r = (r0 + (r1 - r0) * k);
    return [Math.sin(around) * r, y0 + (y1 - y0) * k, Math.cos(around) * r];
  }, { across: 18, down: outline.length - 1, thick, round: true }), color, [0, 0, 0]);
/** Five petals around a dot, seen from `around` its wearer. */
const flower = (s: Solids, color: string, at: Vec3, around: number, size: number) => {
  s.add(sheet((u, v) => { const angle = u * WHOLE; const far = v * size * (0.42 + 0.34 * Math.abs(Math.sin(angle * 2.5)) ** 0.7); return [Math.cos(angle) * far, Math.sin(angle) * far, size * (0.16 - 0.2 * v * v)]; }, { across: 15, down: 1, thick: 0.02, round: true, isLined: true, isJagged: true }), color, at, { turn: [0, around, 0] });
  s.lens(color === YELLOW ? SNOW : YELLOW, [size * 0.42, size * 0.42, size * 0.3], [at[0] + Math.sin(around) * size * 0.12, at[1], at[2] + Math.cos(around) * size * 0.12], { turn: [0, around, 0] });
};
/** The tip of a soft hat, flopping over to one side. */
const flop = ({ wearer: { puppet, head, seed }, skull, k }: Fitting, color: string, path: readonly Vec3[], radius: number, end: (s: Solids, at: Vec3) => void) => {
  const root = puppet.joint(head, [skull.centre[0], skull.centre[1] + skull.half[1] - 0.02, skull.centre[2] - 0.02]);
  const { joints, tie } = puppet.chain(root, path);
  const s = puppet.on(root, tie);
  const at = (v: number): Vec3 => { const far = v * (path.length - 1); const i = Math.min(path.length - 2, Math.floor(far)); return [0, 1, 2].map((axis) => path[i]![axis]! + (path[i + 1]![axis]! - path[i]![axis]!) * (far - i)) as unknown as Vec3; };
  const soft = (v: number): Vec3 => { const [a, b, c] = [at(Math.max(0, v - 0.12)), at(v), at(Math.min(1, v + 0.12))]; return [0, 1, 2].map((axis) => (a[axis]! + b[axis]! * 2 + c[axis]!) / 4) as unknown as Vec3; };
  s.add(cord(soft, (v) => (radius * (1 - v) ** 0.8 + 0.03) * k, { along: 7 }), color, [0, 0, 0]);
  end(s, path.at(-1)!);
  puppet.moves(({ drag: [left, up, ahead], twist: [nod, turn, roll], time }) => joints.forEach((joint, i) => { if (i) joint.rotation.set(ahead * 0.7 + nod * 0.4, turn * 0.3, -left * 1.1 + up * 1 + roll * 0.4 + Math.sin(time * 1.6 + seed - i * 0.8) * 0.045); }));
};
const pompom = (s: Solids, color: string, [x, y, z]: Vec3, size = 0.17) => { s.ball(color, [size, size, size], [x, y, z]); [[0.3, 0.3, 0.3], [-0.35, 0.1, 0.3], [0.1, -0.3, 0.38], [-0.1, 0.38, 0.1]].forEach(([a, b, c]) => s.ball(color, [size * 0.5, size * 0.5, size * 0.5], [x + a! * size, y + b! * size, z + c! * size], BARE)); };
const tassel = ({ puppet, seed }: Wearer, joint: Joint, at: Vec3, color: string, long: number) => {
  const root = puppet.joint(joint, at);
  puppet.on(root).add(cord((v) => [0, -long * 0.6 * v, 0], 0.011, { along: 2 }), color, [0, 0, 0]).ball(color, [0.05, 0.05, 0.05], [0, -long * 0.6, 0]).cone(color, [0.036, long * 0.45], [0, -long * 0.8, 0]);
  puppet.moves(({ drag, twist, time }) => root.rotation.set(drag[2] * 2.2 + twist[0], 0, -drag[0] * 2.2 + twist[2] + Math.sin(time * 1.9 + seed) * 0.08));
};
const headband = ({ s, skull }: Fitting, color: string, out = 0.03) => s.add(cord((v) => { const angle = (v - 0.5) * 3; const [x, y, z] = onSkull(skull, Math.sign(angle || 1) * ACROSS, ACROSS - Math.abs(angle), out); return [x, y, z]; }, 0.02, { along: 10 }), color, [0, 0, 0]);

export const HATS: Record<Exclude<Hat, "none">, HatDesign> = {
  cap: { covering: "cover", rises: 0.08, draw: (fitting) => {
    const { s, skull, color } = fitting;
    dome(fitting, color); peak(fitting, darker(color, 0.14));
    [0, 1, 2].forEach((i) => { const around = (i / 3) * Math.PI + Math.PI / 6; s.add(cord((v) => { const angle = v * Math.PI; return angle < ACROSS ? onSkull(skull, around, Math.max(LOW(around), angle), 0.052) : onSkull(skull, around + Math.PI, Math.max(LOW(around + Math.PI), Math.PI - angle), 0.052); }, 0.006, { along: 11 }), darker(color, 0.3), [0, 0, 0], BARE); });
    const [x, y, z] = onSkull(skull, 0, 1.02, 0.045);
    s.ball(lighter(color, 0.8), [0.15, 0.13, 0.05], [x, y, z], { turn: [-0.95, 0, 0], ...BARE }).ball(darker(color, 0.14), [0.07, 0.04, 0.07], [0, skull.centre[1] + skull.half[1] + 0.055, skull.centre[2]]);
  } },
  beanie: { covering: "cover", rises: 0.27, draw: (fitting) => {
    const { wearer: { puppet, head }, skull, color } = fitting;
    dome(fitting, color, { ribs: 7, puff: 0.05 }); band(fitting, darker(color, 0.16), { ribs: 9, high: 0.26 });
    const top = puppet.joint(head, [0, skull.centre[1] + skull.half[1] + 0.09, skull.centre[2]]);
    pompom(puppet.on(top), lighter(color, 0.75), [0, 0.065, 0], 0.18);
    puppet.moves(({ drag, twist }) => top.rotation.set(drag[2] * 1.8 + twist[0], 0, -drag[0] * 1.8 + twist[2]));
  } },
  chef: { covering: "stand", seat: 0.74, rises: 0.6, draw: ({ color, stand }) => {
    const { s, r } = stand(-0.06);
    turned(s, color, [[r * 0.98, 0.24], [r, 0.12], [r * 1.02, -0.02]], { thick: 0.04 });
    for (let i = 0; i < 6; i++) s.ball(color, [r * 1.18, r * 1.05, r * 1.18], [Math.sin(i * 1.047) * r * 0.56, 0.36, Math.cos(i * 1.047) * r * 0.56], { sides: 9 });
    s.ball(color, [r * 1.6, r * 1.2, r * 1.6], [0, 0.42, 0]);
    for (let i = 0; i < 10; i++) s.pill(darker(color, 0.16), [0.006, 0.13], [Math.sin(i * 0.628) * r * 1.01, 0.1, Math.cos(i * 0.628) * r * 1.01], BARE);
  } },
  "top-hat": { covering: "stand", seat: 0.72, rises: 0.48, draw: ({ color, stand }) => {
    const { s, r } = stand(-0.05);
    brim(s, color, r, r * 1.62, { curl: 0.07 });
    turned(s, color, [[0, 0.47], [r * 1.02, 0.47], [r * 1.05, 0.44], [r * 0.93, 0.18], [r, 0.01]], { thick: 0.015 });
    turned(s, against(color, 0.55), [[r * 0.975, 0.13], [r * 1.035, 0.03]], { thick: 0.02 });
  } },
  crown: { covering: "stand", seat: 0.76, rises: 0.37, draw: ({ color, stand }) => {
    const { s, r } = stand(-0.05);
    s.add(sheet((u, v) => { const point = Math.abs(((u * 6) % 1) * 2 - 1); const y = 0.31 - 0.15 * (1 - point) - (0.31 - 0.15 * (1 - point)) * v; return [Math.sin(u * WHOLE) * r * (1 + 0.42 * y), y, Math.cos(u * WHOLE) * r * (1 + 0.42 * y)]; }, { across: 24, down: 1, thick: 0.03, round: true, isLined: true, isJagged: true }), color, [0, 0, 0]);
    turned(s, darker(color, 0.12), [[r * 1.06, 0.065], [r * 1.05, 0]], { thick: 0.04 });
    for (let i = 0; i < 6; i++) {
      const [x, z] = [Math.sin(i * 1.047), Math.cos(i * 1.047)];
      s.ball(lighter(color, 0.4), [0.055, 0.055, 0.055], [x * r * 1.13, 0.325, z * r * 1.13]).ball([RED, "#3f77b5", LEAF][i % 3]!, [0.055, 0.065, 0.04], [Math.sin(i * 1.047) * r * 1.07, 0.1, Math.cos(i * 1.047) * r * 1.07], { turn: [0, i * 1.047, 0], ...BARE });
    }
  } },
  pirate: { covering: "cover", rises: 0.29, draw: (fitting) => {
    const { s, skull, color, k } = fitting;
    dome(fitting, color);
    const flap = (u: number, v: number, isBack: boolean): Vec3 => { const side = (u - 0.5) * 2; const around = side * 1.62 + (isBack ? Math.PI : 0); const [x, y, z] = onSkull(skull, around, LOW(isBack ? ACROSS : around * 0.6), 0.07); const high = (isBack ? 0.22 : 0.33) * Math.cos(side * 1.25) ** 0.8 + 0.05; return [x * (1 + 0.16 * Math.abs(side) ** 3), y + high * (1 - v), z + (isBack ? -1 : 1) * 0.045 * (1 - v)]; };
    for (const isBack of [false, true]) {
      s.add(sheet((u, v) => flap(u, v, isBack), { across: 12, down: 2, thick: 0.035, isLined: true }), color, [0, 0, 0]);
      s.add(cord((v) => flap(v, 0, isBack), 0.016, { along: 11 }), against(color, 0.75), [0, 0, 0], BARE);
    }
    const [x, y, z] = flap(0.5, 0.5, false);
    s.ball(SNOW, [0.15 * k, 0.14 * k, 0.06], [x, y + 0.025, z + 0.01], BARE).box(SNOW, [0.075, 0.05, 0.05], [x, y - 0.04, z + 0.012], { radius: 0.015, ...BARE });
    SIDES.forEach((side) => s.ball(INK, [0.036, 0.042, 0.03], [x + side * 0.032, y + 0.02, z + 0.036], BARE).pill(SNOW, [0.012, 0.19], [x, y - 0.045, z + 0.004], { turn: [0, 0, ACROSS + side * 0.42], ...BARE }));
  } },
  wizard: { covering: "stand", seat: 0.76, rises: 0.71, draw: ({ wearer: { puppet, seed }, color, stand }) => {
    const { s, joint, r } = stand(-0.05);
    brim(s, color, r, r * 1.75, { curl: -0.03, front: -0.02 });
    const path: Vec3[] = [[0, 0, 0], [0, 0.26, -0.02], [0.03, 0.52, -0.06], [0.14, 0.72, -0.12], [0.27, 0.76, -0.15]];
    const { joints, tie } = puppet.chain(joint, path);
    const cone = puppet.on(joint, tie);
    const at = (v: number): Vec3 => [0.27 * v ** 3.2, 0.8 * v - 0.1 * v ** 5, -0.15 * v ** 1.8];
    cone.add(cord(at, (v) => r * 1.0 * (1 - v) ** 0.9 + 0.012, { along: 8, around: 12, closed: "start" }), color, [0, 0, 0]);
    turned(s, against(color, 0.5), [[r * 0.93, 0.11], [r * 1.03, 0.03]], { thick: 0.02 });
    s.box(GOLD, [0.12, 0.1, 0.04], [0, 0.07, r * 1.0], { radius: 0.02 });
    [[0.35, 0.26, 0.075], [-0.7, 0.36, 0.06], [2.6, 0.28, 0.075], [-2.2, 0.2, 0.07], [0.1, 0.47, 0.05]].forEach(([around, v, size]) => { const [x, y, z] = at(v!); const wide = r * (1 - v!) ** 0.9 + 0.01; cone.add(sheet((u, w) => { const angle = u * WHOLE + ACROSS; const far = size! * w * (0.32 + 0.4 * Math.abs(Math.cos(u * WHOLE * 2.5))); return [Math.cos(angle) * far, Math.sin(angle) * far, 0.014]; }, { across: 10, down: 1, round: true, isJagged: true }), GOLD, [x + Math.sin(around!) * wide, y, z + Math.cos(around!) * wide], { turn: [-0.35 * Math.cos(around!), around!, 0], ...BARE }); });
    puppet.moves(({ drag, twist, time }) => joints.forEach((one, i) => { if (i > 1) one.rotation.set(drag[2] * 0.7 + twist[0] * 0.4, 0, -drag[0] * 0.8 + drag[1] * 0.7 + twist[2] * 0.4 + Math.sin(time * 1.5 + seed - i) * 0.04); }));
  } },
  cowboy: { covering: "stand", seat: 0.78, rises: 0.33, draw: ({ color, stand }) => {
    const { s, r } = stand(-0.04);
    brim(s, color, r, r * 1.95, { curl: 0.2, front: -0.05, squeeze: 0.88 });
    s.add(sheet((u, v) => { const around = u * WHOLE; const [x, z] = [Math.sin(around), Math.cos(around)]; const rise = 1 - v; const wide = r * (1 - 0.2 * rise) * (rise > 0.8 ? Math.sqrt(Math.max(0, 1 - ((rise - 0.8) / 0.2) ** 2)) : 1); const pinch = 1 - 0.24 * rise * Math.max(0, z); return [x * wide * pinch, 0.33 * rise - (rise > 0.75 ? 0.07 * (1 - Math.abs(x)) * ((rise - 0.75) / 0.25) : 0), z * wide]; }, { across: 18, down: 6, thick: 0.015, round: true }), color, [0, 0, 0]);
    turned(s, against(color, 0.42), [[r * 1.0, 0.085], [r * 1.03, 0.025]], { thick: 0.02 });
    s.box(STEEL, [0.075, 0.06, 0.03], [0, 0.055, r * 1.0], { radius: 0.015 });
  } },
  "hard-hat": { covering: "cover", rises: 0.1, draw: (fitting) => {
    const { s, skull, color } = fitting;
    dome(fitting, color, { out: 0.065 }); peak(fitting, color, { round: true, long: 0.075, drop: 0.01, out: 0.05 }); peak(fitting, color, { long: 0.14, half: 0.9, drop: 0.03, out: 0.055 });
    [-0.1, 0, 0.1].forEach((x) => s.add(cord((v) => { const angle = 0.75 + v * 1.75; const [, y, z] = onSkull(skull, 0, angle, 0.07); return [x, y - Math.abs(x) * 0.12, z]; }, x ? 0.017 : 0.026, { along: 7 }), x ? darker(color, 0.1) : color, [0, 0, 0], x ? BARE : {}));
  } },
  party: { covering: "stand", seat: 0.56, rises: 0.58, draw: ({ color, stand, s, skull, wearer: { anatomy: { alive } } }) => {
    const { s: hat, r } = stand(-0.08);
    const high = 0.5;
    hat.cone(color, [r, high], [0, high / 2, 0]);
    for (let i = 0; i < 11; i++) { const [around, up] = [i * 2.4, 0.08 + (i / 11) * 0.3]; const wide = r * (1 - up / high) + 0.004; hat.ball([partner(color), SNOW, YELLOW][i % 3]!, [0.05, 0.05, 0.02], [Math.sin(around) * wide, up, Math.cos(around) * wide], { turn: [-0.4 * Math.cos(around), around, 0], ...BARE }); }
    pompom(hat, partner(color), [0, high, 0], 0.13);
    if (!alive) SIDES.forEach((side) => s.add(cord((v) => onSkull(skull, side * ACROSS * 0.75, 0.95 - v * 2.2, 0.006), 0.005, { along: 7 }), INK, [0, 0, 0], BARE));
  } },
  halo: { covering: "nothing", rises: 0.31, draw: ({ wearer: { puppet, head, seed }, skull, color, k }) => {
    const joint = puppet.joint(head, [0, skull.centre[1] + skull.half[1] + 0.24, skull.centre[2] - 0.03]);
    puppet.on(joint).ring(color, [0.24 * k, 0.034], [0, 0, 0], { turn: [ACROSS, 0, 0] }).ring(lighter(color, 0.7), [0.24 * k, 0.013], [0, 0.028, 0], { turn: [ACROSS, 0, 0], ...BARE });
    puppet.moves(({ time, drag }) => { joint.rotation.set(-0.14 + Math.sin(time * 1.3 + seed) * 0.05 + drag[2] * 0.5, 0, Math.cos(time * 1.1 + seed) * 0.05 - drag[0] * 0.5); joint.position.y = skull.centre[1] + skull.half[1] + 0.24 + Math.sin(time * 2 + seed) * 0.018 + drag[1] * 0.3; });
  } },
  headphones: { covering: "nothing", rises: 0.09, draw: (fitting) => {
    const { s, skull, color } = fitting;
    s.add(cord((v) => { const angle = v * Math.PI; return onSkull(skull, angle < ACROSS ? ACROSS : -ACROSS, angle < ACROSS ? angle : Math.PI - angle, 0.058); }, 0.032, { along: 11 }), color, [0, 0, 0]);
    SIDES.forEach((side) => { const x = side * (skull.half[0] + 0.045); s.tube(darker(color, 0.55), [0.135, 0.135, 0.07], [x, skull.centre[1] - 0.01, 0], { turn: [0, 0, ACROSS] }).tube(color, [0.11, 0.13, 0.07], [x + side * 0.055, skull.centre[1] - 0.01, 0], { turn: [0, 0, -side * ACROSS] }).ball(against(color, 0.6), [0.03, 0.12, 0.12], [x + side * 0.088, skull.centre[1] - 0.01, 0], BARE); });
  } },
  nightcap: { covering: "cover", rises: 0.32, draw: (fitting) => {
    const { color, k } = fitting;
    dome(fitting, color); band(fitting, lighter(color, 0.7), { high: 0.2 });
    flop(fitting, color, [[0, 0, 0], [0.1 * k, 0.13, -0.02], [0.28 * k, 0.16, -0.03], [0.44 * k, 0.02, -0.02], [0.5 * k, -0.2, 0.02]], 0.24, (s, at) => pompom(s, lighter(color, 0.75), at, 0.15));
  } },
  "space-helmet": { covering: "cover", rises: 0.1, draw: ({ s, skull, color }) => {
    const opening = (around: number) => { const side = Math.abs(((around + Math.PI) % WHOLE) - Math.PI); return side < 1.05 ? 0.72 - 0.06 * side : side < 1.4 ? 0.66 - ((side - 1.05) / 0.35) * 1.75 : -1.09; };
    s.add(skullcap(skull, opening, { out: 0.095, thick: 0.05, across: 32, down: 8 }), color, [0, 0, 0]);
    s.add(sheet((u, v) => onSkull(skull, (u - 0.5) * 2.3, 1.25 - v * 0.55, 0.125), { across: 10, down: 3, thick: 0.03, isLined: true }), "#8fd0ee", [0, 0, 0]);
    s.ring(darker(color, 0.25), [skull.half[0] * 0.9, 0.055], [0, 0.02, 0], { turn: [ACROSS, 0, 0] });
    SIDES.forEach((side) => s.tube(RED, [0.075, 0.09, 0.05], [side * (skull.half[0] + 0.105), skull.centre[1], 0], { turn: [0, 0, -side * ACROSS] }));
    s.tube(IRON, [0.012, 0.012, 0.2], [skull.half[0] + 0.11, skull.centre[1] + 0.13, 0]).ball(RED, [0.05, 0.05, 0.05], [skull.half[0] + 0.11, skull.centre[1] + 0.24, 0]);
  } },
  beret: { covering: "stand", seat: 0.86, rises: 0.29, draw: ({ color, stand }) => {
    const { s, r } = stand(0);
    s.add(sheet((u, v) => { const around = u * WHOLE; const long = Math.sin(v * 2.35) ** 0.8 * r * 1.36; const lean = Math.sin(around) * long; return [lean + 0.05, 0.13 * Math.cos(v * 2.35) + 0.075 - 0.24 * (lean + 0.05), Math.cos(around) * long * 0.96 - 0.02]; }, { across: 20, down: 6, thick: 0.02, round: true }), color, [0, 0, 0]);
    turned(s, darker(color, 0.3), [[r * 1.02, 0.03], [r * 1.05, -0.045]], { thick: 0.03 });
    s.add(cord((v) => [0.045 + v * 0.02, 0.19 + v * 0.08, -0.02], 0.016, { along: 2 }), color, [0, 0, 0]);
  } },
  sombrero: { covering: "stand", seat: 0.74, rises: 0.44, draw: ({ color, stand }) => {
    const { s, r } = stand(-0.05);
    const trim = [RED, "#3aa0a0", "#d9552f"];
    const wide = r * 2.55;
    s.add(sheet((u, v) => { const around = u * WHOLE; const far = r * 0.7 + (wide - r * 0.7) * v; return [Math.sin(around) * far, 0.015 - 0.03 * Math.sin(v * 3) + 0.17 * v ** 5, Math.cos(around) * far]; }, { across: 20, down: 4, thick: 0.03, round: true, isLined: true }), color, [0, 0, 0]);
    turned(s, color, [[0, 0.44], [r * 0.4, 0.42], [r * 0.62, 0.33], [r * 0.85, 0.15], [r * 1.02, 0]], { thick: 0.015 });
    turned(s, trim[0]!, [[r * 0.93, 0.115], [r * 1.045, 0.02]], { thick: 0.02 });
    for (let i = 0; i < 12; i++) { const around = (i / 12) * WHOLE; s.ball(trim[i % 3]!, [0.062, 0.062, 0.062], [Math.sin(around) * wide, 0.19, Math.cos(around) * wide]).add(sheet((u, v) => [(u - 0.5) * 0.06, 0.028, (v - 0.5) * 0.06], { across: 1, down: 1 }), trim[(i + 1) % 3]!, [Math.sin(around) * wide * 0.68, 0, Math.cos(around) * wide * 0.68], { turn: [0, around + 0.785, 0], ...BARE }); }
  } },
  bowler: { covering: "stand", seat: 0.8, rises: 0.3, draw: ({ color, stand }) => {
    const { s, r } = stand(-0.05);
    brim(s, color, r, r * 1.42, { curl: 0.075, front: 0.01, squeeze: 1.05 });
    turned(s, color, [[0, 0.3], [r * 0.45, 0.285], [r * 0.78, 0.23], [r * 0.95, 0.14], [r, 0]], { thick: 0.015 });
    turned(s, against(color, 0.5), [[r * 0.99, 0.08], [r * 1.025, 0.02]], { thick: 0.02 });
  } },
  "flower-crown": { covering: "nothing", rises: 0.08, draw: ({ s, skull, color }) => {
    const at = (around: number, out: number) => onSkull(skull, around, 0.78 - 0.08 * Math.cos(around), out);
    s.add(sheet((u, v) => { const angle = v * WHOLE; const around = u * WHOLE; const [x, y, z] = at(around, 0.04 + 0.02 * Math.cos(angle)); return [x, y + 0.02 * Math.sin(angle), z]; }, { across: 18, down: 4, round: true }), darker(LEAF, 0.1), [0, 0, 0]);
    const colors = [color, lighter(color, 0.6), partner(color)];
    for (let i = 0; i < 8; i++) { const around = (i / 8) * WHOLE; const big = i % 2 === 0; const [x, y, z] = at(around, big ? 0.075 : 0.065); flower(s, colors[i % 3]!, [x, y + 0.01, z], around, big ? 0.15 : 0.11); const leaf = at(around + 0.28, 0.06); s.ball(LEAF, [0.05, 0.11, 0.03], [leaf[0], leaf[1] + (i % 2 ? 0.045 : -0.04), leaf[2]], { turn: [0, around + 0.28, i % 2 ? 0.6 : 2.4], sides: 4, rows: 4 }); }
  } },
  propeller: { covering: "cover", rises: 0.19, draw: (fitting) => {
    const { wearer: { puppet, head }, s, skull, color } = fitting;
    const other = partner(color);
    dome(fitting, color, { out: 0.048 });
    [0, 2, 4].forEach((i) => s.add(sheet((u, v) => { const around = ((i + u) / 6) * WHOLE; return onSkull(skull, around, ACROSS - (ACROSS - LOW(around)) * v, 0.054); }, { across: 4, down: 6 }), other, [0, 0, 0], BARE));
    peak(fitting, RED, { long: 0.17 });
    const top = skull.centre[1] + skull.half[1] + 0.05;
    s.tube(IRON, [0.014, 0.014, 0.11], [0, top + 0.05, skull.centre[2]]);
    const spinner = puppet.joint(head, [0, top + 0.115, skull.centre[2]]);
    const blades = puppet.on(spinner).ball(RED, [0.075, 0.06, 0.075], [0, 0, 0]);
    SIDES.forEach((side) => blades.ball(side > 0 ? YELLOW : color, [0.27, 0.026, 0.1], [side * 0.15, 0.005, 0], { turn: [side * 0.35, 0, 0], sides: 10, rows: 2 }));
    puppet.moves(({ time, drag: [left, up, ahead] }) => { spinner.rotation.y = time * 7 + (Math.abs(left) + Math.abs(up) + Math.abs(ahead)) * 9; });
  } },
  viking: { covering: "cover", rises: 0.25, draw: (fitting) => {
    const { s, skull, color } = fitting;
    dome(fitting, color, { out: 0.055 }); band(fitting, darker(color, 0.3), { high: 0.16, out: 0.07 });
    s.add(cord((v) => onSkull(skull, v < 0.5 ? 0 : Math.PI, v < 0.5 ? 0.62 + (v / 0.5) * 0.95 : ACROSS - ((v - 0.5) / 0.5) * 1.4, 0.068), 0.025, { along: 10 }), darker(color, 0.3), [0, 0, 0]);
    for (let i = 0; i < 10; i++) { const around = (i + 0.5) * 0.628; s.ball(GOLD, [0.04, 0.04, 0.03], onSkull(skull, around, LOW(around) + 0.03, 0.09), BARE); }
    SIDES.forEach((side) => { const [x, y, z] = onSkull(skull, side * ACROSS, 0.62, 0.03); s.add(cord((v) => [x + side * 0.23 * Math.sin(v * 1.75), y + 0.02 + 0.36 * v * v, z], (v) => 0.075 * (1 - v) + 0.012, { along: 7 }), "#fbeed8", [0, 0, 0]).ring(GOLD, [0.072, 0.02], [x + side * 0.045, y + 0.022, z], { turn: [0, ACROSS, 0.2 * side] }); });
  } },
  santa: { covering: "cover", rises: 0.4, draw: (fitting) => {
    const { color, k } = fitting;
    dome(fitting, color); band(fitting, SNOW, { high: 0.24, out: 0.085, thick: 0.06 });
    flop(fitting, color, [[0, 0, 0], [0.06 * k, 0.18, -0.03], [0.22 * k, 0.24, -0.06], [0.4 * k, 0.12, -0.04], [0.47 * k, -0.08, 0]], 0.27, (s, at) => pompom(s, SNOW, at, 0.17));
  } },
  jester: { covering: "cover", rises: 0.28, draw: (fitting) => {
    const { s, wearer: { puppet, head, seed }, skull, color, k } = fitting;
    const other = partner(color);
    dome(fitting, color);
    s.add(sheet((u, v) => { const around = u * Math.PI; return onSkull(skull, around, ACROSS - (ACROSS - LOW(around)) * v, 0.056); }, { across: 10, down: 6 }), other, [0, 0, 0], BARE);
    band(fitting, GOLD, { high: 0.1, out: 0.065 });
    ([[1, 0.2], [-1, 0.2], [0, -0.75]] as const).forEach(([side, forward], i) => {
      const root = puppet.joint(head, [side * 0.12 * k, skull.centre[1] + skull.half[1] * 0.8, skull.centre[2] + (side ? 0 : -0.1)]);
      const path: Vec3[] = side ? [[0, 0, 0], [side * 0.18, 0.2, 0.02], [side * 0.36, 0.17, 0.03], [side * 0.45, -0.03, 0.04]] : [[0, 0, 0], [0, 0.22, -0.14], [0, 0.22, -0.34], [0, 0.02, -0.45]];
      const { joints, tie } = puppet.chain(root, path);
      const horn = puppet.on(root, tie);
      const at = (v: number): Vec3 => { const angle = v * 2.5; const [far, up] = [0.45 * (1 - Math.cos(angle * 0.9)) / 1.63, 0.23 * Math.sin(angle * 1.28)]; return side ? [side * far, up, forward * far * 0.3] : [0, up, -far]; };
      horn.add(cord(at, (v) => 0.15 * (1 - v) ** 0.75 + 0.03, { along: 8 }), i === 0 ? other : i === 1 ? color : GOLD, [0, 0, 0]);
      horn.ball(GOLD, [0.1, 0.1, 0.1], at(1)).ring(darker(GOLD, 0.4), [0.05, 0.008], at(1), { turn: [ACROSS, 0, 0], ...BARE });
      puppet.moves(({ drag: [left, up, ahead], twist, time }) => joints.forEach((joint, j) => { if (j) joint.rotation.set(ahead * 0.8 + twist[0] * 0.3 + (side ? 0 : -up * 0.9), 0, -left * 0.8 + side * up * 1.1 + Math.sin(time * 2.1 + seed + i * 2 - j) * 0.05); }));
    });
  } },
  mushroom: { covering: "stand", seat: 0.88, rises: 0.37, draw: ({ color, stand }) => {
    const { s, r } = stand(-0.05);
    const wide = r * 1.72;
    const at = (around: number, v: number, out = 0): Vec3 => { const angle = v * 1.72; const far = Math.sin(angle) * (wide + out); return [Math.sin(around) * far, -0.06 + Math.cos(angle) * (0.38 + out) + 0.02, Math.cos(around) * far]; };
    s.add(sheet((u, v) => at(u * WHOLE, v), { across: 22, down: 6, thick: 0.05, round: true, isLined: true }), color, [0, 0, 0], { lining: "#fbeed8" });
    turned(s, "#fbeed8", [[wide * 0.93, -0.07], [r * 0.85, -0.02]], { thick: 0.015 });
    [[0, 0.02, 0.17], [0.5, 0.5, 0.15], [-0.6, 0.55, 0.13], [1.5, 0.45, 0.14], [2.5, 0.55, 0.15], [-2.4, 0.5, 0.16], [-1.5, 0.62, 0.12], [0.02, 0.8, 0.11], [1.05, 0.82, 0.1], [2, 0.85, 0.11], [-1.1, 0.86, 0.09], [-2, 0.85, 0.1], [3.1, 0.85, 0.1]].forEach(([around, v, size]) =>
      s.add(sheet((u, w) => { const angle = u * WHOLE; const far = (size! / 2) * w; const [cx, cy, cz] = at(around!, v!); const slope = v! * 1.72; const [right, down] = [Math.cos(angle) * far, Math.sin(angle) * far]; const y = cy + down * Math.sin(slope); const forward = -down * Math.cos(slope); return [cx + Math.cos(around!) * right + Math.sin(around!) * forward + Math.sin(around!) * Math.sin(slope) * 0.014 * (2 - w), y + Math.cos(slope) * 0.014 * (2 - w), cz - Math.sin(around!) * right + Math.cos(around!) * forward + Math.cos(around!) * Math.sin(slope) * 0.014 * (2 - w)]; }, { across: 9, down: 1, round: true }), SNOW, [0, 0, 0], BARE));
  } },
  antlers: { covering: "nothing", rises: 0.39, draw: (fitting) => {
    const { s, skull, color } = fitting;
    headband(fitting, darker(color, 0.35));
    SIDES.forEach((side) => {
      const [x, y, z] = onSkull(skull, side * ACROSS, 1.02, 0.01);
      s.add(cord((v) => [x + side * (0.2 * Math.sin(v * 2.2) + 0.02 * v), y + 0.42 * v, z], (v) => 0.036 - 0.016 * v, { along: 5 }), color, [0, 0, 0]);
      s.add(cord((v) => [x + side * (0.12 + 0.17 * v), y + 0.13 + 0.12 * v * v + 0.02 * v, z + 0.02 * v], (v) => 0.027 - 0.011 * v, { along: 4 }), color, [0, 0, 0]);
      s.add(cord((v) => [x + side * (0.19 - 0.12 * v), y + 0.25 + 0.13 * v, z + 0.05 * v], (v) => 0.025 - 0.011 * v, { along: 4 }), color, [0, 0, 0]);
    });
  } },
  "bunny-ears": { covering: "nothing", rises: 0.47, draw: (fitting) => {
    const { wearer: { puppet, head }, skull, color } = fitting;
    headband(fitting, color);
    SIDES.forEach((side) => {
      const ear = puppet.joint(head, onSkull(skull, side * ACROSS, 1.2, 0.01));
      puppet.on(ear).ball(color, [0.17, 0.52, 0.08], [0, 0.23, 0], { sides: 6, rows: 6 }).ball(PINK, [0.09, 0.38, 0.05], [0, 0.23, 0.024], { sides: 6, rows: 6, ...BARE });
      puppet.moves(({ drag, twist }) => ear.rotation.set(drag[2] * 1.4 + twist[0], 0, -side * 0.12 - drag[0] * 1.5 + twist[2] * 0.8 - side * drag[1] * 0.8));
    });
  } },
  bow: { covering: "nothing", rises: 0.19, draw: ({ wearer: { puppet, head }, skull, color }) => {
    const joint = puppet.joint(head, onSkull(skull, 0.75, 1.12, 0.03));
    const s = puppet.on(joint);
    SIDES.forEach((side) => s.add(bowLoop(side, 0.25, 0.135, 0.065), color, [0, 0, 0]).pill(darker(color, 0.25), [0.0085, 0.07], [side * 0.075, 0.005, 0.045], { turn: [0, 0, side * 1.35], ...BARE }));
    s.ball(darker(color, 0.12), [0.1, 0.12, 0.12], [0, 0, 0]);
    puppet.moves(({ drag }) => joint.rotation.set(-0.35 + drag[2] * 0.6, 0.3, -0.45 - drag[0] * 0.7 + drag[1] * 0.5));
  } },
  fez: { covering: "stand", seat: 0.64, rises: 0.35, draw: ({ wearer, color, stand }) => {
    const { s, joint, r } = stand(-0.1);
    turned(s, color, [[0, 0.33], [r * 0.74, 0.33], [r * 0.78, 0.31], [r * 1.02, -0.01]], { thick: 0.02 });
    s.ball(GOLD, [0.05, 0.03, 0.05], [0, 0.34, 0]).add(cord((v) => [v * r * 0.82, 0.345 - 0.012 * v, v * 0.03], 0.01, { along: 2 }), GOLD, [0, 0, 0]);
    tassel(wearer, joint, [r * 0.85, 0.33, 0.03], GOLD, 0.24);
  } },
  bucket: { covering: "cover", rises: 0.09, draw: (fitting) => {
    const { s, skull, color } = fitting;
    const edge = brimAt(0.62, 0.3);
    /** The share of it that is its flat top. */
    const flat = 0.25;
    s.add(sheet((u, v) => { const around = u * WHOLE; const up = skull.centre[1] + skull.half[1] + 0.085; if (v <= flat) { const [x, , z] = onSkull(skull, around, 0.72, 0.03); return [x * (v / flat), up, z * (v / flat)]; } const k = (v - flat) / (1 - flat); const [ax, , az] = onSkull(skull, around, 0.72, 0.03); const [bx, by, bz] = onSkull(skull, around, edge(around), 0.055); return [ax + (bx - ax) * k, up + (by - up) * k, az + (bz - az) * k]; }, { across: 18, down: 4, thick: 0.025, round: true }), color, [0, 0, 0]);
    peak(fitting, color, { edge, round: true, long: 0.15, drop: 0.12, out: 0.05 });
    s.add(sheet((u, v) => { const around = u * WHOLE; return onSkull(skull, around, edge(around) + 0.16 * (1 - v), 0.064); }, { across: 18, down: 1, round: true }), against(color, 0.4), [0, 0, 0], BARE);
  } },
  horns: { covering: "nothing", rises: 0.18, draw: ({ s, skull, color }) => SIDES.forEach((side) => { const [x, y, z] = onSkull(skull, side * 0.95, 0.98, -0.02); s.add(cord((v) => [x + side * 0.1 * Math.sin(v * 2.6), y + 0.25 * v, z + 0.03 * v], (v) => 0.066 * (1 - v) ** 0.8 + 0.008, { along: 6 }), color, [0, 0, 0]); }) },
  graduation: { covering: "stand", seat: 0.84, rises: 0.19, draw: ({ wearer, color, stand }) => {
    const { s, joint, r } = stand(-0.06);
    turned(s, color, [[r * 0.95, 0.12], [r * 1.02, -0.06]], { thick: 0.03 });
    s.box(color, [r * 2.3, 0.035, r * 2.3], [0, 0.14, 0], { turn: [0, Math.PI / 4, 0], radius: 0.012 }).ball(YELLOW, [0.05, 0.03, 0.05], [0, 0.165, 0]).add(cord((v) => [v * r * 1.35, 0.17, v * 0.12], 0.011, { along: 2 }), YELLOW, [0, 0, 0]);
    tassel(wearer, joint, [r * 1.38, 0.17, 0.12], YELLOW, 0.27);
  } },
};

/** The eyes of a frog are on top of its head. Hats rest on them; what leaves the head free goes behind them. */
const [ON_FROG_EYES, BEHIND_FROG_EYES]: readonly [Skull, Skull] = [{ centre: [0, 0.6, -0.02], half: [0.34, 0.27, 0.31], square: 2.1 }, { centre: [0, 0.42, -0.1], half: [0.36, 0.33, 0.3], square: 2.1 }];
const hatSkull = (look: Pick<Look, "species" | "hat">, { skull }: Pick<Anatomy, "skull">) => (look.species !== "frog" || look.hat === "headphones" ? skull : coveringOf(look) === "nothing" || look.hat === "space-helmet" ? BEHIND_FROG_EYES : ON_FROG_EYES);
export const coveringOf = ({ hat }: Pick<Look, "hat">): Covering => (hat === "none" ? "nothing" : HATS[hat].covering);
const restOf = (skull: Skull, seat: number | undefined, lift: number) => (seat === undefined ? skull.centre[1] + skull.half[1] : skull.ledge ?? seatOf(skull, seat) + lift);
/** How high a hat reaches above the chin. */
export const topOfHat = (look: Look, anatomy: Pick<Anatomy, "skull">, lift: number) => { if (look.hat === "none") return 0; const { seat, rises } = HATS[look.hat]; return restOf(hatSkull(look, anatomy), seat, lift) + rises; };
/** `lift` is how thick the hair under a standing hat is. */
export const putOnHat = (wearer: Wearer, lift: number) => {
  const { look, anatomy, puppet, head } = wearer;
  if (look.hat === "none") return;
  const skull = hatSkull(look, anatomy);
  const { seat, draw } = HATS[look.hat];
  const rest = restOf(skull, seat, lift);
  const stand: Fitting["stand"] = (tilt) => {
    const joint = puppet.joint(head, [skull.centre[0], rest, skull.centre[2] - 0.015]);
    puppet.moves(({ drag, twist }) => { joint.rotation.set(tilt + drag[2] * 0.22 + twist[0] * 0.12, 0, -drag[0] * 0.22 + twist[2] * 0.12); joint.position.y = rest + Math.max(0, drag[1]) * 0.16; });
    return { s: puppet.on(joint), joint, r: skull.half[0] * (seat ?? 1) + 0.012 };
  };
  draw({ wearer, color: look.paint.hat, skull, s: puppet.on(head), k: skull.half[0] / HEAD, stand });
};
