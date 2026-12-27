/** Puppies from the shop. Each trots after whoever bought it, and all of them are drawn in one go. */
import * as THREE from "three";
import { shade } from "../drawing/colors.ts";
import { clamp, lerp, smooth } from "../drawing/geometry.ts";
import { whenDrawn } from "./ambience.ts";
import type { Pair } from "./carving.ts";
import { eyes, strideOf } from "./critters.ts";
import { IRON } from "./houses.ts";
import { createWorkshop, type Workshop } from "./workshop.ts";

const SIDES = [-1, 1] as const;
const [COAT, PALE, EARS, RED, PINK] = ["#d9a46a", "#fff0d6", "#8a5a36", "#e8604f", "#f3a0b6"] as const;

/** Metres to whoever it follows: from where it sets off, where it stops, and from where it is simply there. */
const [SETS_OFF, STOPS, ELSEWHERE] = [1.7, 1.05, 14];
/** For each metre it is behind, in metres a second, and the most of that. */
const [HURRIES, FASTEST] = [3.4, 18];
/** Metres a second below which it stands still. */
const SLOWEST = 0.05;
/** Seconds that it stands before it sits down. */
const SITS_AFTER = 1.4;
/** Metres above the ground from which its owner flies, how far it hangs below them, and how softly it gets there. */
const [FLIES_FROM, HANGS, FLOATS] = [2, 0.7, 2.6];
/** Metres that a pair of steps takes. */
const STRIDE = 0.62;

export interface Pet { readonly x: number; readonly z: number; readonly heading: number; readonly speed: number; readonly isOff: boolean; /** Metres it has gone. */ readonly far: number; /** Seconds since it last moved. */ readonly stoodFor: number; /** How high the ground under it is, and how far above that it floats. */ readonly ground: number; readonly up: number }
interface Owner { readonly x: number; readonly z: number; readonly yaw: number; /** The ground under them. */ readonly ground: number; /** Above that. */ readonly up: number }
type HeightAt = (at: { readonly x: number; readonly z: number }) => number;
/** At their side, half a step behind. */
export const besideThem = ({ x, z, yaw }: Owner, heightAt: HeightAt): Pet => { const at = { x: x + Math.cos(yaw) * STOPS - Math.sin(yaw) * 0.4, z: z - Math.sin(yaw) * STOPS - Math.cos(yaw) * 0.4 }; return { ...at, heading: yaw, speed: 0, isOff: false, far: 0, stoodFor: 0, ground: heightAt(at), up: 0 }; };
export const trotted = (pet: Pet, owner: Owner, seconds: number, heightAt: HeightAt): Pet => {
  const [dx, dz] = [owner.x - pet.x, owner.z - pet.z];
  const away = Math.hypot(dx, dz);
  if (away > ELSEWHERE) return besideThem(owner, heightAt);
  const isOff = away > (pet.isOff ? STOPS + 0.05 : SETS_OFF);
  const eased = lerp(pet.speed, isOff ? Math.min(FASTEST, (away - STOPS) * HURRIES + 0.6) : 0, 1 - Math.exp(-seconds * 10));
  const speed = isOff || eased > SLOWEST ? eased : 0;
  const gone = Math.min(speed * seconds, Math.max(0, away - STOPS));
  const turn = away > 0.01 ? Math.atan2(dx, dz) - pet.heading : 0;
  const at = { x: pet.x + (away ? dx / away : 0) * gone, z: pet.z + (away ? dz / away : 0) * gone };
  const [ground, floats] = [heightAt(at), 1 - Math.exp(-seconds * FLOATS)];
  return {
    ...at, ground,
    heading: pet.heading + Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-seconds * (isOff ? 12 : 3))),
    speed, isOff, far: pet.far + gone, stoodFor: isOff ? 0 : pet.stoodFor + seconds,
    /** In the air it keeps its height, whatever the ground does below it. */
    up: owner.up > FLIES_FROM ? Math.max(0, lerp(pet.ground + pet.up, owner.ground + owner.up - HANGS, floats) - ground) : lerp(pet.up, 0, floats),
  };
};

