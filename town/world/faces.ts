/** Eyes, brows and mouths, how they move, and what people wear on their faces. */
import { clamp, type Vec3 } from "../../render/src/geometry.ts";
import type { Mouth } from "../../render/src/pose.ts";
import type { EyeStyle, FaceWear, Look } from "../src/look.ts";
import { frontOf, onSkull } from "./anatomy.ts";
import { SIDES, type Wearer } from "./body.ts";
import { coveringOf } from "./hats.ts";
import { cord, sheet } from "./sheets.ts";
import { INK, type Solids } from "./solids.ts";
import { against, darker, GOLD, isDark, lighter, PINK, RED, SNOW, WHITE } from "./tints.ts";

const BARE = { bare: true } as const;
const [ACROSS, WHOLE] = [Math.PI / 2, Math.PI * 2];
const UNSEEN = 1e-4;

interface EyeDesign { readonly wide: number; readonly high: number; /** How far its pupil moves. */ readonly roams: number; readonly white: (s: Solids, iris: string) => void; readonly pupil: (s: Solids, iris: string) => void; /** Half closed, and tipped towards the nose. */ readonly lid?: readonly [low: number, tip: number] }
const [WIDE, HIGH] = [0.19, 0.232];
/** Eyes reach some way into the head, because it curves away beside them. */
const EYE_DEEP = 0.16;
const eyeball = (scale = 1, color?: (iris: string) => string) => (s: Solids, iris: string) => { s.lens(color?.(iris) ?? WHITE, [WIDE * scale, HIGH * scale, EYE_DEEP], [0, 0, 0.05 - EYE_DEEP / 2]); };
const shine = (s: Solids, x: number, y: number, size: number) => s.lens(WHITE, [size, size, 0.02], [x, y, 0.066]);
/** A dark eye is all pupil; any other has one inside. */
const pupil = (scale = 1) => (s: Solids, iris: string) => {
  s.lens(iris, [WIDE * 0.52 * scale, HIGH * 0.53 * scale, 0.06], [0, 0, 0.035]);
  if (!isDark(iris)) s.lens(INK, [WIDE * 0.3 * scale, HIGH * 0.32 * scale, 0.04], [0, 0, 0.052]);
  shine(s, 0.022 * scale, 0.032 * scale, 0.036 * scale);
};
const UNPAINTED = "#2b1628";
const ofCats = (iris: string) => (iris === UNPAINTED ? "#e8c93f" : iris);
const EYES: Record<EyeStyle, EyeDesign> = {
  round: { wide: WIDE, high: HIGH, roams: 1, white: eyeball(), pupil: pupil() },
  big: { wide: WIDE * 1.32, high: HIGH * 1.32, roams: 1.3, white: eyeball(1.32), pupil: pupil(1.45) },
  sleepy: { wide: WIDE, high: HIGH, roams: 0.8, white: eyeball(), pupil: pupil(), lid: [0.12, 0] },
  angry: { wide: WIDE, high: HIGH, roams: 0.9, white: eyeball(), pupil: pupil(), lid: [0.42, 0.42] },
  sparkly: { wide: WIDE * 1.12, high: HIGH * 1.12, roams: 0.55, white: eyeball(1.12), pupil: (s, iris) => {
    s.lens(iris, [WIDE * 0.86, HIGH * 0.84, 0.06], [0, 0, 0.032]).lens(isDark(iris) ? lighter(iris, 0.25) : lighter(iris, 0.5), [WIDE * 0.6, HIGH * 0.36, 0.04], [0, -0.042, 0.047]).lens(INK, [WIDE * 0.42, HIGH * 0.44, 0.04], [0, 0.006, 0.05]);
    s.add(sheet((u, v) => { const angle = u * WHOLE; const far = (0.012 + 0.03 * Math.abs(Math.cos(angle * 2)) ** 3) * v; return [0.028 + Math.cos(angle) * far, 0.042 + Math.sin(angle) * far, 0.082]; }, { across: 8, down: 1, round: true, isJagged: true }), WHITE, [0, 0, 0], BARE); shine(s, -0.032, -0.036, 0.026); shine(s, 0.036, -0.03, 0.016);
  } },
  cat: { wide: WIDE * 1.06, high: HIGH * 0.98, roams: 0.7, white: (s, iris) => { s.lens(ofCats(iris), [WIDE * 1.06, HIGH * 0.98, EYE_DEEP], [0, 0, 0.05 - EYE_DEEP / 2]); }, pupil: (s) => { s.lens(INK, [0.05, HIGH * 0.8, 0.05], [0, 0, 0.034]); shine(s, 0.024, 0.045, 0.032); }, lid: [0.8, 0.3] },
  button: { wide: 0.16, high: 0.16, roams: 0, white: (s, iris) => {
    s.tube(iris, [0.08, 0.085, 0.045], [0, 0, 0.015], { turn: [ACROSS, 0, 0], ...BARE }).ring(against(iris, 0.28), [0.068, 0.011], [0, 0, 0.038], BARE);
    [[-1, -1], [1, 1], [-1, 1], [1, -1]].forEach(([x, y], i) => { s.lens(against(iris, 0.62), [0.022, 0.022, 0.014], [x! * 0.021, y! * 0.021, 0.038]); if (i % 2) s.pill(against(iris, 0.62), [0.0055, 0.05], [0, 0, 0.042], { turn: [0, 0, i > 2 ? 0.785 : -0.785], ...BARE }); });
  }, pupil: () => {} },
};
/** An alien's are all pupil. */
const ALIEN_EYE: EyeDesign = { wide: 0.2, high: 0.27, roams: 0.8, white: (s, iris) => { s.lens(iris, [0.2, 0.28, EYE_DEEP], [0, 0, 0.05 - EYE_DEEP / 2]); }, pupil: (s, iris) => { s.lens(isDark(iris) ? WHITE : INK, [0.095, 0.12, 0.05], [0, 0, 0.036]).lens(isDark(iris) ? INK : WHITE, [0.03, 0.03, 0.02], [0.03, 0.045, 0.058]); } };

