/** Things made of solids that somebody wears, carries or is followed by. */
import { Matrix4, Vector3, type Object3D } from "three";
import { createThings, faceSpotOf, type ThingDesign } from "../../render/src/design/thing.ts";
import { clamp, type Vec3 } from "../../render/src/geometry.ts";
import type { Look, Pin, Trinket } from "../src/look.ts";
import type { Wearer } from "./body.ts";
import type { Joint, Motion } from "./puppet.ts";
import { INK, layBlocks, type Solids } from "./solids.ts";
import { WHITE } from "./tints.ts";

interface Pinned { readonly trinket: Trinket; readonly design: ThingDesign; /** From its own measures to those of a body. */ readonly scale: number }
const pinned = new WeakMap<Look, readonly Pinned[]>();
/** What a look's trinkets are made of. A pet has its own size, whatever the size of whoever it follows. */
const trinketsOf = (look: Look): readonly Pinned[] => {
  let all = pinned.get(look);
  if (!all) {
    const things = createThings({ things: look.trinkets.map(({ thing }) => thing) });
    pinned.set(look, (all = look.trinkets.map((trinket) => { const design = things(trinket.thing.id); return { trinket, design, scale: trinket.size / Math.max(design.width, design.height, design.depth, 0.01) / (trinket.at === "beside" ? look.height : 1) }; })));
  }
  return all;
};
/** How much whatever is on somebody's head adds to it. */
export const riseOfTrinkets = (look: Look) => trinketsOf(look).filter(({ trinket }) => trinket.at === "head").reduce((sum, { design, scale }) => sum + design.height * scale, 0);

/** Whether somebody gave it eyes already: two small round pieces side by side. */
const hasEyes = ({ blocks, width }: ThingDesign) => blocks.some((a, i) => a.shape !== "box" && a.width < width * 0.3 && blocks.some((b, j) => j > i && b.shape === a.shape && b.color === a.color && Math.abs(a.y - b.y) < 0.02 && Math.abs(a.x + b.x) < width * 0.12 && Math.abs(a.x - b.x) > width * 0.05 && Math.abs(a.width - b.width) < 0.01 && a.z > 0 && b.z > 0));

interface Hanger { readonly wearer: Wearer; readonly design: ThingDesign; readonly scale: number; readonly seat: number }
interface Hung { readonly joint: Joint; /** Where the middle of its underside is, as the joint sees it. */ readonly at: Vec3 }
/** Keeps what is on the chest or back right outside of all that is worn there. */
const hangOnChest = ({ puppet, chest }: Wearer, at: Vec3) => { const [, y] = puppet.restOf(chest); return puppet.joint(chest, [at[0], at[1] - y, at[2]]); };
const PLACES: Record<Exclude<Pin, "beside">, (hanger: Hanger) => Hung> = {
  head: ({ wearer: { puppet, head, anatomy: { skull } }, seat, scale, design }) => {
    const joint = puppet.joint(head, [skull.centre[0], seat, skull.centre[2]]);
    const heavy = clamp(design.height * scale * 1.2, 0.3, 1);
    puppet.moves(({ drag: [left, up, ahead], twist: [nod, , roll], time }) => { joint.rotation.set((ahead * 0.6 + nod * 0.5) * heavy, 0, (roll * 0.5 - left * 0.6) * heavy + Math.sin(time * 1.7) * 0.012); joint.position.y = seat + Math.max(0, up) * 0.3; });
    return { joint, at: [0, -0.012, 0] };
  },
  face: ({ wearer: { puppet, head, anatomy: { face: { nose } } }, scale, design }) => ({ joint: puppet.joint(head, [nose[0], nose[1], nose[2]]), at: [0, (-design.height / 2) * scale, design.depth * scale * 0.3] }),
  neck: ({ wearer, scale, design }) => {
    const { torso } = wearer.anatomy;
    const y = torso.at(0.9);
    const joint = hangOnChest(wearer, [0, y, torso.front(y) + 0.02]);
    wearer.puppet.moves(({ drag: [left, up, ahead], time }) => joint.rotation.set(-Math.max(0, ahead * 0.8 + Math.abs(up)), 0, left * 0.9 + Math.sin(time * 1.5) * 0.02));
    return { joint, at: [0, -design.height * scale + 0.03, design.depth * scale * 0.5 + Math.max(0, torso.front(torso.at(0.55)) - torso.front(y))] };
  },
  chest: ({ wearer, scale, design }) => {
    const { torso } = wearer.anatomy;
    /** A badge goes over the heart, anything larger in the middle. */
    const isBadge = Math.max(design.width, design.height) * scale < 0.22;
    const [x, y] = [isBadge ? 0.115 : 0, torso.at(isBadge ? 0.66 : 0.5)];
    return { joint: hangOnChest(wearer, [x, y, torso.front(y, x) + 0.012]), at: [0, (-design.height / 2) * scale, (design.depth / 2) * scale] };
  },
  back: ({ wearer, scale, design }) => { const { torso } = wearer.anatomy; const y = torso.at(0.6); const joint = hangOnChest(wearer, [0, y, torso.back(y) - 0.015]); wearer.puppet.moves(({ drag }) => joint.rotation.set(-drag[1] * 0.3, 0, drag[0] * 0.2)); return { joint, at: [0, (-design.height / 2) * scale, (-design.depth / 2) * scale] }; },
  "left-hand": (hanger) => inHand(hanger, 0), "right-hand": (hanger) => inHand(hanger, 1),
};
/** The palm is kept upright by the figure, so this stands in it. */
const inHand = ({ wearer: { puppet, palms }, scale, design }: Hanger, side: 0 | 1): Hung => ({ joint: puppet.joint(palms[side], [0, 0.03, 0.05]), at: [0, -Math.min(design.height * scale * 0.4, 0.45), design.depth * scale * 0.25] });

