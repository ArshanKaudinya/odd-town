/** The goose, while it is loose. It is not sorry. */
import * as THREE from "three";
import { shade } from "../drawing/colors.ts";
import { lerp } from "../drawing/geometry.ts";
import { hop, SIDES, stopwatch } from "./amusement.ts";
import { whenDrawn } from "./ambience.ts";
import { eyes, strideOf } from "./critters.ts";
import { IRON } from "./houses.ts";
import { discard } from "./solids.ts";
import { touchable } from "./touch.ts";
import { createWorkshop } from "./workshop.ts";

/** In metres on the map, with `heading` as a yaw: 0 is to the front, a quarter turn to the right. */
export interface Loose { readonly x: number; readonly z: number; /** The ground there. */ readonly y: number; readonly heading: number; /** Metres a second. */ readonly speed: number }

const [FEATHERS, SHADED, ORANGE, SHOUT] = ["#fffdf6", shade("#fffdf6", 0.88), "#f0883a", "#fff6e2"] as const;
/** Metres a second at which it is as cross as it gets, and radians its legs go round for each metre. */
const [IN_A_HURRY, STRIDES] = [2.4, 6.5];
/** Seconds between two honks, and how long one lasts. */
const [HONKS_EVERY, HONKS_FOR] = [2.1, 0.5];
/** Radians that its neck leans forward while it stands and while it runs. */
const [UPRIGHT, STRETCHED] = [0.12, 0.98];
const HIPS = 0.36;
const LINES = 5;