/** Part of a circle, open at the top. */
const bend = (radius: number, angle: number, thick = 0.0175) => cord((v) => { const at = (v - 0.5) * angle; return [Math.sin(at) * radius, -Math.cos(at) * radius, 0]; }, thick);
const MOUTHS: Record<Mouth, (s: Solids, lip: string) => void> = {
  smile: (s, lip) => { s.add(bend(0.08, 2.5), lip, [0, 0.052, 0], BARE); },
  frown: (s, lip) => { s.add(bend(0.075, 2.2), lip, [0, -0.055, 0], { turn: [0, 0, Math.PI], ...BARE }); },
  flat: (s, lip) => { s.pill(lip, [0.0165, 0.1], [0, 0, 0], { turn: [0, 0, ACROSS], ...BARE }); },
  round: (s) => { s.lens("#5a1f2b", [0.1, 0.125, 0.04], [0, 0, 0]).lens("#e06b78", [0.066, 0.045, 0.03], [0, -0.034, 0.012]); },
  grin: (s) => { s.add(sheet((u, v) => { const side = (u - 0.5) * 2; const down = v * Math.sqrt(1 - side * side); return [side * 0.115, 0.05 - 0.13 * down, 0.025 * Math.sqrt(Math.max(0, 1 - side * side - down * down))]; }, { across: 10, down: 2 }), "#5a1f2b", [0, 0, 0], BARE).lens("#e06b78", [0.115, 0.07, 0.03], [0, -0.036, 0.012]).add(sheet((u, v) => [(u - 0.5) * 0.18, 0.05 - v * 0.035, 0.029], { across: 1, down: 1 }), WHITE, [0, 0, 0], BARE); },
};
/** Frames that nothing would be seen behind. */
const HIDES_EYES: ReadonlySet<FaceWear> = new Set(["sunglasses", "heart-glasses", "3d-glasses"]);

