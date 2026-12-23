/** Glasses, beards and masks, one or two cubes in front of the face so that the face can still act behind them. */
import { COLORS as C, shade } from "../../colors.ts";
import type { Character, FaceWear } from "../../story-spec.ts";
import { ball, rod, slab, where, type Solid, type Volume } from "./volume.ts";

/** How far forward a face reaches at (x, y), as the number of the first empty cube. */
export type Front = (x: number, y: number) => number;
/** Everything `flat` covers, `thick` cubes deep, laid on the face. */
const laid = (flat: (x: number, y: number) => boolean, front: Front, thick: number, off = 0): Solid => ({
  from: [-13, -9, 0], to: [13, 22, 20],
  inside: (x, y, z) => { if (!flat(x, y)) return false; const start = front(Math.floor(x), Math.max(1, Math.floor(y))) + off; return z >= start && z < start + thick; },
});
const EYE = { x: 5, y: 11.5 } as const;
const frame = (x: number, y: number, wide: number, high: number) => Math.max(Math.abs(Math.abs(x) - EYE.x) / wide, Math.abs(y - EYE.y) / high);
const temples = (head: Volume, color: string) => { for (const side of [-1, 1]) head.add(slab([side > 0 ? 12 : -13, 12, -2], [side > 0 ? 13 : -12, 13, 9]), color); };

export const FACE_WEARS: Record<FaceWear, (head: Volume, front: Front, character: Character) => void> = {
  none: () => {},
  glasses: (head, front) => {
    head.add(laid((x, y) => { const far = frame(x, y, 4.9, 5.4); const corner = Math.abs(Math.abs(x) - EYE.x) > 3.9 && Math.abs(y - EYE.y) > 4.4; return (far <= 1 && far > 0.78 && !corner) || (Math.abs(x) < 1 && Math.abs(y - 12.5) < 0.6); }, front, 1, 1), "#2b2833");
    temples(head, "#2b2833");
  },
  sunglasses: (head, front) => {
    const lens = (x: number, y: number) => frame(x, y, 5, 3.6) <= 1 && !(Math.abs(Math.abs(x) - EYE.x) > 4 && y < 9);
    head.add(laid((x, y) => lens(x, y) || (Math.abs(x) < 1 && Math.abs(y - 13) < 1.1), front, 2), "#1d1b26");
    head.recolor(laid((x, y) => lens(x, y) && Math.abs(((x + 20) % 10) - y + 9) < 1.1, front, 3), "#6e7fa6");
    temples(head, "#1d1b26");
  },
  eyepatch: (head, front) => {
    head.recolor({ from: [-13, 9, -13], to: [13, 22, 13], inside: (x, y) => Math.abs(y - 15.4 + x * 0.24) < 0.9 }, "#1d1b26");
    head.add(laid((x, y) => ((x - EYE.x) / 4.4) ** 2 + ((y - EYE.y) / 4.6) ** 2 < 1, front, 2), "#1d1b26");
  },
  beard: (head, front, { hairColor }) => {
    const color = C[hairColor];
    const tone = (x: number, y: number) => (Math.floor(x * 0.7 + y * 0.2 + 60) % 3 ? color : shade(color, 1.18));
    const lips = (x: number, y: number) => Math.abs(x) < 6 && y > 1 && y < 7;
    head.add(laid((x, y) => y < 8 - Math.max(0, 6 - Math.abs(x)) * 0.35 && Math.abs(x) < 11 && !lips(x, y) && y > -6 + Math.abs(x) * 0.4, (x, y) => front(x, y), 2), tone);
    head.tuck(where(ball([0, 2, 1], [12.8, 8, 10]), (x, y, z) => y < 9 && z > -3 && !(z > 4 && lips(x, y))), tone).tuck(rod([0, -3, 8], [0, -6, 9], 3.8, 2.4), tone);
  },
  moustache: (head, front, { hairColor }) => { head.add(laid((x, y) => Math.abs(y - 6.6 + (Math.abs(x) / 6.6) ** 2 * 2.2) < 1.3 - Math.abs(x) * 0.09 && Math.abs(x) < 7.6, front, 2), C[hairColor]); },
  mask: (head, front, { accent }) => {
    head.add(laid((x, y) => y < 8.4 && y > -0.4 && Math.abs(x) < 11, front, 2), (_, y) => (Math.floor(y) % 3 ? C[accent] : shade(C[accent], 0.86)));
    for (const side of [-1, 1]) head.add(slab([side > 0 ? 12 : -13, 6, -2], [side > 0 ? 13 : -12, 7, 9]), C.white);
  },
};
