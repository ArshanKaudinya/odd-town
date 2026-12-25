/** Somebody made of solids, dressed as their look says, with joints that take any pose. */
import { aliveDesign, type ThingDesign, type Things } from "../../render/src/design/thing.ts";
import type { Physique, Pose } from "../../render/src/pose.ts";
import type { Look, Species } from "../src/look.ts";
import { anatomyOf, armsOf, FOREARM, HEAD, headSizeOf, HIP, hipOf, NECK, shoulderOf, UPPER_ARM, type Anatomy } from "./anatomy.ts";
import { bodyFor, place } from "./body.ts";
import { dress } from "./clothes.ts";
import { drawFace, putOnFace } from "./faces.ts";
import { drawHair, liftOf, topOfHair } from "./hair.ts";
import { coveringOf, putOnHat, topOfHat } from "./hats.ts";
import { drawHead, drawTail, topOfEars } from "./heads.ts";
import { discard, fromBlocks, layBlocks, type Nearness } from "./solids.ts";
import { pinOn, riseOfTrinkets } from "./trinkets.ts";

/** The proportions of an ordinary body. */
const PHYSIQUE: Physique = { hip: HIP, neck: NECK, headWidth: HEAD * 2, headHeight: HEAD * 2, shoulder: 0.42, armJoint: [0.24, 1.245], armLength: UPPER_ARM + FOREARM, highestReach: 1.7, headGrowth: 0.45, crownOf: () => 1 };

/** How high above the chin somebody's head ends, with their hair and hat but between their ears: whatever they carry on it stands there. */
const seatOnHead = (look: Look, { skull }: Pick<Anatomy, "skull">) => {
  const isAlive = look.species === "thing";
  return Math.max(skull.centre[1] + skull.half[1], !isAlive && coveringOf(look) === "nothing" ? topOfHair(look, skull) : 0, topOfHat(look, { skull }, isAlive ? 0 : liftOf(look)));
};
const physiques = new WeakMap<Look, Physique>();
/** The proportions of somebody's own body, the same object for as long as they look the same. */
export const physiqueOf = (look: Look): Physique => {
  let physique = physiques.get(look);
  if (!physique) {
    const [hip, head, shoulder] = [hipOf(look), headSizeOf(look), shoulderOf(look)];
    const anatomy = anatomyOf(look);
    const crown = look.species === "thing" ? 1 : Math.max(topOfEars(look.species, coveringOf(look), anatomy.ears), seatOnHead(look, anatomy) + riseOfTrinkets(look)) / (HEAD * 2);
    physiques.set(look, (physique = { ...PHYSIQUE, hip, neck: hip + NECK - HIP, headWidth: HEAD * 2 * head, headHeight: HEAD * 2 * head, shoulder: shoulder + 0.18, armJoint: [shoulder, hip + NECK - HIP - 0.055], armLength: (UPPER_ARM + FOREARM) * armsOf(look), crownOf: () => crown }));
  }
  return physique;
};

/** What is in somebody's hand. The design is the same object for as long as they hold it. */
export interface Held { readonly design: ThingDesign; readonly side: -1 | 1 }
const HELD_SIZE = 0.62;
/** Up to how many metres away, for somebody of height 1, the coarse version would look different. In between, nobody changes to and fro. */
const [NEAR_WITHIN, FAR_BEYOND] = [28, 31];

/** One that is looked at from close up is made of finer solids. */
export const createFigure = (look: Look, things: Things, { isCloseUp = false }: { readonly isCloseUp?: boolean } = {}) => {
  const alive = look.species === "thing" ? aliveDesign(things(look.madeOf)) : undefined;
  const anatomy = anatomyOf(look, alive);
  const wearer = bodyFor(look, anatomy, isCloseUp);
  const { puppet, head, upperArms, forearms, palms } = wearer;
  const covering = coveringOf(look);
  if (alive) layBlocks(puppet.on(head), alive.blocks).forEach((sign) => head.add(sign));
  else drawHead(wearer, look.species as Exclude<Species, "thing">, covering);
  dress(wearer);
  if (!alive) { drawTail(wearer, look.species as Exclude<Species, "thing">); drawHair(wearer, covering); }
  drawFace(wearer);
  putOnFace(wearer);
  putOnHat(wearer, alive ? 0 : liftOf(look));
  const inHands = pinOn(wearer, seatOnHead(look, anatomy));
  const showAs = puppet.finish();
  let shown: Nearness = "near";

  let holding: ThingDesign | undefined;
  const hold = (held: Held | undefined) => {
    if (holding === held?.design) return;
    palms.forEach((palm) => palm.children.filter((one) => one.name === "held").forEach(discard));
    holding = held?.design;
    inHands.forEach((carried, i) => carried.forEach((one) => one.scale.setScalar(held && (held.side < 0 ? 0 : 1) === i ? 1e-4 : 1)));
    if (!held) return;
    const { blocks, width, height } = held.design;
    const thing = fromBlocks(blocks);
    const size = Math.min(1, HELD_SIZE / Math.max(width, height));
    thing.name = "held";
    thing.scale.setScalar(size);
    thing.position.set(0, -height * size * 0.4, 0.06);
    palms[held.side < 0 ? 0 : 1].add(thing);
  };
  return {
    root: puppet.root,
    /** Draws no more of somebody than can be seen from so many metres away. */
    seenFrom: (metres: number) => {
      const away = metres / puppet.root.scale.x;
      const wanted = away < NEAR_WITHIN ? "near" : away > FAR_BEYOND ? "far" : shown;
      if (wanted !== shown) showAs((shown = wanted));
    },
    pose: (pose: Pose, { held, time = 0 }: { readonly held?: Held; readonly time?: number } = {}) => {
      place(puppet, pose);
      puppet.move(pose, time);
      /** What hands hold is kept upright, whatever the arms do. */
      palms.forEach((palm, i) => palm.rotation.set(-forearms[i]!.rotation.x - upperArms[i]!.rotation.x, 0, -upperArms[i]!.rotation.z));
      hold(held);
    },
  };
};
export type Figure = ReturnType<typeof createFigure>;