const lay = (solids: Solids, joint: Joint, { blocks }: ThingDesign, at: Vec3, scale: number) => {
  const signs = layBlocks(solids, blocks);
  for (const sign of signs) { sign.position.multiplyScalar(scale).add(new Vector3(...at)); sign.scale.setScalar(scale); joint.add(sign); }
};
const seesWith = (wearer: Wearer, joint: Joint, design: ThingDesign, at: Vec3, scale: number) => {
  const { puppet, seed } = wearer;
  const spot = faceSpotOf(design);
  const size = clamp(spot.size * scale * 1.5, 0.16, 0.42);
  const eyes = puppet.joint(joint, [at[0] + spot.x * scale, at[1] + spot.y * scale, at[2] + spot.z * scale]);
  const s = puppet.on(eyes);
  [-1, 1].forEach((side) => s.lens(WHITE, [size * 0.36, size * 0.42, size * 0.12], [side * size * 0.24, size * 0.08, 0.005]).lens(INK, [size * 0.19, size * 0.23, size * 0.08], [side * size * 0.22, size * 0.07, size * 0.05]).lens(WHITE, [size * 0.07, size * 0.07, size * 0.04], [side * size * 0.22 + size * 0.04, size * 0.12, size * 0.085]));
  s.ring(INK, [size * 0.1, size * 0.022, 2.4], [0, -size * 0.1, size * 0.02], { turn: [0, 0, 3.51], bare: true });
  puppet.moves(({ time }) => { eyes.scale.y = (time * 0.31 + seed) % 1 < 0.035 ? 0.08 : 1; });
};
const HOP = 0.13;
/** Follows somebody around: hops along when they walk, looks about when they do not. */
const followsAlong = (wearer: Wearer, { design, scale }: Pinned, nth: number) => {
  const { puppet, seed, anatomy: { torso, shoulder } } = wearer;
  const side = nth % 2 ? -1 : 1;
  const wide = design.width * scale;
  const x = side * (Math.max(torso.halfWidth(torso.at(0.2)), shoulder[0]) + 0.24 + wide / 2 + Math.floor(nth / 2) * 0.4);
  const joint = puppet.jointBeside([x, 0, 0.12]);
  const at: Vec3 = [0, 0.012, 0];
  lay(puppet.solids.on({ at: new Matrix4().makeTranslation(x + at[0], at[1], 0.12 + at[2]).scale(new Vector3(scale, scale, scale)), tie: puppet.numberOf(joint) }), joint, design, at, scale);
  if (!hasEyes(design)) seesWith(wearer, joint, design, at, scale);
  puppet.moves(({ time, pose: { y, size, legs }, drag: [left, , ahead], twist: [, turn] }: Motion) => {
    const pace = Math.min(1, Math.hypot(left, ahead) * 7 + Math.max(...legs.map(Math.abs)) * (Math.max(...legs) > 1.2 ? 0 : 0.9));
    const beat = time * 2.6 * Math.PI + seed;
    const now = Math.max(0, Math.sin(time * 1.1 + seed * 2) - 0.55) * 0.5;
    const jump = Math.abs(Math.sin(beat)) * (pace + (1 - pace) * now);
    const squash = 1 - (1 - Math.min(1, jump * 5)) * 0.13 * Math.max(pace, now * 2) + Math.sin(time * 2.7 + seed) * 0.018;
    joint.position.set(x + left * 1.3, jump * HOP - y / (size || 1), 0.12 + ahead * 1.6);
    joint.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
    joint.rotation.set(0, turn * 0.8 - side * 0.22 + Math.sin(time * 0.7 + seed) * 0.16 * (1 - pace), Math.sin(beat) * 0.07 * pace);
  });
};

/** Puts on every trinket. Answers with those that hands are busy with, left then right. */
export const pinOn = (wearer: Wearer, seat: number): readonly (readonly Object3D[])[] => {
  const { puppet, look } = wearer;
  const inHands: [Object3D[], Object3D[]] = [[], []];
  let [top, followers] = [seat, 0];
  for (const one of trinketsOf(look)) {
    const { trinket: { at: pin }, design, scale } = one;
    if (pin === "beside") { followsAlong(wearer, one, followers++); continue; }
    const { joint, at } = PLACES[pin]({ wearer, design, scale, seat: top });
    if (pin === "head") top += design.height * scale - 0.012;
    if (pin === "left-hand" || pin === "right-hand") inHands[pin === "left-hand" ? 0 : 1].push(joint);
    const [x, y, z] = puppet.restOf(joint);
    lay(puppet.solids.on({ at: new Matrix4().makeTranslation(x + at[0], y + at[1], z + at[2]).scale(new Vector3(scale, scale, scale)), tie: puppet.numberOf(joint) }), joint, design, at, scale);
  }
  return inHands;
};
