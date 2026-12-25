/** What everybody has in their hands during a scene, and what is in the air between them. */
import { createThings, type ThingDesign } from "../../render/src/design/thing.ts";
import { clamp, compose, lerp, rotateX, rotateY, scale, translate, type Transform, type Vec3 } from "../../render/src/geometry.ts";
import type { Piece, Thing } from "../../render/src/story-spec.ts";
import { keepsake } from "../src/keepsakes.ts";
import type { MoveName } from "../src/moves.ts";
import type { Cue } from "../src/script.ts";
import type { Side } from "./contacts.ts";
import { FLIES_FOR, HANDS_OVER, HITS, isCaught, letsGo, playedIn, RELEASES } from "./performing.ts";

const designs = new WeakMap<Thing, ThingDesign>();
export const designOf = (thing: Thing) => { let made = designs.get(thing); if (!made) designs.set(thing, (made = createThings({ things: [thing] })(thing.id))); return made; };

export interface InHand { readonly design: ThingDesign; readonly side: Side; /** From 0 to 1 while it appears. */ readonly grown: number }
interface Grasp { readonly from: number; readonly design?: ThingDesign; /** It was not there before. */ readonly appears: boolean }
/** Something thrown. Without `to` it comes down on the ground, or in the water. */
export interface Flight { readonly key: string; readonly thing: string; readonly design: ThingDesign; readonly from: number; readonly until: number; readonly by: string; readonly to?: string; readonly isCaught: boolean }
export interface Handling { readonly heldBy: (who: string, into: number) => InHand | undefined; readonly flights: readonly Flight[]; /** Whether somebody has had it in their hands since it last stood on the ground. */ readonly isTaken: (thing: string, into: number) => boolean }

const [POPS, TAKES] = [0.2, 0.12];
/** `owns` is what somebody always carries. It is back in their hand as soon as that is free. */
export const handlingOf = (cues: readonly Cue[], owns: (who: string) => ThingDesign | undefined, designFor: (thing: string) => ThingDesign | undefined): Handling => {
  const grasps = new Map<string, Grasp[]>();
  const own = new Map<string, ThingDesign | undefined>();
  const taken: { readonly thing: string; readonly from: number; readonly until: number }[] = [];
  const flights: Flight[] = [];
  const ownOf = (who: string) => { if (!own.has(who)) own.set(who, owns(who)); return own.get(who); };
  const graspsOf = (who: string) => { let all = grasps.get(who); if (!all) grasps.set(who, (all = [{ from: -Infinity, design: ownOf(who), appears: false }])); return all; };
  const nowIn = (who: string) => graspsOf(who).at(-1)!.design;
  const put = (who: string, from: number, design: ThingDesign | undefined, appears: boolean) => { graspsOf(who).push({ from, design, appears }); };
  const letGo = (who: string, from: number) => put(who, from, ownOf(who), true);
  const take = (thing: string, from: number) => taken.push({ thing, from, until: cues.find((cue) => cue.step.kind === "thing" && cue.step.thing === thing && cue.from > from)?.from ?? Infinity });
  cues.forEach((cue, i) => {
    const { step, from } = cue;
    switch (step.kind) {
      case "hold": {
        if (!step.thing) { own.set(step.who, undefined); put(step.who, from + TAKES, undefined, false); break; }
        const design = designFor(step.thing);
        if (!design || nowIn(step.who)?.name === design.name) break;
        put(step.who, from + TAKES, design, true); take(step.thing, from + TAKES);
        break;
      }
      case "give": case "throw": {
        const design = designFor(step.thing);
        if (!design) break;
        if (nowIn(step.who)?.name !== design.name) { put(step.who, from, design, true); take(step.thing, from); }
        if (ownOf(step.who)?.name === design.name) own.set(step.who, undefined);
        if (step.kind === "give") { put(step.to, from + HANDS_OVER, design, false); letGo(step.who, from + HANDS_OVER); break; }
        const caught = isCaught(cues, i);
        letGo(step.who, from + RELEASES);
        flights.push({ key: `thrown-${i}`, thing: step.thing, design, from: from + RELEASES, until: from + HITS, by: step.who, to: step.to, isCaught: caught });
        if (caught) put(step.to, from + HITS, design, false);
        break;
      }
      case "perform": {
        const design = nowIn(step.who);
        if (step.move !== "throw" || !design || design === ownOf(step.who)) break;
        const playing = playedIn(cue)!;
        const goes = letsGo(playing.from, playing.each);
        letGo(step.who, goes);
        flights.push({ key: `thrown-${i}`, thing: design.name, design, from: goes, until: goes + FLIES_FOR * 1.3, by: step.who, to: step.with, isCaught: false });
      }
    }
  });
  return {
    flights,
    heldBy: (who, into) => {
      const all = graspsOf(who);
      const { from, design, appears } = all.findLast((one) => one.from <= into)!;
      return design && { design, side: 1, grown: appears ? popped((into - from) / POPS) : 1 };
    },
    isTaken: (thing, into) => taken.some((one) => one.thing === thing && one.from <= into && into < one.until),
  };
};
const popped = (k: number) => { const now = clamp(k); return 1 + 2.7 * (now - 1) ** 3 + 1.7 * (now - 1) ** 2; };

