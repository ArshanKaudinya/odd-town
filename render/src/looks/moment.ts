/** The one story moment every look draws: a whispered secret makes the baker's head swell. */
import { NEUTRAL, type Expression, type Look } from "../character.ts";
import { LOOKS } from "../story.ts";
import type { Vec2 } from "../geometry.ts";

export interface Player {
  readonly look: Look; readonly x: number; readonly z: number; readonly height: number; readonly headScale: number; readonly headTilt: number;
  readonly expression: Expression;
  /** Where the hands go, in body units measured from between the feet. */
  readonly leftHand: Vec2; readonly rightHand: Vec2;
}

export const BAKER: Player = {
  look: LOOKS.baker, x: -0.42, z: 0, height: 1, headScale: 1.72, headTilt: 0.05, leftHand: [-0.72, 1.42], rightHand: [0.72, 1.42],
  expression: { ...NEUTRAL, mouth: "round", eyeOpen: 1.12, browRaise: 1.1, gaze: [0.45, -0.1] },
};
export const KID: Player = {
  look: LOOKS.kid, x: 0.82, z: 0.3, height: 0.66, headScale: 1.02, headTilt: 0.16, leftHand: [-0.47, 1.2], rightHand: [0.46, 0.62],
  expression: { ...NEUTRAL, mouthOpen: 0.5, gaze: [-1, 0.3], browRaise: 0.7 },
};
export const MAYOR: Player = {
  look: LOOKS.mayor, x: 1.5, z: -4.4, height: 1, headScale: 2.15, headTilt: -0.07, leftHand: [-0.55, 0.62], rightHand: [0.55, 0.62],
  expression: { ...NEUTRAL, mouth: "worried", browRaise: 0.7, gaze: [-0.8, -0.3] },
};
export const PLAYERS: readonly Player[] = [MAYOR, BAKER, KID];
/** The second of the story whose caption matches this moment. */
export const CAPTION_TIME = 2.5;
