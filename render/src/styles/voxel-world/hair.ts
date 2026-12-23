/** Hair as a thick, modelled shell around the skull, with locks, curls and tufts on top. */
import { shade } from "../../colors.ts";
import { noise } from "../../geometry.ts";
import type { Hair } from "../../story-spec.ts";
import { HEAD } from "./proportions.ts";
import { ball, rod, slab, where, type Cell, type Tone, type Volume } from "./volume.ts";

/** Strands: slightly lighter and darker locks running down from the crown. */
const strands = (color: string): Tone => {
  const tones = [shade(color, 0.86), color, color, shade(color, 1.16)];
  return (x, _, z) => tones[Math.floor(noise(Math.floor(Math.atan2(x, z) * 7)) * 4)]!;
};
/** How low the shell comes at the forehead, beside the face and at the nape, and how thick it is. */
interface Shell { readonly front: number; readonly sides: number; readonly back: number; readonly thick: number }
const SHORT: Shell = { front: 19.6, sides: 10, back: 4, thick: 1.6 };
const cap = (head: Volume, color: string, { front, sides, back, thick }: Shell) => head.tuck(where(
  ball([0, HEAD.middle, -0.4], [HEAD.width / 2 + thick, HEAD.middle + thick, HEAD.middle + thick], 3),
  (x, y, z) => {
    /** Falls to the temples, clear of the brows, and is parted so that the forehead is never a straight line. */
    const fringe = front - Math.max(0, Math.abs(x) - 9) * 1.4 + (x < 3 ? (3 - x) * 0.1 : 0) + (Math.floor(x + 60) % 5 === 0 ? 0.8 : 0);
    if (z > 5 && Math.abs(x) < 11) return y > fringe;
    if (z > -1.5) return y > (Math.abs(x) > 10.4 && z < 4 ? sides : Math.min(front, sides + (z + 1.5) * 1.6));
    return y > back;
  },
), strands(color));
/** Hangs beside the face and down the back. */
const curtain = (head: Volume, color: string, lowest: number) => head.tuck(where(
  ball([0, 4, -2.5], [14.2, 21, 12.2], 3.4), (x, y, z) => y > lowest + (Math.floor(x + z + 90) % 4 ? 0 : 1) && y < 16 && z < 2.5 && (Math.abs(x) > 10.6 || z < -7.5),
), strands(color));

const CURLS: readonly Cell[] = [[-7, 20, 8], [0, 22, 9], [7, 20, 8], [-11, 17, 3], [11, 17, 3], [-6, 24, 1], [5, 25, 2], [0, 24, -5], [-12, 12, -3], [12, 12, -3], [-10, 20, -5], [10, 20, -5], [-10, 7, -7], [10, 7, -7], [0, 17, -12], [-6, 10, -12], [6, 10, -12], [0, 4, -11]];
const TUFTS: readonly (readonly [Cell, Cell])[] = [[[-6, 21, 5], [-10, 27, 7]], [[-1, 22, 6], [1, 29, 10]], [[5, 22, 3], [10, 28, 4]], [[-4, 22, -3], [-7, 28, -6]], [[4, 22, -5], [6, 28, -9]], [[10, 17, -3], [15, 21, -4]], [[-10, 16, -4], [-15, 19, -6]]];

export const HAIRSTYLES: Record<Hair, (head: Volume, color: string) => void> = {
  none: () => {},
  short: (head, color) => { cap(head, color, SHORT); },
  messy: (head, color) => {
    cap(head, color, { ...SHORT, thick: 2 });
    for (const [root, tip] of TUFTS) head.tuck(rod(root, tip, 3.2, 0.9), strands(color));
  },
  ponytail: (head, color) => {
    cap(head, color, SHORT);
    head.add(rod([0, 17, -12], [0, 18, -15], 2.2), "#e8607a");
    head.tuck(rod([0, 18, -16], [0, 9, -20], 3.8, 3.4), strands(color)).tuck(rod([0, 9, -20], [0, -2, -17], 3.4, 1.2), strands(color));
  },
  long: (head, color) => { cap(head, color, { ...SHORT, sides: 4, back: 0, thick: 2 }); curtain(head, color, -11); },
  bob: (head, color) => { cap(head, color, { ...SHORT, sides: 4, back: 0, thick: 2 }); curtain(head, color, 0); },
  bun: (head, color) => {
    cap(head, color, SHORT);
    head.add(slab([-4, 23, -8], [4, 25, 0], 1), "#e8607a").tuck(ball([0, 28, -4], [5.6, 4.8, 5.6]), strands(color));
  },
  curly: (head, color) => {
    cap(head, color, { ...SHORT, thick: 1.8 });
    CURLS.forEach((at, i) => head.tuck(ball(at, [4.4, 4.2, 4.4]), shade(color, 0.92 + (i % 3) * 0.12)));
  },
  mohawk: (head, color) => {
    cap(head, shade(color, 0.7), { ...SHORT, sides: 13, thick: 0.4 });
    for (const [z, high] of [[8, 6], [4, 9], [0, 10], [-4, 9], [-8, 7], [-11, 3]] as const) head.tuck(rod([0, 18, z * 0.9], [0, 21 + high, z * 1.15 - 1], 2.6, 1.2), strands(color));
  },
};