const BOUNCES = 0.55;
/** Where a thrown thing is. Whatever nobody catches jumps off them once, and lies there. */
export const flownTo = ({ from, until, isCaught: caught, to, design }: Flight, a: Vec3, b: Vec3, into: number, floor: number): Transform | undefined => {
  if (into < from || (caught && into >= until)) return undefined;
  const k = clamp((into - from) / (until - from));
  const small = Math.min(1, 0.62 / Math.max(design.width, design.height, design.depth));
  const heading = Math.atan2(b[0] - a[0], b[2] - a[2]);
  const spins = (into - from) * 15;
  const at = (x: number, y: number, z: number, turned: number) => compose(translate(x, y, z), rotateY(heading), rotateX(turned), scale(small), translate(0, -design.height / 2, 0));
  if (k < 1) return at(lerp(a[0], b[0], k), lerp(a[1], b[1], k) + 4 * k * (1 - k) * 0.45, lerp(a[2], b[2], k), spins);
  /** Flat things do not stay on their edge. */
  const isFlat = design.height > design.depth * 1.6;
  const lies = floor + ((isFlat ? design.depth : design.height) * small) / 2;
  const rests = Math.PI * 4 + (isFlat ? Math.PI / 2 : 0);
  if (!to) return at(b[0], lies, b[2], rests);
  const back = clamp((into - until) / BOUNCES);
  const [x, z] = [lerp(b[0], a[0], back * 0.4), lerp(b[2], a[2], back * 0.4) + back * 0.35];
  return at(x, lerp(b[1], lies, back * back) + 4 * back * (1 - back) * 0.3, z, lerp((until - from) * 15, rests, back));
};
/** Bursts on whoever it hits. */
export const isSoft = ({ name }: ThingDesign) => /pie|cake|pizza|egg|ice|lemonade|tomato|custard|jelly|soup|mud|snow|water|pudding|sauce|cream/.test(name);

