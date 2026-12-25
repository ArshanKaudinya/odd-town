/** Somebody made of solids, with joints that take any pose. */
import * as THREE from "three";
import { COLORS } from "../../render/src/colors.ts";
import { faceSpotOf, type ThingDesign } from "../../render/src/design/thing.ts";
import { clamp } from "../../render/src/geometry.ts";
import { CROUCH_DEPTH, type Mouth, type Physique, type Pose, type Role } from "../../render/src/pose.ts";
import type { Character } from "../../render/src/story-spec.ts";
import { darker, FACES, HAIRS, HATS, HEAD, HEADS, OUTFITS, showsHair, TAILS } from "./clothes.ts";
import { discard, fromBlocks, INK, reused, Solids } from "./solids.ts";

type Triple = readonly [number, number, number];
const SIDES = [-1, 1] as const;
const [HIP, NECK, UPPER_ARM, FOREARM] = [0.75, 1.3, 0.3, 0.38];
const [STEEL, WHITE] = ["#c9ccd2", "#ffffff"];

const TALL_HATS: Partial<Record<Character["hat"], number>> = { chef: 1.14, "top-hat": 1.1, wizard: 1.4, party: 1.25, crown: 1, halo: 1.04, cowboy: 0.96, beanie: 0.98 };
const TALL_HEADS: Partial<Record<Character["species"], number>> = { rabbit: 1.24, alien: 1.04, robot: 0.98, shark: 1.01, fox: 0.91 };
/** The proportions of these bodies, for whatever works out poses, hands and the tops of heads. */
export const PHYSIQUE: Physique = {
  hip: HIP, neck: NECK, headWidth: HEAD * 2, headHeight: HEAD * 2, shoulder: 0.42, armJoint: [0.235, 1.25], armLength: UPPER_ARM + FOREARM, highestReach: 1.7, headGrowth: 0.45,
  crownOf: ({ hat, species, hair }) => Math.max(0.78, TALL_HATS[hat] ?? 0, TALL_HEADS[species] ?? 0, hair === "bun" || hair === "mohawk" ? 0.97 : 0) / (HEAD * 2),
};

interface Features { readonly eyes: readonly [Triple, Triple]; readonly mouth: Triple }
const eyesAt = (x: number, y: number, z: number): Features["eyes"] => [[-x, y, z], [x, y, z]];
const FEATURES: Partial<Record<Character["species"], Partial<Features>>> = {
  alien: { eyes: eyesAt(0.18, 0.43, 0.3), mouth: [0, 0.13, 0.27] }, frog: { eyes: eyesAt(0.19, 0.65, 0.2), mouth: [0, 0.24, 0.355] },
  cow: { mouth: [0, 0.11, 0.37] }, dinosaur: { mouth: [0, 0.12, 0.46] }, pig: { mouth: [0, 0.11, 0.34] }, bird: { mouth: [0, 0.1, 0.32] }, robot: { mouth: [0, 0.16, 0.34] },
  ...Object.fromEntries((["fox", "cat", "dog", "rabbit", "bear", "mouse"] as const).map((one) => [one, { mouth: [0, 0.13, 0.36] }])),
};
const MOUTHS: Record<Mouth, (s: Solids) => void> = {
  smile: (s) => s.ring(INK, [0.075, 0.017, 2.6], [0, 0.05, 0], { turn: [0, 0, 3.41], bare: true }),
  frown: (s) => s.ring(INK, [0.075, 0.017, 2.4], [0, -0.05, 0], { turn: [0, 0, 0.37], bare: true }),
  flat: (s) => s.pill(INK, [0.016, 0.1], [0, 0, 0], { turn: [0, 0, Math.PI / 2], bare: true }),
  round: (s) => s.ball("#5a1f2b", [0.1, 0.12, 0.04], [0, 0, 0], { bare: true }),
  grin: (s) => s.add(new THREE.SphereGeometry(0.5, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), "#5a1f2b", [0, 0.05, 0], { size: [0.22, 0.24, 0.05], bare: true }).box(WHITE, [0.18, 0.035, 0.03], [0, 0.035, 0.015], { bare: true }),
};

