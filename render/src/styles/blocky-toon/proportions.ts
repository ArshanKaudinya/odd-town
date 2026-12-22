/** The measurements of a block person, in this look's own units. */
import { headTopOf } from "../../design/costume.ts";
import { CROUCH_DEPTH, type Physique } from "../../pose.ts";

/** This look is modelled in its own units; the director works in smaller ones. */
export const UNITS = 3.05;
export const HEAD = 1.25;
export const HIP = 2;
export const NECK = 4;
export const ARM = { x: 1.5, y: 3.9, length: 1.95 } as const;
/** `spread` is from the middle of the body to the outside of a leg. */
export const LEG = { width: 0.98, depth: 1, x: 0.5, spread: 0.99 } as const;
export const legLengthOf = (crouch: number) => HIP * (1 - CROUCH_DEPTH * crouch);

export const BLOCKY_PHYSIQUE: Physique = {
  hip: HIP / UNITS, neck: NECK / UNITS, headWidth: HEAD / UNITS, headHeight: HEAD / UNITS, shoulder: 2 / UNITS,
  armJoint: [ARM.x / UNITS, ARM.y / UNITS], armLength: ARM.length / UNITS, highestReach: 1.15, headGrowth: 0.85, crownOf: headTopOf,
};
