/** Printed faces: big white eyes, pink cheeks and one line for everything else. Each mood is a print of its own. Measured in head widths, from the chin up. */
import { COLORS as C } from "../../colors.ts";
import { clamp, lerp, type Vec2 } from "../../geometry.ts";
import type { Expression } from "../../pose.ts";
import type { Character, FaceWear, Mood, Species } from "../../story-spec.ts";
import { OPEN_HATS } from "./heads.ts";
import { brightness, darker, INK, lighter, mix, PAPER } from "./ink.ts";
import { arc, blob, oval, pillow, SIDES, type Press } from "./press.ts";

export const FACE_EXTENT = { left: -0.6, right: 0.6, bottom: -0.24, top: 0.98 } as const;

interface Look {
  /** How far the upper and the lower lid cover the eye, and how much lower the upper lid is at the nose. */
  readonly lid: number; readonly under: number; readonly slant: number;
  readonly pupil: number;
  /** Eyes squeezed into arcs by a laugh. */
  readonly joy: boolean;
  /** Height of the inner and outer end of the brows, in hundredths, and how heavy they are. */
  readonly brows: Vec2; readonly weight: number;
  /** One brow higher than the other. */
  readonly crooked: number;
  readonly mouth: { /** -1 frown, 1 smile. */ readonly curve: number; readonly width: number; readonly open: number; /** Round instead of wide. */ readonly round: boolean; /** Clenched teeth. */ readonly teeth: boolean; readonly crooked: number; readonly wavy: boolean };
  readonly blush: number;
  readonly sweat: boolean; readonly tears: boolean; readonly bags: boolean; readonly vein: boolean;
}
type Sketch = Partial<Omit<Look, "mouth">> & { readonly mouth?: Partial<Look["mouth"]> };
const look = ({ mouth, ...rest }: Sketch): Look => ({
  lid: 0, under: 0, slant: 0, pupil: 1, joy: false, brows: [0, 0], weight: 1, crooked: 0, blush: 0.7, sweat: false, tears: false, bags: false, vein: false, ...rest,
  mouth: { curve: 0, width: 0.1, open: 0, round: false, teeth: false, crooked: 0, wavy: false, ...mouth },
});
const LOOKS: Record<Mood, Look> = {
  calm: look({ lid: 0.16, mouth: { curve: 0.18, width: 0.075 } }),
  happy: look({ under: 0.17, brows: [1, 0], blush: 1, mouth: { curve: 1, width: 0.12 } }),
  delighted: look({ joy: true, brows: [4, 1], blush: 1.3, mouth: { curve: 1, width: 0.15, open: 0.85 } }),
  proud: look({ lid: 0.42, under: 0.1, brows: [2, 5], crooked: 2, mouth: { curve: 0.95, width: 0.12, crooked: 0.02 } }),
  sly: look({ lid: 0.4, under: 0.24, slant: 0.32, brows: [-5, 4], weight: 1.2, crooked: 5, mouth: { curve: 0.85, width: 0.13, crooked: 0.06 } }),
  shocked: look({ pupil: 0.55, brows: [6, 4], blush: 0.3, mouth: { width: 0.075, open: 0.9, round: true } }),
  worried: look({ lid: 0.06, slant: -0.24, pupil: 0.85, brows: [6, -4], sweat: true, blush: 0.4, mouth: { curve: -0.35, width: 0.11, wavy: true } }),
  scared: look({ slant: -0.1, pupil: 0.42, brows: [8, -3], sweat: true, blush: 0.15, mouth: { curve: -0.3, width: 0.16, open: 0.55, teeth: true, wavy: true } }),
  sad: look({ lid: 0.22, slant: -0.4, brows: [7, -5], tears: true, mouth: { curve: -0.95, width: 0.095 } }),
  angry: look({ lid: 0.26, under: 0.14, slant: 0.6, pupil: 0.8, brows: [-9, 5], weight: 1.7, blush: 1.4, vein: true, mouth: { curve: -0.8, width: 0.13 } }),
  tired: look({ lid: 0.54, under: 0.1, slant: -0.1, brows: [-1, -3], bags: true, blush: 0.35, mouth: { curve: -0.25, width: 0.075, crooked: -0.015 } }),
};

