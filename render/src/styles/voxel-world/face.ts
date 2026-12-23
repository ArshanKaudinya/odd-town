/** Faces made of cubes that act: pupils that look at things, lids, brows that climb, and mouths with depth. */
import { channels, shade } from "../../colors.ts";
import { clamp } from "../../geometry.ts";
import type { Expression } from "../../pose.ts";
import type { Mood, Species } from "../../story-spec.ts";
import { mixed, readable } from "./contrast.ts";
import type { Volume } from "./volume.ts";

/** What a face is drawn on. */
export interface FaceGround {
  readonly inks: FaceInks;
  /** The first empty cube in front of the skin at (x, y), or nothing where there is no face. */
  readonly front: (x: number, y: number) => number | undefined;
  /** The same in front of everything on the face, such as a fringe or a pair of glasses. */
  readonly outermost: (x: number, y: number) => number | undefined;
  /** Brows stay below this: the edge of hair or a hat, or the top of a thing. */
  readonly ceiling: number;
  /** How many cubes a feature reaches back, for a face worn on something round. */
  readonly depth: number;
  readonly eyes: EyeLook;
  /** Behind dark lenses eyes stay their size, or their whites would show past the rims. */
  readonly shaded: boolean;
}
interface EyeLook { readonly white: string; readonly pupil: string; readonly shine: string; readonly glow: number; /** Cubes above where a person has them. */ readonly raised: number }
const PLAIN_EYES: EyeLook = { white: "#fffdf6", pupil: "#26202f", shine: "#ffffff", glow: 0, raised: 0 };
const OTHER_EYES: Partial<Record<Species, Partial<EyeLook>>> = {
  robot: { white: "#1c2836", pupil: "#86f3ff", shine: "#e6fdff", glow: 0.8 }, frog: { raised: 5 }, alien: { white: "#f2ffd9", raised: 1 }, monster: { white: "#fff3c4" },
};
export const eyesOf = (species: Species): EyeLook => ({ ...PLAIN_EYES, ...OTHER_EYES[species] });

const EYE = { x: 5, y: 11.5, wide: 3, high: 3.5 } as const;
export const BROW = { y: 16, reach: 3.5 } as const;
/** Every column of the head a brow crosses. */
export const BROW_COLUMNS = Array.from({ length: 2 * (EYE.x + Math.ceil(BROW.reach)) }, (_, i) => i - EYE.x - Math.ceil(BROW.reach));
const MOUTH_Y = 4.4;
/** The part of the lattice a face can change: everything else is built once. */
export const FACE_REGION = { from: [-11, 0, 3], to: [11, 24, 18] } as const;

const SHUT = 0.12;
const HALF_SHUT = 0.88;
const POPPING = 1.08;
const SPEAKING = 0.12;
const BLUSHING: ReadonlySet<Mood> = new Set(["happy", "delighted"]);
const SMIRKING: ReadonlySet<Mood> = new Set(["sly", "proud"]);
const SWEATING: ReadonlySet<Mood> = new Set(["scared", "worried"]);
const TEAR = "#79c8ff";
const isWarm = (skin: string) => { const [red, green] = channels(skin) as [number, number, number]; return red > green + 12; };
/** How much lines on a face stand out from its skin, as ratios of brightness. */
const CLEAR = { brow: 2.2, mouth: 2.6, lash: 2.6, lid: 1.25 } as const;
const [HOLE, TEETH, TONGUE, LASH] = ["#4a1a28", "#fffaf0", "#ea6a76", "#2b222e"];
/** What a face is drawn in. Only warm skin blushes. */
export interface FaceInks { readonly brow: string; readonly lid: string; readonly lash: string; readonly lips: string; readonly blush?: string }
/** Inks that show on `ground`, starting from the brow colour that suits the character. */
export const inksOn = (ground: string, brow: string): FaceInks => ({
  brow: readable(brow, ground, CLEAR.brow), lid: readable(shade(ground, 0.86), ground, CLEAR.lid), lash: readable(LASH, ground, CLEAR.lash), lips: readable(HOLE, ground, CLEAR.mouth),
  ...(isWarm(ground) ? { blush: mixed(ground, "#ff6a70", 0.4) } : {}),
});