interface Eye { readonly root: THREE.Group; readonly white: THREE.Object3D; readonly pupil: THREE.Object3D; readonly lid: THREE.Object3D }
const eyeFor = (isAlien: boolean): Eye => {
  const [size, back, front] = isAlien ? [0.27, INK, WHITE] : [0.19, WHITE, INK];
  const kind = isAlien ? "alien" : "plain";
  const white = reused(`eye-${kind}`, (s) => s.ball(back, [size, size * 1.22, 0.1], [0, 0, 0], { bare: true }));
  const pupil = reused(`pupil-${kind}`, (s) => s.ball(front, [size * 0.52, size * 0.62, 0.06], [0, 0, 0.035], { bare: true }).ball(WHITE, [0.035, 0.035, 0.03], [0.022, 0.035, 0.062], { bare: true }));
  const lid = reused(`lid-${kind}`, (s) => s.pill(INK, [0.014, size * 0.8], [0, 0, 0.05], { turn: [0, 0, Math.PI / 2], bare: true }));
  lid.visible = false;
  return { root: new THREE.Group().add(white, pupil, lid), white, pupil, lid };
};
const limb = (color: string, radius: number, length: number, end?: { readonly color: string; readonly size: Triple; readonly at: Triple }) => {
  const s = new Solids().pill(color, [radius, length - radius], [0, -length / 2, 0]);
  if (end) s.ball(end.color, end.size, end.at);
  return s.done();
};

/** What is in somebody's hand. The design is the same object for as long as they hold it. */
export interface Held { readonly design: ThingDesign; readonly side: -1 | 1 }
const HELD_SIZE = 0.62;

