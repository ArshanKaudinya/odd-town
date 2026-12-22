/** Bendy arms and legs with hands that gesture and shoes that stand on the floor. */
import type { Vec2 } from "../../geometry.ts";
import type { Grasp } from "./nuance.ts";
import { ellipse, INK, mix, shadowOf, smoothed, type Pen } from "./pen.ts";
import type { Arm, Bearing, Leg } from "./skeleton.ts";

const LIMB = 0.046;
const LIMB_INK = 0.013;
export const limbColor = (color: string) => mix(shadowOf(color, 0.3), INK, 0.12);

/** Straight strokes with round ends, and round palms: [from, to, width]. Fingers point up and the thumb is on the right. */
type Stroke = readonly [Vec2, Vec2, number];
const PALM: Stroke = [[0, 0.018], [0, 0.034], 0.074];
const HANDS: Record<Grasp, readonly Stroke[]> = {
  relaxed: [PALM, [[-0.012, 0.04], [-0.008, 0.082], 0.036], [[0.014, 0.04], [0.016, 0.078], 0.034], [[0.03, 0.022], [0.048, 0.05], 0.024]],
  open: [PALM, [[-0.02, 0.045], [-0.05, 0.1], 0.027], [[0, 0.05], [0, 0.116], 0.028], [[0.018, 0.046], [0.046, 0.1], 0.027], [[0.026, 0.018], [0.075, 0.036], 0.026]],
  point: [PALM, [[-0.004, 0.045], [-0.004, 0.142], 0.027], [[0.012, 0.03], [0.03, 0.054], 0.03]],
  fist: [[[-0.012, 0.03], [0.012, 0.03], 0.084], [[0.028, 0.012], [0.008, 0.026], 0.024]],
};
/** Creases that tell folded fingers apart. */
const CREASES: Partial<Record<Grasp, readonly (readonly [Vec2, Vec2])[]>> = {
  point: [[[-0.024, 0.05], [0.014, 0.05]]],
  fist: [[[-0.026, 0.05], [-0.024, 0.034]], [[-0.006, 0.056], [-0.005, 0.04]], [[0.014, 0.053], [0.014, 0.04]]],
};

const drawHand = (pen: Pen, { end, heading, closer, side }: Arm, grasp: Grasp, color: string, { facing }: Bearing) => {
  const thumb = side * (facing < 0 ? -1 : 1) * (Math.abs(heading) > Math.PI / 2 ? 1 : -1);
  pen.within(end, heading, closer, () => {
    const strokes = HANDS[grasp].map(([from, to, width]) => ({ points: [from, to].map(([x, y]): Vec2 => [x * thumb, y - 0.012]), width }));
    for (const { points, width } of strokes) pen.line(points, width + LIMB_INK * 2);
    for (const { points, width } of strokes) pen.line(points, width, color);
    for (const crease of CREASES[grasp] ?? []) pen.line(crease.map(([x, y]): Vec2 => [x * thumb, y - 0.012]), 0.008);
  });
};
export interface ArmColors { readonly sleeve: string; readonly hand: string }
export const drawArm = (pen: Pen, arm: Arm, grasp: Grasp, { sleeve, hand }: ArmColors, bearing: Bearing) => {
  pen.tube(arm.points, LIMB, sleeve, LIMB_INK);
  drawHand(pen, arm, grasp, hand, bearing);
};

const drawShoe = (pen: Pen, { end: [x, y], side, heading, closer, soleShown }: Leg, { turn, facing }: Bearing, color: string) => {
  // A standing foot stays flat however the shin leans; a kicked or toppled one goes along with the leg.
  const flat = Math.abs(heading) < 0.9 ? 0 : heading - Math.sign(heading) * 0.9;
  pen.within([x, y], flat, closer, () => {
    if (soleShown > 0.5) {
      pen.solid(ellipse(side * 0.012, 0.03, 0.05, 0.078), color, { ink: LIMB_INK });
      return pen.line([[side * 0.012 - 0.026, 0.004], [side * 0.012 + 0.026, 0.004]], 0.009);
    }
    const toe = turn * 0.115 + side * Math.sign(facing) * 0.05 * (1 - Math.abs(turn));
    const heel = -toe * 0.32 - Math.sign(toe) * 0.022;
    const tip = toe + Math.sign(toe) * 0.022;
    pen.solid(smoothed([[heel, -0.026], [tip, -0.026], [tip + Math.sign(toe) * 0.006, 0.006], [toe * 0.55, 0.03], [heel * 0.5, 0.042], [heel, 0.02]], true), color, { ink: LIMB_INK, shade: 0.3 });
  });
};
export const drawLegs = (pen: Pen, legs: readonly Leg[], bearing: Bearing, color: string) => {
  const shoe = mix(color, INK, 0.62);
  for (const leg of legs) { pen.tube(leg.points, LIMB, limbColor(color), LIMB_INK); drawShoe(pen, leg, bearing, shoe); }
};
