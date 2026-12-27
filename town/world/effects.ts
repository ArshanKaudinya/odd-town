/** Everything that flies about: hearts, smoke, fireworks, tears. Each particle is worked out from how long ago its effect began, so any moment can be shown again. */
import * as THREE from "three";
import { clamp, lerp, noise, smooth } from "../drawing/geometry.ts";
import { BEAM, beamAt, doorAt, DOORS, type Doorway } from "../src/contraptions.ts";
import type { Burst } from "../src/script.ts";
import { createContraptions } from "./contraptions.ts";

/** What people and things give off by themselves. */
export type Trail = "dust" | "sweat" | "tears" | "impact" | "dizzy" | "speed" | "boom" | "twinkle" | "hit" | "clap" | "splat" | "brawl" | "bubbles" | "jet" | "crumbs" | "beam" | "glint" | "magnet" | "sheep" | "wave-back" | Doorway;
export type EffectKind = Burst | Trail;
export interface Effect3 {
  /** The same for as long as it is the same effect. It decides on every particle's luck. */ readonly key: string; readonly burst: EffectKind;
  readonly at: readonly [x: number, y: number, z: number]; /** Seconds. */ readonly since: number;
  /** 1 fits a grown-up. */ readonly size?: number; /** Which way it is thrown, as a yaw. */ readonly heading?: number; /** Seconds, for a cloud that is there until somebody ends it. */ readonly lasts?: number;
}
type Triple = readonly [number, number, number];
const SHAPES = ["ball", "heart", "star", "note", "drop", "coin", "bill", "spike", "question", "exclamation", "zed", "anger", "streak", "square", "dot", "halo", "glove", "sheep"] as const;
type Shape = (typeof SHAPES)[number];
/** Too small or too bright for an ink line. */
const BARE: ReadonlySet<Shape> = new Set(["streak", "square", "dot", "halo"]);
interface Particle {
  readonly shape: Shape; readonly at: Triple; readonly size: number; readonly color: string;
  /** Radians, as seen by whoever watches. */ readonly tilt?: number; /** Tumbles in space instead of facing whoever watches. */ readonly tumble?: Triple;
  /** Wider or longer than it is. */ readonly stretch?: readonly [number, number];
}
interface Moment { readonly since: number; readonly lasts: number; readonly size: number; readonly heading: number; readonly luck: (i: number, salt?: number) => number }
interface Recipe { readonly lasts: number; readonly particles: (moment: Moment) => readonly Particle[] }

const TAU = Math.PI * 2;
/** How many sheep there are to count before somebody nods off. */
const FLOCK = 5;
const many = (count: number, make: (i: number) => Particle | undefined): Particle[] => Array.from({ length: count }, (_, i) => make(i)).flatMap((one) => one ?? []);
const popped = (since: number, seconds = 0.16) => { const k = clamp(since / seconds); return k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; };
const gone = (k: number, from = 0.7) => 1 - smooth((k - from) / (1 - from));
/** Thrown up and out, slowed by the air, and pulled down. */
const thrown = (seconds: number, speed: number, drag: number) => (speed * (1 - Math.exp(-drag * seconds))) / drag;
const from = <T>(all: readonly T[], luck: number) => all[Math.floor(luck * all.length)]!;

const PARTY = ["#ff5f7e", "#ffc52e", "#3fc1c9", "#7a5cff", "#69c94f", "#ff8a3c"] as const;
const [PUFF, PUFF_SHADE, GOLD, WATER] = ["#fff8ea", "#ead9c4", "#ffc52e", "#6cc8f0"];

/** A cloud that swells and breaks up into smaller ones. */
const cloud = ({ since, luck, size }: Moment, { count, lasts, reach, puff, colors, rise = 0.35 }: { readonly count: number; readonly lasts: number; readonly reach: number; readonly puff: number; readonly colors: readonly string[]; readonly rise?: number }) => many(count, (i) => {
  const k = since / (lasts * lerp(0.7, 1, luck(i)));
  if (k >= 1) return undefined;
  const [angle, up] = [(i / count) * TAU + luck(i, 1), Math.asin(clamp(luck(i, 2) * 1.7 - 0.7, -0.6, 1))];
  const out = reach * lerp(0.6, 1.1, luck(i, 3)) * (1 - Math.exp(-since * 9)) * (1 + since * 0.35);
  return { shape: "ball", at: [Math.cos(angle) * Math.cos(up) * out * size, (Math.sin(up) * out + since * rise) * size, Math.sin(angle) * Math.cos(up) * out * 0.75 * size], size: puff * lerp(0.65, 1.15, luck(i, 4)) * popped(since, 0.14) * (1 - k ** 2.4) * size, color: from(colors, luck(i, 5)) };
});
const spray = ({ since, luck, size }: Moment, { count, lasts, shape, colors, scale, up, out, falls, drag = 1.6, spins = 0, begins = 0 }: { readonly count: number; readonly lasts: number; readonly shape: Shape | readonly Shape[]; readonly colors: readonly string[]; readonly scale: number; readonly up: number; readonly out: number; readonly falls: number; readonly drag?: number; readonly spins?: number; readonly begins?: number }) => many(count, (i) => {
  const now = since - begins - luck(i, 6) * 0.08;
  const life = lasts * lerp(0.7, 1, luck(i));
  if (now <= 0 || now >= life) return undefined;
  const angle = (i / count) * TAU + luck(i, 1) * 0.9;
  const far = thrown(now, out * lerp(0.5, 1.1, luck(i, 2)), drag);
  return { shape: typeof shape === "string" ? shape : from(shape, luck(i, 7)), at: [Math.cos(angle) * far * size, (thrown(now, up * lerp(0.65, 1.15, luck(i, 3)), drag * 0.6) - falls * now * now) * size, Math.sin(angle) * far * 0.8 * size], size: scale * lerp(0.7, 1.25, luck(i, 4)) * popped(now) * gone(now / life, 0.75) * size, color: from(colors, luck(i, 5)), tilt: (luck(i, 8) - 0.5) * 0.7 + Math.sin(now * 5 + i) * 0.2 + spins * now * (luck(i, 9) - 0.5) };
});
/** One sign that jumps out over somebody's head. */
const sign = ({ since, size }: Moment, shape: Shape, color: string, lasts: number, scale: number, x = 0): Particle | undefined => (since <= 0 || since >= lasts ? undefined : { shape, color, at: [x * size, (0.12 + 0.2 * popped(since, 0.22) + Math.abs(Math.sin(Math.max(0, since - 0.22) * 9)) * 0.1 * Math.exp(-since * 3)) * size, 0], size: scale * popped(since, 0.2) * gone(since / lasts, 0.85) * size, tilt: Math.sin(since * 14) * 0.2 * Math.exp(-since * 3) });

