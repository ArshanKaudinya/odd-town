/** The heads of paper people: species, hair and hats, without a face. Measured in head widths, from the chin up. */
import { COLORS as C, type Color } from "../../colors.ts";
import type { Vec2 } from "../../geometry.ts";
import type { Character, Hair, Hat, Species } from "../../story-spec.ts";
import { brightness, darker, INK, lighter, mix, PAPER } from "./ink.ts";
import { arc, blob, mirrored, oval, pillow, SIDES, star, type Press } from "./press.ts";

/** How tall a head is for its width. */
export const HEAD_RATIO = 0.87;
const MIDDLE = HEAD_RATIO / 2;

interface Head {
  readonly skin: string; readonly hair: string; readonly accent: string;
  /** Where whatever is being drawn ends. The camera and piles go by the same number. */
  readonly top: number;
  readonly fromBehind: boolean; readonly hatted: boolean;
}
type Draw = (press: Press, head: Head) => void;
/** Printed before the skull and after it. */
interface Part { readonly top?: number; readonly behind?: Draw; readonly over?: Draw }

/** Printed skin is lighter and pinker than painted skin. */
export const skinInk = (color: Color, species: Species) => (species === "person" ? mix(C[color], "#ffd9b8", 0.34 * brightness(C[color])) : C[color]);

const both = (press: Press, points: readonly Vec2[], color: string, ink?: Parameters<Press["shape"]>[2]) => { press.shape(points, color, ink); press.shape(mirrored(points), color, ink); };
const pointed = (inner: string, tip?: string): Draw => (press, { skin, top }) => {
  both(press, blob([[0.12, 0.76], [0.31, top - 0.03], [0.37, top], [0.42, top - 0.07], [0.49, 0.5]]), tip ?? skin);
  if (tip) both(press, blob([[0.14, 0.72], [0.26, top - 0.2], [0.45, top - 0.24], [0.49, 0.5]]), skin, { line: 0 });
  both(press, blob([[0.24, 0.76], [0.345, top - 0.12], [0.41, 0.68]]), inner, { line: 0, shade: 0.3 });
};
const round = (size: number, x: number, y: number, inner: (skin: string) => string): Draw => (press, { skin }) => {
  both(press, oval(x, y, size), skin);
  both(press, oval(x + 0.01, y, size * 0.58), inner(skin), { line: 0, shade: 0.3 });
};

