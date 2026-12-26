/** What nobody can buy, on people: a bedsheet, a bush and a cloud of their own. */
import { boundsOf } from "../drawing/block.ts";
import { clamp, lerp, smooth, type Vec3 } from "../drawing/geometry.ts";
import { Torso } from "./anatomy.ts";
import { SIDES, type Wearer } from "./body.ts";
import { putOnHat } from "./hats.ts";
import type { Joint, Motion } from "./puppet.ts";
import { cord, sheet } from "./sheets.ts";
import { INK, type Tie } from "./solids.ts";
import { darker, lighter, WHITE } from "./tints.ts";

const BARE = { bare: true } as const;
const WHOLE = Math.PI * 2;
const NOWHERE: Vec3 = [0, 0, 0];
interface Odd { readonly wearer: Wearer; readonly color: string }

/** Two eyes that look where their owner looks, and close when theirs do. */
const drawEyes = ({ puppet, look: { paint } }: Wearer, parent: Joint, spots: readonly { readonly at: Vec3; /** Radians to the side that they face. */ readonly turned: number }[], size: number) => { for (const { at, turned } of spots) {
  const eye = puppet.joint(parent, at);
  eye.rotation.y = turned;
  const gaze = puppet.joint(eye, NOWHERE);
  puppet.on(eye).lens(WHITE, [size, size * 1.2, 0.024], NOWHERE);
  puppet.on(gaze).lens(paint.eyes, [size * 0.56, size * 0.64, 0.016], [0, 0, 0.009]).lens(WHITE, [size * 0.2, size * 0.2, 0.01], [size * 0.12, size * 0.16, 0.016]);
  puppet.moves(({ pose: { expression: { eyeOpen, gaze: [across, up] } } }) => { eye.scale.y = clamp(eyeOpen, 0.07, 1.1); gaze.position.set(clamp(across, -1, 1) * size * 0.2, clamp(up, -1, 1) * size * 0.2, 0); });
} };