const SHELLS = 5;
const SPARKS_A_SHELL = 46;
/** How high the shells go, seen from where they are let off. */
const shellAt = (i: number, luck: Moment["luck"]) => ({ lights: i * 0.42 + luck(i, 21) * 0.15, bursts: i * 0.42 + luck(i, 21) * 0.15 + 0.62, x: (i % 2 ? 1 : -1) * (0.6 + luck(i, 22) * 3.4), y: 6.2 + luck(i, 23) * 2.6, z: -1.5 - luck(i, 24) * 2.5, color: PARTY[(i * 2 + Math.floor(luck(9, 25) * 6)) % PARTY.length]! });
const firework = (moment: Moment, i: number): readonly Particle[] => {
  const { since, luck } = moment;
  const { lights, bursts, x, y, z, color } = shellAt(i, luck);
  if (since < lights) return [];
  if (since < bursts) {
    const at = (time: number): Triple => { const k = 1 - (1 - clamp((time - lights) / (bursts - lights))) ** 2; return [x * k + Math.sin(k * 14) * 0.08, y * k, z * k]; };
    return many(7, (n) => { const then = since - n * 0.035; return then < lights ? undefined : { shape: n ? "dot" : "star", at: at(then), size: n ? 0.17 - n * 0.018 : 0.42, color: n ? (n < 3 ? "#ffe9a8" : "#ff9a4a") : "#fff6d8", tilt: since * 9 }; });
  }
  const now = since - bursts;
  if (now > 1.7) return [];
  const flash: Particle[] = [{ shape: "halo", at: [x, y, z], size: 15 * popped(now, 0.12) * gone(now / 1.1, 0.1), color }];
  return [...flash, ...many(SPARKS_A_SHELL * 2, (n) => {
    const [one, tail] = [n % SPARKS_A_SHELL, n >= SPARKS_A_SHELL ? 0.09 : 0];
    const then = now - tail;
    if (then <= 0) return undefined;
    const isInner = one % 3 === 0;
    const [up, round] = [1 - (2 * (one + 0.5)) / SPARKS_A_SHELL, one * 2.399963];
    const [flat, far] = [Math.sqrt(1 - up * up), thrown(then, isInner ? 5.2 : 9.4, 2.7)];
    const fades = gone(now / 1.7, 0.45) * (now > 0.8 ? 0.65 + 0.35 * Math.sin(now * 40 + one * 7) : 1);
    return { shape: isInner && !tail ? "star" : "dot", at: [x + Math.cos(round) * flat * far, y + up * far - 0.95 * then * then, z + Math.sin(round) * flat * far], size: (tail ? 0.17 : isInner ? 0.42 : 0.3) * fades, color: tail ? "#fff1c4" : isInner ? "#fff6d8" : color, tilt: one + now * 4 };
  })];
};