interface Anatomy extends Part { readonly square?: number; readonly pear?: number }
const ANATOMY: Record<Species, Anatomy> = {
  person: { behind: (press, { skin }) => both(press, oval(0.5, 0.36, 0.075, 0.095), skin) },
  thing: {},
  cat: { top: 1.2, behind: pointed(C.pink), over: (press, { skin }) => { for (const x of [-0.1, 0, 0.1]) press.fill(blob([[x - 0.028, HEAD_RATIO - 0.02], [x + 0.028, HEAD_RATIO - 0.02], [x * 0.9, HEAD_RATIO - 0.17]]), darker(skin, 0.4)); } },
  dog: { over: (press, { skin }) => both(press, blob([[0.24, 0.84], [0.46, 0.78], [0.6, 0.5], [0.58, 0.2], [0.47, 0.16], [0.42, 0.42]]), darker(skin, 0.32)) },
  fox: { top: 1.24, pear: -0.05, behind: pointed(C.black, "#35242e"), over: (press, { fromBehind }) => { if (!fromBehind) press.within(pillow(0, MIDDLE, 0.485, MIDDLE - 0.015, 2.7, -0.05), () => { for (const s of SIDES) press.fill(oval(s * 0.42, 0.12, 0.26, 0.24), PAPER); }); } },
  rabbit: { top: 1.62, behind: (press, { skin, top }) => { for (const s of SIDES) { const x = (y: number) => s * (0.17 + (y - 0.7) * 0.1); press.shape(blob([[x(0.7) - 0.1, 0.7], [x(1.2) - 0.125, 1.15], [x(top), top], [x(1.2) + 0.125, 1.15], [x(0.7) + 0.1, 0.7]]), skin); press.shape(blob([[x(0.8) - 0.04, 0.85], [x(1.2) - 0.06, 1.15], [x(top), top - 0.13], [x(1.2) + 0.06, 1.15], [x(0.8) + 0.04, 0.85]]), "#f5aebb", { line: 0, shade: 0.3 }); } } },
  bear: { top: 0.98, behind: round(0.17, 0.36, 0.79, (skin) => darker(skin, 0.3)) },
  mouse: { top: 1.08, behind: round(0.27, 0.42, 0.78, () => C.pink) },
  pig: { top: 1.05, behind: (press, { skin, top }) => { both(press, blob([[0.16, 0.8], [0.33, top], [0.5, 0.9], [0.45, 0.62]]), skin); both(press, blob([[0.28, 0.82], [0.35, top - 0.08], [0.45, 0.86], [0.41, 0.72]]), darker(skin, 0.2), { line: 0 }); } },
  cow: { top: 1.12, behind: (press, { skin, top }) => { both(press, blob([[0.18, 0.78], [0.3, 0.98], [0.27, top], [0.4, 1], [0.35, 0.74]]), C.cream); both(press, blob([[0.44, 0.62], [0.6, 0.74], [0.7, 0.62], [0.6, 0.5], [0.45, 0.5]]), skin); }, over: (press, { skin }) => press.within(pillow(0, MIDDLE, 0.485, MIDDLE - 0.015), () => press.fill(blob([[0.08, 0.95], [0.12, 0.66], [0.3, 0.55], [0.56, 0.6], [0.56, 0.95]]), brightness(skin) > 0.4 ? "#4a3339" : PAPER)) },
  monkey: { behind: round(0.17, 0.5, 0.46, () => C["skin-light"]) },
  bird: { top: 1.18, pear: 0.04, behind: (press, { skin, top }) => { for (const [x, lean, high] of [[-0.13, -0.09, 0.8], [0.13, 0.1, 0.72], [0, 0.03, 1]] as const) press.shape(blob([[x - 0.07, 0.78], [x + lean - 0.05, 0.8 + (top - 0.8) * high * 0.7], [x + lean, 0.8 + (top - 0.8) * high], [x + lean + 0.06, 0.8 + (top - 0.8) * high * 0.6], [x + 0.07, 0.78]]), darker(skin, 0.18)); } },
  frog: { top: 1.1, square: 2.4, pear: 0.07, behind: (press, { skin }) => both(press, oval(0.24, 0.84, 0.2, 0.2), skin) },
  shark: { top: 1.26, pear: -0.04, behind: (press, { skin, top }) => press.shape(blob([[-0.2, 0.8], [-0.04, top - 0.1], [0.14, top], [0.12, 1], [0.18, 0.8]]), skin), over: (press, { fromBehind }) => { if (!fromBehind) press.within(pillow(0, MIDDLE, 0.485, MIDDLE - 0.015, 2.7, -0.04), () => press.fill(oval(0, 0.06, 0.5, 0.33), "#f2f4f1")); } },
  dinosaur: { top: 1.16, square: 2.5, pear: 0.09, behind: (press, { skin, top }) => { for (const [x, high] of [[-0.31, 0.6], [0.31, 0.6], [0, 1]] as const) press.shape([[x - 0.14, 0.72], [x * 1.12, 0.8 + (top - 0.8) * high], [x + 0.14, 0.72]], darker(skin, 0.42)); } },
  robot: { top: 1.22, square: 6, behind: (press, { skin, top }) => { press.strip([[0, 0.82], [0, top - 0.1]], 0.04, darker(skin, 0.3)); press.shape(oval(0, top - 0.085, 0.08), C.red); both(press, pillow(0.52, 0.42, 0.08, 0.14, 5), darker(skin, 0.3)); }, over: (press, { skin }) => { for (const s of SIDES) for (const y of [0.08, 0.79]) press.fill(oval(s * 0.4, y, 0.024), darker(skin, 0.5)); } },
  alien: { top: 1.24, pear: -0.17, behind: (press, { skin, top }) => { for (const s of SIDES) { press.strip(arc([s * 0.16, 0.8], [s * 0.18, 1.02], [s * 0.3, top - 0.09]), 0.04, skin); press.shape(oval(s * 0.3, top - 0.085, 0.085), C.lime); } } },
  monster: { top: 1.18, square: 2.9, pear: 0.05, behind: (press, { skin, top }) => { both(press, blob([[0.18, 0.78], [0.4, 0.94], [0.34, top], [0.54, 0.96], [0.44, 0.66]]), C.cream); for (let i = 0; i < 7; i++) { const a = -0.25 + i * 0.6; press.shape(blob([[Math.cos(a) * 0.44, 0.42 + Math.sin(a) * 0.38], [Math.cos(a + 0.12) * 0.57, 0.42 + Math.sin(a + 0.12) * 0.5], [Math.cos(a + 0.3) * 0.44, 0.42 + Math.sin(a + 0.3) * 0.38]]), skin); } } },
};