/** Metres between a head and the sheet over it, and between the ground and its hem. */
const [AIR, HEM] = [0.05, 0.15];
/** Heads are made this much smaller under a sheet, so that no ear, curl or hat comes through it. */
const TUCKED = 0.1;
/** How much of a step is left under a sheet, so that no heel kicks through it. */
const STEP = { thighs: 0.75, shins: 0.35 } as const;
/** Metres from its middle. */
const LARGEST_HAT = 0.42;
interface Drape { readonly top: number; /** Where it is as wide as the head, and hangs down from. */ readonly brow: number; readonly square: number; readonly wide: (y: number) => number; readonly deep: (y: number) => number; readonly forward: number }
const drapeOver = ({ anatomy: { hip, neck, torso, skull, shoulder: [shoulderX], alive } }: Wearer): Drape => {
  if (alive) {
    const { left, right, back, front } = boundsOf(alive.blocks);
    const top = hip + alive.height + AIR;
    const flare = (y: number) => AIR + 0.12 * clamp((hip + alive.height * 0.6 - y) / (hip + alive.height * 0.6));
    return { top, brow: top - Math.min(0.3, alive.height * 0.4), square: 3.4, wide: (y) => Math.max(right, -left) + 0.03 + flare(y), deep: (y) => (front - back) / 2 + 0.03 + flare(y), forward: (front + back) / 2 };
  }
  const brow = neck + skull.centre[1];
  const collar = torso.at(0.92);
  /** Straight down from the head, a little in at the neck, and out again to the hem. */
  const hangs = (head: number, waist: number) => (y: number) => (y > collar ? lerp(waist, head, smooth((y - collar) / (brow - collar))) : waist + 0.17 * ((collar - y) / collar) ** 1.1);
  const [wide, deep] = [hangs(skull.half[0] + AIR, Math.max(0.36, shoulderX + 0.13)), hangs(skull.half[2] + AIR, 0.33)];
  const belly = (y: number) => torso.halfWidth(Math.min(y, collar));
  return { top: brow + skull.half[1] + AIR, brow, square: 2.2, wide: (y) => Math.max(wide(y), belly(y) + 0.09), deep: (y) => Math.max(deep(y), Math.max(...[0.1, 0.3, 0.6].map((share) => torso.front(torso.at(share)))) + 0.05), forward: 0 };
};
/** Answers with them as they are for whatever goes over it. */
export const wearSheet = ({ wearer, color }: Odd): Wearer => {
  const { puppet, chest, hips, head, thighs, shins, anatomy, overLegs, onArm, seed, look } = wearer;
  const { hip, neck, skull, alive, face, shoulder: [shoulderX, shoulderY], upperArm, forearm } = anatomy;
  const { top, brow, square, wide, deep, forward } = drapeOver(wearer);
  const [, chestY] = puppet.restOf(chest);
  const hood = puppet.joint(chest, [0, neck - chestY, 0]);
  const hem = puppet.joint(hips, NOWHERE);
  const [hoodNumber, hemNumber, hipsNumber] = [hood, hem, hips].map((joint) => puppet.numberOf(joint)) as [number, number, number];
  /** Below the hips some of it goes with the legs, and `loose` is what swings instead. */
  const overKnees = (x: number, y: number, z: number, loose: number): ReturnType<Tie> => overLegs(x, y, z).map(([joint, part]) => (joint === hipsNumber ? [hemNumber, part * (1 - loose) + loose] : [joint, part * (1 - loose)]));
  const gathers = Math.max(neck - 0.1, hip + 0.05);
  const onPeople: Tie = (x, y, z) => {
    const share = smooth((y - gathers) / 0.2);
    if (share >= 1) return [[hoodNumber, 1]];
    if (share > 0) return [[hoodNumber, share], ...overLegs(x, y, z).map(([joint, part]) => [joint, part * (1 - share)] as const)];
    const loose = 0.55 * smooth((hip + 0.05 - y) / 0.15);
    return loose ? overKnees(x, y, z, loose) : overLegs(x, y, z);
  };
  /** Things tilt from the hips up, and are so wide that their sheet would fold over itself if it did not give way slowly. */
  const onThings: Tie = (x, y, z) => {
    const share = smooth((y - hip + 0.3) / 0.4);
    return share > 0 ? [[hoodNumber, share], [hemNumber, 1 - share]] : overKnees(x, y, z, 1 - 0.5 * smooth((hip - 0.3 - y) / 0.25));
  };
  const reach = (y: number) => (y <= brow ? 1 : Math.max(0, 1 - ((y - brow) / (top - brow)) ** square) ** (1 / square));
  const across = (around: number) => (Math.abs(Math.sin(around)) ** square + Math.abs(Math.cos(around)) ** square) ** (-1 / square);
  const spot = (around: number, y: number, out = 0): Vec3 => {
    const low = clamp((neck - y) / (neck - HEM));
    const fold = 0.036 * low ** 1.4 * (Math.cos(around * 9 + seed) - 1);
    const far = across(around) * reach(y);
    return [Math.sin(around) * far * (wide(y) + fold + out), y, forward + Math.cos(around) * far * (deep(y) + fold + out)];
  };
  const s = puppet.on(puppet.body, alive ? onThings : onPeople);
  const DOME = 0.36;
  s.add(sheet((u, v) => {
    const around = u * WHOLE;
    if (v < DOME) { const angle = (v / DOME) * (Math.PI / 2); return spot(around, brow + (top - brow) * Math.cos(angle) ** (2 / square)); }
    const down = (v - DOME) / (1 - DOME);
    return spot(around, lerp(brow, HEM, down) + 0.045 * down ** 6 * Math.cos(around * 4.5 * 2 + seed));
  }, { across: 36, down: 14, thick: 0.022, round: true, isWrapped: true, isLined: true }), color, NOWHERE, { lining: darker(color, 0.4) });

  /** As far forward as the sheet is at a point of its front. */
  const frontAt = (x: number, y: number) => forward + deep(y) * reach(y) * Math.max(0, 1 - Math.min(1, Math.abs(x) / (wide(y) * reach(y))) ** square) ** (1 / square);
  const size = 0.15 * clamp(face.eyeSize, 0.8, 1.2);
  /** Never on its crown, where those of a frog would be. */
  const eyes = face.eyes.map(([x, y]): Vec3 => { const [ex, ey] = [Math.sign(x) * Math.min(Math.abs(x) * 0.94, 0.2), Math.min(y, brow - neck + (alive ? -0.4 * size : 0.05))]; return [ex, ey, frontAt(ex, neck + ey)]; });
  const onHood = puppet.on(hood);
  eyes.forEach(([x, y]) => onHood.add(sheet((u, v) => { const angle = u * WHOLE; const [hx, hy] = [x + Math.cos(angle) * size * 0.62 * v, y + Math.sin(angle) * size * 0.78 * v]; return [hx, hy, frontAt(hx, neck + hy) + 0.006]; }, { across: 14, down: 2, round: true, isPatch: true }), INK, NOWHERE, BARE));
  const NEARBY = 0.02;
  drawEyes(wearer, hood, eyes.map(([x, y, z]) => ({ at: [x, y - size * 0.05, z + 0.004], turned: Math.atan((frontAt(x - NEARBY, neck + y) - frontAt(x + NEARBY, neck + y)) / (2 * NEARBY)) })), size * 0.78);
  /** Hats on things are cut to the sheet, up to the size of a head. */
  const snug = (covers: number, within: number) => Math.max(within + AIR, Math.min(covers + 0.02, LARGEST_HAT));
  const crown = alive ? { ...skull, square, half: [snug(wide(brow), skull.half[0]), skull.half[1] + AIR, snug(deep(brow), skull.half[2])] as Vec3, ledge: alive.height + AIR } : { ...skull, half: skull.half.map((one) => one + AIR) as unknown as Vec3 };
  /** Nobody's eyes are on top of their head under a sheet, so that no hat goes on as it does on a frog. */
  putOnHat({ ...wearer, look: alive ? look : { ...look, species: "person" }, head: hood, anatomy: { ...anatomy, skull: crown } }, alive ? 0.045 : 0);
  /** Arms lift it from inside. */
  const long = upperArm + forearm + 0.02;
  SIDES.forEach((side, i) => puppet.on(puppet.body, onArm[i]).add(cord((v) => [side * shoulderX, shoulderY - long * v, 0], (v) => lerp(alive ? 0.1 : 0.14, 0.1, smooth(v * 1.4)), { along: 7 }), color, NOWHERE));

  puppet.moves(({ drag: [left, up, ahead], time }) => {
    hood.rotation.copy(head.rotation);
    hood.scale.copy(head.scale);
    head.scale.multiplyScalar(TUCKED);
    for (const thigh of thighs) thigh.rotation.x *= STEP.thighs;
    for (const shin of shins) shin.rotation.x *= STEP.shins;
    hem.rotation.set(-ahead * 0.35 + Math.sin(time * 1.7 + seed) * 0.035, 0, left * 0.6 + Math.sin(time * 1.3 + seed) * 0.03);
    const billows = 1 + clamp(up * 1.1, -0.1, 0.4);
    hem.scale.set(billows, 1, billows);
  });
  const torso = new Torso(anatomy.torso.hip, anatomy.torso.neck, square, (share) => { const y = Math.max(HEM, anatomy.torso.at(share)); return [wide(y), deep(y), forward]; });
  return { ...wearer, head: hood, anatomy: { ...anatomy, torso } };
};