export const createLooseGoose = () => {
  const [root, stand, body, head, shop] = [new THREE.Group(), new THREE.Object3D(), new THREE.Object3D(), new THREE.Object3D(), createWorkshop()];
  const touch = touchable("critter", "goose", stand, [1.5, 1.5, 1.8], { name: "The goose", note: "It is not sorry" });
  stand.add(body);
  root.add(stand);
  shop.one(body, (to) => {
    to.ball(FEATHERS, [0.56, 0.5, 0.86], [0, 0.16, -0.04], { sides: 14 }).ball(FEATHERS, [0.42, 0.42, 0.42], [0, 0.22, 0.27], { sides: 11 });
    for (const x of [-0.1, 0, 0.1]) to.cone(x ? SHADED : FEATHERS, [0.1, 0.34, 6], [x, 0.32, -0.46], { turn: [-0.95, 0, x * -2] });
  });
  const neck = shop.one(body, (to) => { to.bent(FEATHERS, [[0, -0.06, -0.04], [0, 0.16, 0.05], [0, 0.36, 0.02], [0, 0.62, 0]], 0.08, { segments: 8, sides: 9 }); }, [0, 0.3, 0.34]);
  neck.add(head);
  head.position.set(0, 0.64, 0.01);
  shop.one(head, (to) => {
    to.ball(FEATHERS, [0.25, 0.25, 0.31], [0, 0.02, 0.03], { sides: 11 }).cone(ORANGE, [0.088, 0.27, 7], [0, 0.02, 0.28], { turn: [Math.PI / 2, 0, 0], size: [1, 1, 0.75] });
    eyes(to, [0.108, 0.05, 0.1], 0.062);
    for (const side of SIDES) to.slab(IRON, [0.1, 0.03, 0.04], [side * 0.082, 0.112, 0.125], { turn: [0, side * 0.9, side * 0.45], bare: true });
  });
  const jaw = shop.one(head, (to) => { to.cone(shade(ORANGE, 0.82), [0.07, 0.21, 7], [0, 0, 0.1], { turn: [Math.PI / 2, 0, 0], size: [1, 1, 0.45] }); }, [0, -0.03, 0.14]);
  const wings = SIDES.map((side) => shop.one(body, (to) => {
    to.ball(FEATHERS, [0.5, 0.09, 0.42], [side * 0.2, 0, 0], { sides: 10 });
    for (const [i, x] of [0.14, 0.27, 0.39].entries()) to.ball(i % 2 ? FEATHERS : SHADED, [0.17, 0.06, 0.42 - i * 0.05], [side * x, -0.012 * i, -0.17], { sides: 8, turn: [0, side * -0.18 * i, 0] });
  }, [side * 0.21, 0.29, 0.06]));
  const feet = shop.several(stand, SIDES.length, (to) => {
    to.tube(ORANGE, [0.032, 0.032, HIPS], [0, HIPS / 2, 0], { sides: 6 });
    to.sawn(ORANGE, [[-0.04, -0.06], [0.04, -0.06], [0.14, 0.2], [0.05, 0.16], [0, 0.24], [-0.05, 0.16], [-0.14, 0.2]], 0.04, [0, 0.025, 0], { turn: [Math.PI / 2, 0, 0] });
  });
  const lines = shop.several(head, LINES, (to) => { to.slab(SHOUT, [0.036, 0.036, 0.15], [0, 0, 0.075], { lit: true }); });
  const made = shop.finish({ castsFrom: 0.2 });
  root.add(made.root);
  root.visible = false;
  whenDrawn(made.root, () => { if (root.visible) made.settle(); });
  const passedBy = stopwatch();
  let [strides, hurries, wasPicked] = [0, 0, false];

  /** `k` is how far through a honk it is. */
  const honk = (k: number) => {
    const wide = Math.sin(k * Math.PI);
    jaw.rotation.x = wide * 0.55;
    lines.forEach((line, i) => {
      const [angle, out] = [(i / (LINES - 1) - 0.5) * 1.9, 0.42 + k * 0.2];
      line.position.set(0, Math.sin(angle) * out, 0.06 + Math.cos(angle) * out);
      line.rotation.x = -angle;
      line.visible = wide > 0.05;
      line.scale.setScalar(wide);
    });
  };
  return {
    root,
    touch,
    update: (t: number, still: boolean, at: Loose | undefined) => {
      const passed = passedBy(t);
      root.visible = at !== undefined;
      if (!at) return;
      const { x, y, z, heading, speed } = at;
      stand.position.set(x, y, z);
      stand.rotation.y = heading;
      touch.restsAt = y;
      hurries += (Math.min(1, speed / IN_A_HURRY) - hurries) * Math.min(1, passed * 6);
      strides += speed * passed * STRIDES;
      const [step, moving] = [still ? 0.9 : strides, still ? 0 : t];
      body.position.y = HIPS - 0.06 + Math.abs(Math.sin(step)) * 0.07 * hurries;
      body.rotation.set(hurries * 0.1, 0, Math.sin(step) * 0.13 * hurries);
      const honking = still ? 0 : (t % HONKS_EVERY) / HONKS_FOR;
      const shouts = still ? 0 : hop(t, HONKS_EVERY, HONKS_FOR);
      neck.rotation.x = lerp(UPRIGHT, STRETCHED, hurries) + Math.sin(step * 2) * 0.07 * hurries + shouts * 0.16;
      /** It looks where it is going, however far its neck leans. */
      head.rotation.x = -neck.rotation.x * 0.9 - shouts * 0.14;
      honk(honking < 1 ? honking : 0);
      wings.forEach((wing, i) => { const out = 0.34 + hurries * 0.22 + shouts * 0.3 + Math.sin(moving * (6 + hurries * 14)) * (0.07 + hurries * 0.24); wing.rotation.set(-0.12, SIDES[i]! * -0.25, SIDES[i]! * out); });
      feet.forEach((foot, i) => { strideOf(foot, step + i * Math.PI, 0.2 * hurries, 0.2 * hurries); foot.position.x = SIDES[i]! * 0.14; foot.rotation.x = -Math.cos(step + i * Math.PI) * 0.3 * hurries; });
      if (wasPicked !== touch.isPicked) made.pick(stand, (wasPicked = touch.isPicked));
    },
    close: () => { made.close(); discard(root); },
  };
};