export const createFigure = ({ character, alive }: Pick<Role, "character" | "alive">) => {
  const { species, hair, hat, face, outfit } = character;
  const [skin, top, legs, hairColor, accent] = [character.skin, character.top, character.legs, character.hairColor, character.accent].map((color) => COLORS[color]) as [string, string, string, string, string];
  const root = new THREE.Group();
  const head = new THREE.Group();
  let features: Features = { eyes: eyesAt(0.15, 0.4, 0.325), mouth: [0, 0.16, 0.345], ...FEATURES[species] };
  let shoulders = { x: 0.235, y: 1.25 };
  let [sleeve, hand] = [outfit === "armour" ? STEEL : outfit === "apron" && species === "person" ? skin : top, skin];

  if (alive) {
    const spot = faceSpotOf(alive);
    head.add(fromBlocks(alive.blocks));
    head.position.y = HIP;
    const apart = Math.min(0.17, spot.size * 0.3);
    features = { eyes: [[spot.x - apart, spot.y + 0.06, spot.z], [spot.x + apart, spot.y + 0.06, spot.z]], mouth: [spot.x, spot.y - 0.17, spot.z + 0.02] };
    shoulders = { x: Math.min(alive.width / 2, spot.edge) + 0.05, y: HIP + Math.min(0.66, alive.height * 0.55) };
    sleeve = hand = spot.color;
  } else if (species !== "thing") {
    const body = new Solids().tube(top, [0.17, 0.24, 0.5], [0, 1.02, 0], { size: [1, 1, 0.86] }).ball(top, [0.46, 0.24, 0.38], [0, 1.24, 0]).ball(legs, [0.44, 0.24, 0.37], [0, 0.77, 0], { bare: true });
    OUTFITS[outfit]?.(body, accent, top);
    TAILS[species]?.(body, skin);
    root.add(body.done());
    const skull = new Solids();
    if (species === "robot") skull.box(skin, [0.76, 0.66, 0.64], [0, 0.36, 0], { radius: 0.11 });
    else if (species === "alien") skull.ball(skin, [0.86, 0.72, 0.72], [0, 0.48, 0]).ball(skin, [0.5, 0.5, 0.5], [0, 0.2, 0.04], { bare: true });
    else skull.ball(skin, [HEAD * 2.06, HEAD * 2, HEAD * 2], [0, 0.36, 0]);
    HEADS[species](skull, skin);
    if (showsHair(character)) HAIRS[hair]?.(skull, hairColor);
    FACES[face]?.(skull, hairColor);
    HATS[hat]?.(skull, accent);
    head.add(skull.done());
    head.position.y = NECK;
  }

  const browColor = species === "person" && hair !== "none" ? darker(hairColor, 0.2) : INK;
  const eyes = features.eyes.map((at, i) => {
    const eye = eyeFor(species === "alien");
    eye.root.position.set(...at);
    eye.root.visible = face !== "sunglasses" && !(face === "eyepatch" && i === 1);
    const brow = reused(`brow-${browColor}`, (s) => s.pill(browColor, [0.018, 0.11], [0, 0, 0], { turn: [0, 0, Math.PI / 2], bare: true }));
    brow.position.set(at[0], at[1] + 0.17, at[2] + 0.02);
    return { ...eye, brow, height: at[1] };
  });
  const mouth = new THREE.Group();
  mouth.position.set(...features.mouth);
  const mouths = Object.fromEntries(Object.entries(MOUTHS).map(([name, build]) => { const one = reused(`mouth-${name}`, build); mouth.add(one); return [name, one]; })) as Record<Mouth, THREE.Object3D>;
  /** Too small to see from far away. */
  const details = new THREE.Group().add(mouth, ...eyes.flatMap(({ root: eye, brow }) => [eye, brow]));
  head.add(details);
  root.add(head);

  const arms = SIDES.map((side) => {
    const [upper, elbow, palm] = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
    upper.position.set(side * shoulders.x, shoulders.y, 0);
    elbow.position.y = -UPPER_ARM;
    palm.position.y = -FOREARM;
    upper.add(limb(sleeve, 0.075, 0.31), elbow);
    elbow.add(limb(species === "robot" ? skin : sleeve, 0.065, 0.28, { color: hand, size: [0.17, 0.17, 0.16], at: [0, -0.32, 0] }), palm);
    root.add(upper);
    return { side, upper, elbow, palm };
  });
  const feet = SIDES.map((side) => {
    const leg = limb(legs, 0.095, 0.66, { color: darker(legs, 0.45), size: [0.2, 0.15, 0.32], at: [0, -0.68, 0.05] });
    leg.position.set(side * 0.12, HIP, 0);
    root.add(leg);
    return leg;
  });
  root.traverse((one) => { one.frustumCulled = false; });

  let holding: ThingDesign | undefined;
  const hold = (held: Held | undefined) => {
    if (holding !== held?.design) {
      arms.forEach(({ palm }) => [...palm.children].forEach(discard));
      holding = held?.design;
      if (held) {
        const { blocks, width, height } = held.design;
        const thing = fromBlocks(blocks);
        const size = Math.min(1, HELD_SIZE / Math.max(width, height));
        thing.scale.setScalar(size);
        thing.position.set(0, -height * size * 0.4, 0.06);
        arms[held.side < 0 ? 0 : 1]!.palm.add(thing);
      }
    }
    /** Kept upright, whatever the arm does. */
    if (held) for (const { upper, elbow, palm } of arms) palm.rotation.set(-elbow.rotation.x - upper.rotation.x, 0, -upper.rotation.z);
  };

  return {
    root,
    showDetails: (on: boolean) => { details.visible = on; },
    pose: (pose: Pose, held?: Held) => {
      const { x, y, z, yaw, lean, roll, size, stretch, crouch, expression: { eyeOpen, gaze, browRaise, browTilt, mouth: shape, mouthOpen } } = pose;
      const wide = size / Math.sqrt(1 + stretch);
      root.position.set(x, y - HIP * CROUCH_DEPTH * crouch * size, z);
      root.rotation.set(lean, yaw, roll, "YZX");
      root.scale.set(wide, size * (1 + stretch), wide);
      head.rotation.set(pose.headPitch, pose.headYaw, pose.headRoll, "YXZ");
      head.scale.setScalar(pose.headScale);
      arms.forEach(({ side, upper, elbow }, i) => {
        const [swing, lift] = i ? pose.rightArm : pose.leftArm;
        upper.rotation.set(-Math.min(lift > 1 ? 2.1 : 2.7, swing), 0, side * lift, "ZXY");
        elbow.rotation.x = -pose.elbows[i]!;
      });
      feet.forEach((leg, i) => { leg.rotation.x = -pose.legs[i]!; });
      const open = clamp(eyeOpen, 0.06, 1.15);
      const shut = open < 0.16;
      eyes.forEach(({ root: eye, white, pupil, lid, brow, height }, i) => {
        eye.scale.y = shut ? 1 : open;
        lid.visible = shut;
        white.visible = pupil.visible = !shut;
        pupil.position.set(clamp(gaze[0], -1, 1) * 0.04, clamp(gaze[1], -1, 1) * 0.045, 0);
        brow.position.y = height + 0.15 + browRaise * 0.045;
        brow.rotation.z = (i ? -1 : 1) * browTilt * 0.4;
      });
      const speaks = mouthOpen > 0.12;
      const now = speaks ? (shape === "grin" ? "grin" : "round") : shape;
      for (const [name, one] of Object.entries(mouths)) one.visible = name === now;
      mouth.scale.y = speaks ? 0.6 + mouthOpen : 1;
      hold(held);
    },
  };
};
export type Figure = ReturnType<typeof createFigure>;
