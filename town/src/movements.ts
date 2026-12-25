/** The movements everybody in town knows, drawn by hand: they gather up, go a little too far, hold it and settle. Whoever they are done with stands to the right, and the right arm is the one behind. */
import { foldedTo, type By, type Fold } from "./arm.ts";
import type { AnyMove, Frame, Move, MoveName } from "./moves.ts";

/** The body they are drawn for, in metres. Others do the same with what they have. */
const [SHOULDER, SHOULDER_UP, UPPER_ARM, FOREARM, HIP] = [0.24, 1.245, 0.3, 0.38, 0.75];
type Spot = readonly [out: number, up: number, ahead: number];
const hand = ([out, up, ahead]: Spot, by?: By): Fold => foldedTo([out - SHOULDER, up - SHOULDER_UP, ahead], UPPER_ARM, FOREARM, by);
/** Where both hands are, each counted to its own side, up from the ground and ahead. */
const hands = (left: Spot | Fold, right: Spot | Fold): Pick<Frame, "leftArm" | "rightArm" | "elbows"> => {
  const [a, b] = [left, right].map((one) => ("arm" in one ? one : hand(one))) as [Fold, Fold];
  return { leftArm: a.arm, rightArm: b.arm, elbows: [a.elbow, b.elbow] };
};
const both = (one: Spot | Fold) => hands(one, one);
/** A right hand that goes to somebody however far the body is turned: counted to the right of the line between them. */
const aimed = (turn: number, [right, up, ahead]: Spot, by?: By) => hand([right * Math.cos(turn) - ahead * Math.sin(turn), up, right * Math.sin(turn) + ahead * Math.cos(turn)], by);
/** Bent forward at the waist, with the feet where they were. */
const bent = (by: number): Pick<Frame, "lean" | "legs" | "ahead"> => ({ lean: by, legs: [by, by], ahead: -((HIP - 0.085) * Math.cos(by) + 0.085) * Math.sin(by) });
/** On the ground with the legs out, leaning to and fro from the hips. */
const seated = (by: number): Pick<Frame, "lean" | "legs" | "ahead"> => ({ lean: by, legs: [1.45, 1.45], ahead: -HIP * Math.sin(by) });
/** With both hands on the ground, seen from the side. */
const onHands = (lean: number): Pick<Frame, "lean" | "turn" | "side" | "leftArm" | "rightArm" | "elbows"> => { const high = SHOULDER_UP * Math.cos(lean); return { lean, turn: 1.25, side: -0.8, ...both(hand([0.27, SHOULDER_UP - high * Math.cos(lean), high * Math.sin(lean)], "side")) }; };
const drawn = (seconds: number, frames: readonly Frame[], more: Pick<Move, "near" | "answer"> = {}): Omit<Move, "id"> => ({ seconds, frames, ...more });
/** Between two moments, with nothing else changed. */
const held = (from: number, to: number, frame: Omit<Frame, "at">): Frame[] => [{ ...frame, at: from }, { ...frame, at: to }];
const again = (at: number, frame: Frame): Frame => ({ ...frame, at });
/** What ends as it begins, or as many radians further round as `turn` says. */
const round = (seconds: number, frames: readonly Frame[], { turn, ...more }: Pick<Move, "near" | "answer"> & Pick<Frame, "turn"> = {}) => drawn(seconds, [...frames, again(1, { ...frames[0]!, ...(turn && { turn }) })], more);
const REST: Frame = { at: 0 };
const END: Frame = { at: 1 };

const LOOSE: Spot = [0.33, 0.6, 0.08];
const ON_HIP = hand([0.4, 0.86, 0.1], "side");
const GUARD: Spot = [0.13, 1.24, 0.44];
const HIGH = hand([0.62, 1.78, 0.1], "side");