/** Seconds without a step until a bush closes, and how quickly it does and opens. */
const [CLOSES_AFTER, CLOSES_IN, OPENS_IN] = [0.9, 0.35, 0.16];
/** What counts as a step: how far loose things are left behind, and how far a leg swings. */
const [STIRS, STEPS] = [0.06, 0.5];
/** Head, arms and legs, once they are drawn in. */
const DRAWN_IN = { head: 0.12, arms: 0.05, legs: 0.42 } as const;
const isStirring = ({ drag, pose: { legs, crouch } }: Motion) => Math.hypot(...drag) > STIRS || Math.max(...legs.map(Math.abs)) > STEPS || crouch > 0.5;
export const wearBush = ({ wearer, color }: Odd) => {
  const { puppet, hips, head, upperArms, thighs, anatomy: { hip, torso, headSize, alive }, seed } = wearer;
  const [low, high] = [hip * 0.46, torso.at(alive ? 0.7 : 0.74)];
  const [middle, tall] = [(low + high) / 2, high - low];
  const wide = Math.max(...[0.1, 0.35, 0.6].map((share) => torso.halfWidth(torso.at(share)))) + 0.24;
  const shades = [color, darker(color, 0.17), lighter(color, 0.16)] as const;
  const bush = puppet.joint(hips, [0, middle - hip, 0]);
  const s = puppet.on(bush);
  s.ball(shades[1], [wide * 1.9, tall * 1.02, wide * 1.8], NOWHERE, { sides: 12 });
  const clumps = 8;
  for (let i = 0; i < clumps; i++) {
    const around = ((i + 0.5) / clumps) * WHOLE;
    const size = wide * (0.98 + 0.14 * Math.sin(i * 2.4 + seed));
    s.ball(shades[(i * 2) % 3]!, [size, tall * 0.72, size], [Math.sin(around) * wide * 0.66, tall * (i % 2 ? 0.13 : -0.13), Math.cos(around) * wide * 0.62], { sides: 9 });
  }
  /** What closes over the head, small and out of sight until then. */
  const inside = tall * 0.05;
  const covers = Math.max(alive ? hip + alive.height * DRAWN_IN.head - high : torso.neck + 1.3 * headSize * DRAWN_IN.head - high, 0.46);
  const lid = puppet.joint(bush, [0, inside, 0]);
  const crown = puppet.on(lid);
  const round = Math.max(0.4, wide * 0.92);
  crown.ball(shades[0], [round * 1.7, covers * 1.15, round * 1.6], [0, covers * 0.5, 0], { sides: 12 });
  [[0.56, 0.5, 1], [-0.6, 0.42, 2], [0.1, 0.9, 2], [-0.24, 0.78, 0]].forEach(([x, y, shade], i) => crown.ball(shades[shade!]!, [round * 0.95, covers * 0.62, round * 0.95], [x! * round, y! * covers, i > 1 ? 0 : -0.06], { sides: 9 }));
  const gap: Vec3 = [0, covers * 0.42, round * 0.8];
  crown.ball(darker(color, 0.62), [0.4, 0.2, 0.1], [gap[0], gap[1], gap[2] - 0.02], BARE);
  drawEyes(wearer, lid, SIDES.map((side) => ({ at: [side * 0.09, gap[1], gap[2] + 0.028], turned: side * 0.2 })), 0.12);

  const shoulders = upperArms.map(({ position }) => position.clone());
  let [seenAt, stirredAt, closed] = [Number.NaN, 0, 0];
  puppet.moves((motion) => {
    const { time, drag: [left, , ahead] } = motion;
    const gone = time - seenAt;
    /** Somebody who is seen for the first time is seen. */
    if (!(gone >= 0 && gone < 1)) [stirredAt, closed] = [time, 0];
    if (isStirring(motion)) stirredAt = time;
    const isClosing = time - stirredAt > CLOSES_AFTER;
    if (gone > 0 && gone < 1) closed = clamp(closed + gone / (isClosing ? CLOSES_IN : -OPENS_IN));
    seenAt = time;
    const k = smooth(closed);
    const springs = isClosing ? Math.sin(closed * Math.PI) * 0.12 : 0;
    /** It sits down on the ground. */
    hips.position.y -= low * 0.96 * k;
    head.scale.multiplyScalar(lerp(1, DRAWN_IN.head, k));
    upperArms.forEach((arm, i) => { arm.scale.setScalar(lerp(1, DRAWN_IN.arms, k)); arm.position.copy(shoulders[i]!).multiplyScalar(1 - 0.8 * k); });
    for (const thigh of thighs) thigh.scale.setScalar(lerp(1, DRAWN_IN.legs, k));
    lid.scale.setScalar(Math.max(1e-3, k * (1 + springs)));
    lid.position.y = lerp(inside, tall * 0.24, k);
    bush.scale.set(1 + springs, 1 - springs * 0.6, 1 + springs);
    bush.rotation.set(-ahead * 0.35, 0, left * 0.35 + Math.sin(time * 1.6 + seed) * 0.012);
  });
};