/** Hair as one sheet over the skull, with its lower edge cut along `fringe`, from right to left. */
const cap = (fringe: readonly Vec2[], swell = 0.035): Draw => (press, { hair, fromBehind, hatted }) => {
  const low = fromBehind ? 0.2 : 0.42;
  const outer = pillow(0, MIDDLE, 0.5 + swell, MIDDLE + (hatted ? 0.01 : swell + 0.02), 2.6).filter(([, y]) => y > low).sort((a, b) => Math.atan2(b[1] - low, b[0]) * -1 - Math.atan2(a[1] - low, a[0]) * -1);
  const front: readonly Vec2[] = fromBehind ? [[-0.44, 0.1], [-0.2, 0.04], [0, 0.08], [0.2, 0.04], [0.44, 0.1]] : fringe.toReversed();
  press.shape([...outer, ...front], hair, { shade: 0.35 });
  if (!fromBehind && !hatted) press.stroke(arc([-0.3, 0.8], [-0.12, 0.88], [0.06, 0.86]), press.line * 1.3, lighter(hair, 0.3));
};
const SIDE_PARTED: Vec2[] = [[0.5, 0.44], [0.43, 0.6], [0.2, 0.66], [-0.08, 0.73], [-0.2, 0.68], [-0.38, 0.62], [-0.5, 0.44]];
const STRAIGHT: Vec2[] = [[0.5, 0.42], [0.42, 0.62], [0.2, 0.645], [0, 0.65], [-0.2, 0.645], [-0.42, 0.62], [-0.5, 0.42]];
/** Seen from the front it falls to both sides of the neck, or it would look like a beard. */
const curtain = (length: number, width: number): Draw => (press, { hair, fromBehind }) => fromBehind ? press.shape(blob([[0, 0.94], [0.42, 0.82], [width, 0.45], [width + 0.04, length + 0.14], [width - 0.12, length], [0, length + 0.03], [-width + 0.12, length], [-width - 0.04, length + 0.14], [-width, 0.45], [-0.42, 0.82]]), hair)
  : both(press, blob([[0.34, 0.66], [0.45, 0.62], [width, 0.42], [width + 0.04, length + 0.14], [width - 0.07, length], [0.31, length + 0.05], [0.3, 0.2]]), darker(hair, 0.24));