const DRAWN: Record<MoveName, Omit<Move, "id">> = {
  punch: drawn(1.1, [
    REST,
    { at: 0.18, lean: -0.12, turn: 0.45, ahead: -0.1, crouch: 0.22, legs: [0.35, -0.35], ...hands([0.1, 1.28, 0.42], [0.42, 1.12, -0.16]), head: [-0.4, 0.1, 0], brows: -0.8, mouth: "flat" },
    { at: 0.32, lean: -0.18, turn: 0.62, ahead: -0.14, crouch: 0.3, stretch: -0.05, legs: [0.42, -0.4], ...hands([0.1, 1.3, 0.42], [0.44, 1.14, -0.26]), head: [-0.5, 0.12, 0], brows: -1, mouth: "flat" },
    ...held(0.42, 0.52, { lean: 0.26, turn: -0.5, ahead: 0.16, crouch: 0.12, stretch: 0.05, legs: [0.5, -0.62], ...hands([0.32, 1.05, 0.02], aimed(-0.5, [0.02, 1.42, 0.82])), head: [0.4, -0.05, 0], brows: -1, mouth: "round" }),
    { at: 0.62, lean: 0.32, turn: -0.58, ahead: 0.2, crouch: 0.18, legs: [0.5, -0.6], ...hands([0.34, 1, -0.02], aimed(-0.58, [-0.04, 1.34, 0.78])), head: [0.4, 0, 0], brows: -0.8, mouth: "round" },
    { at: 0.8, lean: 0.04, turn: 0.1, crouch: 0.14, legs: [0.15, -0.15], ...both(GUARD), brows: -0.5, mouth: "smile" },
    END,
  ], { near: 1.45, answer: { move: "reel-back", at: 0.42 } }),
  uppercut: drawn(1.2, [
    REST,
    { at: 0.2, lean: 0.16, turn: 0.45, ahead: -0.05, crouch: 0.5, stretch: -0.06, ...hands([0.12, 1.2, 0.4], [0.4, 0.78, -0.08]), head: [-0.3, 0.05, 0], brows: -0.8, mouth: "flat" },
    { at: 0.36, lean: 0.24, turn: 0.6, ahead: -0.05, crouch: 0.68, stretch: -0.12, ...hands([0.12, 1.2, 0.4], [0.4, 0.68, -0.16]), head: [-0.4, 0, 0], brows: -1, mouth: "flat" },
    ...held(0.47, 0.57, { lean: -0.06, turn: -0.5, ahead: 0.12, up: 0.24, stretch: 0.2, legs: [0.1, -0.65], ...hands([0.4, 0.85, -0.1], aimed(-0.5, [0.06, 1.78, 0.56], "front")), head: [0.35, -0.3, 0], brows: -0.8, mouth: "round" }),
    { at: 0.68, lean: -0.08, turn: -0.62, ahead: 0.12, up: 0.1, stretch: 0.1, legs: [0.15, -0.4], ...hands([0.42, 0.85, -0.1], aimed(-0.62, [0.04, 1.86, 0.44], "front")), head: [0.35, -0.25, 0], brows: -0.6, mouth: "round" },
    { at: 0.8, turn: -0.15, crouch: 0.35, stretch: -0.08, ...hands([0.34, 0.95, 0.15], [0.3, 1.3, 0.35]), brows: -0.4, mouth: "smile" },
    END,
  ], { near: 1.05, answer: { move: "reel-back", at: 0.47 } }),
  kick: drawn(1.15, [
    REST,
    { at: 0.2, lean: 0.1, turn: 0.3, crouch: 0.25, legs: [0.15, -0.6], ...both(GUARD), brows: -0.8, mouth: "flat" },
    { at: 0.32, lean: 0.02, turn: 0.35, crouch: 0.2, legs: [0.05, -0.75], ...hands([0.1, 1.25, 0.42], [0.42, 1.05, 0.2]), brows: -1, mouth: "flat" },
    ...held(0.45, 0.55, { lean: -0.42, turn: -0.25, ahead: 0.1, stretch: 0.05, legs: [-0.42, 1.72], ...hands([0.62, 1.2, 0.28], [0.6, 0.95, -0.12]), head: [0.2, 0.3, 0], brows: -1, mouth: "round" }),
    { at: 0.68, lean: -0.2, turn: -0.1, legs: [-0.2, 0.9], ...hands([0.5, 1.15, 0.25], [0.5, 1, 0]), head: [0.1, 0.15, 0], brows: -0.6, mouth: "round" },
    { at: 0.82, lean: 0.06, crouch: 0.24, stretch: -0.05, legs: [-0.15, 0.2], ...both(GUARD), brows: -0.4, mouth: "smile" },
    END,
  ], { near: 1.3, answer: { move: "reel-back", at: 0.45 } }),
  block: drawn(1, [
    REST,
    { at: 0.14, crouch: 0.12, ...both([0.3, 0.95, 0.3]), brows: 0.6, mouth: "round" },
    ...held(0.28, 0.66, { lean: -0.12, ahead: -0.08, crouch: 0.34, stretch: -0.04, legs: [0.3, -0.3], ...both([-0.03, 1.52, 0.46]), head: [0, 0.25, 0], eyes: 0.05, brows: -0.4, mouth: "flat" }),
    { at: 0.8, crouch: 0.1, ...both([0.14, 1.12, 0.42]), eyes: 1.1, brows: 0.6, mouth: "flat" },
    END,
  ]),
  dodge: drawn(1, [
    REST,
    { at: 0.12, side: -0.05, roll: -0.08, crouch: 0.1, ...both(GUARD), eyes: 1.15, brows: 0.8 },
    ...held(0.32, 0.44, { side: 0.34, roll: -0.36, crouch: 0.55, legs: [0.25, -0.25], ...both([0.12, 1.2, 0.42]), head: [0, 0.05, 0.3], eyes: 1.15, brows: 0.8, mouth: "round" }),
    ...held(0.62, 0.7, { side: -0.3, roll: 0.3, crouch: 0.4, legs: [-0.25, 0.25], ...both([0.12, 1.2, 0.42]), head: [0, 0.05, -0.28], brows: -0.3, mouth: "smile" }),
    { at: 0.86, crouch: 0.1, stretch: 0.03, ...both(GUARD), mouth: "smile" },
    END,
  ]),
  guard: round(1.1, [
    { at: 0, turn: 0.25, crouch: 0.28, stretch: -0.03, legs: [0.32, -0.32], ...hands([0.1, 1.3, 0.48], [0.14, 1.2, 0.36]), head: [-0.15, 0.12, 0], brows: -0.8, mouth: "flat" },
    { at: 0.25, turn: 0.2, side: 0.08, up: 0.06, stretch: 0.04, legs: [0.2, -0.36], ...hands([0.1, 1.36, 0.44], [0.14, 1.26, 0.38]), head: [-0.15, 0.08, 0.05], brows: -0.8, mouth: "flat" },
    { at: 0.5, turn: 0.25, side: 0.1, crouch: 0.3, stretch: -0.03, legs: [0.32, -0.32], ...hands([0.08, 1.28, 0.58], [0.14, 1.2, 0.34]), head: [-0.15, 0.12, 0], brows: -1, mouth: "round" },
    { at: 0.75, turn: 0.3, side: 0.02, up: 0.06, stretch: 0.04, legs: [0.36, -0.2], ...hands([0.1, 1.34, 0.4], [0.14, 1.26, 0.4]), head: [-0.15, 0.08, -0.05], brows: -0.8, mouth: "flat" },
  ]),
  karate: round(1.9, [
    { at: 0, turn: 0.75, crouch: 0.42, legs: [0.5, -0.5], ...hands([0.05, 1.25, 0.56], [0.3, 1.05, 0.2]), head: [-0.6, 0, 0], brows: -0.8, mouth: "flat" },
    { at: 0.12, turn: 0.95, crouch: 0.3, legs: [0.45, -0.45], ...hands([0.05, 1.25, 0.5], hand([0.42, 1.85, 0.1], "side")), head: [-0.7, 0, 0], brows: -0.8, mouth: "flat" },
    ...held(0.2, 0.3, { turn: 0.7, lean: 0.16, crouch: 0.5, stretch: -0.05, legs: [0.55, -0.55], ...hands([0.34, 1, 0], [0.1, 1.15, 0.66]), head: [-0.5, 0.05, 0], brows: -1, mouth: "round" }),
    ...held(0.4, 0.49, { turn: 1.15, lean: 0.08, crouch: 0.46, legs: [0.55, -0.5], ...hands([-0.06, 1.35, 0.64], [0.34, 1.02, 0]), head: [-0.9, 0, 0], brows: -1, mouth: "round" }),
    { at: 0.6, turn: 1, crouch: 0.25, legs: [0.1, -0.5], ...both(GUARD), head: [-0.7, 0, 0], brows: -1, mouth: "flat" },
    ...held(0.7, 0.8, { turn: 1.3, lean: -0.45, up: 0.02, legs: [-0.45, 1.75], ...hands([0.55, 1.25, 0.2], [0.5, 1, -0.1]), head: [-0.9, 0.3, 0], brows: -1, mouth: "round" }),
    { at: 0.9, turn: 0.9, crouch: 0.35, legs: [0.3, 0.1], ...both(GUARD), head: [-0.7, 0, 0], brows: -0.8, mouth: "flat" },
  ]),
  "reel-back": drawn(1.25, [
    REST,
    ...held(0.04, 0.1, { lean: -0.22, turn: 0.3, ahead: -0.1, stretch: -0.12, ...hands([0.5, 1.05, 0.3], [0.5, 1, 0.3]), head: [0.45, -0.45, 0.2], eyes: 0.05, mouth: "round" }),
    { at: 0.28, lean: -0.46, turn: 0.15, ahead: -0.42, up: 0.08, stretch: 0.1, legs: [0.75, 0.1], ...hands(hand([0.72, 1.6, 0.25], "side"), hand([0.7, 1.45, 0.3], "side")), head: [0.2, -0.35, 0.1], eyes: 1.2, brows: 1, mouth: "round" },
    { at: 0.44, lean: -0.2, ahead: -0.55, crouch: 0.35, stretch: -0.1, legs: [-0.35, 0.4], ...hands([0.62, 1.05, 0.35], [0.65, 1.2, 0.2]), head: [0, 0.1, 0], eyes: 1.1, brows: 0.8, mouth: "round" },
    { at: 0.6, lean: 0.05, roll: 0.16, ahead: -0.45, crouch: 0.1, legs: [0.25, -0.2], ...both([0.45, 0.8, 0.15]), head: [0, 0.1, -0.25], eyes: 0.45, brows: 0.5, mouth: "frown" },
    { at: 0.78, roll: -0.12, ahead: -0.2, crouch: 0.06, legs: [-0.2, 0.2], ...both([0.4, 0.7, 0.12]), head: [0, 0.12, 0.22], eyes: 0.4, brows: 0.4, mouth: "frown" },
    END,
  ]),
  /** Each keeps to the right, so that their heads lie next to each other. */
  hug: drawn(2.4, [
    REST,
    { at: 0.12, lean: -0.08, crouch: 0.1, ...both(hand([0.82, 1.3, 0.3], "side")), eyes: 1.1, brows: 0.8, mouth: "grin" },
    { at: 0.26, lean: 0.1, roll: -0.16, side: 0.11, ahead: 0.02, stretch: 0.05, ...both([0.12, 1.15, 0.62]), head: [0.1, 0, 0.06], eyes: 0.05, brows: 0.5, mouth: "smile" },
    { at: 0.36, lean: 0.12, roll: -0.18, side: 0.12, ahead: 0.04, stretch: -0.07, ...both([0.06, 1.1, 0.6]), head: [0.1, 0.05, 0.06], eyes: 0.05, brows: 0.5, mouth: "smile" },
    { at: 0.5, lean: 0.12, roll: -0.12, side: 0.13, ahead: 0.04, stretch: 0.02, ...both([0.06, 1.1, 0.6]), head: [0.1, 0.05, 0.06], eyes: 0.05, brows: 0.5, mouth: "smile" },
    { at: 0.64, lean: 0.12, roll: -0.22, side: 0.11, ahead: 0.04, stretch: -0.04, ...both([0.06, 1.1, 0.6]), head: [0.1, 0.05, 0.06], eyes: 0.05, brows: 0.5, mouth: "smile" },
    { at: 0.78, lean: 0.1, roll: -0.15, side: 0.1, ahead: 0.02, ...both([0.08, 1.12, 0.6]), head: [0.1, 0.02, 0.06], eyes: 0.05, brows: 0.6, mouth: "smile" },
    { at: 0.9, lean: -0.05, ...both([0.5, 1.05, 0.45]), eyes: 1, brows: 0.7, mouth: "grin" },
    END,
  ], { near: 0.82, answer: { move: "hug", at: 0 } }),
  "high-five": drawn(1.15, [
    REST,
    { at: 0.2, lean: -0.1, turn: 0.3, crouch: 0.3, ...hands([0.4, 0.8, 0.1], hand([0.46, 1.5, 0.02], "front")), head: [-0.2, -0.1, 0], brows: 0.7, mouth: "grin" },
    ...held(0.42, 0.52, { lean: 0.1, turn: -0.15, ahead: 0.05, up: 0.07, stretch: 0.1, legs: [0.1, -0.4], ...hands([0.46, 0.85, -0.05], aimed(-0.15, [0.1, 1.68, 0.58], "front")), head: [0.1, -0.2, 0], eyes: 1.1, brows: 1, mouth: "grin" }),
    { at: 0.66, lean: -0.08, turn: 0.2, stretch: -0.03, ...hands([0.42, 0.85, 0], hand([0.42, 1.62, 0.2], "front")), head: [-0.1, -0.1, 0], eyes: 0.1, brows: 0.8, mouth: "grin" },
    { at: 0.82, crouch: 0.1, ...hands([0.36, 0.8, 0.1], [0.4, 1.1, 0.3]), brows: 0.5, mouth: "grin" },
    END,
  ], { near: 1.15, answer: { move: "high-five", at: 0 } }),
  handshake: round(0.75, [
    { at: 0, lean: 0.12, ahead: -0.04, crouch: 0.05, ...hands([0.36, 0.7, 0.05], [0.12, 0.92, 0.52]), head: [0, 0.12, 0], brows: 0.5, mouth: "smile" },
    { at: 0.4, lean: 0.06, ahead: -0.02, stretch: 0.03, ...hands([0.36, 0.72, 0.05], [0.12, 1.14, 0.52]), head: [0, -0.04, 0.04], brows: 0.8, mouth: "grin" },
  ], { near: 1.1, answer: { move: "handshake", at: 0 } }),
  kneel: drawn(1.7, [
    REST,
    { at: 0.14, lean: -0.06, stretch: 0.06, ...hands([0.05, 1.12, 0.3], [0.3, 0.8, 0.2]), brows: 0.6 },
    { at: 0.34, lean: 0.12, crouch: 0.5, legs: [-0.45, 0.3], ...hands([0.04, 1.1, 0.28], [0.3, 0.95, 0.3]), head: [0, -0.1, 0], brows: 0.8 },
    { at: 0.46, lean: 0.06, crouch: 0.86, stretch: -0.05, legs: [-0.92, 0.44], ...hands([0.02, 1.12, 0.26], [0.24, 1.1, 0.4]), head: [0, -0.2, 0], brows: 1, mouth: "smile" },
    { at: 0.6, lean: 0.02, crouch: 0.8, stretch: 0.03, legs: [-0.92, 0.44], ...hands([0.02, 1.12, 0.26], [0.1, 1.42, 0.6]), head: [0, -0.34, 0.06], brows: 1, mouth: "smile" },
    { at: 1, lean: 0.03, crouch: 0.8, legs: [-0.92, 0.44], ...hands([0.02, 1.12, 0.26], [0.1, 1.38, 0.6]), head: [0, -0.32, 0.08], brows: 1, mouth: "smile" },
  ], { near: 1.2 }),
  offer: drawn(1.3, [
    REST,
    { at: 0.18, lean: -0.06, crouch: 0.08, ...hands([0.34, 0.75, 0.1], [0.22, 1.02, 0.24]), brows: 0.6, mouth: "smile" },
    { at: 0.4, lean: 0.16, ahead: 0.02, stretch: 0.03, legs: [0.25, -0.2], ...hands([0.34, 0.8, -0.05], [0.14, 1.12, 0.62]), head: [0, -0.05, 0.1], brows: 1, mouth: "grin" },
    { at: 0.68, lean: 0.14, ahead: 0.02, legs: [0.25, -0.2], ...hands([0.34, 0.8, -0.05], [0.14, 1.1, 0.62]), head: [0, -0.05, 0.14], brows: 1, mouth: "grin" },
    { at: 0.84, ...hands([0.34, 0.72, 0.05], [0.3, 0.9, 0.35]), brows: 0.6, mouth: "smile" },
    END,
  ], { near: 1.15, answer: { move: "accept", at: 0.12 } }),
  accept: drawn(1.5, [
    REST,
    { at: 0.14, lean: -0.08, stretch: 0.05, ...both([0.3, 1.1, 0.28]), eyes: 1.15, brows: 1, mouth: "round" },
    ...held(0.3, 0.42, { lean: 0.12, ahead: 0.02, legs: [0.2, -0.2], ...hands([0.16, 1, 0.46], [0.14, 1.1, 0.6]), head: [0, 0.12, 0], brows: 1, mouth: "round" }),
    { at: 0.62, lean: -0.06, stretch: 0.05, ...hands([0.06, 1.08, 0.36], [0.1, 1.14, 0.4]), head: [0, 0.18, 0.12], brows: 1, mouth: "grin" },
    { at: 0.84, lean: -0.04, roll: -0.05, ...hands([0.05, 1.08, 0.34], [0.1, 1.14, 0.4]), head: [0, 0.1, -0.12], brows: 0.8, mouth: "grin" },
    END,
  ], { near: 1.15 }),
  bow: drawn(1.6, [
    REST,
    { at: 0.16, lean: -0.1, stretch: 0.07, ...both(hand([0.72, 1.35, 0.15], "side")), head: [0, -0.15, 0], brows: 0.7, mouth: "smile" },
    ...held(0.42, 0.66, { ...bent(0.86), crouch: 0.08, ...hands(hand([0.62, 1.25, -0.4], "side"), [-0.02, 0.98, 0.28]), head: [0, 0.25, 0], eyes: 0.05, mouth: "smile" }),
    { at: 0.86, lean: -0.06, stretch: 0.05, ...both([0.42, 0.75, 0.1]), head: [0, -0.1, 0], brows: 0.8, mouth: "grin" },
    END,
  ]),
  tickle: round(0.55, [
    { at: 0, lean: 0.16, ahead: 0.02, crouch: 0.22, legs: [0.2, -0.25], ...hands([0.16, 1.02, 0.56], [0.14, 0.9, 0.5]), head: [0.1, 0.05, 0.12], brows: 0.6, mouth: "grin" },
    { at: 0.25, lean: 0.18, side: 0.03, ahead: 0.04, crouch: 0.26, legs: [0.2, -0.25], ...hands([0.1, 0.88, 0.5], [0.18, 1.04, 0.58]), head: [0.1, 0.05, 0.04], brows: 0.6, mouth: "grin" },
    { at: 0.5, lean: 0.16, ahead: 0.02, crouch: 0.2, legs: [0.2, -0.25], ...hands([0.18, 1, 0.58], [0.1, 0.92, 0.5]), head: [0.1, 0.05, -0.12], brows: 0.8, mouth: "grin" },
    { at: 0.75, lean: 0.18, side: -0.03, ahead: 0.04, crouch: 0.26, legs: [0.2, -0.25], ...hands([0.12, 0.9, 0.5], [0.16, 1.06, 0.58]), head: [0.1, 0.05, -0.04], brows: 0.6, mouth: "grin" },
  ], { near: 0.95 }),
  pat: round(0.6, [
    { at: 0, lean: 0.08, ...hands([0.36, 0.72, 0.05], [0.14, 1.62, 0.5]), head: [0, 0.08, 0.1], brows: 0.6, mouth: "smile" },
    { at: 0.4, lean: 0.12, stretch: -0.02, ...hands([0.36, 0.72, 0.05], [0.14, 1.36, 0.56]), head: [0, 0.16, 0.12], brows: 0.6, mouth: "smile" },
    { at: 0.6, lean: 0.12, stretch: -0.02, ...hands([0.36, 0.72, 0.05], [0.14, 1.36, 0.56]), head: [0, 0.16, 0.12], brows: 0.6, mouth: "smile" },
  ], { near: 0.95 }),
  waltz: round(3, Array.from({ length: 10 }, (_, i): Frame => {
    const [angle, beat] = [(i / 10) * Math.PI * 2, i % 2];
    return { at: i / 10, turn: angle, ahead: 0.42 * (1 - Math.cos(angle)), side: -0.42 * Math.sin(angle), up: beat ? 0.05 : 0, stretch: beat ? 0.05 : -0.03, roll: beat ? 0.05 : -0.05, legs: beat ? [0.32, -0.32] : [-0.3, 0.3], ...hands([0.5, 1.3, 0.4], [0.1, 1.1, 0.6]), head: [0.15, -0.08, 0.07 + 0.05 * Math.cos(angle)], eyes: i > 6 ? 1 : 0.05, brows: 0.6, mouth: "smile" };
  }), { near: 0.84, answer: { move: "waltz", at: 0 }, turn: Math.PI * 2 }),
  "blow-kiss": drawn(1.5, [
    REST,
    { at: 0.16, crouch: 0.08, ...hands([0.36, 0.75, 0], [0.12, 1.2, 0.4]), head: [0, 0.05, 0.1], mouth: "smile" },
    ...held(0.3, 0.42, { lean: -0.06, crouch: 0.06, stretch: -0.02, ...hands([0.4, 0.82, -0.05], [0, 1.44, 0.44]), head: [0, 0.08, 0.16], eyes: 0.05, brows: 0.5, mouth: "round" }),
    { at: 0.56, lean: 0.18, stretch: 0.05, legs: [0.1, -0.5], ...hands([0.46, 0.85, -0.15], [0.12, 1.36, 0.66]), head: [0, -0.1, 0.05], eyes: 1.1, brows: 0.9, mouth: "round" },
    { at: 0.78, lean: 0.14, stretch: 0.03, legs: [0.1, -0.45], ...hands([0.46, 0.85, -0.15], [0.3, 1.32, 0.6]), head: [0, -0.1, -0.12], brows: 0.8, mouth: "grin" },
    END,
  ], { near: 1.7 }),
  "arm-wrestle": round(1.5, [
    { at: 0, lean: 0.2, ahead: -0.1, crouch: 0.46, legs: [0.42, -0.42], ...hands([0.3, 0.8, 0.3], [0.08, 1.12, 0.46]), head: [0, 0, 0.1], brows: -1, mouth: "flat" },
    { at: 0.2, lean: 0.24, roll: 0.06, ahead: -0.1, crouch: 0.5, legs: [0.42, -0.42], ...hands([0.3, 0.8, 0.3], [0.08, 1.04, 0.5]), head: [0.1, 0.1, 0.2], eyes: 0.1, brows: -1, mouth: "frown" },
    { at: 0.45, lean: 0.1, roll: -0.08, ahead: -0.1, crouch: 0.4, legs: [0.42, -0.42], ...hands([0.3, 0.84, 0.28], [0.1, 1.24, 0.44]), head: [-0.1, -0.12, -0.16], eyes: 1.15, brows: 0.4, mouth: "round" },
    { at: 0.72, lean: 0.26, roll: 0.08, ahead: -0.1, crouch: 0.52, legs: [0.42, -0.42], ...hands([0.3, 0.8, 0.3], [0.08, 1, 0.5]), head: [0.1, 0.14, 0.2], eyes: 0.1, brows: -1, mouth: "frown" },
  ], { near: 1.1, answer: { move: "arm-wrestle", at: 0 } }),

  spin: round(0.8, [
    { at: 0, turn: 0, up: 0.02, legs: [0.05, 0.5], ...both(hand([0.78, 1.42, 0.12], "side")), head: [0.25, -0.1, 0.05], brows: 0.7, mouth: "grin" },
    { at: 0.25, turn: Math.PI / 2, up: 0.05, stretch: 0.05, legs: [0, 0.6], ...both(hand([0.7, 1.6, 0.1], "side")), head: [0.25, -0.1, 0.05], eyes: 0.1, brows: 0.7, mouth: "grin" },
    { at: 0.5, turn: Math.PI, up: 0.02, legs: [0.05, 0.5], ...both(hand([0.78, 1.42, 0.12], "side")), head: [0.25, -0.1, 0.05], brows: 0.7, mouth: "grin" },
    { at: 0.75, turn: Math.PI * 1.5, up: 0.05, stretch: 0.05, legs: [0, 0.6], ...both(hand([0.7, 1.6, 0.1], "side")), head: [0.25, -0.1, 0.05], brows: 0.7, mouth: "grin" },
  ], { turn: Math.PI * 2 }),
  backflip: drawn(1.6, [
    REST,
    { at: 0.14, turn: 0.7, crouch: 0.35, lean: 0.15, ...both([0.36, 0.85, -0.2]), head: [-0.2, -0.1, 0], brows: 0.4, mouth: "flat" },
    { at: 0.27, turn: 0.95, crouch: 0.72, stretch: -0.14, lean: 0.24, ahead: -0.05, ...both([0.38, 0.95, -0.42]), head: [-0.2, -0.2, 0], brows: -0.4, mouth: "flat" },
    { at: 0.36, turn: 0.95, up: 0.32, stretch: 0.24, lean: -0.12, legs: [-0.15, -0.15], ...both([0.3, 1.9, 0.12]), head: [0, -0.3, 0], brows: 0.8, mouth: "round", flip: -0.03 },
    { at: 0.52, turn: 0.95, up: 1.15, crouch: 0.8, flip: -0.5, legs: [0.5, 0.5], ...both([0.2, 0.75, 0.4]), head: [0, 0.3, 0], eyes: 1.15, brows: 1, mouth: "round" },
    { at: 0.65, turn: 0.95, up: 0.55, crouch: 0.3, flip: -0.92, legs: [0.35, 0.3], ...both([0.5, 1.2, 0.35]), head: [0, 0.2, 0], eyes: 1.15, brows: 1, mouth: "round" },
    { at: 0.71, turn: 0.95, flip: -1, crouch: 0.72, stretch: -0.2, lean: 0.12, ...both(hand([0.7, 1.05, 0.3], "side")), head: [-0.2, 0.15, 0], eyes: 0.1, brows: 0.4, mouth: "flat" },
    ...held(0.83, 0.92, { turn: 0.35, flip: -1, stretch: 0.07, ...both(HIGH), head: [-0.1, -0.15, 0], brows: 0.9, mouth: "grin" }),
    { at: 1, flip: -1 },
  ]),
  cartwheel: drawn(2.1, [
    REST,
    { at: 0.08, turn: 1.3, crouch: 0.12, legs: [0.35, -0.3], ...both(hand([0.3, 1.9, 0.1], "side")), brows: 0.7, mouth: "smile" },
    { at: 0.16, turn: 1.57, side: 0.12, lean: 0.12, flip: 0.06, legs: [0.7, -0.7], ...both(hand([0.36, 1.9, 0], "side")), brows: 0.8, mouth: "grin" },
    { at: 0.27, turn: 1.57, side: 0.6, flip: 0.5, legs: [1, -1], ...both(hand([0.36, 1.9, 0], "side")), eyes: 1.1, brows: 1, mouth: "grin" },
    { at: 0.38, turn: 1.57, side: 1.08, flip: 0.95, legs: [0.7, -0.7], ...both(hand([0.36, 1.9, 0], "side")), brows: 1, mouth: "grin" },
    ...held(0.46, 0.54, { turn: 1.2, side: 1.15, flip: 1, crouch: 0.14, stretch: 0.02, legs: [0.2, -0.2], ...both(HIGH), head: [-0.6, 0, 0], brows: 0.8, mouth: "grin" }),
    { at: 0.63, turn: 1.57, side: 1.02, flip: 0.93, legs: [-0.7, 0.7], ...both(hand([0.36, 1.9, 0], "side")), brows: 1, mouth: "grin" },
    { at: 0.74, turn: 1.57, side: 0.55, flip: 0.5, legs: [-1, 1], ...both(hand([0.36, 1.9, 0], "side")), eyes: 1.1, brows: 1, mouth: "grin" },
    { at: 0.85, turn: 1.57, side: 0.06, flip: 0.05, legs: [-0.6, 0.6], ...both(hand([0.36, 1.9, 0], "side")), brows: 0.8, mouth: "grin" },
    { at: 0.92, turn: 0.4, stretch: 0.05, ...both(HIGH), brows: 0.8, mouth: "grin" },
    END,
  ]),
  handstand: drawn(2.8, [
    REST,
    { at: 0.08, turn: 0.9, crouch: 0.2, ...both(hand([0.3, 1.9, 0.1], "side")), brows: 0.5, mouth: "flat" },
    { at: 0.17, turn: 1.2, flip: 0.24, legs: [0.4, -0.9], ...both(hand([0.34, 1.9, 0.15], "side")), brows: 0.6, mouth: "flat" },
    { at: 0.26, turn: 1.2, flip: 0.5, stretch: 0.04, legs: [0.7, -0.7], ...both(hand([0.36, 1.9, 0], "side")), eyes: 1.1, brows: 0.8, mouth: "round" },
    { at: 0.38, turn: 1.1, flip: 0.5, stretch: 0.05, legs: [0.04, -0.04], roll: 0.05, ...both(hand([0.36, 1.9, 0], "side")), brows: 0.8, mouth: "grin" },
    { at: 0.5, turn: 0.9, flip: 0.51, stretch: 0.03, legs: [-0.35, 0.3], roll: -0.08, ...both(hand([0.36, 1.9, 0], "side")), brows: 0.8, mouth: "grin" },
    { at: 0.62, turn: 0.7, flip: 0.49, stretch: 0.05, legs: [0.3, -0.3], roll: 0.08, ...both(hand([0.36, 1.9, 0], "side")), eyes: 1.1, brows: 1, mouth: "round" },
    { at: 0.74, turn: 0.9, flip: 0.52, legs: [0.1, 0.2], ...both(hand([0.36, 1.9, 0], "side")), brows: 0.8, mouth: "round" },
    { at: 0.84, turn: 1, flip: 0.86, crouch: 0.6, legs: [0.6, 0.6], ...both([0.3, 0.9, 0.4]), brows: 0.6, mouth: "round" },
    { at: 0.9, turn: 0.6, flip: 1, crouch: 0.45, stretch: -0.1, ...both([0.5, 0.9, 0.3]), brows: 0.6, mouth: "grin" },
    { at: 0.96, turn: 0.1, flip: 1, stretch: 0.05, ...both(HIGH), brows: 0.8, mouth: "grin" },
    { at: 1, flip: 1 },
  ]),
  moonwalk: round(2.6, ([[0, 1.25, 0.5, 1], [0.12, 1.25, 0.27, -1], [0.24, 1.25, 0.03, 1], [0.36, 1.25, -0.22, -1], [0.45, 1.2, -0.42, 1], [0.52, -1.2, -0.46, 1], [0.62, -1.25, -0.27, -1], [0.74, -1.25, -0.03, 1], [0.86, -1.25, 0.22, -1], [0.95, -1.2, 0.44, 1]] as const).map(([at, turn, side, foot], i): Frame => ({
    at, turn, side, lean: 0.12, crouch: 0.16, stretch: i % 2 ? 0.02 : -0.02, legs: foot > 0 ? [0.42, -0.36] : [-0.36, 0.42], ...hands([0.36, 0.7, foot * 0.2], hand([0.3, 1.66, 0.36], "front")), head: [turn > 0 ? -0.35 : 0.35, 0.22, 0], brows: 0.3, mouth: "smile",
  }))),
  breakdance: drawn(2.9, [
    REST,
    { at: 0.07, crouch: 0.55, turn: -0.5, ...both([0.4, 0.8, 0.2]), mouth: "flat", brows: -0.3 },
    { at: 0.16, crouch: 0.7, turn: 1.2, lean: 0.9, ...both([0.3, 0.75, 0.55]), legs: [0.9, -0.2], mouth: "flat", brows: -0.3 },
    { at: 0.26, turn: 2.6, flip: 0.46, legs: [0.9, -0.9], ...both(hand([0.5, 1.85, 0.1], "side")), mouth: "grin", brows: 0.5 },
    { at: 0.42, turn: 7.2, flip: 0.5, stretch: 0.03, legs: [1.1, -1.1], ...both(hand([0.55, 1.8, 0], "side")), mouth: "grin", brows: 0.7 },
    { at: 0.6, turn: 12, flip: 0.5, stretch: 0.03, legs: [0.9, -0.9], ...both(hand([0.55, 1.8, 0], "side")), mouth: "grin", brows: 0.7 },
    ...held(0.68, 0.82, { turn: 12.5, flip: 0.44, roll: 0.16, legs: [1.2, -0.35], ...hands(hand([0.5, 1.8, 0.2], "side"), ON_HIP), mouth: "grin", brows: 0.9 }),
    { at: 0.9, turn: 12.4, flip: 0.05, crouch: 0.7, ...both([0.4, 0.8, 0.35]), mouth: "smile" },
    { at: 0.95, turn: 12.566, stretch: 0.06, ...hands([-0.02, 1.15, 0.36], [-0.02, 1.2, 0.4]), head: [0, -0.12, 0.1], mouth: "grin", brows: 0.6 },
    { at: 1, turn: 12.566 },
  ]),
  twist: round(1, [
    { at: 0, turn: 0.55, crouch: 0.3, roll: 0.06, legs: [0.18, -0.18], ...hands([0.24, 1.12, 0.46], [0.5, 1, -0.08]), head: [-0.45, 0, -0.1], brows: 0.6, mouth: "grin" },
    { at: 0.25, crouch: 0.48, stretch: -0.05, ...both([0.38, 1.02, 0.3]), head: [0, 0.06, 0], brows: 0.6, mouth: "grin" },
    { at: 0.5, turn: -0.55, crouch: 0.3, roll: -0.06, legs: [-0.18, 0.18], ...hands([0.5, 1, -0.08], [0.24, 1.12, 0.46]), head: [0.45, 0, 0.1], brows: 0.6, mouth: "grin" },
    { at: 0.75, crouch: 0.14, stretch: 0.05, ...both([0.38, 1.1, 0.3]), head: [0, -0.06, 0], brows: 0.8, mouth: "grin" },
  ]),
  "robot-dance": round(2, [
    ...held(0, 0.13, { turn: 0.4, ...hands([0.42, 1.52, 0.4], { arm: [0, 0.1], elbow: 1.57 }), head: [-0.5, 0, 0], brows: 0.2, mouth: "flat" }),
    ...held(0.25, 0.38, { turn: 0.4, crouch: 0.2, ...hands({ arm: [0, 0.1], elbow: 1.57 }, [0.42, 1.52, 0.4]), head: [0.5, 0, 0], brows: 0.2, mouth: "flat" }),
    ...held(0.5, 0.63, { turn: -0.4, lean: 0.2, ...hands({ arm: [0, 1.5], elbow: 1.4 }, { arm: [0, 1.5], elbow: 0 }), head: [0, 0.2, 0], brows: 0.2, mouth: "flat" }),
    ...held(0.75, 0.88, { turn: -0.4, crouch: 0.2, ...hands({ arm: [0, 1.5], elbow: 0 }, { arm: [0, 1.5], elbow: 1.4 }), head: [0, 0, 0.3], brows: 0.2, mouth: "flat" }),
  ]),
  headbang: round(0.55, [
    { at: 0, lean: -0.08, crouch: 0.14, legs: [0.3, -0.3], turn: 0.3, stretch: 0.05, ...hands([0.36, 0.95, 0.24], hand([0.46, 1.78, 0.16], "side")), head: [0, -0.4, 0.06], eyes: 0.05, brows: -0.4, mouth: "round" },
    { at: 0.45, lean: 0.34, ahead: -0.14, crouch: 0.34, legs: [0.5, -0.1], turn: 0.3, stretch: -0.06, ...hands([0.36, 0.9, 0.3], hand([0.44, 1.62, 0.3], "side")), head: [0, 0.75, -0.06], eyes: 0.05, brows: -0.6, mouth: "grin" },
  ]),
  "air-guitar": round(0.9, [
    { at: 0, lean: -0.16, turn: 0.35, crouch: 0.32, legs: [0.4, -0.4], ...hands(hand([0.66, 1.2, 0.34], "side"), [0.1, 1.02, 0.34]), head: [-0.2, -0.25, 0.1], eyes: 0.05, brows: 0.3, mouth: "round" },
    { at: 0.25, lean: -0.1, turn: 0.32, crouch: 0.4, legs: [0.4, -0.4], ...hands(hand([0.6, 1.14, 0.38], "side"), [0.06, 0.82, 0.34]), head: [-0.2, 0.1, 0], eyes: 0.05, brows: -0.4, mouth: "grin" },
    { at: 0.5, lean: -0.24, turn: 0.35, crouch: 0.3, legs: [0.45, -0.4], ...hands(hand([0.64, 1.26, 0.32], "side"), [0.12, 1.06, 0.34]), head: [-0.2, -0.35, -0.1], eyes: 0.05, brows: 0.3, mouth: "round" },
    { at: 0.75, lean: -0.14, turn: 0.4, crouch: 0.4, legs: [0.4, -0.4], ...hands(hand([0.56, 1.1, 0.4], "side"), [0.06, 0.8, 0.34]), head: [-0.2, 0.1, 0], eyes: 0.05, brows: -0.4, mouth: "grin" },
  ]),
  "chicken-dance": round(1, [
    { at: 0, turn: 0.35, crouch: 0.2, ...both({ arm: [-0.25, 0.35], elbow: 2.3 }), head: [0, -0.1, 0], brows: 0.6, mouth: "smile" },
    { at: 0.14, turn: 0.35, crouch: 0.1, up: 0.03, ...both({ arm: [-0.25, 1.35], elbow: 2.3 }), head: [0, 0.2, 0], brows: 0.6, mouth: "round" },
    { at: 0.28, turn: 0.35, crouch: 0.26, ...both({ arm: [-0.25, 0.35], elbow: 2.3 }), head: [0, -0.1, 0], brows: 0.6, mouth: "smile" },
    { at: 0.42, turn: -0.1, crouch: 0.1, up: 0.03, ...both({ arm: [-0.25, 1.35], elbow: 2.3 }), head: [0, 0.2, 0], brows: 0.6, mouth: "round" },
    { at: 0.56, turn: -0.35, roll: 0.14, crouch: 0.42, legs: [0.2, -0.2], ...both({ arm: [-0.25, 0.5], elbow: 2.3 }), head: [0.3, 0, -0.1], brows: 0.8, mouth: "grin" },
    { at: 0.7, turn: -0.35, roll: -0.14, crouch: 0.5, legs: [0.2, -0.2], ...both({ arm: [-0.25, 0.5], elbow: 2.3 }), head: [0.3, 0, 0.1], brows: 0.8, mouth: "grin" },
    { at: 0.84, turn: -0.2, roll: 0.1, crouch: 0.42, ...both({ arm: [-0.25, 0.5], elbow: 2.3 }), head: [0.2, 0, -0.1], brows: 0.8, mouth: "grin" },
  ]),
  worm: round(1.5, [
    { at: 0, turn: 1.4, side: -0.95, lean: 1.5, legs: [-0.6, -0.55], ...both([0.34, 1.3, 0.3]), head: [0, -0.5, 0], brows: 0.6, mouth: "grin" },
    { at: 0.25, turn: 1.4, side: -0.86, lean: 1.2, legs: [0.1, 0.05], ...both([0.3, 0.8, 0.5]), head: [0, -0.7, 0], brows: 0.8, mouth: "round" },
    { at: 0.5, turn: 1.4, side: -0.78, lean: 1.5, legs: [0.3, 0.25], up: 0.04, ...both([0.34, 1.1, 0.42]), head: [0, -0.2, 0], brows: 0.6, mouth: "grin" },
    { at: 0.75, turn: 1.4, side: -0.88, lean: 1.6, up: 0.16, legs: [-0.9, -0.85], ...both([0.36, 1.5, 0.36]), head: [0, -0.3, 0], brows: 0.6, mouth: "grin" },
  ]),
  catwalk: round(2.8, [
    { at: 0, ...hands([0.36, 0.68, 0.1], ON_HIP), head: [0, -0.08, 0], eyes: 0.6, brows: 0.3, mouth: "flat" },
    { at: 0.1, ahead: 0.25, roll: 0.11, stretch: 0.03, legs: [0.45, -0.35], ...hands([0.36, 0.7, -0.25], ON_HIP), head: [0.1, -0.08, -0.08], eyes: 0.6, brows: 0.3, mouth: "flat" },
    { at: 0.2, ahead: 0.55, roll: -0.11, stretch: 0.03, legs: [-0.35, 0.45], ...hands([0.36, 0.7, 0.28], ON_HIP), head: [-0.1, -0.08, 0.08], eyes: 0.6, brows: 0.3, mouth: "flat" },
    { at: 0.3, ahead: 0.85, roll: 0.11, stretch: 0.03, legs: [0.4, -0.3], ...hands([0.36, 0.7, -0.2], ON_HIP), head: [0.1, -0.08, -0.08], eyes: 0.6, brows: 0.3, mouth: "flat" },
    ...held(0.38, 0.52, { ahead: 0.95, turn: -0.5, roll: -0.12, stretch: 0.06, legs: [0.3, -0.05], ...both(ON_HIP), head: [0.5, -0.12, 0.12], eyes: 0.55, brows: 0.6, mouth: "smile" }),
    { at: 0.62, ahead: 0.85, turn: -Math.PI, roll: 0.06, stretch: 0.04, legs: [-0.2, 0.3], ...hands([0.55, 0.95, 0.1], ON_HIP), head: [-0.5, -0.1, 0], eyes: 0.6, brows: 0.4, mouth: "flat" },
    { at: 0.72, ahead: 0.6, turn: -Math.PI, roll: -0.11, stretch: 0.03, legs: [0.45, -0.35], ...hands([0.36, 0.7, -0.25], ON_HIP), eyes: 0.6, brows: 0.3, mouth: "flat" },
    { at: 0.82, ahead: 0.3, turn: -Math.PI, roll: 0.11, stretch: 0.03, legs: [-0.35, 0.45], ...hands([0.36, 0.7, 0.28], ON_HIP), eyes: 0.6, brows: 0.3, mouth: "flat" },
    { at: 0.92, ahead: 0.05, turn: -Math.PI * 1.2, roll: -0.06, legs: [0.3, -0.2], ...hands([0.4, 0.75, -0.1], ON_HIP), eyes: 0.6, brows: 0.4, mouth: "flat" },
  ], { turn: -Math.PI * 2 }),
  conga: round(1.3, [
    { at: 0, turn: 0.95, crouch: 0.16, roll: 0.09, legs: [0.3, -0.3], ...both([0.2, 1.06, 0.56]), head: [-0.5, 0, -0.1], brows: 0.7, mouth: "grin" },
    { at: 0.22, turn: 0.95, crouch: 0.16, roll: -0.09, legs: [-0.3, 0.3], ...both([0.2, 1.12, 0.56]), head: [-0.5, 0, 0.1], brows: 0.7, mouth: "grin" },
    { at: 0.44, turn: 0.95, crouch: 0.2, roll: 0.09, legs: [0.3, -0.3], ...both([0.2, 1.06, 0.56]), head: [-0.5, 0, -0.1], brows: 0.7, mouth: "grin" },
    { at: 0.64, turn: 0.75, roll: -0.2, up: 0.04, stretch: 0.07, legs: [-0.1, 1.1], ...both(hand([0.55, 1.75, 0.2], "side")), head: [-0.4, -0.15, 0.2], brows: 1, mouth: "round" },
    { at: 0.82, turn: 0.95, crouch: 0.24, stretch: -0.03, legs: [-0.1, 0.25], ...both([0.24, 1.2, 0.5]), head: [-0.5, 0, 0.05], brows: 0.7, mouth: "grin" },
  ]),
  "push-up": round(1, [
    { at: 0, ...onHands(1), head: [0, -0.45, 0], brows: 0.3, mouth: "round" },
    { at: 0.45, ...onHands(1.27), head: [0, -0.4, 0], eyes: 0.1, brows: -0.8, mouth: "flat" },
    { at: 0.58, ...onHands(1.27), head: [0, -0.4, 0.05], eyes: 0.1, brows: -0.8, mouth: "flat" },
  ]),
  "star-jump": round(0.9, [
    { at: 0, turn: 0.55, crouch: 0.5, stretch: -0.1, ...both([0.36, 0.72, 0.12]), head: [-0.5, 0.05, 0], brows: 0.3, mouth: "flat" },
    { at: 0.18, turn: 0.6, up: 0.08, stretch: 0.15, ...both([0.62, 1.1, 0.1]), head: [-0.5, -0.1, 0], brows: 0.6, mouth: "smile" },
    { at: 0.4, turn: 0.65, up: 0.5, stretch: 0.05, legs: [0.85, -0.85], ...both(hand([0.66, 1.74, 0.05], "side")), head: [-0.6, -0.15, 0], eyes: 1.1, brows: 1, mouth: "grin" },
    { at: 0.52, turn: 0.65, up: 0.5, stretch: 0.03, legs: [0.85, -0.85], ...both(hand([0.7, 1.68, 0.05], "side")), head: [-0.6, -0.15, 0], eyes: 1.1, brows: 1, mouth: "grin" },
    { at: 0.76, turn: 0.6, up: 0.04, stretch: 0.08, ...both([0.6, 1.1, 0.1]), head: [-0.5, 0, 0], brows: 0.6, mouth: "smile" },
  ]),
  stretch: drawn(2.4, [
    REST,
    { at: 0.12, crouch: 0.14, ...both([0.1, 1, 0.3]), head: [0, 0.15, 0] },
    { at: 0.32, up: 0.03, stretch: 0.15, lean: -0.06, ...both(hand([0.46, 1.92, 0.05], "side")), head: [0, -0.2, 0], eyes: 0.05, brows: 0.4, mouth: "round" },
    { at: 0.5, stretch: 0.1, roll: 0.3, side: 0.08, ...both(hand([0.46, 1.92, 0.05], "side")), head: [0, -0.1, 0.12], eyes: 0.05, brows: 0.4, mouth: "smile" },
    { at: 0.68, stretch: 0.1, roll: -0.3, side: -0.08, ...both(hand([0.46, 1.92, 0.05], "side")), head: [0, -0.1, -0.12], eyes: 0.05, brows: 0.4, mouth: "smile" },
    { at: 0.84, crouch: 0.1, stretch: -0.04, ...both(hand([0.7, 1.1, 0.1], "side")), brows: 0.5, mouth: "smile" },
    END,
  ]),
  yoga: drawn(3.6, [
    REST,
    { at: 0.1, ...both([0.02, 1.14, 0.36]), head: [0, 0.1, 0], eyes: 0.05, brows: 0.4, mouth: "smile" },
    { at: 0.24, stretch: 0.1, ...both(hand([0.44, 1.92, 0.05], "side")), head: [0, -0.12, 0], eyes: 0.05, brows: 0.4, mouth: "smile" },
    { at: 0.42, turn: 0.8, lean: 1.02, legs: [1.02, -0.3], ahead: -0.4, ...both(hand([0.9, 1.3, 0.1], "side")), head: [0, -0.5, 0], eyes: 0.05, brows: 0.4, mouth: "smile" },
    { at: 0.56, turn: 0.8, lean: 1.06, roll: 0.09, legs: [1.06, -0.36], ahead: -0.4, ...hands(hand([0.86, 1.05, 0.1], "side"), hand([0.86, 1.6, 0.1], "side")), head: [0, -0.55, 0.05], eyes: 1.1, brows: 0.8, mouth: "round" },
    { at: 0.68, turn: 0.8, lean: 1.02, roll: -0.05, legs: [1.02, -0.36], ahead: -0.4, ...both(hand([0.9, 1.35, 0.1], "side")), head: [0, -0.55, 0], eyes: 0.05, brows: 0.4, mouth: "smile" },
    { at: 0.86, crouch: 0.05, ...both([0.02, 1.14, 0.36]), head: [0, 0.18, 0], eyes: 0.05, brows: 0.4, mouth: "smile" },
    END,
  ]),
  flex: drawn(2, [
    REST,
    { at: 0.1, crouch: 0.18, ...both([0.4, 0.8, 0.25]), brows: -0.3, mouth: "flat" },
    ...held(0.24, 0.44, { stretch: 0.07, lean: -0.05, ...both({ arm: [1.35, -0.95], elbow: 2 }), head: [0.35, -0.06, 0.08], brows: -0.5, mouth: "grin" }),
    { at: 0.54, crouch: 0.22, turn: 0.6, ...both([0.3, 0.9, 0.3]), brows: -0.3, mouth: "flat" },
    ...held(0.66, 0.86, { turn: 0.8, crouch: 0.1, lean: -0.1, stretch: 0.05, legs: [0.3, -0.2], ...hands([0.02, 0.98, 0.3], [0, 1.02, 0.32]), head: [-0.7, -0.05, -0.05], brows: -0.6, mouth: "grin" }),
    END,
  ]),
  salute: drawn(1.4, [
    REST,
    { at: 0.14, crouch: 0.1, lean: 0.03, ...hands(LOOSE, [0.3, 0.75, 0.2]), brows: 0.3, mouth: "flat" },
    ...held(0.28, 0.68, { stretch: 0.07, lean: -0.05, ...hands([0.27, 0.58, 0], hand([0.34, 1.64, 0.36], "front")), head: [0, -0.1, 0], brows: 0.5, mouth: "flat" }),
    { at: 0.8, stretch: 0.02, ...hands([0.27, 0.58, 0], [0.4, 0.8, 0.35]), brows: 0.4, mouth: "smile" },
    END,
  ]),
  facepalm: drawn(1.9, [
    REST,
    { at: 0.12, lean: -0.05, stretch: 0.04, ...hands(LOOSE, [0.3, 1, 0.35]), head: [0, -0.12, 0], eyes: 1.1, brows: -0.3, mouth: "flat" },
    { at: 0.26, lean: 0.1, crouch: 0.08, stretch: -0.04, ...hands(LOOSE, [0.05, 1.74, 0.46]), head: [0, 0.1, 0], eyes: 0.05, brows: -0.3, mouth: "frown" },
    { at: 0.42, lean: 0.12, crouch: 0.1, ...hands(LOOSE, [0.05, 1.73, 0.46]), head: [0.16, 0.14, 0.05], eyes: 0.05, brows: -0.3, mouth: "frown" },
    { at: 0.56, lean: 0.12, crouch: 0.1, ...hands(LOOSE, [0.05, 1.73, 0.46]), head: [-0.16, 0.14, 0.05], eyes: 0.05, brows: -0.3, mouth: "frown" },
    { at: 0.72, lean: 0.1, crouch: 0.1, ...hands(LOOSE, [0.04, 1.5, 0.44]), head: [0, 0.14, 0.05], eyes: 0.05, brows: -0.2, mouth: "flat" },
    { at: 0.88, lean: 0.04, ...hands(LOOSE, [0.28, 0.85, 0.25]), head: [0, 0.1, 0], eyes: 0.6, brows: -0.1, mouth: "flat" },
    END,
  ]),
  stomp: drawn(0.9, [
    REST,
    { at: 0.26, lean: -0.12, stretch: 0.08, legs: [0, 1.05], ...both(hand([0.5, 1.45, 0.3], "side")), head: [0, -0.1, 0], brows: -1, mouth: "flat" },
    { at: 0.38, lean: -0.14, stretch: 0.1, legs: [0, 1.2], ...both(hand([0.5, 1.6, 0.25], "side")), head: [0, -0.1, 0], brows: -1, mouth: "flat" },
    ...held(0.47, 0.55, { lean: 0.12, crouch: 0.36, stretch: -0.16, legs: [-0.05, 0.12], ...both([0.36, 0.72, 0.12]), head: [0, 0.2, 0], eyes: 0.1, brows: -1, mouth: "round" }),
    { at: 0.68, up: 0.05, stretch: 0.08, ...both([0.44, 0.8, 0.1]), head: [0, 0, 0], brows: -1, mouth: "frown" },
    { at: 0.82, crouch: 0.06, stretch: -0.03, ...both([0.4, 0.72, 0.08]), brows: -0.8, mouth: "frown" },
    END,
  ]),
  tantrum: round(0.9, [
    { at: 0, lean: 0.14, crouch: 0.22, stretch: -0.08, legs: [0.5, 0], ...hands([0.34, 0.8, 0.3], hand([0.46, 1.6, 0.25], "side")), head: [0.4, 0.05, 0.1], eyes: 0.05, brows: -1, mouth: "round" },
    { at: 0.24, lean: -0.06, up: 0.08, stretch: 0.07, legs: [0.1, 0.4], ...both(hand([0.46, 1.4, 0.35], "side")), head: [0, -0.2, 0], eyes: 0.05, brows: -1, mouth: "round" },
    { at: 0.5, lean: 0.14, crouch: 0.22, stretch: -0.08, legs: [0, 0.5], ...hands(hand([0.46, 1.6, 0.25], "side"), [0.34, 0.8, 0.3]), head: [-0.4, 0.05, -0.1], eyes: 0.05, brows: -1, mouth: "round" },
    { at: 0.74, lean: -0.06, up: 0.08, stretch: 0.07, legs: [0.4, 0.1], ...both(hand([0.46, 1.4, 0.35], "side")), head: [0, -0.2, 0], eyes: 0.05, brows: -1, mouth: "round" },
  ]),
  faint: drawn(1.9, [
    REST,
    { at: 0.16, lean: -0.08, turn: 0.5, stretch: 0.04, ...hands([0.4, 0.75, 0.1], [0.1, 1.84, 0.4]), head: [-0.2, -0.25, 0.15], eyes: 0.05, brows: 1, mouth: "round" },
    { at: 0.32, lean: 0.06, roll: 0.08, turn: 0.8, side: 0.15, ...hands([0.5, 0.85, 0], [0.1, 1.84, 0.4]), head: [-0.1, -0.2, -0.1], eyes: 0.05, brows: 1, mouth: "round" },
    { at: 0.42, lean: -0.14, turn: 1.1, side: 0.4, stretch: 0.04, legs: [0.1, 0], ...hands([0.6, 1.1, 0.1], [0.14, 1.8, 0.4]), head: [0, -0.3, 0], eyes: 0.05, brows: 1, mouth: "round" },
    { at: 0.58, lean: -1.5, turn: 1.2, side: 0.9, stretch: -0.1, legs: [0.25, 0.1], ...both(hand([0.7, 1.7, 0.15], "side")), head: [0, 0, 0], eyes: 0.05, brows: 1, mouth: "round" },
    { at: 0.67, lean: -1.4, turn: 1.2, side: 0.9, up: 0.1, stretch: 0.05, legs: [0.7, 0.45], ...both(hand([0.7, 1.55, 0.25], "side")), head: [0, 0.2, 0], eyes: 0.05, brows: 1, mouth: "round" },
    { at: 0.78, lean: -1.52, turn: 1.2, side: 0.9, legs: [0.05, 0.02], ...both(hand([0.74, 1.6, 0.02], "side")), head: [-0.3, 0, 0], eyes: 0.05, brows: 0.6, mouth: "flat" },
    { at: 1, lean: -1.52, turn: 1.2, side: 0.9, legs: [0.05, 0.02], ...both(hand([0.74, 1.6, 0.02], "side")), head: [-0.4, 0, 0], eyes: 0.05, brows: 0.6, mouth: "flat" },
  ]),
  yawn: drawn(2.2, [
    REST,
    { at: 0.14, crouch: 0.08, ...both([0.24, 1.15, 0.24]), head: [0, 0.12, 0], eyes: 0.4, brows: 0.2, mouth: "flat" },
    { at: 0.36, stretch: 0.12, lean: -0.12, ...hands(hand([0.52, 1.72, 0.05], "side"), [0.06, 1.44, 0.44]), head: [0, -0.3, 0.08], eyes: 0.05, brows: 0.8, mouth: "round" },
    { at: 0.6, stretch: 0.14, lean: -0.14, roll: 0.05, ...hands(hand([0.58, 1.76, 0], "side"), [0.06, 1.42, 0.44]), head: [0, -0.34, 0.12], eyes: 0.05, brows: 0.9, mouth: "round" },
    { at: 0.78, crouch: 0.1, stretch: -0.05, lean: 0.05, ...both([0.36, 0.72, 0.1]), head: [0, 0.2, -0.08], eyes: 0.3, brows: 0.1, mouth: "flat" },
    END,
  ]),
  sneeze: drawn(1.8, [
    REST,
    { at: 0.14, lean: -0.08, stretch: 0.04, ...both([0.3, 1, 0.3]), head: [0, -0.15, 0], eyes: 0.5, brows: 0.9, mouth: "round" },
    { at: 0.24, lean: -0.02, ...both([0.28, 1, 0.32]), head: [0, -0.05, 0], eyes: 0.5, brows: 0.8, mouth: "flat" },
    { at: 0.42, lean: -0.24, stretch: 0.12, ...both([0.36, 1.15, 0.22]), head: [0, -0.42, 0], eyes: 0.05, brows: 1, mouth: "round" },
    ...held(0.5, 0.58, { ...bent(0.62), crouch: 0.2, stretch: -0.12, ...both([0.42, 0.85, -0.2]), head: [0, 0.5, 0], eyes: 0.05, brows: -1, mouth: "round" }),
    { at: 0.72, ...bent(0.2), ...hands(LOOSE, [0.06, 1.44, 0.42]), head: [0, 0.12, 0.1], eyes: 0.5, brows: 0.6, mouth: "flat" },
    { at: 0.84, ...hands(LOOSE, [0.12, 1.42, 0.42]), head: [0.1, 0.05, -0.08], eyes: 0.8, brows: 0.6, mouth: "flat" },
    END,
  ]),
  zombie: round(2, [
    { at: 0, turn: 0.75, lean: 0.12, roll: 0.12, legs: [0.4, -0.2], ahead: 0, ...hands([0.24, 1.22, 0.64], [0.2, 1.1, 0.6]), head: [-0.25, 0.1, 0.35], eyes: 0.5, brows: 0.4, mouth: "round" },
    { at: 0.25, turn: 0.75, lean: 0.2, roll: 0, legs: [0, 0.1], ahead: 0.12, crouch: 0.1, ...hands([0.24, 1.12, 0.66], [0.2, 1.24, 0.62]), head: [-0.45, 0.18, 0.1], eyes: 0.45, brows: 0.4, mouth: "flat" },
    { at: 0.5, turn: 0.75, lean: 0.12, roll: -0.12, legs: [-0.2, 0.4], ahead: 0.24, ...hands([0.2, 1.1, 0.6], [0.24, 1.24, 0.64]), head: [-0.6, 0.1, -0.35], eyes: 0.5, brows: 0.4, mouth: "round" },
    { at: 0.75, turn: 0.75, lean: 0.02, roll: 0, legs: [0.1, 0], ahead: 0.12, crouch: 0.1, ...hands([0.24, 1.22, 0.62], [0.2, 1.12, 0.66]), head: [-0.45, 0, -0.1], eyes: 0.45, brows: 0.4, mouth: "flat" },
  ]),
  tiptoe: round(2.4, ([[0, 1.1, -0.36, 1], [0.11, 1.1, -0.18, -1], [0.22, 1.1, 0, 1], [0.33, 1.1, 0.18, -1], [0.44, 1.1, 0.36, 1], [0.5, 0, 0.4, 0], [0.56, -1.1, 0.36, 1], [0.67, -1.1, 0.18, -1], [0.78, -1.1, 0, 1], [0.89, -1.1, -0.18, -1], [0.95, 0, -0.38, 0]] as const).map(([at, turn, side, foot]): Frame => ({
    at, turn, side, lean: 0.2, up: foot ? 0.05 : 0.01, crouch: foot ? 0.12 : 0.3, legs: foot > 0 ? [0.85, -0.05] : foot < 0 ? [-0.05, 0.85] : [0, 0], ...both([0.12, 1.16 + Math.abs(foot) * 0.08, 0.38]), head: foot ? [turn > 0 ? -0.3 : 0.3, -0.05, 0] : [0, 0.05, 0], eyes: foot ? 0.9 : 1.15, brows: foot ? 0.3 : 0.9, mouth: foot ? "flat" : "round",
  }))),
  sing: round(1.8, [
    { at: 0, lean: 0.04, roll: 0.07, ...hands([0.42, 1.05, 0.35], [0.08, 1.38, 0.44]), head: [0.1, -0.05, 0.12], brows: 0.6, mouth: "grin" },
    { at: 0.25, stretch: 0.05, ...hands(hand([0.7, 1.35, 0.35], "side"), [0.08, 1.4, 0.44]), head: [0, -0.2, 0], eyes: 0.05, brows: 0.9, mouth: "round" },
    { at: 0.5, lean: -0.06, roll: -0.07, ...hands(hand([0.76, 1.5, 0.2], "side"), [0.08, 1.4, 0.44]), head: [-0.1, -0.3, -0.12], eyes: 0.05, brows: 1, mouth: "round" },
    { at: 0.75, crouch: 0.1, ...hands([0.5, 1.12, 0.4], [0.08, 1.36, 0.44]), head: [0, 0.05, 0], brows: 0.7, mouth: "grin" },
  ]),

  throw: drawn(1.1, [
    REST,
    { at: 0.18, turn: 0.45, lean: -0.1, crouch: 0.16, ahead: -0.05, legs: [0.3, -0.3], ...hands([0.2, 1.2, 0.5], [0.46, 1.1, -0.1]), head: [-0.4, 0, 0], brows: -0.3, mouth: "flat" },
    { at: 0.36, turn: 0.8, lean: -0.24, ahead: -0.12, stretch: 0.03, legs: [0.75, -0.2], ...hands([0.14, 1.4, 0.6], hand([0.5, 1.5, -0.3], "side")), head: [-0.7, 0.1, 0], brows: -0.6, mouth: "flat" },
    { at: 0.5, turn: -0.35, lean: 0.24, ahead: 0.12, stretch: 0.06, legs: [0.4, -0.55], ...hands([0.42, 1, 0.1], aimed(-0.35, [0.1, 1.62, 0.62], "front")), head: [0.25, 0, 0], brows: -0.6, mouth: "round" },
    { at: 0.62, turn: -0.65, ...bent(0.42), crouch: 0.16, ...hands([0.46, 0.95, -0.2], aimed(-0.65, [-0.06, 1.02, 0.7])), head: [0.5, -0.2, 0], brows: 0.2, mouth: "round" },
    { at: 0.8, turn: -0.2, lean: 0.06, ...both([0.4, 0.8, 0.15]), head: [0.2, -0.1, 0], brows: 0.5, mouth: "smile" },
    END,
  ]),
  catch: drawn(1.1, [
    REST,
    { at: 0.2, crouch: 0.24, lean: 0.05, legs: [0.2, -0.2], ...both([0.26, 1.2, 0.48]), head: [0, -0.15, 0], eyes: 1.15, brows: 0.8, mouth: "round" },
    { at: 0.36, crouch: 0.1, lean: 0.08, up: 0.02, stretch: 0.06, legs: [0.2, -0.2], ...both([0.15, 1.36, 0.58]), head: [0, -0.15, 0], eyes: 1.15, brows: 1, mouth: "round" },
    { at: 0.5, crouch: 0.34, lean: -0.1, ahead: -0.08, stretch: -0.08, legs: [0.3, -0.3], ...both([0.1, 1.08, 0.36]), head: [0, 0.22, 0], eyes: 0.05, brows: 0.4, mouth: "flat" },
    { at: 0.74, stretch: 0.05, ...both([0.12, 1.14, 0.38]), head: [0, 0.05, 0.1], brows: 0.9, mouth: "grin" },
    END,
  ]),
  juggle: round(0.9, [
    { at: 0, roll: 0.03, crouch: 0.08, ...hands([0.24, 1.24, 0.42], [0.34, 0.98, 0.4]), head: [0.12, -0.26, 0.04], brows: 0.8, mouth: "smile" },
    { at: 0.25, crouch: 0.14, ...hands([0.3, 1.08, 0.42], [0.22, 1.06, 0.42]), head: [0, -0.28, 0], brows: 0.8, mouth: "round" },
    { at: 0.5, roll: -0.03, crouch: 0.08, ...hands([0.34, 0.98, 0.4], [0.24, 1.24, 0.42]), head: [-0.12, -0.26, -0.04], brows: 0.8, mouth: "smile" },
    { at: 0.75, crouch: 0.14, ...hands([0.22, 1.06, 0.42], [0.3, 1.08, 0.42]), head: [0, -0.28, 0], brows: 0.8, mouth: "round" },
  ]),
  drink: drawn(2, [
    REST,
    { at: 0.14, ...hands(LOOSE, [0.18, 1.08, 0.42]), head: [0, 0.12, 0], brows: 0.5, mouth: "smile" },
    { at: 0.3, lean: -0.06, ...hands(LOOSE, [0.04, 1.42, 0.45]), head: [0, -0.12, 0], eyes: 0.4, brows: 0.6, mouth: "round" },
    { at: 0.44, lean: -0.14, stretch: 0.03, ...hands(LOOSE, [0.03, 1.5, 0.46]), head: [0, -0.32, 0], eyes: 0.05, brows: 0.6, mouth: "round" },
    { at: 0.62, lean: -0.18, stretch: 0.05, ...hands(LOOSE, [0.03, 1.54, 0.46]), head: [0, -0.42, 0], eyes: 0.05, brows: 0.6, mouth: "round" },
    { at: 0.78, lean: 0.04, crouch: 0.06, ...hands(LOOSE, [0.24, 1.08, 0.42]), head: [0, 0.05, 0.08], brows: 0.9, mouth: "grin" },
    END,
  ]),
  "eat-up": round(0.7, [
    { at: 0, lean: 0.04, ...hands([0.3, 0.85, 0.24], [0.06, 1.4, 0.44]), head: [0, 0.02, 0], brows: 0.6, mouth: "round" },
    { at: 0.28, crouch: 0.04, ...hands([0.3, 0.85, 0.24], [0.14, 1.18, 0.42]), head: [0, 0.1, 0.08], eyes: 0.05, brows: 0.4, mouth: "flat" },
    { at: 0.5, ...hands([0.3, 0.85, 0.24], [0.16, 1.16, 0.42]), head: [0, 0.02, -0.08], brows: 0.6, mouth: "smile" },
    { at: 0.72, crouch: 0.04, ...hands([0.3, 0.85, 0.24], [0.14, 1.18, 0.42]), head: [0, 0.1, 0.06], brows: 0.6, mouth: "flat" },
  ]),
  read: round(3, [
    { at: 0, lean: 0.05, ...both([0.12, 1.1, 0.46]), head: [0.2, 0.3, 0.04], eyes: 0.7, brows: 0.2, mouth: "flat" },
    { at: 0.3, lean: 0.05, ...both([0.12, 1.1, 0.46]), head: [-0.2, 0.32, 0.04], eyes: 0.7, brows: 0.2, mouth: "flat" },
    { at: 0.38, lean: 0.05, ...both([0.12, 1.1, 0.46]), head: [0.2, 0.34, 0.02], eyes: 0.7, brows: 0.2, mouth: "flat" },
    { at: 0.62, lean: 0.07, ...both([0.12, 1.12, 0.44]), head: [-0.15, 0.36, 0], eyes: 0.8, brows: 0.6, mouth: "flat" },
    ...held(0.7, 0.86, { lean: -0.05, stretch: 0.05, ...both([0.12, 1.14, 0.42]), head: [0, 0.2, 0], eyes: 1.15, brows: 1, mouth: "round" }),
  ]),
  write: round(1.4, [
    { at: 0, lean: 0.08, ...hands([0, 1.04, 0.42], [0.12, 1.14, 0.42]), head: [0.1, 0.34, 0.1], eyes: 0.7, brows: -0.2, mouth: "flat" },
    { at: 0.2, lean: 0.08, ...hands([0, 1.04, 0.42], [0.04, 1.1, 0.44]), head: [0.06, 0.35, 0.1], eyes: 0.7, brows: -0.2, mouth: "flat" },
    { at: 0.36, lean: 0.08, ...hands([0, 1.04, 0.42], [0.08, 1.15, 0.42]), head: [0, 0.35, 0.1], eyes: 0.7, brows: -0.2, mouth: "flat" },
    { at: 0.52, lean: 0.08, ...hands([0, 1.04, 0.42], [-0.02, 1.09, 0.44]), head: [-0.04, 0.35, 0.1], eyes: 0.7, brows: -0.2, mouth: "flat" },
    ...held(0.68, 0.84, { lean: 0, ...hands([0, 1.04, 0.42], [0.22, 1.36, 0.4]), head: [-0.1, -0.12, -0.12], brows: 0.8, mouth: "round" }),
  ]),
  knock: drawn(1.1, [
    REST,
    { at: 0.18, lean: 0.06, ...hands(LOOSE, [0.24, 1.3, 0.38]), brows: 0.4 },
    { at: 0.28, lean: 0.1, ...hands(LOOSE, [0.2, 1.34, 0.6]), head: [0, 0.05, 0.05], brows: 0.4 },
    { at: 0.37, lean: 0.07, ...hands(LOOSE, [0.22, 1.32, 0.44]), brows: 0.4 },
    { at: 0.46, lean: 0.1, ...hands(LOOSE, [0.2, 1.34, 0.6]), head: [0, 0.05, 0.05], brows: 0.4 },
    { at: 0.55, lean: 0.07, ...hands(LOOSE, [0.22, 1.32, 0.44]), brows: 0.4 },
    { at: 0.64, lean: 0.1, ...hands(LOOSE, [0.2, 1.34, 0.6]), head: [0, 0.05, 0.05], brows: 0.4 },
    { at: 0.82, lean: -0.04, ...hands(LOOSE, [0.3, 0.9, 0.25]), head: [0.2, 0, 0.18], brows: 0.8, mouth: "flat" },
    END,
  ]),
  "pull-rope": round(1.3, [
    { at: 0, turn: 0.7, lean: 0.1, crouch: 0.3, legs: [0.5, -0.3], ...hands([0.06, 1.08, 0.64], [0.02, 1.02, 0.52]), head: [-0.4, 0, 0], brows: -0.4, mouth: "flat" },
    { at: 0.42, turn: 0.95, lean: -0.42, ahead: 0.24, crouch: 0.44, stretch: -0.04, legs: [0.55, 0], ...hands([0.06, 1.1, 0.42], [0.1, 1.05, 0.2]), head: [-0.6, 0.1, 0], eyes: 0.05, brows: -1, mouth: "frown" },
    { at: 0.6, turn: 0.95, lean: -0.46, ahead: 0.26, crouch: 0.46, legs: [0.55, 0], ...hands([0.06, 1.1, 0.42], [0.1, 1.05, 0.2]), head: [-0.6, 0.1, 0.06], eyes: 0.05, brows: -1, mouth: "frown" },
    { at: 0.8, turn: 0.75, lean: -0.1, ahead: 0.05, crouch: 0.3, legs: [0.5, -0.2], ...hands([0.06, 1.1, 0.5], [0.02, 1.04, 0.62]), head: [-0.4, 0, 0], brows: -0.4, mouth: "round" },
  ]),
  fish: drawn(2.6, [
    { at: 0, ...hands([0.12, 0.98, 0.3], [0.16, 1.06, 0.44]) },
    { at: 0.1, turn: 0.35, lean: -0.12, ...hands([0.26, 1.35, 0.2], hand([0.36, 1.7, -0.14], "side")), head: [-0.2, -0.1, 0], brows: 0.3, mouth: "flat" },
    { at: 0.2, turn: -0.1, lean: 0.2, stretch: 0.03, legs: [0.2, -0.3], ...hands([0.14, 1, 0.4], [0.14, 1.12, 0.62]), head: [0, 0.05, 0], brows: 0.6, mouth: "round" },
    { at: 0.32, lean: 0.02, ...hands([0.12, 0.96, 0.34], [0.16, 1.04, 0.48]), head: [0, 0.12, 0.08], brows: 0.3, mouth: "smile" },
    { at: 0.56, lean: 0.02, roll: 0.03, ...hands([0.12, 0.97, 0.34], [0.16, 1.06, 0.48]), head: [0, 0.12, -0.08], eyes: 0.6, brows: 0.3, mouth: "smile" },
    { at: 0.64, lean: 0.14, crouch: 0.16, ...hands([0.12, 0.88, 0.42], [0.16, 0.92, 0.58]), head: [0, 0.15, 0], eyes: 1.15, brows: 1, mouth: "round" },
    { at: 0.76, lean: -0.24, crouch: 0.3, ahead: 0.06, legs: [0.35, -0.1], ...hands([0.12, 1.06, 0.3], [0.18, 1.24, 0.32]), head: [0, 0.05, 0], brows: -0.8, mouth: "flat" },
    { at: 0.88, lean: 0.02, ...hands([0.12, 0.96, 0.34], [0.16, 1.04, 0.46]), brows: 0.6, mouth: "flat" },
    { at: 1, ...hands([0.12, 0.98, 0.3], [0.16, 1.06, 0.44]) },
  ]),
  row: round(1.7, [
    { at: 0, turn: 1.05, ...seated(0.34), ...both([0.2, 1.02, 0.62]), head: [-0.5, -0.05, 0], brows: 0.2, mouth: "smile" },
    { at: 0.14, turn: 1.05, ...seated(0.3), ...both([0.2, 1.24, 0.6]), head: [-0.5, -0.05, 0], brows: 0.2, mouth: "flat" },
    { at: 0.5, turn: 1.05, ...seated(-0.34), ...both([0.3, 1.14, 0.2]), head: [-0.5, 0.15, 0], eyes: 0.1, brows: -0.8, mouth: "frown" },
    { at: 0.64, turn: 1.05, ...seated(-0.28), ...both([0.3, 0.98, 0.24]), head: [-0.5, 0.1, 0], brows: -0.2, mouth: "round" },
  ]),
  dig: round(1.5, [
    { at: 0, turn: 0.6, lean: 0.06, legs: [0.25, -0.2], ...hands([0.05, 0.95, 0.44], [0.2, 1.2, 0.36]), head: [-0.2, 0.15, 0], brows: 0.1, mouth: "flat" },
    { at: 0.24, turn: 0.6, ...bent(0.5), crouch: 0.3, ...hands([0.05, 0.75, 0.48], [0.18, 0.95, 0.4]), head: [-0.2, 0.2, 0], eyes: 0.1, brows: -0.8, mouth: "flat" },
    { at: 0.36, turn: 0.6, ...bent(0.56), crouch: 0.36, stretch: -0.04, ...hands([0.05, 0.72, 0.48], [0.18, 0.9, 0.4]), head: [-0.2, 0.2, 0], eyes: 0.1, brows: -1, mouth: "frown" },
    { at: 0.58, turn: -0.5, lean: -0.16, stretch: 0.06, legs: [0.1, -0.2], ...hands([0.05, 1.3, 0.5], [0.3, 1.25, 0.2]), head: [0.2, -0.2, 0], brows: 0.6, mouth: "round" },
    { at: 0.74, turn: -0.6, lean: -0.1, ...hands([0.1, 1.25, 0.46], [0.3, 1.15, 0.2]), head: [0.3, -0.1, 0], brows: 0.6, mouth: "smile" },
  ]),
  hammer: round(0.7, [
    { at: 0, lean: -0.05, stretch: 0.04, ...hands([0.02, 0.95, 0.46], hand([0.34, 1.62, 0.24], "front")), head: [0, 0.18, 0.08], brows: -0.4, mouth: "flat" },
    { at: 0.34, ...bent(0.2), crouch: 0.12, stretch: -0.05, ...hands([0.02, 0.92, 0.46], [0.1, 1.02, 0.5]), head: [0, 0.28, 0], eyes: 0.1, brows: -0.8, mouth: "flat" },
    { at: 0.46, ...bent(0.2), crouch: 0.12, stretch: -0.05, ...hands([0.02, 0.92, 0.46], [0.1, 1.02, 0.5]), head: [0, 0.28, 0], eyes: 0.1, brows: -0.8, mouth: "flat" },
  ]),
  drum: round(0.6, [
    { at: 0, lean: 0.1, roll: 0.04, crouch: 0.12, ...hands([0.2, 0.92, 0.46], [0.3, 1.36, 0.36]), head: [0.15, 0.2, 0.1], brows: 0.3, mouth: "grin" },
    { at: 0.25, lean: 0.06, crouch: 0.04, ...both([0.26, 1.16, 0.42]), head: [0, -0.05, 0], brows: 0.5, mouth: "grin" },
    { at: 0.5, lean: 0.1, roll: -0.04, crouch: 0.12, ...hands([0.3, 1.36, 0.36], [0.2, 0.92, 0.46]), head: [-0.15, 0.2, -0.1], brows: 0.3, mouth: "grin" },
    { at: 0.75, lean: 0.06, crouch: 0.04, ...both([0.26, 1.16, 0.42]), head: [0, -0.05, 0], brows: 0.5, mouth: "grin" },
  ]),
  strum: round(1, [
    { at: 0, turn: 0.2, roll: 0.05, legs: [0.15, -0.15], ...hands([0.62, 1.2, 0.36], [0.12, 1.02, 0.36]), head: [0.15, 0.1, 0.12], eyes: 0.6, brows: 0.5, mouth: "smile" },
    { at: 0.25, turn: 0.2, crouch: 0.1, legs: [0.15, -0.15], ...hands([0.6, 1.18, 0.36], [0.08, 0.84, 0.36]), head: [0.1, 0.18, 0], eyes: 0.6, brows: 0.5, mouth: "smile" },
    { at: 0.5, turn: 0.2, roll: -0.05, legs: [0.15, -0.15], ...hands([0.54, 1.14, 0.38], [0.12, 1.02, 0.36]), head: [0, -0.08, -0.12], eyes: 0.05, brows: 0.7, mouth: "grin" },
    { at: 0.75, turn: 0.2, crouch: 0.1, legs: [0.15, -0.15], ...hands([0.54, 1.14, 0.38], [0.08, 0.84, 0.36]), head: [0.1, 0.1, 0], eyes: 0.05, brows: 0.6, mouth: "smile" },
  ]),
  conduct: round(1.6, [
    { at: 0, stretch: 0.05, ...both(hand([0.42, 1.74, 0.3], "side")), head: [0, -0.15, 0], eyes: 0.05, brows: 0.8, mouth: "flat" },
    { at: 0.2, lean: 0.08, crouch: 0.16, stretch: -0.04, ...both([0.16, 1, 0.48]), head: [0, 0.15, 0], eyes: 0.05, brows: -0.4, mouth: "flat" },
    { at: 0.42, roll: 0.06, ...hands([0.05, 1.3, 0.5], hand([0.76, 1.4, 0.25], "side")), head: [0.2, 0, 0.1], brows: 0.6, mouth: "round" },
    { at: 0.6, lean: 0.06, crouch: 0.12, ...both([0.2, 1.05, 0.46]), head: [0, 0.12, 0], eyes: 0.05, brows: -0.2, mouth: "flat" },
    { at: 0.8, roll: -0.06, ...hands(hand([0.76, 1.4, 0.25], "side"), [0.05, 1.3, 0.5]), head: [-0.2, 0, -0.1], brows: 0.6, mouth: "round" },
  ]),
  paint: round(1.7, [
    { at: 0, lean: 0.02, stretch: 0.05, ...hands([0.34, 0.85, 0.24], [0.3, 1.74, 0.44]), head: [0.1, -0.28, 0], brows: 0.4, mouth: "flat" },
    { at: 0.36, lean: 0.12, crouch: 0.26, ...hands([0.34, 0.85, 0.24], [0.26, 0.86, 0.5]), head: [0.1, 0.22, 0], brows: 0.2, mouth: "flat" },
    { at: 0.5, lean: 0.1, crouch: 0.24, side: 0.04, ...hands([0.34, 0.85, 0.24], [0.06, 0.88, 0.52]), head: [-0.05, 0.22, 0.08], brows: 0.2, mouth: "smile" },
    { at: 0.82, lean: 0.02, stretch: 0.05, side: 0.02, ...hands([0.34, 0.85, 0.24], [0.22, 1.7, 0.46]), head: [-0.05, -0.28, -0.05], brows: 0.6, mouth: "smile" },
  ]),
  peer: drawn(1.9, [
    REST,
    { at: 0.14, crouch: 0.1, lean: -0.04, ...hands(ON_HIP, [0.2, 1.3, 0.4]), brows: 0.2 },
    { at: 0.28, lean: 0.2, up: 0.02, stretch: 0.05, ...hands(ON_HIP, [0.24, 1.62, 0.42]), head: [0.4, -0.05, 0], eyes: 0.55, brows: -0.3, mouth: "flat" },
    { at: 0.46, lean: 0.2, stretch: 0.05, ...hands(ON_HIP, [0.24, 1.62, 0.42]), head: [0.45, -0.05, 0.06], eyes: 0.55, brows: -0.3, mouth: "flat" },
    { at: 0.64, lean: 0.22, stretch: 0.05, ...hands(ON_HIP, [0.24, 1.62, 0.42]), head: [-0.4, -0.05, -0.04], eyes: 0.55, brows: -0.3, mouth: "flat" },
    { at: 0.8, lean: 0.22, stretch: 0.05, ...hands(ON_HIP, [0.24, 1.62, 0.42]), head: [-0.42, -0.05, -0.08], eyes: 1.15, brows: 0.9, mouth: "round" },
    END,
  ]),
  bounce: round(1.1, [
    { at: 0, crouch: 0.55, stretch: -0.2, ...both([0.42, 0.8, -0.05]), head: [0, 0.1, 0], brows: 0.6, mouth: "flat" },
    { at: 0.12, up: 0.2, stretch: 0.24, ...both([0.5, 1.2, 0.15]), head: [0, -0.2, 0], brows: 0.8, mouth: "smile" },
    { at: 0.36, up: 1.12, stretch: 0.06, legs: [0.3, -0.2], ...both(hand([0.66, 1.72, 0.1], "side")), head: [0, -0.15, 0.08], eyes: 1.1, brows: 1, mouth: "grin" },
    { at: 0.5, up: 1.3, crouch: 0.3, legs: [0.5, 0.35], ...both(hand([0.72, 1.6, 0.15], "side")), head: [0, 0, 0], eyes: 1.1, brows: 1, mouth: "grin" },
    { at: 0.64, up: 1.12, legs: [-0.1, 0.3], ...both(hand([0.74, 1.45, 0.15], "side")), head: [0, 0.12, -0.08], eyes: 1.1, brows: 1, mouth: "round" },
    { at: 0.9, up: 0.14, stretch: 0.16, ...both(hand([0.66, 1.55, 0.1], "side")), head: [0, 0.15, 0], brows: 0.8, mouth: "round" },
  ]),
  toast: drawn(1.9, [
    REST,
    { at: 0.14, crouch: 0.08, ...hands(LOOSE, [0.2, 1.05, 0.4]), brows: 0.5, mouth: "smile" },
    ...held(0.3, 0.5, { stretch: 0.08, lean: -0.05, ...hands(ON_HIP, [0.34, 1.78, 0.36]), head: [0, -0.2, 0.08], brows: 0.9, mouth: "grin" }),
    { at: 0.66, lean: -0.12, ...hands(ON_HIP, [0.04, 1.48, 0.46]), head: [0, -0.3, 0], eyes: 0.05, brows: 0.6, mouth: "round" },
    { at: 0.76, lean: -0.14, ...hands(ON_HIP, [0.03, 1.52, 0.46]), head: [0, -0.36, 0], eyes: 0.05, brows: 0.6, mouth: "round" },
    { at: 0.88, ...hands(LOOSE, [0.24, 1.05, 0.4]), head: [0, 0.05, 0.05], brows: 0.8, mouth: "grin" },
    END,
  ]),
  swoon: drawn(2.2, [
    REST,
    { at: 0.14, stretch: 0.06, ...both([0.06, 1.12, 0.36]), head: [0, -0.1, 0], eyes: 1.15, brows: 1, mouth: "round" },
    { at: 0.32, lean: -0.1, roll: 0.12, turn: 0.3, legs: [0, -0.7], ...both([0.05, 1.34, 0.42]), head: [0, -0.1, 0.28], eyes: 0.05, brows: 0.8, mouth: "smile" },
    { at: 0.52, lean: -0.14, roll: -0.1, turn: 0.3, legs: [0, -0.8], ...both([0.05, 1.34, 0.42]), head: [0, -0.12, -0.24], eyes: 0.05, brows: 0.8, mouth: "smile" },
    { at: 0.68, lean: -0.3, crouch: 0.3, turn: 0.4, legs: [0.3, -0.1], ...hands([0.5, 0.9, -0.05], [0.1, 1.84, 0.4]), head: [0, -0.3, 0.1], eyes: 0.05, brows: 0.9, mouth: "round" },
    { at: 0.86, crouch: 0.05, roll: 0.04, ...both([0.08, 1.08, 0.36]), head: [0, 0, 0.14], eyes: 0.7, brows: 0.8, mouth: "smile" },
    END,
  ]),
};

const WHOLE = 1000;
const neat = (value: number) => Math.round(value * WHOLE) / WHOLE;
const written = (frame: Frame) => Object.fromEntries(Object.entries(frame).map(([part, value]) => [part, typeof value === "number" ? neat(value) : Array.isArray(value) ? value.map(neat) : value])) as unknown as Frame;
export const MOVEMENTS = Object.fromEntries(Object.entries(DRAWN).map(([id, move]) => [id, { ...move, id, frames: move.frames.map(written) }])) as unknown as Readonly<Record<MoveName, Move>>;
export const moveOf = (move: AnyMove): Move => (typeof move === "string" ? MOVEMENTS[move] : move);
export const moveSeconds = (move: AnyMove) => moveOf(move).seconds;