const solid = (shape: Piece["shape"], color: Piece["color"], [width, height, depth]: readonly [number, number, number], [x, y, z]: readonly [number, number, number] = [0, 0, 0], facing: Piece["facing"] = "up"): Piece => ({ shape, color, width, height, depth, x, y, z, facing, tilt: 0, text: "" });
const tool = (id: string, pieces: Piece[]): Thing => ({ id, base: "custom", color: "natural", text: "", pieces });
const TOOLS: Partial<Record<MoveName, { readonly thing: Thing; readonly side?: Side }>> = {
  read: { thing: keepsake("book") }, write: { thing: keepsake("letter") }, drink: { thing: keepsake("cup") }, toast: { thing: keepsake("glass") }, hammer: { thing: keepsake("hammer") }, "eat-up": { thing: keepsake("ice-cream") },
  strum: { side: -1, thing: tool("guitar", [solid("box", "brown", [0.07, 0.62, 0.05], [0, 0.42, 0]), solid("box", "dark-brown", [0.12, 0.16, 0.06], [0, 0.98, 0]), solid("cylinder", "orange", [0.44, 0.44, 0.13], [0, 0, 0], "front"), solid("cylinder", "orange", [0.34, 0.34, 0.13], [0, 0.28, 0], "front"), solid("cylinder", "dark-brown", [0.14, 0.14, 0.15], [0, 0.26, 0], "front")]) },
  fish: { thing: tool("fishing-rod", [solid("cylinder", "dark-brown", [0.06, 0.34, 0.06]), solid("cylinder", "tan", [0.035, 1.3, 0.035], [0, 0.32, 0]), solid("cylinder", "red", [0.12, 0.12, 0.08], [0, 0.26, 0.05], "front"), solid("cylinder", "white", [0.012, 0.7, 0.012], [0, 0.92, 0.04]), solid("ball", "red", [0.09, 0.09, 0.09], [0, 0.86, 0.04])]) },
  dig: { thing: tool("shovel", [solid("box", "grey", [0.3, 0.36, 0.05]), solid("cylinder", "brown", [0.055, 0.95, 0.055], [0, 0.32, 0]), solid("box", "dark-brown", [0.22, 0.06, 0.06], [0, 1.24, 0])]) },
  paint: { thing: tool("paintbrush", [solid("cylinder", "brown", [0.06, 0.34, 0.06]), solid("cylinder", "gold", [0.12, 0.08, 0.08], [0, 0.32, 0]), solid("box", "red", [0.15, 0.17, 0.06], [0, 0.39, 0])]) },
  conduct: { thing: tool("baton", [solid("ball", "brown", [0.07, 0.1, 0.07]), solid("cylinder", "white", [0.03, 0.46, 0.03], [0, 0.07, 0])]) },
};
/** What people do some movements with. It comes and goes with the movement. */
export const toolFor = (move: string, grown: number): InHand | undefined => { const found = Object.hasOwn(TOOLS, move) ? TOOLS[move as MoveName] : undefined; return found && grown > 0.01 ? { design: designOf(found.thing), side: found.side ?? 1, grown } : undefined; };

/** Movements that are done with whatever is in the right hand, so the right hand stays the right one. */
const DONE_WITH_IT: ReadonlySet<string> = new Set<MoveName>(["offer", "accept", "throw", "catch", "drink", "eat-up", "read", "write", "toast", "hammer", "paint", "fish", "dig", "conduct", "kneel", "strum", "juggle"]);
/** The other hand does these while one is full. */
const TAKES_ONE_HAND: ReadonlySet<string> = new Set<MoveName>(["punch", "uppercut", "high-five", "handshake", "pat", "blow-kiss", "arm-wrestle", "salute", "facepalm", "knock", "peer", "yawn", "sneeze", "sing", "moonwalk", "bow"]);
/** How arms share the work: whether the movement is seen in a mirror, and how much of the right arm is left to what it holds. */
export const sharedOut = (move: string, isHolding: boolean, isToTheLeft: boolean): { readonly isMirrored: boolean; readonly firmly: number } => (
  DONE_WITH_IT.has(move) ? { isMirrored: isToTheLeft && !isHolding && move === "kneel", firmly: 0 } : isHolding && TAKES_ONE_HAND.has(move) ? { isMirrored: true, firmly: 1 } : { isMirrored: isToTheLeft, firmly: 0 });

const BALLS = (["red", "yellow", "blue"] as const).map((color) => tool(`${color}-ball`, [solid("ball", color, [0.25, 0.25, 0.25])]));
/** Three of them in the air, from hand to hand. Each hand throws one a round. Hands are where the movement called "juggle" has them. */
export const juggled = (design: ThingDesign | undefined, rounds: number, [left, right]: readonly [Vec3, Vec3], weight: number): readonly { readonly design: ThingDesign; readonly at: Transform }[] => {
  return BALLS.map((ball, i) => {
    const one = design ?? designOf(ball);
    const size = Math.min(1, 0.36 / Math.max(one.width, one.height)) * weight;
    const turns = (rounds + i) / BALLS.length;
    const [way, k] = [Math.floor(turns * 2) % 2, (turns * 2) % 1];
    const [a, b] = way ? [right, left] : [left, right];
    const flies = clamp((k - 0.12) / 0.88);
    return { design: one, at: compose(translate(lerp(a[0], b[0], flies), lerp(a[1], b[1], flies) + 0.12 + 4 * flies * (1 - flies) * 1.3, lerp(a[2], b[2], flies)), rotateX(turns * 9), scale(Math.max(0.01, size)), translate(0, -one.height / 2, 0)) };
  });
};
/** What is in the hands of a juggler is in the air. */
export const isJuggling = (move: string) => move === "juggle";
