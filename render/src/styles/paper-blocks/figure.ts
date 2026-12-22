/** Paper puppets: the shared costume pieces on this look's own body, with a face glued on the front. */
import { COLORS, shade } from "../../colors.ts";
import { scaled, type Block } from "../../design/block.ts";
import { bodyBlocks, headBlocks, headTopOf } from "../../design/costume.ts";
import { faceSpotOf, type ThingDesign } from "../../design/thing.ts";
import type { Performer } from "../../director.ts";
import { compose, rotateX, rotateY, translate, type Transform, type Vec2 } from "../../geometry.ts";
import { PALETTE as P } from "../../palette.ts";
import { armTransform, bodyTransform, CROUCH_DEPTH, headTransform, type Physique } from "../../pose.ts";
import { faceShapes, swapLift } from "./face.ts";
import { mixed, toRgb } from "./light.ts";
import { box, folded, type DecalShape, type Solid } from "./solids.ts";

const LEG = 0.42;
const TORSO = { w: 0.64, h: 0.6, d: 0.36 };
const HEAD = { w: 0.78, h: 0.7, d: 0.66 };
export const PAPER_PHYSIQUE: Physique = {
  hip: LEG, neck: LEG + TORSO.h + 0.015, headWidth: HEAD.w, headHeight: HEAD.h, shoulder: 0.56,
  armJoint: [TORSO.w / 2 + 0.105, LEG + TORSO.h - 0.06], armLength: 0.5, highestReach: 1.5, headGrowth: 0.6, crownOf: headTopOf,
};

const SLIVER = 0.004;
/** Paper can't pass through paper: what is left of a block after cutting away the part inside a w x h x d body standing on y = 0. */
const wrappedAround = (block: Block, { w, h, d }: typeof HEAD): Block[] => {
  if (block.shape !== "box" || block.tilt) return [block];
  const x0 = block.x - block.width / 2;
  let [x1, y0, y1, z0, z1] = [block.x + block.width / 2, block.y, block.y + block.height, block.z - block.depth / 2, block.z + block.depth / 2];
  if (x1 <= -w / 2 || x0 >= w / 2 || y1 <= 0 || y0 >= h || z1 <= -d / 2 || z0 >= d / 2) return [block];
  const parts: Block[] = [];
  const keep = (a: readonly [number, number, number, number, number, number]) => {
    const [width, height, depth] = [a[1] - a[0], a[3] - a[2], a[5] - a[4]];
    const isFront = a[5] === block.z + block.depth / 2 && width === block.width && height === block.height;
    if (Math.min(width, height, depth) > SLIVER) parts.push({ ...block, width, height, depth, x: (a[0] + a[1]) / 2, y: a[2], z: (a[4] + a[5]) / 2, panels: isFront ? block.panels : [] });
  };
  if (y1 > h) { keep([x0, x1, h + SLIVER, y1, z0, z1]); y1 = h; }
  if (y0 < 0) { keep([x0, x1, y0, -SLIVER, z0, z1]); y0 = 0; }
  if (z1 > d / 2) { keep([x0, x1, y0, y1, d / 2 + SLIVER, z1]); z1 = d / 2; }
  if (z0 < -d / 2) { keep([x0, x1, y0, y1, z0, -d / 2 - SLIVER]); z0 = -d / 2; }
  if (x1 > w / 2) { keep([w / 2 + SLIVER, x1, y0, y1, z0, z1]); x1 = w / 2; }
  if (x0 < -w / 2) keep([x0, -w / 2 - SLIVER, y0, y1, z0, z1]);
  const volume = (b: Block) => b.width * b.height * b.depth;
  const biggest = Math.max(...parts.map(volume));
  return parts.filter((part) => volume(part) > biggest * 0.12);
};

const LEG_SIZE = { w: 0.27, d: 0.3 };
const SHOE = { w: 0.29, h: 0.09, d: 0.37 };
/** A leg that is not folded is one piece of card. */
const FOLDED = 0.05;
/** The foot stays where it was planted, and a crouch folds the leg at the knee, forwards and a little outwards. */
const leg = (standing: Transform, side: -1 | 1, swing: number, crouch: number, slim: number, color: string): Solid[] => {
  const drop = LEG * CROUCH_DEPTH * crouch;
  const [forward, down] = [Math.sin(swing) * LEG, Math.cos(swing) * LEG - drop];
  const reach = Math.min(LEG, Math.hypot(forward, down));
  const towardsFoot = Math.atan2(forward, down);
  const knee = Math.acos(reach / LEG);
  const hip = compose(standing, translate(side * 0.16, LEG - drop, 0));
  const foot = compose(standing, translate(side * 0.16, LEG, 0), rotateX(-swing), translate(0, SHOE.h / 2 - LEG, 0.03));
  const shoe = box(SHOE.w * slim, SHOE.h, SHOE.d * slim, shade(color, 0.62), foot);
  if (knee < FOLDED) {
    const length = reach - SHOE.h;
    return [box(LEG_SIZE.w * slim, length - SLIVER, LEG_SIZE.d * slim, color, compose(hip, rotateX(-towardsFoot), translate(0, -length / 2, 0))), shoe];
  }
  const half = LEG / 2;
  const splayed = compose(hip, rotateY(side * knee * 0.35));
  const thigh = compose(splayed, rotateX(-(towardsFoot + knee)));
  const shin = compose(thigh, translate(0, -half, 0), rotateX(2 * knee));
  const depth = LEG_SIZE.d * slim * (1 - 0.3 * knee);
  return [box(LEG_SIZE.w * slim * 0.94, half - SHOE.h * 0.5, depth, color, compose(shin, translate(0, SHOE.h * 0.25 - half / 2, 0))), box(LEG_SIZE.w * slim, half, depth, color, compose(thigh, translate(0, -half / 2, 0))), shoe];
};