export const drawFace = (wearer: Wearer) => {
  const { look: { species, eyes: style, paint, hair, face: wears }, puppet, head, anatomy: { face } } = wearer;
  const design = species === "alien" && style === "round" ? ALIEN_EYE : EYES[style];
  const size = species === "alien" && style !== "round" ? face.eyeSize * 0.92 : species === "alien" ? 1.12 : face.eyeSize;
  const browColor = species === "person" && hair !== "none" ? darker(paint.hair, 0.2) : isDark(face.skin) ? lighter(face.skin, 0.62) : INK;
  const lash = isDark(face.skin) ? lighter(face.skin, 0.62) : INK;
  /** A frog's hat sits right on its eyes. */
  const hidesBrows = species === "frog" && coveringOf(wearer.look) !== "nothing";
  face.eyes.forEach(([x, y, z], i) => {
    const side = SIDES[i]!;
    const isHidden = HIDES_EYES.has(wears) || (wears === "eyepatch" && i === 1);
    const tilt = species === "alien" ? side * 0.14 : 0;
    const brow = puppet.joint(head, [x, y, z]);
    brow.scale.setScalar(size);
    if (!hidesBrows) puppet.on(brow).pill(browColor, [0.0185, 0.105], [0, 0, 0.02], { turn: [0, 0, ACROSS], ...BARE });
    const browUp = (design.high / 2) * size + 0.04;
    const eye = isHidden ? undefined : puppet.joint(head, [x, y, z]);
    if (eye) {
      const [ball, shut] = [puppet.joint(eye, [0, 0, 0]), puppet.joint(eye, [0, 0, 0])];
      const gaze = puppet.joint(ball, [0, 0, 0]);
      eye.scale.setScalar(size); eye.rotation.z = tilt;
      design.white(puppet.on(ball), paint.eyes);
      design.pupil(puppet.on(gaze), paint.eyes);
      if (design.lid) {
        const [low, tip] = design.lid;
        const [wide, high] = [design.wide / 2 + 0.008, design.high / 2 + 0.008];
        /** From the top down to a straight edge across the eye. */
        const at = (u: number, v: number): Vec3 => { const angle = (u - 0.5) * Math.PI; const sx = Math.sin(angle); const edge = low + side * -tip * -sx; const top = Math.sqrt(Math.max(0, 1 - sx * sx)); const up = top + (Math.min(top, Math.max(-top, edge)) - top) * v; return [sx * wide, up * high, Math.sqrt(Math.max(0, 1 - sx * sx - up * up)) * 0.062 + 0.024]; };
        puppet.on(ball).add(sheet(at, { across: 12, down: 3 }), darker(face.skin, 0.1), [0, 0, 0], BARE).add(cord((v) => at(0.03 + v * 0.94, 1), 0.0095), INK, [0, 0, 0], BARE);
      }
      puppet.on(shut).add(bend(design.wide * 0.4, 2.2, 0.013), lash, [0, design.wide * 0.22, 0.04], BARE);
      puppet.moves(({ pose: { expression: { eyeOpen, gaze: [across, up] } } }) => {
        const open = clamp(eyeOpen, 0.06, 1.15);
        const isShut = open < 0.16;
        ball.scale.set(isShut ? UNSEEN : 1, isShut ? UNSEEN : open, isShut ? UNSEEN : 1);
        shut.scale.setScalar(isShut ? 1 : UNSEEN);
        gaze.position.set(clamp(across, -1, 1) * 0.04 * design.roams, clamp(up, -1, 1) * 0.045 * design.roams, 0);
      });
    }
    puppet.moves(({ pose: { expression: { browRaise, browTilt } } }) => { brow.position.y = y + browUp + browRaise * 0.042; brow.rotation.z = -side * browTilt * 0.4; });
  });
  const lips = puppet.joint(head, face.mouth);
  const mouths = (Object.entries(MOUTHS) as [Mouth, (s: Solids, lip: string) => void][]).map(([name, draw]) => { const joint = puppet.joint(lips, [0, 0, 0]); draw(puppet.on(joint), isDark(face.skin) && face.skin === paint.belly ? lash : INK); return { name, joint }; });
  puppet.moves(({ pose: { expression: { mouth, mouthOpen } } }) => {
    const speaks = mouthOpen > 0.12;
    const now = speaks ? (mouth === "grin" ? "grin" : "round") : mouth;
    for (const { name, joint } of mouths) joint.scale.setScalar(name === now ? 1 : UNSEEN);
    lips.scale.y = speaks ? 0.6 + mouthOpen : 1;
  });
};