const DROPS = 5;
/** Metres that a drop falls, and falls a second. */
const [FALLS, SPEED] = [0.95, 1.15];
const WATER = "#6cc8f0";
export const wearCloud = ({ wearer, color }: Odd) => {
  const { puppet, hips, anatomy: { hip, neck, headSize, alive }, seed } = wearer;
  const at: Vec3 = [0.34, alive ? hip + alive.height + 0.16 : neck + 0.8 * headSize + 0.1, -0.5];
  const cloud = puppet.jointBeside(at);
  const [s, shade] = [puppet.on(cloud), darker(color, 0.13)];
  ([[0, 0.05, 0, 0.42], [0.24, 0, 0.02, 0.3], [-0.25, -0.01, 0.02, 0.32], [0.1, 0.16, -0.03, 0.29], [-0.13, 0.13, 0.03, 0.27]] as const).forEach(([x, y, z, size]) => s.ball(color, [size, size * 0.86, size * 0.92], [x, y, z], { sides: 10 }));
  s.ball(shade, [0.66, 0.16, 0.32], [0, -0.09, 0], { sides: 12 });
  const drops = Array.from({ length: DROPS }, (_, i) => {
    const drop = puppet.joint(cloud, NOWHERE);
    puppet.on(drop).ball(WATER, [0.034, 0.085, 0.034], NOWHERE, { sides: 6, ...BARE });
    return { drop, x: ((i * 2) % DROPS) / (DROPS - 1) * 0.46 - 0.23, z: (i % 2) * 0.12 - 0.04, begins: i / DROPS + seed };
  });
  puppet.moves(({ time, pose: { y, size }, drag: [left, up, ahead], twist: [, turn] }) => {
    cloud.position.set(at[0] + left * 1.5, at[1] + (hips.position.y - hip) * 0.8 + up * 0.9 - (y / (size || 1)) * 0.15 + Math.sin(time * 1.4 + seed) * 0.035, at[2] + ahead * 1.5);
    cloud.rotation.set(ahead * 0.25, turn * 0.5, -left * 0.3 + Math.sin(time * 0.9 + seed) * 0.04);
    for (const { drop, x, z, begins } of drops) {
      const k = (time * (SPEED / FALLS) * 0.8 + begins) % 1;
      drop.position.set(x, -0.12 - FALLS * k * k, z);
      drop.scale.setScalar(Math.max(1e-3, smooth(k / 0.15) * smooth((1 - k) / 0.12)));
    }
  });
};