const SLEEVE = { w: 0.19, d: 0.24, top: 0.04, end: 0.38 };
const HAND = { w: 0.17, h: 0.13, d: 0.21, y: 0.45 };
/** An arm folds along a crease halfway down, where `handAt` expects it. */
const arm = (shoulder: Transform, elbow: number, slim: number, sleeve: string, skin: string): Solid[] => {
  const crease = PAPER_PHYSIQUE.armLength / 2;
  const forearm = compose(shoulder, translate(0, -crease, 0), rotateX(-elbow));
  const [w, d] = [SLEEVE.w * slim, SLEEVE.d * slim];
  const hand = box(HAND.w * slim, HAND.h, HAND.d * slim, skin, compose(forearm, translate(0, crease - HAND.y, 0)));
  if (Math.abs(elbow) < FOLDED) return [box(w, SLEEVE.top + SLEEVE.end, d, sleeve, compose(shoulder, translate(0, (SLEEVE.top - SLEEVE.end) / 2, 0))), hand];
  const cuff = SLEEVE.end - crease;
  return [box(w, SLEEVE.top + crease, d, sleeve, compose(shoulder, translate(0, (SLEEVE.top - crease) / 2, 0))), box(w * 0.96, cuff, d * 0.96, sleeve, compose(forearm, translate(0, -cuff / 2, 0))), hand];
};

const limbs = ({ role: { character, build, alive }, pose }: Performer): Solid[] => {
  const standing = bodyTransform(build, { ...pose, crouch: 0 });
  const slim = alive ? 0.65 : 1;
  return ([-1, 1] as const).flatMap((side) => {
    const s = side < 0 ? 0 : 1;
    return [...leg(standing, side, pose.legs[s], pose.crouch, slim, COLORS[character.legs]), ...arm(armTransform(build, pose, side), pose.elbows[s], slim, COLORS[character.top], COLORS[character.skin])];
  });
};
const enlarged = (shapes: readonly DecalShape[], k: number): DecalShape[] => shapes.map(({ points, ...shape }) => ({ ...shape, points: points.map(([x, y]): Vec2 => [x * k, y * k]) }));
const blend = (a: string, b: string, k: number) => `#${mixed(toRgb(a), toRgb(b), k).map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
/** Paper darker than this hides ink. */
const DARK_PAPER = 105;
const isDark = (hex: string) => { const [r, g, b] = toRgb(hex); return 0.299 * r + 0.587 * g + 0.114 * b < DARK_PAPER; };
/** The face is drawn for a head this wide, then resized for whatever wears it. */
const FACE_WIDTH = 0.7;
const livingThing = (alive: ThingDesign, head: Transform, face: readonly DecalShape[]): Solid[] => {
  const { x, y, z, size } = faceSpotOf(alive);
  const mask = box(size, size, 0.004, P.ink, compose(head, translate(x, y, z)), { decals: enlarged(face, size / FACE_WIDTH) });
  return [...alive.blocks.map((block) => folded(block, head)), { ...mask, invisible: true }];
};

/** `sinceSwap` is how long ago this face was glued on, in seconds. */
export const figure = (performer: Performer, sinceSwap: number): Solid[] => {
  const { role: { character, build, alive, seed }, pose, mood } = performer;
  const root = bodyTransform(build, pose);
  const head = headTransform(build, pose);
  const skin = COLORS[character.skin];
  const ground = alive ? faceSpotOf(alive).color : skin;
  const brows = alive || character.hair === "none" ? P.ink : COLORS[character.hairColor];
  const face = faceShapes(pose.expression, { mood, seed, brows, blush: blend(ground, P.coral, 0.42), edge: isDark(ground) ? blend(ground, P.cream, 0.4) : undefined, lift: swapLift(sinceSwap) });
  if (alive) return [...limbs(performer), ...livingThing(alive, head, face)];
  const torso = compose(root, translate(0, LEG, 0));
  return [
    ...limbs(performer),
    box(TORSO.w, TORSO.h, TORSO.d, COLORS[character.top], compose(torso, translate(0, TORSO.h / 2, 0))),
    ...scaled(bodyBlocks(character), TORSO.w, TORSO.h, TORSO.d).flatMap((b) => wrappedAround(b, TORSO)).map((b) => folded(b, torso)),
    box(HEAD.w, HEAD.h, HEAD.d, skin, compose(head, translate(0, HEAD.h / 2, 0)), { decals: face }),
    ...scaled(headBlocks(character), HEAD.w, HEAD.h, HEAD.d).flatMap((b) => wrappedAround(b, HEAD)).map((b) => folded(b, head)),
  ];
};