interface Mask { readonly wearer: Wearer; readonly s: Solids; readonly color: string; readonly eyes: readonly [Vec3, Vec3]; readonly size: number; readonly mouth: Vec3; readonly nose: Vec3; /** How far forward the face is at a point. */ readonly front: (x: number, y: number) => number }
/** What has no colour of its own until somebody paints it. */
const NATURAL: Partial<Record<FaceWear, (look: Look) => string>> = {
  beard: ({ paint }) => paint.hair, moustache: ({ paint }) => paint.hair, goatee: ({ paint }) => paint.hair, mask: () => SNOW, monocle: () => GOLD, "heart-glasses": () => "#e8506e", "3d-glasses": () => SNOW, "clown-nose": () => RED,
  freckles: ({ paint }) => darker(paint.skin, 0.36), blush: () => PINK, "face-paint": () => RED,
};
/** From the glasses back to the ears. */
const temples = ({ s, color, eyes, size, wearer: { anatomy: { alive, skull } } }: Mask, half: number) => { if (!alive) SIDES.forEach((side, i) => { const [x, y, z] = eyes[i]!; const [ex, , ez] = onSkull(skull, side * 1.72, 0.14, 0.012); s.add(cord((v) => { const [px, , pz] = onSkull(skull, side * (0.75 + 0.95 * v), 0.14, 0.02); return v < 0.08 ? [x + side * half * size, y, z + 0.05] : [v > 0.99 ? ex : px, y + 0.01, v > 0.99 ? ez : pz]; }, 0.011, { along: 7 }), color, [0, 0, 0], BARE); }); };
const heartAt = (angle: number) => [0.92 * Math.sin(angle) ** 3, 0.82 * Math.cos(angle) - 0.32 * Math.cos(2 * angle) - 0.13 * Math.cos(3 * angle) - 0.06 * Math.cos(4 * angle)] as const;
const FACES: Record<Exclude<FaceWear, "none">, (mask: Mask) => void> = {
  glasses: (mask) => { const { s, color, eyes, size } = mask; eyes.forEach(([x, y, z]) => s.ring(color, [0.118 * size, 0.0185], [x, y, z + 0.055], BARE)); const [[ax, y, z], [bx]] = eyes; const gap = bx - ax - 0.236 * size; if (gap > 0) s.add(cord((v) => [ax + 0.118 * size + gap * v, y + 0.02 + 0.018 * Math.sin(v * Math.PI), z + 0.065], 0.013, { along: 3 }), color, [0, 0, 0], BARE); temples(mask, 0.118); },
  sunglasses: (mask) => {
    const { s, color, eyes, size } = mask;
    eyes.forEach(([x, y, z], i) => { const side = SIDES[i]!; s.box(color, [0.265 * size, 0.185 * size, 0.055], [x + side * 0.004, y, z + 0.055], { radius: 0.05, turn: [0, side * 0.16, 0] }); [0, 1].forEach((k) => s.pill(lighter(color, 0.5), [k ? 0.007 : 0.012, 0.07 * size], [x - 0.045 * size + k * 0.036, y + 0.018, z + 0.088], { turn: [0, side * 0.16, -0.6], ...BARE })); });
    const [[ax, y, z], [bx]] = eyes; s.box(color, [bx - ax - 0.2 * size, 0.03, 0.035], [(ax + bx) / 2, y + 0.045, z + 0.07], BARE); temples(mask, 0.13);
  },
  "heart-glasses": (mask) => {
    const { s, color, eyes, size } = mask;
    eyes.forEach(([x, y, z]) => { for (const [scale, tone, deep] of [[0.158, color, 0.05], [0.115, lighter(color, 0.42), 0.0565]] as const) s.add(sheet((u, v) => { const [hx, hy] = heartAt(-u * WHOLE); return [x + hx * scale * size * v, y + (hy * scale + 0.005) * size * v, z + 0.03 + deep]; }, { across: 18, down: 1, thick: deep < 0.055 ? 0.035 : 0, round: true, isPatch: true }), tone, [0, 0, 0], deep < 0.055 ? {} : BARE); s.pill(WHITE, [0.009, 0.035], [x - 0.052 * size, y + 0.045 * size, z + 0.092], { turn: [0, 0, -0.7], ...BARE }); });
    const [[ax, y, z], [bx]] = eyes; s.box(color, [Math.max(0.04, bx - ax - 0.24 * size), 0.028, 0.03], [(ax + bx) / 2, y + 0.03, z + 0.062], BARE); temples(mask, 0.13);
  },
  "3d-glasses": (mask) => {
    const { s, color, eyes, size } = mask;
    const [[ax, y, z], [bx]] = eyes;
    s.box(color, [bx - ax + 0.27 * size, 0.2 * size, 0.045], [(ax + bx) / 2, y, z + 0.055], { radius: 0.025 });
    eyes.forEach(([x], i) => { s.box(i ? "#39b6d8" : "#e0453c", [0.185 * size, 0.125 * size, 0.03], [x, y, z + 0.069], { radius: 0.014, ...BARE }).pill(WHITE, [0.007, 0.04], [x - 0.045, y + 0.02, z + 0.086], { turn: [0, 0, -0.6], ...BARE }); });
    temples(mask, 0.13);
  },
  monocle: ({ s, color, eyes, size, wearer: { puppet, head } }) => { const [x, y, z] = eyes[1]; s.ring(color, [0.122 * size, 0.019], [x, y, z + 0.055]).pill(WHITE, [0.007, 0.03], [x - 0.05, y + 0.05, z + 0.08], { turn: [0, 0, -0.7], ...BARE }); const chain = puppet.joint(head, [x + 0.115 * size, y - 0.045, z + 0.05]); const links = puppet.on(chain); for (let i = 0; i < 9; i++) { const v = i / 8; links.ball(color, [0.022, 0.022, 0.022], [0.055 * Math.sin(v * 3), -0.36 * v, -0.13 * v], BARE); } puppet.moves(({ drag, twist }) => chain.rotation.set(drag[2] * 1 + twist[0], 0, -drag[0] * 1.4 + twist[2])); },
  eyepatch: ({ s, color, eyes, size, wearer: { anatomy: { skull, alive } } }) => {
    const [x, y, z] = eyes[1];
    s.ball(color, [0.215 * size, 0.22 * size, 0.07], [x, y - 0.005, z + 0.035]);
    if (!alive) s.add(cord((v) => onSkull(skull, 0.4 + v * WHOLE, 0.16 + 0.42 * Math.cos(v * WHOLE + 0.4 + 0.9), 0.014), 0.0125, { along: 18 }), color, [0, 0, 0], BARE);
    else s.add(cord((v) => [x + 0.16 * (v - 0.5) * 2.4, y + (v - 0.5) * 0.22, z + 0.012], 0.0125, { along: 3 }), color, [0, 0, 0], BARE);
  },
  beard: (mask) => {
    const { s, color, mouth: [mx, my, mz], wearer: { anatomy: { alive, skull } } } = mask;
    if (alive) [[-0.15, -0.02, 0.15], [0.15, -0.02, 0.15], [-0.09, -0.09, 0.18], [0.09, -0.09, 0.18], [0, -0.15, 0.2]].forEach(([x, y, size]) => s.ball(color, [size!, size!, size! * 0.7], [mx + x!, my + y! - 0.05, mz]));
    else {
      const low = Math.asin(clamp((my - 0.055 - skull.centre[1]) / (skull.half[1] + 0.05), -1, 1));
      s.add(sheet((u, v) => { const around = (u - 0.5) * 3.1; const middle = Math.cos(around) ** 2; const top = 0.12 + (low - 0.12) * Math.min(1, middle * 1.35); const rise = top + (-1.15 - top) * v; const [x, y, z] = onSkull(skull, around, rise, 0.045 + 0.05 * Math.sin(v * 2.6)); const jut = Math.max(0, mz - frontOf(skull, 0, my)) * middle; return [x, y - 0.075 * middle * v - 0.022 * v * Math.cos(around * 9), z + jut + 0.05 * middle * v]; }, { across: 18, down: 5, thick: 0.05, isLined: true }), color, [0, 0, 0]);
    }
    FACES.moustache({ ...mask, s });
  },
  moustache: ({ s, color, mouth: [mx, my, mz], nose: [, ny], front }) => SIDES.forEach((side) => { const y = Math.min(ny - 0.045, my + 0.085); s.add(cord((v) => { const x = mx + side * (0.012 + 0.2 * v); return [x, y + 0.012 - 0.055 * Math.sin(v * 2.4) + 0.085 * v ** 3, Math.max(mz - 0.13 * v, front(x, y) + 0.005) + 0.025]; }, (v) => 0.046 * Math.sin((0.3 + v * 0.66) * Math.PI) + 0.008, { along: 6 }), color, [0, 0, 0]); }),
  goatee: ({ s, color, mouth: [mx, my, mz] }) => { s.add(cord((v) => [mx, my - 0.055 - 0.2 * v, mz - 0.03 + 0.03 * Math.sin(v * 2.4)], (v) => 0.066 * (1 - v) ** 0.7 + 0.008, { along: 4 }), color, [0, 0, 0]).pill(color, [0.017, 0.03], [mx, my - 0.05, mz + 0.012], BARE); },
  mask: ({ s, color, mouth: [mx, my, mz], front, wearer: { anatomy: { skull, alive } } }) => {
    const at = (u: number, v: number, out = 0): Vec3 => { const x = mx + (u - 0.5) * 0.5; const y = my + 0.12 - 0.25 * v; const middle = Math.cos((u - 0.5) * 2.6); return [x, y, Math.max(front(x, y) + 0.02, mz + 0.045 * middle * Math.sin(v * Math.PI) - (1 - middle) * 0.12) + 0.012 + out]; };
    s.add(sheet((u, v) => at(u, v), { across: 10, down: 5, thick: 0.02 }), color, [0, 0, 0]);
    [0.36, 0.62].forEach((v) => s.add(cord((u) => at(0.08 + u * 0.84, v, 0.002), 0.005, { along: 6 }), against(color, 0.24), [0, 0, 0], BARE));
    if (!alive) SIDES.forEach((side) => [0.12, 0.86].forEach((v) => s.add(cord((k) => { const [x, y, z] = at(side > 0 ? 1 : 0, v); const [ex, ey, ez] = onSkull(skull, side * (0.72 + 0.8 * k), Math.asin(clamp((y + (0.35 - y) * k - skull.centre[1]) / skull.half[1], -1, 1)), 0.01); return k < 0.05 ? [x, y, z] : [ex, ey, ez]; }, 0.007, { along: 6 }), color, [0, 0, 0], BARE)));
  },
  "clown-nose": ({ s, color, nose: [x, y, z] }) => { s.ball(color, [0.15, 0.145, 0.14], [x, y, z + 0.02]).lens(WHITE, [0.036, 0.026, 0.02], [x - 0.03, y + 0.038, z + 0.077]); },
  freckles: ({ s, color, eyes, front }) => eyes.forEach(([x, y], i) => [[-0.045, -0.15], [0.005, -0.135], [0.05, -0.155], [-0.02, -0.185], [0.03, -0.19]].forEach(([dx, dy]) => { const [px, py] = [x + SIDES[i]! * 0.02 + dx!, y + dy!]; s.lens(color, [0.021, 0.019, 0.012], [px, py, front(px, py) + 0.002]); })),
  blush: ({ s, color, eyes, front }) => eyes.forEach(([x, y], i) => { const px = x + SIDES[i]! * 0.055; const py = y - 0.16; s.add(sheet((u, v) => { const angle = u * WHOLE; const [bx, by] = [px + Math.cos(angle) * 0.062 * v, py + Math.sin(angle) * 0.038 * v]; return [bx, by, front(bx, by) + 0.006]; }, { across: 12, down: 2, round: true }), color, [0, 0, 0], BARE); [-0.022, 0.012].forEach((dx) => s.pill(darker(color, 0.22), [0.005, 0.028], [px + dx, py, front(px + dx, py) + 0.008], { turn: [0, 0, -0.35], ...BARE })); }),
  "face-paint": ({ s, color, eyes, size, front }) => {
    const [[lx, ly], [rx, ry]] = eyes;
    s.add(sheet((u, v) => { const angle = u * WHOLE + ACROSS; const point = Math.abs(((u * 5) % 1) * 2 - 1); const far = (0.115 + 0.1 * point) * size * v; const [x, y] = [rx + Math.cos(angle) * far, ry + Math.sin(angle) * far]; return [x, y, front(x, y) + 0.008]; }, { across: 20, down: 4, round: true, isJagged: true }), color, [0, 0, 0], BARE);
    [0, 1, 2].forEach((i) => s.add(cord((v) => { const [x, y] = [lx - 0.075 + v * 0.13, ly - 0.15 - i * 0.045 - v * 0.012]; return [x, y, front(x, y) + 0.002]; }, 0.0115, { along: 3 }), i === 1 ? SNOW : color, [0, 0, 0], BARE));
  },
};
export const putOnFace = (wearer: Wearer) => {
  const { look, puppet, head, anatomy: { alive, skull, face: { eyes, eyeSize, mouth, nose } } } = wearer;
  if (look.face === "none") return;
  const natural = NATURAL[look.face];
  FACES[look.face]({ wearer, s: puppet.on(head), color: natural && look.paint.face === UNPAINTED ? natural(look) : look.paint.face, eyes, size: eyeSize, mouth, nose, front: (x, y) => (alive ? mouth[2] - 0.02 : frontOf(skull, x, y)) });
};