/** Metres a second. */
const JET_SPEED = 12.5;
const ANGLES = (count: number, i: number) => (i / count) * TAU;
/** A lamp by day, and what is left of it on whoever stands in it. */
const [LAMPLIGHT, GLOW] = ["#ffdf86", "#7d6530"];
/** The light that falls out of a door while it stands open. Its solids are drawn by `createContraptions`. */
const doorway = (kind: Doorway): Recipe => ({ lasts: DOORS[kind].lasts, particles: (m) => {
  const { open, size, ahead } = doorAt(kind, m.since);
  const [x, z] = [Math.sin(m.heading) * ahead * m.size, Math.cos(m.heading) * ahead * m.size];
  return [
    ...(open > 0.02 ? [{ shape: "halo" as const, color: GLOW, at: [x, 1.05 * size * m.size, z] as const, size: 3 * open * m.size }] : []),
    ...many(9, (i) => { const k = (m.since - DOORS[kind].opens.until - i * 0.07) / 0.7; const side = m.luck(i) * 1.2 - 0.6; return k <= 0 || k >= 1 ? undefined : { shape: i % 3 ? "dot" : "star", color: i % 2 ? GOLD : "#fff6d8", at: [x + (Math.cos(m.heading) * side - Math.sin(m.heading) * k * 0.6) * m.size, (lerp(0.4, 1.7, m.luck(i, 1)) + k * 0.4) * m.size, z - (Math.sin(m.heading) * side + Math.cos(m.heading) * k * 0.6) * m.size], size: (i % 3 ? 0.09 : 0.22) * Math.sin(Math.PI * k) * m.size, tilt: k * 2 }; }),
  ];
} });
const RECIPES: Record<EffectKind, Recipe> = {
  hearts: { lasts: 2.2, particles: (m) => many(13, (i) => {
    const now = m.since - m.luck(i, 11) * 0.55;
    const life = lerp(1.15, 1.6, m.luck(i));
    if (now <= 0 || now >= life) return undefined;
    const side = (m.luck(i, 1) - 0.5) * 1.5;
    return { shape: "heart", color: from(["#ff4f79", "#ff86a4", "#e8315b"], m.luck(i, 2)), at: [(side * (0.5 + now * 0.5) + Math.sin(now * 5 + i) * 0.12) * m.size, now * lerp(0.95, 1.5, m.luck(i, 3)) * m.size, (m.luck(i, 4) - 0.35) * 0.9 * m.size], size: lerp(0.2, 0.46, m.luck(i, 5) ** 1.6) * popped(now, 0.24) * gone(now / life, 0.8) * (1 + 0.09 * Math.sin(now * 15 + i)) * m.size, tilt: Math.sin(now * 4 + i * 2) * 0.28 };
  }) },
  stars: { lasts: 1.5, particles: (m) => [...spray(m, { count: 15, lasts: 1.4, shape: "star", colors: [GOLD, "#ffe27a", "#ff9f45"], scale: 0.36, up: 3.4, out: 3, falls: 1.9, spins: 9 }), ...spray(m, { count: 10, lasts: 0.9, shape: "dot", colors: ["#fff6d8"], scale: 0.1, up: 3.8, out: 3.8, falls: 1.4 })] },
  confetti: { lasts: 3.6, particles: (m) => many(90, (i) => {
    const now = m.since - m.luck(i, 9) * 0.16;
    const life = lerp(2.4, 3.4, m.luck(i));
    if (now <= 0 || now >= life) return undefined;
    const angle = m.luck(i, 1) * TAU;
    const out = thrown(now, lerp(0.8, 4.6, m.luck(i, 2)), 1.7);
    const y = thrown(now, lerp(4.2, 7.6, m.luck(i, 3)), 2.2) - Math.max(0, now - 0.45) * lerp(0.75, 1.15, m.luck(i, 4));
    return { shape: "square", color: from(PARTY, m.luck(i, 5)), at: [Math.cos(angle) * out + Math.sin(now * 3.2 + i) * 0.16, y, Math.sin(angle) * out * 0.8 + Math.cos(now * 2.6 + i) * 0.12], size: lerp(0.13, 0.21, m.luck(i, 6)) * gone(now / life, 0.85), stretch: [1, lerp(0.55, 1.7, m.luck(i, 7))], tumble: [now * lerp(4, 11, m.luck(i, 7)) + i, now * 3 + i, now * lerp(2, 7, m.luck(i, 8))] };
  }) },
  smoke: { lasts: 1.9, particles: (m) => [...cloud(m, { count: 16, lasts: 1.8, reach: 0.75, puff: 0.78, colors: ["#9b98a6", "#b7b3bd", "#827e90"], rise: 1.05 }), ...cloud(m, { count: 7, lasts: 0.8, reach: 1.15, puff: 0.4, colors: ["#d8d3d6"], rise: 0.3 })] },
  notes: { lasts: 1.9, particles: (m) => many(6, (i) => {
    const now = m.since - i * 0.13;
    const life = 1.2;
    if (now <= 0 || now >= life) return undefined;
    const side = i % 2 ? 1 : -1;
    return { shape: "note", color: PARTY[i]!, at: [(side * (0.35 + now * 0.7) + Math.sin(now * 7 + i) * 0.13) * m.size, now * lerp(0.9, 1.35, m.luck(i)) * m.size, (m.luck(i, 1) - 0.4) * 0.6 * m.size], size: lerp(0.34, 0.5, m.luck(i, 2)) * popped(now, 0.2) * gone(now / life, 0.75) * m.size, tilt: Math.sin(now * 7 + i) * 0.35 };
  }) },
  fireworks: { lasts: SHELLS * 0.42 + 2.6, particles: (m) => Array.from({ length: SHELLS }, (_, i) => firework(m, i)).flat() },
  sparks: { lasts: 0.9, particles: (m) => [...many(1, () => (m.since < 0.13 ? { shape: "spike", at: [0, 0, 0.1], size: 1.05 * popped(m.since, 0.07) * m.size, color: "#fff3b8", tilt: 0.3 } : undefined)), ...many(22, (i) => {
    const now = m.since - m.luck(i, 5) * 0.12;
    const life = lerp(0.35, 0.8, m.luck(i));
    if (now <= 0 || now >= life) return undefined;
    const [angle, speed] = [m.luck(i, 1) * TAU, lerp(2.4, 6, m.luck(i, 2))];
    const far = thrown(now, speed, 2.4);
    const [x, y] = [Math.cos(angle) * far, Math.sin(angle) * far - 3.4 * now * now + now * 1.4];
    const [dx, dy] = [Math.cos(angle) * speed * Math.exp(-2.4 * now), Math.sin(angle) * speed * Math.exp(-2.4 * now) - 6.8 * now + 1.4];
    return { shape: "streak", color: from(["#ffd23c", "#fff0a0", "#ff8a2c"], m.luck(i, 3)), at: [x * m.size, y * m.size, (m.luck(i, 4) - 0.2) * far * 0.8 * m.size], size: 0.3 * gone(now / life, 0.4) * m.size, tilt: Math.atan2(dy, dx), stretch: [1.2, 0.75] };
  })] },
  splash: { lasts: 1.1, particles: (m) => [...spray(m, { count: 22, lasts: 0.95, shape: "drop", colors: [WATER, "#a8e2f7", "#4aa9dc"], scale: 0.34, up: 6, out: 3, falls: 5.4, drag: 1.1 }), ...many(12, (i) => { const k = m.since / 0.5; return k >= 1 ? undefined : { shape: "ball", color: "#c9eefb", at: [Math.cos(ANGLES(12, i)) * (0.3 + k * 0.9) * m.size, (0.1 + Math.sin(k * Math.PI) * 0.42) * m.size, Math.sin(ANGLES(12, i)) * (0.3 + k * 0.9) * 0.7 * m.size], size: 0.3 * (1 - k * k) * m.size }; })] },
  poof: { lasts: 1.15, particles: (m) => [...cloud(m, { count: 20, lasts: 0.85, reach: 0.72, puff: 0.86, colors: [PUFF, PUFF, PUFF_SHADE], rise: 0.5 }), ...spray(m, { count: 9, lasts: 0.95, shape: "star", colors: [GOLD, "#ff9fb8", "#9fe0ea"], scale: 0.27, up: 2.7, out: 4.2, falls: 1.6, spins: 8, begins: 0.16 })] },
  question: { lasts: 1.8, particles: (m) => [sign(m, "question", "#7a5cff", 1.7, 0.62), sign({ ...m, since: m.since - 0.18 }, "question", "#a994ff", 1.4, 0.36, 0.36), sign({ ...m, since: m.since - 0.3 }, "question", "#a994ff", 1.25, 0.3, -0.34)].flatMap((one) => one ?? []) },
  exclamation: { lasts: 1.2, particles: (m) => [sign(m, "exclamation", "#ff4a3d", 1.15, 0.72), ...many(8, (i) => { const k = (m.since - 0.05) / 0.32; const angle = ANGLES(8, i) + 0.39; return k <= 0 || k >= 1 ? undefined : { shape: "streak" as const, color: GOLD, at: [Math.cos(angle) * (0.42 + k * 0.4) * m.size, (0.36 + Math.sin(angle) * (0.42 + k * 0.4)) * m.size, 0] as const, size: 0.24 * (1 - k * k) * m.size, tilt: angle }; })].flatMap((one) => one ?? []) },
  anger: { lasts: 1.4, particles: (m) => [...(m.since < 1.3 ? [{ shape: "anger" as const, color: "#e8352c", at: [0.36 * m.size, 0.02, 0.12] as const, size: 0.46 * popped(m.since, 0.15) * (1 + 0.16 * Math.sin(m.since * 17)) * gone(m.since / 1.3, 0.85) * m.size, tilt: 0.12 }] : []), ...many(6, (i) => { const now = m.since - 0.12 - (i % 3) * 0.2; const k = now / 0.5; const side = i % 2 ? 1 : -1; return k <= 0 || k >= 1 ? undefined : { shape: "ball" as const, color: "#fff3ee", at: [side * (0.32 + k * 0.5) * m.size, (-0.3 + k * 0.34) * m.size, 0.08] as const, size: 0.21 * Math.sin(Math.PI * k) * m.size }; })] },
  zzz: { lasts: 3, particles: (m) => many(3, (i) => {
    const now = m.since - i * 0.62;
    const life = 1.75;
    if (now <= 0 || now >= life) return undefined;
    const k = now / life;
    return { shape: "zed", color: from(["#5f7fd6", "#7a93e2"], m.luck(i)), at: [(0.12 + k * 0.5 + Math.sin(now * 4) * 0.07) * m.size, k * 1.15 * m.size, 0.1], size: lerp(0.16, 0.46, k) * popped(now, 0.25) * gone(k, 0.78) * m.size, tilt: Math.sin(now * 3.4 + i) * 0.22 };
  }) },
  money: { lasts: 1.9, particles: (m) => [...spray(m, { count: 14, lasts: 1.6, shape: "coin", colors: [GOLD, "#ffd75e"], scale: 0.42, up: 5.4, out: 2.5, falls: 3.3, drag: 0.9 }).map((one, i) => ({ ...one, tilt: 0, stretch: [Math.max(0.12, Math.abs(Math.cos(m.since * 9 + i))), 1] as const })), ...many(9, (i) => {
    const now = m.since - m.luck(i, 9) * 0.2;
    if (now <= 0 || now >= 1.7) return undefined;
    const angle = m.luck(i, 1) * TAU;
    const out = thrown(now, lerp(1, 2.8, m.luck(i, 2)), 1.2);
    return { shape: "bill", color: "#7cc06a", at: [Math.cos(angle) * out * m.size, (thrown(now, 5, 2) - Math.max(0, now - 0.4) * 1.1) * m.size, Math.sin(angle) * out * 0.7 * m.size], size: 0.38 * popped(now) * gone(now / 1.7, 0.85) * m.size, tumble: [Math.sin(now * 5 + i) * 0.9, now * 3 + i, Math.sin(now * 4 + i) * 0.7] };
  })] },

  bubbles: { lasts: 6, particles: (m) => many(26, (i) => {
    const now = m.since - i * 0.1;
    const life = lerp(2, 3.2, m.luck(i));
    if (now <= 0 || now >= life) return undefined;
    const out = thrown(now, lerp(1.2, 2.6, m.luck(i, 1)), 1.3);
    const angle = m.heading + (m.luck(i, 2) - 0.5) * 0.9;
    return { shape: "ball", color: from(["#bfeaff", "#ffd3ec", "#d9f7e6"], m.luck(i, 3)), at: [Math.sin(angle) * out + Math.sin(now * 2.4 + i) * 0.16, now * lerp(0.35, 0.8, m.luck(i, 4)) + Math.sin(now * 3 + i) * 0.05, Math.cos(angle) * out], size: lerp(0.14, 0.36, m.luck(i, 5)) * popped(now, 0.3) * (now > life - 0.08 ? 1.35 : 1) };
  }) },
  jet: { lasts: 1, particles: (m) => many(46, (i) => {
    const now = m.since - i * 0.012;
    const far = now * JET_SPEED;
    /** It ends at whoever is in the way. */
    if (now <= 0 || now >= 0.5 || far > JET_SPEED * 0.5 * m.size) return undefined;
    const aside = (m.luck(i) - 0.5) * 0.5 * now;
    return { shape: "drop", color: from([WATER, "#a8e2f7", "#4aa9dc"], m.luck(i, 1)), at: [Math.sin(m.heading) * far + Math.cos(m.heading) * aside, 0.25 * Math.sin(now * 6.28) - 1.6 * now * now + (m.luck(i, 2) - 0.5) * 0.12, Math.cos(m.heading) * far - Math.sin(m.heading) * aside], size: lerp(0.2, 0.32, m.luck(i, 3)) * gone(now / 0.5, 0.75), tilt: Math.PI / 2 };
  }) },
  crumbs: { lasts: 0.8, particles: (m) => spray(m, { count: 11, lasts: 0.75, shape: "ball", colors: ["#dcb47e", "#b98242", "#f0d6a4"], scale: 0.085, up: 1.5, out: 1.5, falls: 4.2 }) },
  beam: { lasts: BEAM.lasts, particles: (m) => { const { strength } = beamAt(0, m.since); return [{ shape: "halo", color: LAMPLIGHT, at: [0, 0, 0], size: strength * m.size }]; } },
  glint: { lasts: 0.5, particles: (m) => { const k = m.since / 0.5; return [{ shape: "halo", color: GLOW, at: [0, 0, 0.3], size: 2.2 * Math.sin(Math.PI * Math.sqrt(k)) * m.size }, ...many(3, (i) => ({ shape: "star", color: i ? GOLD : "#fff6d8", at: [(i - 1) * 0.42 * m.size, (0.32 + (i % 2) * 0.2) * m.size, 0.35], size: (i % 2 ? 0.3 : 0.2) * Math.sin(Math.PI * k) * m.size, tilt: k * 1.5 }))]; } },
  /** Little sparks come from all sides, ever faster, and are gone where the magnet is. */
  magnet: { lasts: 2.8, particles: (m) => many(40, (i) => {
    const [now, life] = [m.since - i * 0.05, lerp(0.6, 0.85, m.luck(i))];
    const k = now / life;
    if (k <= 0 || k >= 1) return undefined;
    const [angle, up, far] = [m.luck(i, 1) * TAU + k * k * 1.3, lerp(-0.5, 1.2, m.luck(i, 2)), lerp(1.3, 2.3, m.luck(i, 3)) * (1 - k * k)];
    return { shape: i % 3 ? "star" : "dot", color: from([GOLD, "#ffe27a", "#ffb02e"], m.luck(i, 4)), at: [Math.cos(angle) * Math.cos(up) * far * m.size, Math.sin(up) * far * m.size, Math.sin(angle) * Math.cos(up) * far * m.size], size: (i % 3 ? lerp(0.17, 0.3, m.luck(i, 5)) : 0.1) * popped(now, 0.2) * (1 - 0.6 * k ** 4) * m.size, tilt: k * 5 + i };
  }) },
  sheep: { lasts: FLOCK * 0.75 + 1.4, particles: (m) => many(FLOCK, (i) => {
    const k = (m.since - i * 0.75) / 1.4;
    return k <= 0 || k >= 1 ? undefined : { shape: "sheep", color: "#fffdf6", at: [(k - 0.5) * 3.6 * m.size, (0.45 + 4 * k * (1 - k) * 2.2) * m.size, 0.25 * m.size], size: 0.85 * popped(k * 1.4, 0.2) * gone(k, 0.9) * m.size, tilt: (0.5 - k) * -0.9 };
  }) },
  /** Somebody very large says hello, too. */
  "wave-back": { lasts: 3.5, particles: (m) => { const [comes, goes] = [popped(m.since, 0.45), gone(m.since / 3.5, 0.9)]; return m.since >= 3.5 ? [] : [{ shape: "glove", color: "#e8604f", at: [0, (1 - comes * goes) * 1.6 * m.size, 0], size: 1.9 * Math.min(1, comes * goes + 0.01) * m.size, tilt: Math.sin(m.since * 6) * 0.32 * smooth((m.since - 0.4) / 0.3) }]; } },
  door: doorway("door"), "door-out": doorway("door-out"),
  dust: { lasts: 0.55, particles: (m) => many(6, (i) => {
    const k = m.since / lerp(0.38, 0.55, m.luck(i));
    if (k >= 1) return undefined;
    const angle = m.heading + Math.PI + (m.luck(i, 1) - 0.5) * 2.3;
    const out = (1 - (1 - k) ** 2) * lerp(0.2, 0.62, m.luck(i, 2));
    return { shape: "ball", color: from(["#efe0c2", "#dcc8a4"], m.luck(i, 3)), at: [Math.sin(angle) * out * m.size, (0.07 + k * 0.26 * m.luck(i, 4)) * m.size, Math.cos(angle) * out * m.size], size: lerp(0.15, 0.29, m.luck(i, 5)) * popped(m.since, 0.09) * (1 - k * k) * m.size };
  }) },
  sweat: { lasts: 0.8, particles: (m) => many(4, (i) => {
    const now = m.since - (i >> 1) * 0.16;
    const k = now / 0.55;
    const side = i % 2 ? 1 : -1;
    return k <= 0 || k >= 1 ? undefined : { shape: "drop", color: WATER, at: [side * (0.36 + k * 0.4) * m.size, (0.06 + k * 0.42 - k * k * 0.55) * m.size, 0.14], size: 0.19 * Math.sin(Math.PI * Math.min(1, k * 1.2 + 0.1)) * m.size, tilt: -side * 0.9 };
  }) },
  tears: { lasts: 0.95, particles: (m) => many(6, (i) => {
    const now = m.since - (i >> 1) * 0.11;
    const side = i % 2 ? 1 : -1;
    return now <= 0 || now >= 0.6 ? undefined : { shape: "drop", color: "#7fd0f5", at: [side * (0.2 + now * lerp(0.9, 1.5, m.luck(i))) * m.size, (now * 1.5 - 4.6 * now * now) * m.size, (0.34 + now * 0.35) * m.size], size: 0.18 * popped(now, 0.1) * m.size, tilt: side * (0.5 - now * 2) };
  }) },
  impact: { lasts: 0.8, particles: (m) => [...many(1, () => (m.since < 0.15 ? { shape: "spike", color: "#fff6d8", at: [0, 0.12 * m.size, 0.35], size: 1.25 * popped(m.since, 0.08) * m.size, tilt: m.luck(1) * TAU } : undefined)), ...many(14, (i) => { const k = m.since / 0.5; const out = (0.35 + (1 - (1 - k) ** 2) * 0.95) * m.size; return k >= 1 ? undefined : { shape: "ball", color: from([PUFF, "#e6d4b4"], m.luck(i)), at: [Math.cos(ANGLES(14, i)) * out, (0.1 + k * 0.16) * m.size, Math.sin(ANGLES(14, i)) * out * 0.8], size: lerp(0.26, 0.4, m.luck(i, 1)) * (1 - k * k) * m.size }; }), ...spray(m, { count: 6, lasts: 0.75, shape: "star", colors: [GOLD], scale: 0.25, up: 3, out: 3, falls: 3, spins: 10 })] },
  dizzy: { lasts: 1.6, particles: (m) => many(5, (i) => { const angle = m.since * 5.2 + ANGLES(5, i); return m.since >= 1.6 ? undefined : { shape: i % 2 ? "star" : "dot", color: i % 2 ? GOLD : "#ff9fb8", at: [Math.cos(angle) * 0.44 * m.size, (0.06 + Math.sin(angle * 2) * 0.04) * m.size, Math.sin(angle) * 0.44 * m.size], size: (i % 2 ? 0.23 : 0.12) * popped(m.since) * gone(m.since / 1.6, 0.85) * m.size, tilt: m.since * 4 }; }) },
  speed: { lasts: 0.26, particles: (m) => many(3, (i) => { const k = m.since / 0.26; const behind = 0.45 + k * 0.5 + m.luck(i) * 0.3; return k >= 1 ? undefined : { shape: "streak", color: "#fffaf0", at: [-Math.sin(m.heading) * behind * m.size, lerp(0.25, 1.5, (i + m.luck(i, 1)) / 3) * m.size, -Math.cos(m.heading) * behind * m.size], size: 0.62 * (1 - k) * m.size, tilt: 0, stretch: [Math.max(0.25, Math.abs(Math.sin(m.heading))), 0.45] }; }) },
  hit: { lasts: 0.7, particles: (m) => [
    ...(m.since < 0.2 ? [{ shape: "spike" as const, color: "#ff8a3c", at: [0, 0, 0.12] as const, size: 1.35 * popped(m.since, 0.06) * gone(m.since / 0.2, 0.7) * m.size, tilt: m.luck(1) * TAU }, { shape: "spike" as const, color: "#fff3b8", at: [0, 0, 0.16] as const, size: 0.85 * popped(m.since, 0.05) * gone(m.since / 0.2, 0.7) * m.size, tilt: m.luck(1) * TAU + 0.28 }] : []),
    ...many(9, (i) => { const k = (m.since - 0.03) / 0.3; const angle = ANGLES(9, i) + m.luck(2); const out = 0.55 + (1 - (1 - k) ** 3) * 0.75; return k <= 0 || k >= 1 ? undefined : { shape: "streak", color: i % 2 ? GOLD : "#fffaf0", at: [Math.cos(angle) * out * m.size, Math.sin(angle) * out * m.size, 0.12], size: 0.34 * (1 - k * k) * m.size, tilt: angle, stretch: [1.2, 0.7] }; }),
    ...spray(m, { count: 6, lasts: 0.65, shape: "star", colors: [GOLD, "#ff9f45"], scale: 0.3, up: 2.6, out: 3.4, falls: 3.2, spins: 12 }),
  ] },
  clap: { lasts: 0.45, particles: (m) => [...(m.since < 0.13 ? [{ shape: "spike" as const, color: "#fff3b8", at: [0, 0, 0.14] as const, size: 0.62 * popped(m.since, 0.05) * m.size, tilt: 0.3 }] : []), ...many(8, (i) => { const k = m.since / 0.34; const angle = ANGLES(8, i) + 0.2; const out = 0.26 + (1 - (1 - k) ** 3) * 0.42; return k >= 1 ? undefined : { shape: "streak", color: GOLD, at: [Math.cos(angle) * out * m.size, Math.sin(angle) * out * m.size, 0.12], size: 0.2 * (1 - k * k) * m.size, tilt: angle }; })] },
  splat: { lasts: 1.5, particles: (m) => [
    ...many(8, (i) => { const k = m.since / lerp(1, 1.45, m.luck(i)); const angle = ANGLES(8, i) + m.luck(i, 1); const out = i ? lerp(0.12, 0.34, m.luck(i, 2)) : 0; return k >= 1 ? undefined : { shape: "ball", color: from([PUFF, "#ffd9a0", "#f7c5c5"], m.luck(i, 3)), at: [Math.cos(angle) * out * m.size, (Math.sin(angle) * out - 0.34 * k * k * (1 + m.luck(i, 5))) * m.size, 0.1 + i * 0.004], size: lerp(0.24, 0.42, m.luck(i, 4)) * popped(m.since, 0.08) * gone(k, 0.8) * m.size, stretch: [1, 1 + 0.5 * k] }; }),
    ...spray(m, { count: 14, lasts: 0.7, shape: "ball", colors: [PUFF, "#ffd9a0", "#e58a8a"], scale: 0.15, up: 2.8, out: 3.6, falls: 4.6 }),
  ] },
  brawl: { lasts: 6, particles: (m) => {
    const [comes, goes] = [popped(m.since, 0.2), gone(m.since / m.lasts, 1 - 0.3 / m.lasts)];
    if (m.since >= m.lasts) return [];
    const shakes = Math.sin(m.since * 31) * 0.05;
    return [
      ...many(20, (i) => { const [angle, up] = [ANGLES(20, i) * 3 + m.since * (i % 2 ? 2.6 : -2.1), m.luck(i, 1)]; const rolls = 0.5 + 0.5 * Math.sin(m.since * lerp(7, 12, m.luck(i, 2)) + i * 2); const out = lerp(0.5, 0.98, m.luck(i, 3)) * Math.sqrt(1 - (up - 0.45) ** 2 * 1.6); return { shape: "ball", color: from([PUFF, PUFF, PUFF_SHADE, "#dccab0"], m.luck(i, 4)), at: [(Math.cos(angle) * out + shakes) * m.size, (0.2 + up * 1.25 + rolls * 0.12) * m.size, Math.sin(angle) * out * 0.7 * m.size], size: lerp(0.45, 0.82, rolls * 0.5 + m.luck(i, 5) * 0.5) * comes * goes * m.size }; }),
      ...many(10, (i) => { const every = 0.42; const now = m.since - i * (every / 10); const nth = Math.floor(now / every); const k = (now % every) / every; const angle = noise(nth * 3.7 + i * 9.1) * TAU; const out = 0.7 + k * 1; return now < 0 ? undefined : { shape: i % 3 ? "star" : "streak", color: i % 2 ? GOLD : "#ff8a3c", at: [Math.cos(angle) * out * m.size, (0.85 + Math.sin(angle) * out * 0.8) * m.size, 0.3], size: (i % 3 ? 0.3 : 0.42) * Math.sin(Math.PI * k) * goes * m.size, tilt: angle }; }),
      ...many(2, (i) => { const every = 0.7; const now = m.since - 0.2 - i * 0.35; const nth = Math.floor(now / every); const k = (now % every) / every; const side = noise(nth * 5.1 + i * 3.3) * 2 - 1; return now < 0 || k > 0.4 ? undefined : { shape: "spike", color: i ? "#fff3b8" : "#ff8a3c", at: [side * 0.8 * m.size, (0.6 + noise(nth + i * 7) * 0.9) * m.size, 0.75], size: 0.8 * popped(k * every, 0.06) * gone(k / 0.4, 0.6) * goes * m.size, tilt: nth }; }),
    ];
  } },
  boom: { lasts: 1.4, particles: (m) => [...many(1, () => (m.since < 0.16 ? { shape: "spike", color: "#fff0a8", at: [0, 0, 0], size: 2.3 * popped(m.since, 0.08) * m.size, tilt: 0.2 } : undefined)), ...cloud(m, { count: 20, lasts: 1.3, reach: 1.05, puff: 0.95, colors: [PUFF, "#cfc6c4", "#ffb35c"], rise: 0.6 }), ...spray(m, { count: 8, lasts: 0.8, shape: "star", colors: [GOLD, "#ff7a3c"], scale: 0.32, up: 4, out: 4.5, falls: 2.5, spins: 9 })] },
  twinkle: { lasts: 1, particles: (m) => many(9, (i) => { const now = m.since - m.luck(i, 3) * 0.45; const k = now / 0.5; const angle = ANGLES(9, i) + m.luck(i); return k <= 0 || k >= 1 ? undefined : { shape: "star", color: from(["#fff6d8", GOLD], m.luck(i, 1)), at: [Math.cos(angle) * lerp(0.4, 0.72, m.luck(i, 2)) * m.size, (m.luck(i, 4) * 1.5 - 0.75) * m.size, Math.sin(angle) * 0.4 * m.size], size: 0.27 * Math.sin(Math.PI * k) * m.size, tilt: k * 1.5 }; }) },
};