const HAIRSTYLES: Record<Hair, Part> = {
  none: {},
  short: { top: 0.94, over: cap(SIDE_PARTED) },
  messy: { top: 1.16, behind: (press, { hair, top, hatted }) => { if (!hatted) press.shape([[-0.54, 0.6], [-0.62, 0.84], [-0.42, 0.86], [-0.38, 1.06], [-0.2, 0.96], [-0.04, top], [0.1, 0.97], [0.32, 1.09], [0.38, 0.88], [0.6, 0.88], [0.54, 0.6]], hair, { shade: 0 }); }, over: cap([[0.5, 0.42], [0.4, 0.68], [0.3, 0.57], [0.16, 0.7], [0, 0.58], [-0.14, 0.71], [-0.3, 0.57], [-0.4, 0.68], [-0.5, 0.42]]) },
  ponytail: { top: 0.94, behind: (press, { hair }) => press.shape(blob([[0.34, 0.84], [0.58, 0.96], [0.76, 0.72], [0.74, 0.32], [0.64, 0.12], [0.58, 0.38], [0.44, 0.6]]), darker(hair, 0.12)), over: (press, head) => { cap(STRAIGHT)(press, head); press.shape(oval(0.45, 0.79, 0.06), C.red); } },
  long: { top: 0.95, behind: curtain(-0.42, 0.5), over: cap([[0.5, 0.3], [0.43, 0.56], [0.18, 0.7], [-0.02, 0.77], [-0.2, 0.69], [-0.43, 0.54], [-0.5, 0.3]]) },
  bob: { top: 0.94, behind: curtain(0.02, 0.56), over: cap(STRAIGHT) },
  bun: { top: 1.2, behind: (press, { hair, top, hatted }) => { if (!hatted) press.shape(oval(0, top - 0.17, 0.19, 0.17), hair); }, over: cap([[0.5, 0.46], [0.38, 0.68], [0.14, 0.75], [0, 0.755], [-0.14, 0.75], [-0.38, 0.68], [-0.5, 0.46]]) },
  curly: { top: 1.1, behind: (press, { hair, hatted }) => { for (const [x, y] of [[-0.52, 0.44], [0.52, 0.44], [-0.56, 0.66], [0.56, 0.66], ...(hatted ? [] : [[-0.42, 0.84], [0.42, 0.84], [-0.2, 0.93], [0.2, 0.93], [0, 0.95]])] as const) press.shape(oval(x, y, 0.15), hair); }, over: (press, head) => {
    cap([[0.5, 0.44], [0.4, 0.62], [0.28, 0.62], [0.17, 0.7], [0.02, 0.66], [-0.14, 0.7], [-0.26, 0.62], [-0.4, 0.62], [-0.5, 0.44]])(press, head);
    if (!head.hatted) for (const [x, y] of [[-0.26, 0.8], [0.02, 0.83], [0.29, 0.79]] as const) press.stroke(oval(x, y, 0.065, 0.055, 0.4, 4.4), press.line * 0.8, darker(head.hair, 0.6));
  } },
  mohawk: { top: 1.24, behind: (press, { hair, top, hatted }) => { if (!hatted) press.shape([[-0.17, 0.78], [-0.24, 1], [-0.13, 0.98], [-0.13, top - 0.06], [-0.03, 1.08], [0.04, top], [0.09, 1.07], [0.19, top - 0.08], [0.16, 0.97], [0.25, 0.97], [0.17, 0.78]], hair); }, over: (press, { hair, hatted }) => { if (!hatted) press.within(pillow(0, MIDDLE, 0.485, MIDDLE - 0.012), () => press.fill([[-0.13, 0.9], [-0.09, 0.7], [0, 0.65], [0.09, 0.7], [0.13, 0.9]], hair)); } },
};