const puppy = (shop: Workshop, root: THREE.Object3D) => {
  const [stand, body, head] = [new THREE.Object3D(), new THREE.Object3D(), new THREE.Object3D()];
  root.add(stand.add(body));
  body.add(head);
  head.position.set(0, 0.5, 0.2);
  shop.one(body, (to) => { to.put(new THREE.CapsuleGeometry(0.15, 0.26, 3, 9).rotateX(Math.PI / 2), COAT, [0, 0.3, -0.04]).ball(PALE, [0.22, 0.2, 0.2], [0, 0.27, 0.1], { sides: 7, bare: true }).ring(RED, [0.13, 0.03], [0, 0.4, 0.13], { sides: 10, turn: [Math.PI / 2 - 0.5, 0, 0] }); });
  shop.one(head, (to) => {
    to.ball(COAT, [0.38, 0.34, 0.33], [0, 0.06, 0.02], { sides: 10 }).ball(PALE, [0.2, 0.15, 0.17], [0, 0, 0.16], { sides: 7 }).ball(IRON, [0.08, 0.06, 0.05], [0, 0.04, 0.245], { sides: 6, bare: true }).ball(PINK, [0.07, 0.05, 0.05], [0, -0.055, 0.215], { sides: 5, bare: true });
    eyes(to, [0.09, 0.1, 0.165], 0.06);
  });
  const ears = SIDES.map((side) => shop.one(head, (to) => { to.ball(EARS, [0.1, 0.26, 0.15], [0, -0.1, 0], { sides: 7 }); }, [side * 0.19, 0.14, 0]));
  const legs = shop.several(body, 4, (to) => { to.tube(shade(COAT, 0.94), [0.05, 0.045, 0.2], [0, 0.12, 0], { sides: 6 }).ball(PALE, [0.11, 0.08, 0.14], [0, 0.04, 0.02], { sides: 6 }); });
  const tail = shop.one(body, (to) => { to.bent(COAT, [[0, 0, 0], [0, 0.1, -0.08], [0, 0.22, -0.09]], 0.035, { segments: 5, sides: 5 }); }, [0, 0.38, -0.24]);
  /** For when its owner flies. */
  const balloon = shop.one(stand, (to) => { to.ball(RED, [0.5, 0.58, 0.5], [0, 1.72, 0], { sides: 11 }).cone(RED, [0.06, 0.09, 6], [0, 1.41, 0]).tube(IRON, [0.008, 0.008, 1], [0, 0.93, 0], { sides: 4, bare: true }); });
  return {
    stand,
    show: ({ x, z, heading, speed, far, stoodFor, ground, up }: Pet, t: number) => {
      const [goes, sits, floats] = [clamp(speed / 2), up > 0.3 ? 0 : smooth(clamp((stoodFor - SITS_AFTER) / 0.3)), smooth(clamp((up - 0.3) / 0.5))];
      const step = (far / STRIDE) * Math.PI * 2;
      stand.position.set(x, ground + up, z);
      stand.rotation.y = heading;
      body.position.y = Math.abs(Math.sin(step)) * 0.05 * goes - sits * 0.05;
      body.rotation.x = -0.42 * sits;
      head.rotation.set(0.36 * sits + Math.sin(step) * 0.05 * goes, 0, Math.sin(t * 0.9) * 0.14 * sits);
      ears.forEach((ear, i) => { ear.rotation.z = SIDES[i]! * (0.16 + Math.abs(Math.sin(step)) * 0.5 * goes + floats * 0.3); });
      legs.forEach((leg, i) => {
        const [side, end]: Pair = [i % 2 ? 1 : -1, i < 2 ? 1 : -1];
        strideOf(leg, step + (side * end > 0 ? 0 : Math.PI), 0.1 * goes, 0.07 * goes);
        leg.position.x = side * 0.09;
        leg.position.z += end * 0.14 + (end < 0 ? 0.08 : 0) * sits;
        leg.rotation.x = floats * (0.3 * end + Math.sin(t * 5 + i) * 0.35) + sits * (end < 0 ? -0.9 : 0.42);
      });
      tail.rotation.z = Math.sin(t * (9 + goes * 8)) * (0.35 + 0.35 * (1 - goes));
      balloon.scale.setScalar(floats + 1e-3);
      balloon.visible = floats > 0;
      balloon.rotation.z = Math.sin(t * 1.7) * 0.06;
    },
  };
};

/** So many are seen at once, the nearest first. */
const [MOST, MOST_ON_SMALL] = [12, 6];
interface Follows extends Owner { readonly who: string; /** Metres to the middle of the picture. */ readonly away: number }
export const createPets = ({ isSmall = false }: { readonly isSmall?: boolean } = {}) => {
  const [root, shop] = [new THREE.Group(), createWorkshop()];
  const pack = Array.from({ length: isSmall ? MOST_ON_SMALL : MOST }, () => puppy(shop, root));
  const made = shop.finish({ castsFrom: 0.12 });
  root.add(made.root);
  root.visible = false;
  whenDrawn(made.root, () => { if (root.visible) made.settle(); });
  const pets = new Map<string, Pet>();
  return {
    root,
    update: (seconds: number, t: number, still: boolean, owners: readonly Follows[], heightAt: HeightAt) => {
      const seen = [...owners].sort((a, b) => a.away - b.away).slice(0, pack.length);
      for (const who of pets.keys()) if (!seen.some((one) => one.who === who)) pets.delete(who);
      pack.forEach(({ stand, show }, i) => {
        const owner = seen[i];
        stand.visible = owner !== undefined;
        if (!owner) return;
        const pet = trotted(pets.get(owner.who) ?? besideThem(owner, heightAt), owner, seconds, heightAt);
        pets.set(owner.who, pet);
        show(pet, still ? 0 : t);
      });
      root.visible = seen.length > 0;
    },
    close: () => { made.close(); root.removeFromParent(); },
  };
};