/** Where the features of a face sit. */
interface Spot { readonly eyes: readonly [number, number]; readonly eyeY: number; readonly mouthY: number }
const USUAL: Spot = { eyes: [-0.2, 0.2], eyeY: 0.425, mouthY: 0.18 };
const SPOTS: Partial<Record<Species, Partial<Spot>>> = { frog: { eyes: [-0.24, 0.24], eyeY: 0.83, mouthY: 0.3 }, dog: { mouthY: 0.14 }, bear: { mouthY: 0.14 }, pig: { mouthY: 0.12 }, cow: { mouthY: 0.11 }, bird: { mouthY: 0.13, eyeY: 0.47 }, dinosaur: { eyeY: 0.5, mouthY: 0.17 } };
const EYE = { rx: 0.118, ry: 0.138, pupil: 0.066 } as const;

/** What a species has in the middle of its face, printed under the eyes and the mouth. */
type Draw = (press: Press, colors: { readonly skin: string; readonly hair: string; readonly accent: string }, spot: Spot) => void;
const nose = (color: string, size: number): Draw => (press, _, { mouthY }) => {
  const y = mouthY + 0.125;
  press.shape(blob([[-size, y + size * 0.42], [0, y + size * 0.6], [size, y + size * 0.42], [size * 0.35, y - size * 0.45], [0, y - size * 0.62], [-size * 0.35, y - size * 0.45]]), color, { line: press.line * 0.7, shade: 0.3 });
  press.fill(oval(-size * 0.3, y + size * 0.3, size * 0.24, size * 0.14), "rgba(255,255,255,0.6)");
};
const snout = (width: number, height: number, color: (skin: string) => string): Draw => (press, { skin }, { mouthY }) => press.shape(pillow(0, mouthY + 0.03, width, height, 2.3), color(skin), { line: 0, shade: 0.25 });
const pale = (skin: string) => lighter(skin, 0.6);
const whiskers: Draw = (press, { skin }, { mouthY }) => { for (const s of SIDES) for (const d of [0.045, -0.02]) press.stroke(arc([s * 0.27, mouthY + 0.08 + d], [s * 0.38, mouthY + 0.1 + d * 1.6], [s * 0.53, mouthY + 0.08 + d * 2.6]), press.line * 0.7, brightness(skin) < 0.35 ? lighter(skin, 0.6) : INK); };
const MARKINGS: Record<Species, readonly Draw[]> = {
  person: [(press, { skin }, { mouthY }) => press.stroke(arc([-0.03, mouthY + 0.155], [0, mouthY + 0.125], [0.032, mouthY + 0.155]), press.line, darker(skin, 0.5))],
  thing: [], frog: [(press, { skin }, { mouthY }) => { for (const s of SIDES) press.fill(oval(s * 0.05, mouthY + 0.16, 0.014, 0.01), darker(skin, 0.5)); }],
  cat: [whiskers, nose("#ee8b9f", 0.05)], mouse: [whiskers, nose("#ee8b9f", 0.055)], rabbit: [nose("#ee8b9f", 0.048), (press, _, { mouthY }) => press.shape(pillow(0, mouthY - 0.06, 0.05, 0.05, 4), PAPER, { line: press.line * 0.7, shade: 0 })],
  dog: [snout(0.21, 0.14, pale), nose(INK, 0.075)], bear: [snout(0.2, 0.135, pale), nose(INK, 0.07)], fox: [nose(INK, 0.06)],
  pig: [(press, { skin }, { mouthY }) => { press.shape(pillow(0, mouthY + 0.13, 0.13, 0.085, 2.4), darker(skin, 0.16), { line: press.line * 0.8 }); for (const s of SIDES) press.fill(oval(s * 0.045, mouthY + 0.13, 0.019, 0.032), darker(skin, 0.7)); }],
  cow: [snout(0.29, 0.15, () => "#f6bfc0"), (press, _, { mouthY }) => { for (const s of SIDES) press.fill(oval(s * 0.12, mouthY + 0.1, 0.024, 0.032), "#a4525f"); }],
  monkey: [(press) => { const face = lighter(C["skin-light"], 0.2); for (const s of SIDES) press.fill(oval(s * 0.17, 0.46, 0.2, 0.21), face); press.fill(pillow(0, 0.2, 0.33, 0.18, 2.3), face); }, (press, _, { mouthY }) => { for (const s of SIDES) press.fill(oval(s * 0.03, mouthY + 0.13, 0.013), INK); }],
  bird: [(press, _, { mouthY }) => press.shape(blob([[-0.15, mouthY + 0.13], [0, mouthY + 0.2], [0.15, mouthY + 0.13], [0.03, mouthY + 0.05], [-0.03, mouthY + 0.05]]), "#f2a03c", { line: press.line * 0.8 })],
  shark: [(press, { skin }, { mouthY }) => { for (const s of SIDES) press.fill(oval(s * 0.04, mouthY + 0.15, 0.014), darker(skin, 0.6)); }],
  dinosaur: [snout(0.3, 0.16, pale), (press, { skin }, { mouthY }) => { for (const s of SIDES) press.fill(oval(s * 0.06, mouthY + 0.13, 0.018), darker(skin, 0.7)); }],
  robot: [(press, { skin }) => press.shape(pillow(0, 0.4, 0.42, 0.31, 5), lighter(skin, 0.62), { line: press.line * 0.8, shade: 0.2 })],
  alien: [(press, { skin }, { mouthY }) => { for (const s of SIDES) press.fill(oval(s * 0.025, mouthY + 0.14, 0.01), darker(skin, 0.6)); }],
  monster: [(press, { skin }) => { for (const [x, y, r] of [[-0.33, 0.7, 0.05], [0.36, 0.68, 0.035], [0.27, 0.76, 0.025]] as const) press.fill(oval(x, y, r), darker(skin, 0.3)); }],
};
const FANGS: Partial<Record<Species, (press: Press, y: number, width: number) => void>> = {
  shark: (press, y, width) => { for (const k of [-0.75, -0.25, 0.25, 0.75]) press.shape([[k * width - 0.026, y + 0.012], [k * width + 0.026, y + 0.012], [k * width, y - 0.05]], PAPER, { line: press.line * 0.6, shade: 0 }); },
  monster: (press, y, width) => { for (const s of SIDES) press.shape([[s * width * 0.6 - 0.028, y - 0.008], [s * width * 0.6 + 0.028, y - 0.008], [s * width * 0.6, y + 0.065]], PAPER, { line: press.line * 0.6, shade: 0 }); },
};