const BRIM = 0.655;
/** A soft crown on a head, its lower edge sagging towards the viewer. */
const crownOf = (half: number, top: number, square = 2.4, low = BRIM): Vec2[] => [...pillow(0, low, half, top - low, square).filter((_, i) => i <= 36), ...arc([-half, low], [0, low - 0.07], [half, low], 10)];
const band = (half: number, y: number, height: number, sag = 0.07): Vec2[] => [...arc([-half, y], [0, y - sag], [half, y]), ...arc([half, y + height], [0, y + height - sag], [-half, y + height])];
const HATS: Record<Hat, Part> = {
  none: {},
  cap: { top: 1.08, over: (press, { accent, top, fromBehind }) => {
    press.shape(crownOf(0.525, top, 2.3), accent);
    for (const x of [-0.2, 0.2]) press.stroke(arc([x * 0.2, top], [x * 1.4, 0.9], [x * 1.2, BRIM]), press.line * 0.6, darker(accent, 0.5));
    if (fromBehind) press.shape(oval(0, BRIM + 0.03, 0.14, 0.07), darker(accent, 0.5));
    else press.shape(blob([[-0.44, BRIM - 0.01], [0, BRIM + 0.07], [0.44, BRIM - 0.01], [0.36, BRIM - 0.08], [0, BRIM - 0.075], [-0.36, BRIM - 0.08]]), darker(accent, 0.24));
    press.shape(oval(0, top, 0.04, 0.03), darker(accent, 0.3), { shade: 0 });
  } },
  beanie: { top: 1.24, over: (press, { accent, top }) => {
    press.shape(oval(0, top - 0.11, 0.13, 0.11), PAPER);
    press.shape(crownOf(0.52, top - 0.16, 2.2), accent);
    press.shape(band(0.545, BRIM - 0.03, 0.14), darker(accent, 0.18));
    for (let x = -0.44; x < 0.5; x += 0.11) press.stroke([[x, BRIM - 0.05 + x * x * 0.14], [x, BRIM + 0.05 + x * x * 0.14]], press.line * 0.6, darker(accent, 0.55));
  } },
  chef: { top: 1.44, over: (press, { top }) => {
    const puff = top - 0.23;
    press.shape(blob([[-0.38, 0.8], [-0.62, puff - 0.04], [-0.54, top - 0.09], [-0.27, top - 0.07], [0, top], [0.27, top - 0.07], [0.54, top - 0.09], [0.62, puff - 0.04], [0.38, 0.8]]), "#fff6e6", { shade: 0.32 });
    for (const x of [-0.17, 0, 0.17]) press.stroke(arc([x, 0.93], [x * 1.2, 1.05], [x * 1.45, 1.17]), press.line * 0.75, "#cbb39c");
    press.shape(band(0.45, BRIM + 0.01, 0.19), "#fff6e6", { shade: 0.25 });
  } },
  "top-hat": { top: 1.5, over: (press, { accent, top }) => {
    press.shape([[-0.38, BRIM + 0.03], [-0.42, top], [0.42, top], [0.38, BRIM + 0.03]], accent);
    press.shape([[-0.39, BRIM + 0.06], [-0.395, BRIM + 0.21], [0.395, BRIM + 0.21], [0.39, BRIM + 0.06]], C.gold, { shade: 0.3 });
    press.shape(blob([[-0.66, BRIM + 0.03], [-0.3, BRIM + 0.075], [0.3, BRIM + 0.075], [0.66, BRIM + 0.03], [0.3, BRIM - 0.045], [-0.3, BRIM - 0.045]]), accent, { shade: 0.6 });
  } },
  crown: { top: 1.12, over: (press, { top }) => {
    const [base, low] = [BRIM + 0.03, BRIM + 0.17];
    const tips = [-0.44, -0.22, 0, 0.22, 0.44];
    press.shape([...arc([-0.42, base], [0, base - 0.07], [0.42, base]), ...tips.toReversed().flatMap((x, i): Vec2[] => (i ? [[x + 0.11, low], [x, top - 0.03]] : [[x, top - 0.03]]))], "#f6c83f");
    for (const x of tips) press.shape(oval(x, top - 0.02, 0.034), "#ffe88f", { shade: 0 });
    for (const [x, color] of [[-0.22, C.blue], [0, C.red], [0.22, C.blue]] as const) press.shape(oval(x, base + 0.055, 0.045, 0.04), color, { line: press.line * 0.6 });
  } },
  pirate: { top: 1.22, over: (press, { accent, top, fromBehind }) => {
    press.shape(blob([[-0.74, BRIM + 0.03], [-0.56, BRIM + 0.26], [-0.28, top - 0.05], [0, top], [0.28, top - 0.05], [0.56, BRIM + 0.26], [0.74, BRIM + 0.03], [0.36, BRIM - 0.03], [0, BRIM], [-0.36, BRIM - 0.03]]), accent);
    press.stroke(arc([-0.64, BRIM + 0.09], [0, top * 1.24 - 0.17], [0.64, BRIM + 0.09], 24), press.line * 1.2, C.gold);
    if (fromBehind) return;
    const [x, y] = [0, BRIM + 0.24];
    for (const s of SIDES) press.stroke([[x - 0.13, y - 0.1 * s - 0.04], [x + 0.13, y + 0.1 * s - 0.04]], 0.036, PAPER);
    press.fill(oval(x, y + 0.02, 0.09, 0.085), PAPER);
    for (const s of SIDES) press.fill(oval(x + s * 0.034, y + 0.02, 0.021), INK);
  } },
  wizard: { top: 1.66, over: (press, { accent, top }) => {
    press.shape(blob([[-0.44, BRIM + 0.02], [-0.27, 1.05], [-0.02, top - 0.16], [0.2, top], [0.18, top - 0.2], [0.28, 1.04], [0.44, BRIM + 0.02]]), accent);
    for (const [x, y, r] of [[-0.13, 0.95, 0.075], [0.14, 1.07, 0.055], [0.02, 1.27, 0.05]] as const) press.fill(star(x, y, r), "#ffe27a");
    press.shape(blob([[-0.74, BRIM - 0.01], [-0.35, BRIM + 0.08], [0.35, BRIM + 0.08], [0.74, BRIM - 0.01], [0.35, BRIM - 0.06], [-0.35, BRIM - 0.06]]), accent, { shade: 0.6 });
    press.shape(band(0.42, BRIM + 0.045, 0.09, 0.03), C.gold, { shade: 0.3 });
  } },
  cowboy: { top: 1.18, over: (press, { accent, top }) => {
    press.shape(blob([[-0.4, BRIM], [-0.36, top - 0.1], [-0.19, top], [0, top - 0.075], [0.19, top], [0.36, top - 0.1], [0.4, BRIM]]), accent);
    press.shape(band(0.41, BRIM + 0.04, 0.09, 0.03), darker(accent, 0.6), { shade: 0 });
    press.shape(blob([[-0.82, BRIM + 0.17], [-0.44, BRIM + 0.05], [0, BRIM + 0.03], [0.44, BRIM + 0.05], [0.82, BRIM + 0.17], [0.56, BRIM - 0.06], [0, BRIM - 0.085], [-0.56, BRIM - 0.06]]), accent, { shade: 0.6 });
  } },
  "hard-hat": { top: 1.1, over: (press, { accent, top }) => {
    press.shape(crownOf(0.52, top, 2.2, BRIM + 0.02), accent);
    press.shape(pillow(0, (BRIM + top) / 2 + 0.03, 0.085, (top - BRIM) / 2, 3), lighter(accent, 0.25), { shade: 0.2 });
    press.shape(blob([[-0.62, BRIM - 0.01], [-0.3, BRIM + 0.06], [0.3, BRIM + 0.06], [0.62, BRIM - 0.01], [0.3, BRIM - 0.07], [-0.3, BRIM - 0.07]]), accent, { shade: 0.6 });
  } },
  party: { top: 1.5, over: (press, { accent, top }) => {
    const cone: Vec2[] = [...arc([-0.31, 0.76], [0, 0.69], [0.31, 0.76]), [0, top - 0.06]];
    press.fill(cone, accent);
    press.within(cone, () => { for (const [x, y] of [[-0.16, 0.82], [0.12, 0.88], [-0.04, 1], [0.08, 1.12], [-0.03, 1.24]] as const) press.fill(oval(x, y, 0.045), x > 0 ? C.yellow : PAPER); });
    press.stroke(cone, press.line, INK, true);
    press.shape(star(0, top - 0.09, 0.11), C.yellow, { shade: 0 });
  } },
  halo: { top: 1.16, over: (press, { top }) => { const ring = oval(0, top - 0.08, 0.36, 0.075); press.stroke(ring, 0.09, INK, true); press.stroke(ring, 0.052, "#ffe48a", true); } },
  headphones: { top: 1.0, over: (press, { accent }) => { press.strip(oval(0, 0.42, 0.55, 0.52, 0.06, Math.PI - 0.06), 0.075, accent); both(press, pillow(0.54, 0.38, 0.1, 0.17, 3), darker(accent, 0.25)); } },
  nightcap: { top: 1.16, over: (press, { accent, top }) => {
    press.shape(blob([[-0.5, BRIM + 0.03], [-0.36, 0.96], [0.06, top], [0.5, top - 0.1], [0.75, 0.86], [0.73, 0.5], [0.5, 0.52], [0.5, BRIM + 0.03]]), accent);
    press.shape(oval(0.66, 0.45, 0.095), PAPER);
    press.shape(band(0.55, BRIM - 0.03, 0.15), PAPER, { shade: 0.25 });
  } },
  "space-helmet": {
    top: 1.12,
    behind: (press, { top }) => press.shape(pillow(0, (top - 0.1) / 2, 0.7, (top + 0.1) / 2, 2.3), "#e6ebf3"),
    over: (press, { accent, top, fromBehind }) => {
      const middle = (top - 0.1) / 2;
      if (fromBehind) return press.shape(pillow(0, middle, 0.68, (top + 0.06) / 2, 2.3), "#e6ebf3");
      const glass = pillow(0, middle, 0.585, (top - 0.09) / 2, 2.4);
      press.fill(glass, "rgba(150,210,245,0.17)");
      press.stroke(glass, press.line, INK, true);
      press.stroke(oval(0, middle, 0.49, 0.42, 1.95, 2.65), 0.05, "rgba(255,255,255,0.85)");
      both(press, pillow(0.68, middle, 0.07, 0.13, 4), accent);
    },
  },
};
/** These leave the hair in view. */
export const OPEN_HATS: ReadonlySet<Hat> = new Set(["none", "halo", "headphones", "space-helmet"]);
/** Under a hat, ears and horns are cut short and peek out below the brim. */
const TUCKED = 1.02;