const seeds = new Map<string, number>();
const seedFor = (key: string) => { let seed = seeds.get(key); if (seed === undefined) { if (seeds.size > 600) seeds.clear(); seeds.set(key, (seed = [...key].reduce((sum, letter) => (sum * 33 + letter.charCodeAt(0)) % 9973, 5))); } return seed; };
export const lastsFor = (burst: EffectKind) => RECIPES[burst].lasts;
/** Every particle of an effect at its moment, on the map. */
export const particlesOf = ({ key, burst, at: [x, y, z], since, size = 1, heading = 0, lasts: wanted }: Effect3): readonly Particle[] => {
  const { lasts, particles } = RECIPES[burst];
  if (since < 0 || since >= lasts) return [];
  const seed = seedFor(key);
  return particles({ since, lasts: wanted ?? lasts, size, heading, luck: (i, salt = 0) => noise(seed + i * 1.618 + salt * 37.7) }).map((one) => ({ ...one, at: [x + one.at[0], y + one.at[1], z + one.at[2]] }));
};
interface Glow { readonly at: Triple; readonly color: string; readonly strength: number; /** Metres. */ readonly reaches: number }
const LIGHTS_THE_STREET = 60;
/** How brightly fireworks, flashes, beams and open doors light up what is around them, and from where. */
const glowOf = (effects: readonly Effect3[]): Glow | undefined => effects.flatMap(({ key, burst, at, since, size = 1, heading = 0 }): readonly Glow[] => {
  if (burst === "beam") { const now = beamAt(heading, since); return since < 0 || since >= BEAM.lasts ? [] : [{ at: [at[0] + Math.sin(now.heading) * 2.8 * size, at[1] + 0.4 * size, at[2] + Math.cos(now.heading) * 2.8 * size], color: LAMPLIGHT, strength: 0.2 * now.strength, reaches: 5 }]; }
  if (burst === "door" || burst === "door-out") { const { open, ahead } = doorAt(burst, since); return since < 0 || since >= DOORS[burst].lasts || !open ? [] : [{ at: [at[0] + Math.sin(heading) * (ahead - 0.5) * size, at[1] + 1.2 * size, at[2] + Math.cos(heading) * (ahead - 0.5) * size], color: LAMPLIGHT, strength: 0.18 * open, reaches: 5 }]; }
  if (burst === "sparks" || burst === "boom") return since >= 0 && since < 0.3 ? [{ at: [at[0], at[1] + 0.5, at[2] + 1] as Triple, color: "#ffd98a", strength: 0.35 * (1 - since / 0.3), reaches: LIGHTS_THE_STREET }] : [];
  if (burst !== "fireworks") return [];
  const seed = seedFor(key);
  const luck = (i: number, salt = 0) => noise(seed + i * 1.618 + salt * 37.7);
  return Array.from({ length: SHELLS }, (_, i) => shellAt(i, luck)).filter(({ bursts }) => since >= bursts && since < bursts + 1.1).map((shell) => ({ at: [at[0] + shell.x, at[1] + shell.y, at[2] + shell.z + 2] as Triple, color: shell.color, strength: (1 - (since - shell.bursts) / 1.1) ** 2, reaches: LIGHTS_THE_STREET }));
}).sort((a, b) => b.strength - a.strength)[0];