export interface Look extends Expression { readonly mood: Mood }
const stepped = (value: number, step: number) => Math.round(value / step) * step;
/** Rounds a look to what a few cubes can show, so that a face is only built again when it changes. */
export const simplified = ({ mouth, mouthOpen, eyeOpen, gaze, browRaise, browTilt, mood }: Look): Look =>
  ({ mouth, mood, mouthOpen: stepped(mouthOpen, 0.2), eyeOpen: stepped(eyeOpen, 0.07), gaze: [stepped(gaze[0], 0.5), stepped(gaze[1], 0.5)], browRaise: stepped(browRaise, 0.2), browTilt: stepped(browTilt, 0.25) });

export const drawFace = (head: Volume, { inks: { brow, lid, lash, lips, blush }, front, outermost, ceiling, depth, eyes, shaded }: FaceGround, { mouth, mouthOpen, eyeOpen, gaze, browRaise, browTilt, mood }: Look) => {
  /** `layer` 0 is level with the skin; higher ones stand out. */
  const put = (x: number, y: number, layer: number, color: string, glow = 0) => {
    const start = front(x, y);
    if (start === undefined) return;
    for (let z = start - 1 - depth; z < start + layer; z++) head.set(x, y, z, color, glow);
  };
  const eyeY = EYE.y + eyes.raised;

  for (const side of [-1, 1] as const) {
    const middle = side * EYE.x;
    const popping = eyeOpen > POPPING && !shaded;
    const [wide, high] = popping ? [EYE.wide + 0.6, EYE.high + 1] : [EYE.wide, EYE.high];
    const [pupilWide, pupilHigh] = popping ? [1.2, 1.6] : [2.2, 2.7];
    const [lookX, lookY] = [middle + gaze[0] * 1.6, eyeY + gaze[1] * 1.6];
    if (eyeOpen <= SHUT) {
      /** Lids that close on a smile curve up, all others down. */
      const curve = mouth === "grin" || mouth === "smile" ? -1 : 1;
      for (let x = middle - 3; x < middle + 3; x++) put(x, Math.round(eyeY - 1.5 + curve * (((x + 0.5 - middle) / 3) ** 2 * 1.6 - 0.8)), 0, eyes.glow ? eyes.pupil : lash, eyes.glow);
    } else {
      const lidLine = (x: number) => eyeY + high - (1 - Math.min(1, eyeOpen)) * 2 * high * 0.86 + (eyeOpen < HALF_SHUT ? browTilt * -side * (x - middle) * 0.24 : 0);
      const cheek = mouth === "grin" ? 1.5 : 0;
      for (let y = Math.floor(eyeY - high); y < eyeY + high; y++) for (let x = Math.floor(middle - wide); x < middle + wide; x++) {
        const [px, py] = [x + 0.5, y + 0.5];
        if (Math.abs((px - middle) / wide) ** 2.4 + Math.abs((py - eyeY) / high) ** 2.4 > 1) continue;
        if (py > lidLine(px)) { put(x, y, 1, lid); continue; }
        if (py < eyeY - high + cheek) { put(x, y, 0, lid); continue; }
        const inPupil = Math.abs((px - lookX) / pupilWide) ** 2.6 + Math.abs((py - lookY) / pupilHigh) ** 2.6 <= 1;
        const shining = !popping && eyeOpen > HALF_SHUT && px < lookX && px > lookX - 1.1 && py > lookY + 0.4 && py < lookY + 2.2;
        put(x, y, 0, inPupil ? (shining ? eyes.shine : eyes.pupil) : eyes.white, eyes.glow || 0.3);
      }
    }
    for (let i = 0; i < 2 * BROW.reach; i++) {
      const x = Math.floor(middle - BROW.reach + i + 0.5);
      const inner = 1 - Math.abs(x + 0.5) / EYE.x;
      const y = Math.min(ceiling - 2, Math.round(BROW.y + eyes.raised + browRaise * 2.4 + browTilt * inner * 2.6));
      for (const row of [y, y + 1]) {
        const start = outermost(x, row);
        const base = front(x, row);
        if (start !== undefined && base !== undefined && start - base <= 3) for (let z = start - depth; z <= start; z++) head.set(x, row, z, brow);
      }
    }
    if (blush && BLUSHING.has(mood)) for (const [x, y] of [[8, 6], [9, 6], [10, 6], [8, 7], [9, 7], [10, 7]] as const) put(side > 0 ? x - 1 : -x, y - 1, 0, blush);
  }

  const speaking = mouthOpen > SPEAKING;
  const smirk = mouth === "smile" && SMIRKING.has(mood) && !speaking;
  const [reach, curve] = { smile: [4, 2], grin: [5, 2], flat: [3, 0], round: [2, 0], frown: [3.6, -2] }[mouth] as [number, number];
  const opened = mouth === "grin" ? 3.4 + mouthOpen * 2.4 : mouth === "round" ? 3.6 + mouthOpen * 2 : speaking ? 1.4 + mouthOpen * 4 : 0;
  const round = mouth === "round" || (mouth === "flat" && speaking);
  let previous: number | undefined;
  for (let x = Math.floor(-reach); x < reach; x++) {
    const k = clamp(Math.abs(x + 0.5) / reach);
    const lift = curve * k ** 2;
    if (!opened) {
      const y = Math.round(MOUTH_Y - 0.8 - curve * 0.3 + lift + (smirk ? (x + 0.5) * 0.28 : 0));
      const joined = previous === undefined ? y : previous + Math.sign(y - previous) * Math.min(1, Math.abs(y - previous));
      for (let row = Math.min(y, joined); row <= Math.max(y, joined); row++) put(x, row, 0, eyes.glow ? eyes.pupil : lips, eyes.glow);
      previous = y;
      continue;
    }
    const drop = opened * Math.sqrt(1 - k ** 2);
    const [low, high] = round ? [MOUTH_Y - drop / 2, MOUTH_Y + drop / 2] : curve >= 0 ? [MOUTH_Y + 1.4 + lift * 0.5 - opened * Math.sqrt(1 - k ** 2.4), MOUTH_Y + 1.4 + lift * 0.5] : [MOUTH_Y - 1.6 + lift * 0.6, MOUTH_Y - 1.6 + lift * 0.6 + drop];
    const [bottom, top] = [Math.round(low), Math.max(Math.round(low) + 1, Math.round(high))];
    for (let y = bottom; y < top; y++) {
      const start = front(x, y);
      if (start === undefined) continue;
      const color = !round && curve > 0 && y === top - 1 && opened > 2.6 ? TEETH : opened > 3 && y < bottom + (opened > 4.6 ? 2 : 1) && k < 0.8 ? TONGUE : HOLE;
      if (eyes.glow) put(x, y, 0, eyes.pupil, eyes.glow);
      else if (depth) put(x, y, 0, color);
      else { head.clear(x, y, start - 1); head.set(x, y, start - 2, color); }
    }
  }

  if (mood === "sad") for (const side of eyeOpen <= SHUT ? [-1, 1] : [1]) for (const [x, y] of [[4, 6], [5, 6], [4, 7], [5, 7], [4, 8]] as const) put(side > 0 ? x : -x - 1, y, 1, TEAR, 0.2);
  if (SWEATING.has(mood)) for (const [x, y] of [[9, 14], [9, 15], [8, 14], [8, 15], [9, 16]] as const) put(x, y, 1, TEAR, 0.2);
};
