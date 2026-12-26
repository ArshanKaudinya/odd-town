/** Golden socks that tumble out of the sky, and the little shadows that tell where each of them will land. */
import * as THREE from "three";
import { clamp } from "../drawing/geometry.ts";
import type { Falling } from "../src/occasions.ts";
import { Carving } from "./carving.ts";
import { layGoldenSock } from "./hidden-socks.ts";
import { manyOf } from "./many.ts";
import { withoutShadow } from "./shadows.ts";
import { discard, INK } from "./solids.ts";

const MOST_AT_ONCE = 72;
/** Metres a second, and metres above the ground from which one can be seen. */
const [FALLS_AT, SEEN_FROM] = [5.4, 14];
/** How large it is beside one that is hidden, because there are many of them, and the metres in which it swells to that. */
const [SIZE, SWELLS_WITHIN] = [0.75, 2];
/** Radians a second, on the way down. */
const [TUMBLES, ROLLS] = [4.1, 2.7];
/** How it lies: leaning back, so that it can still be told for a sock, with its middle so far off the ground. */
const [LEANS, LIES_AT] = [-0.85, 0.28];
/** Seconds before it goes off, and how often it blinks in each. */
const [BLINKS_FOR, BLINKS] = [4, 3];
/** Metres across, while it is far up and once it is down. */
const SHADOW = { small: 0.12, large: 0.34 } as const;
const SOCK_MIDDLE = [-0.08, -0.42, 0] as const;

export const createSockShower = () => {
  const root = new THREE.Group();
  const model = Carving.start();
  layGoldenSock(model.within(SOCK_MIDDLE));
  const nowhere = Array.from({ length: MOST_AT_ONCE }, () => new THREE.Matrix4());
  const socks = manyOf(withoutShadow(model.done(false)), nowhere);
  const shadows = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.3, depthWrite: false }), MOST_AT_ONCE);
  root.add(socks.root, shadows);
  /** They come down all over the town. */
  root.traverse((one) => { one.frustumCulled = false; });
  root.visible = false;
  const [at, spot, turn, angles, size] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Euler(), new THREE.Vector3()];
  const placed = (x: number, y: number, z: number, scale: number) => at.compose(spot.set(x, y, z), turn.setFromEuler(angles), size.setScalar(scale));
  return {
    root,
    /** Whoever wants nothing to move only sees the shadows until the socks have landed. */
    update: (_t: number, still: boolean, falling: readonly Pick<Falling, "x" | "z" | "lands" | "left">[], heightAt: (at: { readonly x: number; readonly z: number }) => number) => {
      root.visible = falling.length > 0;
      if (!root.visible) return;
      const count = Math.min(MOST_AT_ONCE, falling.length);
      let shown = 0;
      for (let i = 0; i < count; i++) {
        const one = falling[i]!;
        const { x, z, lands, left } = one;
        const [ground, up] = [heightAt(one), lands * FALLS_AT];
        angles.set(0, 0, 0);
        shadows.setMatrixAt(i, placed(x, ground + 0.05, z, SHADOW.small + (SHADOW.large - SHADOW.small) * (1 - clamp(up / SEEN_FROM))));
        const isGone = still ? lands > 0 : left < BLINKS_FOR && (left * BLINKS) % 1 > 0.6;
        if (isGone) continue;
        /** Each lies its own way round, and turns so that it comes to lie like that. */
        angles.set(LEANS + lands * TUMBLES, Math.sin(x * 7.3 + z * 3.1) * 0.6, lands * ROLLS);
        socks.place(shown++, placed(x, ground + LIES_AT + up, z, SIZE * clamp((SEEN_FROM - up) / SWELLS_WITHIN, 0.01, 1)));
      }
      socks.keep(shown);
      shadows.count = count;
      shadows.instanceMatrix.needsUpdate = true;
    },
    close: () => { shadows.material.dispose(); shadows.dispose(); discard(root); },
  };
};