/** Where each shape is drawn on the sheet, in cells of so many pixels. A shape of size 1 fills this much of its cell. */
const [CELL, ACROSS, FILLS] = [160, 5, 0.7];
type Pen = CanvasRenderingContext2D;
/** Black is the ink around a shape, blue the ink within it, and lighter greys are its colour and its shade. */
const [OUTER, INNER, FULL, SHADED] = ["#000000", "#0000ff", "#ffffff", "#a0a0a0"];
const INK_WIDTH = 0.075;
const polygon = (points: readonly (readonly [number, number])[]) => { const path = new Path2D(); points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y))); path.closePath(); return path; };
const rays = (count: number, inner: number) => polygon(Array.from({ length: count * 2 }, (_, i) => { const [far, angle] = [i % 2 ? inner : 0.5, (i / count) * Math.PI - Math.PI / 2]; return [Math.cos(angle) * far, Math.sin(angle) * far] as const; }));
const filled = (path: Path2D, shade?: Path2D, line = INK_WIDTH) => (pen: Pen) => {
  if (line) { pen.strokeStyle = OUTER; pen.lineWidth = line * 2; pen.stroke(path); }
  pen.fillStyle = shade ? SHADED : FULL; pen.fill(path);
  if (shade) { pen.save(); pen.clip(path); pen.fillStyle = FULL; pen.fill(shade); pen.restore(); }
};
const brushed = (width: number, ...paths: readonly Path2D[]) => (pen: Pen) => { for (const [color, by] of [[OUTER, width + INK_WIDTH * 2], [FULL, width]] as const) { pen.strokeStyle = color; pen.lineWidth = by; for (const path of paths) pen.stroke(path); } };
const round = (x: number, y: number, radius: number) => { const path = new Path2D(); path.arc(x, y, radius, 0, TAU); return path; };
const HEART = "M0 .47C-.63 .06-.56-.45-.26-.45-.1-.45 0-.33 0-.23 0-.33 .1-.45 .26-.45 .56-.45 .63 .06 0 .47Z";
const DROP = "M0-.5C.1-.22 .32-.04 .32 .18 .32 .6-.32 .6-.32 .18-.32-.04-.1-.22 0-.5Z";
const drawings = (): Record<Shape, (pen: Pen) => void> => ({
  ball: filled(round(0, 0, 0.5), round(-0.07, -0.09, 0.47), 0.045),
  heart: filled(new Path2D(HEART), round(-0.1, -0.12, 0.47)),
  star: filled(rays(5, 0.25), round(-0.1, -0.1, 0.42)), spike: filled(rays(11, 0.29)),
  drop: filled(new Path2D(DROP), round(-0.06, 0.05, 0.31)),
  coin: (pen) => { filled(round(0, 0, 0.48), round(-0.06, -0.07, 0.46))(pen); pen.strokeStyle = INNER; pen.lineWidth = 0.07; pen.stroke(new Path2D("M.15-.16C.05-.27-.17-.22-.15-.09-.13 .04 .16-.02 .16 .11 .16 .25-.08 .27-.17 .15M0-.3V.32")); },
  bill: (pen) => { filled(polygon([[-0.5, -0.27], [0.5, -0.27], [0.5, 0.27], [-0.5, 0.27]]))(pen); pen.strokeStyle = INNER; pen.lineWidth = 0.05; pen.stroke(round(0, 0, 0.14)); pen.strokeRect(-0.4, -0.18, 0.8, 0.36); },
  note: (pen) => {
    const [head, stem] = [new Path2D(), new Path2D("M.03 .3V-.42C.1-.24 .34-.2 .3 .06")];
    head.ellipse(-0.12, 0.31, 0.17, 0.13, -0.35, 0, TAU);
    for (const [color, by] of [[OUTER, INK_WIDTH * 2], [FULL, 0]] as const) { pen.strokeStyle = pen.fillStyle = color; pen.lineWidth = 0.1 + by; pen.stroke(stem); if (by) { pen.lineWidth = by; pen.stroke(head); } pen.fill(head); }
  },
  question: brushed(0.19, new Path2D("M-.2-.2C-.22-.5 .24-.5 .22-.2 .2-.02 .02-.04 .01 .14"), new Path2D("M.01 .4V.41")),
  exclamation: (pen) => { filled(polygon([[-0.13, -0.47], [0.13, -0.47], [0.075, 0.13], [-0.075, 0.13]]))(pen); filled(round(0, 0.35, 0.105))(pen); },
  zed: brushed(0.17, new Path2D("M-.28-.32H.28L-.28 .32H.28")),
  anger: brushed(0.13, new Path2D("M-.12-.46C-.1-.2-.2-.1-.46-.12"), new Path2D("M.12-.46C.1-.2 .2-.1 .46-.12"), new Path2D("M-.12 .46C-.1 .2-.2 .1-.46 .12"), new Path2D("M.12 .46C.1 .2 .2 .1 .46 .12")),
  streak: filled(polygon([[-0.5, 0], [-0.1, -0.085], [0.42, -0.1], [0.5, 0], [0.42, 0.1], [-0.1, 0.085]]), undefined, 0),
  square: filled(polygon([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]), undefined, 0), dot: filled(round(0, 0, 0.5), undefined, 0),
  glove: (pen) => { filled(new Path2D("M-.17 .28C-.2 .1-.3 .04-.4-.1-.47-.22-.33-.3-.25-.18L-.17-.09-.2-.36C-.2-.48-.07-.49-.06-.37L-.03-.17-.02-.42C-.01-.53 .12-.53 .12-.42L.1-.17 .17-.36C.21-.47 .33-.43 .3-.31L.23 .06C.2 .16 .19 .2 .18 .28Z"), round(-0.08, -0.06, 0.4), 0.03)(pen); filled(polygon([[-0.22, 0.28], [0.23, 0.28], [0.25, 0.46], [-0.24, 0.46]]), undefined, 0.03)(pen); },
  sheep: (pen) => {
    for (const x of [-0.2, -0.05, 0.1, 0.24]) { pen.fillStyle = OUTER; pen.fillRect(x - 0.04, 0.12, 0.08, 0.32); }
    const wool = new Path2D();
    for (const [x, y, r] of [[-0.24, 0.02, 0.2], [-0.08, -0.12, 0.2], [0.12, -0.12, 0.19], [0.22, 0.04, 0.19], [0, 0.1, 0.2], [-0.12, 0.12, 0.17], [0.14, 0.13, 0.16]] as const) { wool.moveTo(x + r, y); wool.arc(x, y, r, 0, TAU); }
    filled(wool, round(-0.06, -0.12, 0.38))(pen);
    pen.fillStyle = OUTER; pen.beginPath(); pen.ellipse(0.39, -0.12, 0.12, 0.16, -0.35, 0, TAU); pen.fill();
    pen.fillStyle = FULL; pen.fill(round(0.41, -0.16, 0.045)); filled(round(0.3, -0.27, 0.1))(pen);
  },
  halo: (pen) => { const light = pen.createRadialGradient(0, 0, 0, 0, 0, 0.5); light.addColorStop(0, "#ffffff"); light.addColorStop(0.14, "#6a6a6a"); light.addColorStop(0.5, "#141414"); light.addColorStop(1, "#000000"); pen.fillStyle = light; pen.fill(round(0, 0, 0.5)); },
});
const drawSheet = () => {
  const canvas = Object.assign(document.createElement("canvas"), { width: CELL * ACROSS, height: CELL * ACROSS });
  const pen = canvas.getContext("2d")!;
  pen.lineJoin = pen.lineCap = "round";
  const drawn = drawings();
  SHAPES.forEach((shape, i) => { pen.save(); pen.translate(((i % ACROSS) + 0.5) * CELL, (Math.floor(i / ACROSS) + 0.5) * CELL); pen.scale(CELL * FILLS, CELL * FILLS); drawn[shape](pen); pen.restore(); });
  const sheet = new THREE.CanvasTexture(canvas);
  sheet.generateMipmaps = true; sheet.minFilter = THREE.LinearMipmapLinearFilter; sheet.anisotropy = 4;
  return sheet;
};

