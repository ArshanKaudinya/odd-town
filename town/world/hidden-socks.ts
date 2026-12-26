/** The golden socks that one's own character has yet to find today. */
import * as THREE from "three";
import { SOCKS_A_DAY, type Sock } from "../src/socks.ts";
import { whenDrawn } from "./ambience.ts";
import type { Carving, Pair } from "./carving.ts";
import { discard } from "./solids.ts";
import { createWorkshop } from "./workshop.ts";

const [GOLD, PALE, WHITE] = ["#f4c03a", "#fff0b8", "#fffdf6"] as const;
/** Toes to the right, standing on y = 0. */
export const SOCK_OUTLINE: readonly Pair[] = [[-0.17, 0.8], [-0.19, 0.3], [-0.2, 0.12], [-0.1, 0], [0.3, 0], [0.42, 0.08], [0.41, 0.23], [0.28, 0.31], [0.16, 0.38], [0.15, 0.8]];
const STAR: readonly Pair[] = Array.from({ length: 8 }, (_, i): Pair => { const [angle, far] = [(i / 8) * Math.PI * 2, i % 2 ? 0.035 : 0.15]; return [Math.sin(angle) * far, Math.cos(angle) * far]; });
const GLITTERS = 3;
export const layGoldenSock = (to: Carving) => to.sawn(GOLD, SOCK_OUTLINE, 0.2, [0, 0, -0.1]).crate(PALE, [0.38, 0.15, 0.26], [-0.01, 0.8, 0], { bevel: 0.04 }).ball(PALE, [0.26, 0.26, 0.26], [0.33, 0.14, 0], { sides: 8 });

export const createHiddenSocks = () => {
  const [root, shop] = [new THREE.Group(), createWorkshop()];
  const all = Array.from({ length: SOCKS_A_DAY }, () => {
    const stand = new THREE.Object3D();
    root.add(stand);
    const sock = shop.one(stand, layGoldenSock);
    const stars = shop.several(stand, GLITTERS, (to) => { to.sawn(WHITE, STAR, 0.02, [0, 0, 0], { bare: true }); });
    return { stand, sock, stars };
  });
  const made = shop.finish({ castsFrom: 0.2 });
  root.add(made.root);
  root.visible = false;
  whenDrawn(made.root, () => { if (root.visible) made.settle(); });
  return {
    root,
    update: (t: number, still: boolean, left: readonly Sock[], heightAt: (at: Sock) => number) => {
      all.forEach(({ stand, sock, stars }, i) => {
        const at = left[i];
        stand.visible = at !== undefined;
        if (!at) return;
        stand.position.set(at.x, heightAt(at), at.z);
        sock.position.y = 0.16 + (still ? 0 : Math.sin(t * 2 + i) * 0.07);
        sock.rotation.y = still ? 0.4 : t * 1.3 + i;
        stars.forEach((star, n) => {
          const k = still ? 0.5 : (t * 0.55 + n / GLITTERS + i * 0.17) % 1;
          const angle = (n / GLITTERS) * Math.PI * 2 + i;
          star.position.set(Math.sin(angle) * 0.5, 0.35 + k * 0.9, Math.cos(angle) * 0.3 + 0.2);
          star.scale.setScalar(Math.sin(k * Math.PI) + 1e-3);
        });
      });
      root.visible = left.length > 0;
    },
    close: () => { made.close(); discard(root); },
  };
};