interface Worn { readonly under?: Draw; readonly over?: Draw }
const DARK = "#241c2c";
const WORN: Record<FaceWear, Worn> = {
  none: {},
  glasses: { over: (press, _, { eyes, eyeY }) => {
    for (const x of eyes) { press.fill(oval(x, eyeY, 0.165, 0.17), "rgba(190,230,250,0.2)"); press.stroke(oval(x, eyeY, 0.165, 0.17), 0.036, DARK, true); }
    press.stroke(arc([eyes[0] + 0.165, eyeY + 0.02], [0, eyeY + 0.06], [eyes[1] - 0.165, eyeY + 0.02]), 0.032, DARK);
    for (const s of SIDES) press.stroke([[s * 0.365, eyeY + 0.03], [s * 0.49, eyeY + 0.06]], 0.032, DARK);
  } },
  sunglasses: { over: (press, _, { eyes, eyeY }) => {
    press.stroke([[-0.49, eyeY + 0.09], [0.49, eyeY + 0.09]], 0.045, DARK);
    for (const x of eyes) { press.fill(blob([[x - 0.17, eyeY + 0.1], [x + 0.17, eyeY + 0.1], [x + 0.14, eyeY - 0.09], [x, eyeY - 0.13], [x - 0.14, eyeY - 0.09]]), DARK); press.stroke([[x - 0.09, eyeY + 0.04], [x - 0.03, eyeY - 0.05]], 0.03, "#8c9cc4"); }
  } },
  eyepatch: { over: (press, _, { eyes: [, x], eyeY }) => {
    press.stroke([[x - 0.6, eyeY + 0.34], [x + 0.29, eyeY - 0.06]], 0.036, DARK);
    press.shape(blob([[x - 0.15, eyeY + 0.12], [x + 0.15, eyeY + 0.1], [x + 0.11, eyeY - 0.12], [x, eyeY - 0.16], [x - 0.12, eyeY - 0.11]]), DARK, { shade: 0 });
  } },
  beard: { under: (press, { hair }, { mouthY }) => press.shape(blob([[-0.49, 0.38], [-0.38, 0.26], [-0.15, mouthY + 0.1], [0, mouthY + 0.075], [0.15, mouthY + 0.1], [0.38, 0.26], [0.49, 0.38], [0.46, 0.04], [0.25, -0.13], [0, -0.2], [-0.25, -0.13], [-0.46, 0.04]]), hair, { shade: 0.35 }) },
  moustache: { over: (press, { hair }, { mouthY }) => { for (const s of SIDES) press.shape(blob([[0, mouthY + 0.11], [s * 0.11, mouthY + 0.125], [s * 0.27, mouthY + 0.03], [s * 0.13, mouthY + 0.03], [0, mouthY + 0.05]]), hair, { line: press.line * 0.8 }); } },
  mask: { over: (press, { accent }, { mouthY }) => {
    press.shape(blob([[-0.44, mouthY + 0.13], [0, mouthY + 0.19], [0.44, mouthY + 0.13], [0.36, -0.03], [0, -0.09], [-0.36, -0.03]]), accent, { shade: 0.35 });
    for (const y of [0.08, 0, -0.08]) press.stroke(arc([-0.33, mouthY + y], [0, mouthY + y - 0.04], [0.33, mouthY + y]), press.line * 0.6, darker(accent, 0.45));
  } },
};

