/** A glove over whoever needs a hand and can not walk. It waves now and then, and can be told from the other end of the street. */
import * as THREE from "three";
import { clamp } from "../drawing/geometry.ts";
import { discard, INK, Solids } from "./solids.ts";
import type { Point } from "./terrain.ts";
import type { Asker } from "./world.ts";

const [WHITE, PINK, YELLOW] = ["#fffdf6", "#ef84ad", "#ffc93c"] as const;
/** Metres over the ground, well over everybody's head, and how far it bobs. */
const [HANGS_AT, BOBS] = [2.7, 0.08];
/** Metres from the camera at which it is as large as it is made. Further away it has to be larger, up to so many times. */
const [LARGE_ENOUGH_AT, LARGEST] = [15, 4];
/** Metres: whoever stands there has been told already, and need not look up at it. */
const [GONE_AT, SHOWN_FROM] = [2.4, 4.5];
/** Seconds from one wave to the next and for one of them, how often it goes to and fro, and how far. */
const [EVERY, WAVES_FOR, TO_AND_FRO, WIDE] = [3.4, 1.5, 3, 0.42];

/** Its wrist is at the bottom, where it turns. */
const glove = () => {
  const to = new Solids().tube(PINK, [0.19, 0.16, 0.16], [0, 0.08, 0]).tube(YELLOW, [0.2, 0.2, 0.05], [0, 0.17, 0]).box(WHITE, [0.46, 0.4, 0.24], [0, 0.4, 0], { radius: 0.1 }).pill(WHITE, [0.085, 0.2], [0.29, 0.44, 0.02], { turn: [0, 0, -0.95] });
  for (const [x, length, leans] of [[-0.155, 0.2, 0.16], [0, 0.26, 0], [0.155, 0.2, -0.16]] as const) to.pill(WHITE, [0.085, length], [x * 1.12, 0.66 + length / 4, 0], { turn: [0, 0, leans] });
  for (const x of [-0.08, 0.08]) to.box(INK, [0.016, 0.13, 0.01], [x, 0.4, 0.122], { bare: true });
  return to.done(false);
};
const waveAt = (t: number, nth: number) => { const into = (t + nth * 0.9) % EVERY; return into < WAVES_FOR ? Math.sin((into / WAVES_FOR) * Math.PI * 2 * TO_AND_FRO) * WIDE * Math.sin((into / WAVES_FOR) * Math.PI) : 0; };

export const createRaisedHands = () => {
  const [root, first] = [new THREE.Group(), glove()];
  /** They share the solids of the first. */
  const hands: THREE.Object3D[] = [];
  return {
    root,
    /** `from` is where the camera is, and `own` where one's own character stands. */
    update: (t: number, still: boolean, askers: readonly Asker[], from: THREE.Vector3, own: Point | undefined, groundAt: (at: Point) => number) => {
      while (hands.length < askers.length) { const hand = hands.length ? first.clone() : first; hands.push(hand); root.add(hand); }
      hands.forEach((hand, i) => {
        const asker = askers[i];
        const near = asker && own ? clamp((Math.hypot(asker.x - own.x, asker.z - own.z) - GONE_AT) / (SHOWN_FROM - GONE_AT)) : 1;
        hand.visible = asker !== undefined && near > 0;
        if (!asker || !hand.visible) return;
        const size = clamp(Math.hypot(asker.x - from.x, asker.z - from.z) / LARGE_ENOUGH_AT, 1, LARGEST) * near;
        hand.position.set(asker.x, groundAt(asker) + HANGS_AT + (still ? 0 : Math.sin(t * 2.2 + i) * BOBS), asker.z);
        hand.rotation.set(0, Math.atan2(from.x - asker.x, from.z - asker.z), still ? 0 : waveAt(t, i), "YXZ");
        hand.scale.setScalar(size);
      });
    },
    close: () => discard(root),
  };
};