export const headTop = ({ hat, hair, species }: Character) => Math.max(HEAD_RATIO, HATS[hat].top ?? 0, HAIRSTYLES[hair].top ?? 0, ANATOMY[species].top ?? 0);
export const headExtent = (character: Character) => ({ left: -0.86, right: 0.86, bottom: -0.44, top: headTop(character) + 0.03 });
export const drawHead = (press: Press, { species, skin: skinColor, hair, hairColor, hat, accent }: Character, fromBehind: boolean) => {
  const hatted = !OPEN_HATS.has(hat);
  const [anatomy, locks, headwear] = [ANATOMY[species], HAIRSTYLES[hair], HATS[hat]];
  const skin = skinInk(skinColor, species);
  const head = (top = 0): Head => ({ skin, hair: C[hairColor], accent: C[accent], fromBehind, hatted, top });
  const ears = head(hatted ? Math.min(TUCKED, anatomy.top ?? 0) : anatomy.top);
  headwear.behind?.(press, head(headwear.top));
  if (!fromBehind) locks.behind?.(press, head(locks.top));
  anatomy.behind?.(press, ears);
  press.shape(pillow(0, MIDDLE, 0.5, MIDDLE, anatomy.square, anatomy.pear), skin, { shade: 0.36 });
  if (!hatted || species !== "cat") anatomy.over?.(press, ears);
  locks.over?.(press, head(locks.top));
  if (fromBehind) locks.behind?.(press, head(locks.top));
  headwear.over?.(press, head(headwear.top));
};