export interface Face { readonly mood: Mood; readonly expression: Expression; readonly species: Species; readonly wear: FaceWear; readonly skin: string; readonly hair: string; readonly accent: string; /** Which side lopsided things lean to. */ readonly side: -1 | 1; readonly hatted: boolean }
export const faceOf = ({ species, face, hairColor, accent, hat }: Character, mood: Mood, expression: Expression, skin: string, side: -1 | 1): Face => ({ mood, expression, species, wear: face, skin, hair: C[hairColor], accent: C[accent], side, hatted: !OPEN_HATS.has(hat) });

const tenth = (value: number) => Math.round(value * 12) / 12;
/** Small differences nobody can see are printed the same, so most pictures need no new print. */
export const settled = (face: Face): Face => {
  const { mouthOpen, eyeOpen, gaze, browRaise } = face.expression;
  return { ...face, expression: { ...face.expression, mouthOpen: tenth(clamp(mouthOpen)), eyeOpen: tenth(clamp(eyeOpen, 0, 1.25)), gaze: [tenth(clamp(gaze[0], -1, 1)), tenth(clamp(gaze[1], -1, 1))], browRaise: tenth(clamp(browRaise, -1, 1.3)), browTilt: 0 } };
};
/** Everything a print of a face depends on: whoever has the same shares it. */
export const keyOf = ({ expression: { mouthOpen, eyeOpen, gaze, browRaise }, ...who }: Face) => [...Object.values(who), mouthOpen, eyeOpen, ...gaze, browRaise].join("|");