const VERTEX = `attribute vec2 cell; attribute vec3 tint; uniform float behind; varying vec2 on; varying vec3 paint;
void main() { on = (uv + cell) / ${ACROSS}.; paint = tint; vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.); p.xyz *= 1. + behind * length(instanceMatrix[0].xyz) / max(1., -p.z); gl_Position = projectionMatrix * p; }`;
/** The ink lies a little behind the colours, so that puffs that touch have one line around all of them. */
const PASSES = {
  ink: { behind: 0.35, fragment: "float edge = texture2D(sheet, on).a; float shown = clamp((edge - .5) / max(fwidth(edge), .001) + .5, 0., 1.); if (shown < .04) discard; gl_FragColor = vec4(ink, shown);" },
  color: { behind: 0, fragment: "vec4 drawn = texture2D(sheet, on); float edge = max(drawn.g, drawn.b * .6) * drawn.a; float shown = clamp((edge - .3) / max(fwidth(edge), .001) + .5, 0., 1.); if (shown < .04) discard; gl_FragColor = vec4(drawn.b > drawn.g + .4 ? ink : paint * (drawn.g < .8 ? .78 : 1.), shown);" },
  light: { behind: 0, fragment: "gl_FragColor = vec4(paint * texture2D(sheet, on).g, 1.);" },
} as const;
type Pass = keyof typeof PASSES;
const MOST_PARTICLES = 2600;
const INK = "#2b1628";
const GLOWS = 26;

