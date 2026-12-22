/** Paper puppets: the shared costume pieces on this look's own body, with a face glued on the front. */
import { COLORS } from "../../colors.ts";
import { scaled, type Block } from "../../design/block.ts";
import { bodyBlocks, headBlocks, headTopOf } from "../../design/costume.ts";
import { faceSpotOf, type ThingDesign } from "../../design/thing.ts";
import type { Performer } from "../../director.ts";
import { compose, rotateX, translate, type Transform, type Vec2 } from "../../geometry.ts";
import { PALETTE as P } from "../../palette.ts";
import { armTransform, bodyTransform, headTransform, type Expression, type Physique } from "../../pose.ts";
import { box, ellipse, folded, rect, type DecalShape, type Solid } from "./solids.ts";

const LEG = 0.42;
const TORSO = { w: 0.64, h: 0.6, d: 0.36 };
const HEAD = { w: 0.78, h: 0.7, d: 0.66 };
export const PAPER_PHYSIQUE: Physique = {
  hip: LEG, neck: LEG + TORSO.h + 0.015, headWidth: HEAD.w, headHeight: HEAD.h, shoulder: 0.56,
  armJoint: [TORSO.w / 2 + 0.105, LEG + TORSO.h - 0.06], armLength: 0.5, highestReach: 1.5, headGrowth: 0.6, crownOf: headTopOf,
};

const mouthShapes = ({ mouth, mouthOpen }: Expression): DecalShape[] => {
  const y = -0.17;
  if (mouthOpen > 0.05) {
    const h = 0.03 + mouthOpen * 0.11;
    return [
      { points: ellipse(0, y + 0.02, 0.1, h, 14, Math.PI, Math.PI * 2), color: P.ink },
      { points: ellipse(0, y + 0.02 - h * 0.68, 0.055, h * 0.26, 10), color: P.coral },
    ];
  }
  switch (mouth) {
    case "round": return [{ points: ellipse(0, y, 0.055, 0.07), color: P.ink }];
    case "flat": return [{ points: rect(0, y, 0.17, 0.028), color: P.ink }];
    case "grin": return [
      { points: ellipse(0, y + 0.05, 0.17, 0.13, 16, Math.PI, Math.PI * 2), color: P.ink },
      { points: [[-0.145, y + 0.045], [-0.125, y + 0.005], [0.125, y + 0.005], [0.145, y + 0.045]], color: P.cream },
    ];
    default: {
      const direction = mouth === "smile" ? -1 : 1;
      const arc = Array.from({ length: 9 }, (_, i): Vec2 => {
        const k = i / 4 - 1;
        return [k * 0.11, y + direction * (1 - k * k) * 0.05];
      });
      return arc.slice(1).map((p, i) => {
        const q = arc[i]!;
        return { points: [[q[0] - 0.004, q[1] - 0.014], [p[0] + 0.004, p[1] - 0.014], [p[0] + 0.004, p[1] + 0.014], [q[0] - 0.004, q[1] + 0.014]] as Vec2[], color: P.ink };
      });
    }
  }
};

const faceShapes = (e: Expression, brows: string): DecalShape[] => {
  const eye = (side: -1 | 1): DecalShape[] => {
    const cx = side * 0.165;
    const cy = 0.04;
    const open = e.eyeOpen;
    const ry = 0.098 * open;
    if (open < 0.15) return [{ points: rect(cx, cy - 0.02, 0.14, 0.024), color: P.ink }];
    return [
      { points: ellipse(cx, cy, 0.082, ry), color: P.cream },
      { points: ellipse(cx + e.gaze[0] * 0.034, cy + e.gaze[1] * 0.034, 0.043, Math.min(0.056, ry * 0.8)), color: P.ink },
      { points: ellipse(cx + e.gaze[0] * 0.034 + 0.015, cy + e.gaze[1] * 0.034 + 0.02, 0.013, 0.013, 8), color: P.cream },
    ];
  };
  const brow = (side: -1 | 1): DecalShape => {
    const y = 0.185 + e.browRaise * 0.05;
    const inner = 0.01 + e.browTilt * 0.028;
    return { points: side < 0
      ? [[-0.25, y - inner], [-0.09, y + inner], [-0.09, y + inner + 0.034], [-0.25, y - inner + 0.034]]
      : [[0.09, y + inner], [0.25, y - inner], [0.25, y - inner + 0.034], [0.09, y + inner + 0.034]], color: brows };
  };
  const cheek = (side: -1 | 1): DecalShape => ({ points: ellipse(side * 0.285, -0.1, 0.05, 0.034), color: P.pink });
  return [cheek(-1), cheek(1), ...eye(-1), ...eye(1), brow(-1), brow(1), ...mouthShapes(e)];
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

const limbs = ({ role, pose }: Performer): Solid[] => {
  const { character, build } = role;
  const [skin, top, legs] = [COLORS[character.skin], COLORS[character.top], COLORS[character.legs]];
  const root = bodyTransform(pose);
  const slim = role.alive ? 0.65 : 1;
  return ([-1, 1] as const).flatMap((side) => {
    const arm = armTransform(build, pose, side);
    return [
      box(0.27 * slim, LEG - SLIVER, 0.3 * slim, legs, compose(root, translate(side * 0.16, LEG, 0), rotateX(-pose.legs[side < 0 ? 0 : 1]), translate(0, -LEG / 2, 0))),
      box(0.19 * slim, 0.42, 0.24 * slim, top, compose(arm, translate(0, -0.17, 0))),
      box(0.17 * slim, 0.13, 0.21 * slim, skin, compose(arm, translate(0, -0.45, 0))),
    ];
  });
};
const enlarged = (shapes: readonly DecalShape[], k: number): DecalShape[] => shapes.map(({ points, color }) => ({ color, points: points.map(([x, y]): Vec2 => [x * k, y * k]) }));
/** The face is drawn for a head this wide, then resized for whatever wears it. */
const FACE_WIDTH = 0.7;
const livingThing = (alive: ThingDesign, head: Transform, expression: Expression): Solid[] => {
  const { x, y, z, size } = faceSpotOf(alive);
  const mask = box(size, size, 0.004, P.ink, compose(head, translate(x, y, z)), { decals: enlarged(faceShapes(expression, P.ink), size / FACE_WIDTH) });
  return [...alive.blocks.map((block) => folded(block, head)), { ...mask, invisible: true }];
};

export const figure = (performer: Performer): Solid[] => {
  const { role: { character, build, alive }, pose } = performer;
  const root = bodyTransform(pose);
  const head = headTransform(build, pose);
  if (alive) return [...limbs(performer), ...livingThing(alive, head, pose.expression)];
  const torso = compose(root, translate(0, LEG, 0));
  const brows = character.hair === "none" ? P.ink : COLORS[character.hairColor];
  return [
    ...limbs(performer),
    box(TORSO.w, TORSO.h, TORSO.d, COLORS[character.top], compose(torso, translate(0, TORSO.h / 2, 0))),
    ...scaled(bodyBlocks(character), TORSO.w, TORSO.h, TORSO.d).flatMap((b) => wrappedAround(b, TORSO)).map((b) => folded(b, torso)),
    box(HEAD.w, HEAD.h, HEAD.d, COLORS[character.skin], compose(head, translate(0, HEAD.h / 2, 0)), { decals: faceShapes(pose.expression, brows) }),
    ...scaled(headBlocks(character), HEAD.w, HEAD.h, HEAD.d).flatMap((b) => wrappedAround(b, HEAD)).map((b) => folded(b, head)),
  ];
};