const SHUT = 0.2;
const THROAT = "#7c2438";
const TONGUE = "#f07f7c";
export const drawFace = (press: Press, { mood, expression, species, wear, skin, hair, accent, side, hatted }: Face) => {
  const { lid, under, slant, pupil, joy, brows, weight, crooked, mouth, blush, sweat, tears, bags, vein } = LOOKS[mood];
  const { mouthOpen, eyeOpen, gaze, browRaise } = expression;
  /** A frog in a hat has its eyes under the brim, where everybody else has them. */
  const spot: Spot = { ...USUAL, ...(species === "frog" && hatted ? { mouthY: 0.16 } : SPOTS[species]) };
  const { eyes, eyeY, mouthY } = spot;
  const colors = { skin, hair, accent };
  const ground = species === "robot" ? lighter(skin, 0.62) : species === "monkey" ? C["skin-light"] : wear === "beard" ? hair : skin;
  /** On something dark a brown line would vanish. */
  const lineOn = (color: string) => (brightness(color) < 0.27 ? mix(color, "#ffe9d2", 0.75) : INK);

  for (const draw of MARKINGS[species]) draw(press, colors, spot);
  WORN[wear].under?.(press, colors, spot);
  const cheeks = mood === "angry" ? "214,58,48" : "240,96,104";
  if (species !== "robot" && wear !== "beard") for (const x of eyes) press.fill(oval(x + Math.sign(x) * 0.105, Math.min(eyeY, 0.5) - 0.175, 0.078, 0.05), `rgba(${cheeks},${0.42 * Math.min(1.5, blush)})`);

  for (const x of eyes) {
    const outward = Math.sign(x);
    const wide = 1 + clamp(eyeOpen - 1, 0, 0.25) * 0.5;
    const [rx, ry] = [EYE.rx * wide, EYE.ry * wide];
    const white = oval(x, eyeY, rx, ry);
    if (joy && eyeOpen > SHUT) press.stroke(arc([x - 0.105, eyeY - 0.045], [x, eyeY + 0.14], [x + 0.105, eyeY - 0.045]), press.line * 1.9, lineOn(skin));
    else if (eyeOpen <= SHUT) press.stroke(arc([x - 0.105, eyeY + 0.01], [x, eyeY - 0.085], [x + 0.105, eyeY + 0.01]), press.line * 1.8, lineOn(skin));
    else {
      press.fill(white, "#fffdf8");
      const [px, py] = [x + gaze[0] * 0.044, eyeY + gaze[1] * 0.05];
      press.within(white, () => {
        const r = EYE.pupil * pupil;
        press.fill(oval(px, py, r, r * 1.12), "#2c1722");
        press.fill(oval(px + r * 0.34, py + r * 0.42, r * 0.33), "#ffffff");
        press.fill(oval(px - r * 0.36, py - r * 0.4, r * 0.16), "rgba(255,255,255,0.75)");
        const cover = clamp(lid + (1 - Math.min(1, eyeOpen)) * 0.85, 0, 0.92);
        const lidAt = (dx: number) => eyeY + ry - cover * 2 * ry + slant * dx * outward;
        const skinny = species === "monkey" || species === "robot" ? ground : skin;
        if (cover > 0.02 || slant) { press.fill([[x - 0.2, lidAt(-0.2)], [x + 0.2, lidAt(0.2)], [x + 0.2, eyeY + 0.3], [x - 0.2, eyeY + 0.3]], darker(skinny, 0.1)); press.stroke([[x - 0.2, lidAt(-0.2)], [x + 0.2, lidAt(0.2)]], press.line * 1.2); }
        if (under > 0) { const y = eyeY - ry + under * 2 * ry; press.fill([[x - 0.2, y - 0.03], [x, y + 0.02], [x + 0.2, y - 0.03], [x + 0.2, eyeY - 0.3], [x - 0.2, eyeY - 0.3]], skinny); press.stroke(arc([x - 0.2, y - 0.03], [x, y + 0.045], [x + 0.2, y - 0.03]), press.line * 0.9); }
      });
      press.stroke(white, press.line * 1.15, INK, true);
    }
    if (bags) press.stroke(arc([x - 0.075, eyeY - 0.16], [x, eyeY - 0.205], [x + 0.075, eyeY - 0.16]), press.line * 0.8, darker(skin, 0.45));
    const lifted = eyeY + 0.18 + clamp(browRaise, -1, 1.3) * 0.05 + (outward === side ? crooked * 0.01 : 0);
    /** Under a brim there is no room for a raised brow. */
    const highest = hatted ? 0.612 : 1;
    const [inner, outer]: [Vec2, Vec2] = [[x - outward * 0.09, Math.min(highest, lifted + brows[0] * 0.0075)], [x + outward * 0.115, Math.min(highest - 0.02, lifted + brows[1] * 0.0075)]];
    press.stroke(arc(inner, [x, (inner[1] + outer[1]) / 2 + (hatted ? 0.02 : 0.045) / weight], outer), press.line * 1.75 * weight, lineOn(skin));
  }

  const talking = mouthOpen > 0.12;
  const open = Math.max(mouth.open, talking ? mouthOpen : 0);
  const isRound = mouth.round || (talking && mouth.curve < 0.3 && !mouth.teeth && mouthOpen > 0.6);
  const width = mouth.width * (talking && !isRound ? 0.9 + 0.2 * (1 - mouthOpen) : 1);
  const lineAt = (k: number) => mouthY + mouth.curve * (0.02 - 0.062 * (1 - k * k)) + mouth.crooked * side * k + (mouth.wavy ? 0.013 * Math.sin(k * 7.5) : 0);
  const across = Array.from({ length: 21 }, (_, i) => i / 10 - 1);
  if (open < 0.1) press.stroke(across.map((k): Vec2 => [k * width, lineAt(k)]), press.line * 1.6, lineOn(ground));
  else {
    const height = lerp(0.05, 0.19, open);
    const shape = isRound ? pillow(0, mouthY, Math.max(0.05, width * 0.95), height * 0.62, 2.2)
      : mouth.teeth ? pillow(0, mouthY, width, height * 0.5, 4).map(([x, y]): Vec2 => [x, y + 0.012 * Math.sin((x / width) * 7)])
      : [...across.map((k): Vec2 => [k * width, lineAt(k) + (mouth.curve > 0 ? 0.03 : height * 0.6 * (1 - k * k))]), ...across.toReversed().map((k): Vec2 => [k * width, lineAt(k) + (mouth.curve > 0 ? 0.03 : 0) - (mouth.curve > 0 ? height : height * 0.45) * Math.sqrt(1 - k * k)])];
    press.fill(shape, THROAT);
    press.within(shape, () => {
      if (mouth.teeth) { press.fill(shape, "#fffdf8"); press.stroke([[-width, mouthY], [width, mouthY]], press.line * 0.7); for (const k of [-0.6, -0.2, 0.2, 0.6]) press.stroke([[k * width, mouthY - 0.2], [k * width, mouthY + 0.2]], press.line * 0.6); return; }
      const lowest = Math.min(...shape.map(([, y]) => y));
      press.fill(oval(0, lowest + 0.005, width * 0.68, height * 0.38), TONGUE);
      if (!isRound && mouth.curve > 0.3) press.fill([[-width, mouthY + 0.2], [width, mouthY + 0.2], [width * 0.9, lineAt(0.8) + 0.02], [0, lineAt(0) + 0.004], [-width * 0.9, lineAt(0.8) + 0.02]], "#fffdf8");
    });
    press.stroke(shape, press.line * 1.2, lineOn(ground), true);
  }
  FANGS[species]?.(press, open < 0.1 ? lineAt(0.4) : mouthY + 0.02, width);

  if (sweat) { const [x, y] = [side * (species === "thing" ? 0.34 : 0.44), eyeY + (species === "thing" ? 0.12 : 0.2)]; press.shape(blob([[x, y + 0.1], [x + 0.05, y - 0.01], [x, y - 0.05], [x - 0.05, y - 0.01]]), "#8fd4f7", { line: press.line * 0.8, shade: 0.2 }); }
  if (tears) for (const x of eyes) press.shape(blob([[x + Math.sign(x) * 0.06, eyeY - 0.1], [x + Math.sign(x) * 0.105, eyeY - 0.2], [x + Math.sign(x) * 0.06, eyeY - 0.245], [x + Math.sign(x) * 0.015, eyeY - 0.2]]), "#8fd4f7", { line: press.line * 0.8, shade: 0.2 });
  if (vein) { const [x, y] = [side * 0.37, 0.76]; for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.4; const at = (r: number, d: number): Vec2 => [x + Math.cos(a + d) * r, y + Math.sin(a + d) * r]; press.stroke(arc(at(0.075, 0.5), at(0.005, 0), at(0.075, -0.5)), press.line * 1.2, "#c92f2f"); } }
  WORN[wear].over?.(press, colors, spot);
};