export const createEffects = (scene: THREE.Scene, { still = false }: { /** The beam does not go round. */ readonly still?: boolean } = {}) => {
  const contraptions = createContraptions(scene, { still });
  const sheet = drawSheet();
  const quad = new THREE.PlaneGeometry(1 / FILLS, 1 / FILLS);
  const layers = (Object.keys(PASSES) as Pass[]).map((pass) => {
    const material = new THREE.ShaderMaterial({
      uniforms: { sheet: { value: sheet }, ink: { value: new THREE.Color(INK) }, behind: { value: PASSES[pass].behind } }, vertexShader: VERTEX, side: THREE.DoubleSide,
      fragmentShader: `uniform sampler2D sheet; uniform vec3 ink; varying vec2 on; varying vec3 paint; void main() { ${PASSES[pass].fragment}\n#include <colorspace_fragment>\n}`,
      ...(pass === "light" ? { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false } : { alphaToCoverage: true }),
    });
    const most = pass === "light" ? 64 : MOST_PARTICLES;
    const geometry = quad.clone();
    const [cell, tint] = [new THREE.InstancedBufferAttribute(new Float32Array(most * 2), 2), new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3)];
    geometry.setAttribute("cell", cell).setAttribute("tint", tint);
    const mesh = new THREE.InstancedMesh(geometry, material, most);
    mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false;
    scene.add(mesh);
    return { pass, mesh, cell, tint, most };
  });
  /** Always there, because a light that comes and goes makes every material start anew. */
  const light = new THREE.PointLight("#fff", 0, LIGHTS_THE_STREET, 1.1);
  scene.add(light);
  const [matrix, place, turn, own, size, color, facing] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Color(), new THREE.Vector3()];
  const euler = new THREE.Euler();
  const FORWARD = new THREE.Vector3(0, 0, 1);
  return {
    show: (effects: readonly Effect3[], lens: THREE.Camera) => {
      for (const { mesh } of layers) mesh.count = 0;
      for (const { shape, at, size: scale, color: hex, tilt = 0, tumble, stretch = [1, 1] } of effects.flatMap(particlesOf)) {
        if (scale < 0.004) continue;
        turn.copy(lens.quaternion);
        let lit = 1;
        if (tumble) { turn.setFromEuler(euler.set(...tumble)); lit = 0.72 + 0.28 * Math.abs(facing.copy(FORWARD).applyQuaternion(turn).z); } else turn.multiply(own.setFromAxisAngle(FORWARD, tilt));
        matrix.compose(place.set(...at), turn, size.set(scale * stretch[0], scale * stretch[1], scale));
        color.set(hex).multiplyScalar(lit);
        const nth = SHAPES.indexOf(shape);
        for (const { pass, mesh, cell, tint, most } of layers) {
          if (pass === "light" ? shape !== "halo" : shape === "halo" || (pass === "ink" && BARE.has(shape))) continue;
          const i = mesh.count;
          if (i >= most) continue;
          mesh.count++;
          mesh.setMatrixAt(i, matrix); cell.setXY(i, nth % ACROSS, ACROSS - 1 - Math.floor(nth / ACROSS)); tint.setXYZ(i, color.r, color.g, color.b);
        }
      }
      for (const { mesh, cell, tint } of layers) { mesh.visible = mesh.count > 0; if (mesh.visible) mesh.instanceMatrix.needsUpdate = cell.needsUpdate = tint.needsUpdate = true; }
      const glow = glowOf(effects);
      light.intensity = glow ? glow.strength * GLOWS : 0;
      if (glow) { light.position.set(...glow.at); light.color.set(glow.color); light.distance = glow.reaches; }
      contraptions.show(effects);
    },
    close: () => { contraptions.close(); for (const { mesh } of layers) { mesh.removeFromParent(); mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); } light.removeFromParent(); sheet.dispose(); quad.dispose(); },
  };
};
