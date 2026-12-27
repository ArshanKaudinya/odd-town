/** What the last chapter has left behind, on its plinth on the square. It grows with everything people do for the story. */
import * as THREE from "three";
import type { Showpiece } from "../src/story.ts";
import { SHOWN_AT } from "../src/street.ts";
import { Carving } from "./carving.ts";
import { lastsFor, type Effect3 } from "./effects.ts";
import { designOf } from "./handling.ts";
import { BRASS, STONE } from "./houses.ts";
import { discard, fromBlocks } from "./solids.ts";

const PLINTH_HIGH = 0.72;
/** In metres, once it is as big as it gets. */
const [WIDEST, HIGHEST, SMALLEST] = [2.5, 2.9, 0.4];
/** How fast it gets there. */
const GROWS = 2.6;

const plinth = () => Carving.start()
  .turned(STONE, [[1.15, 0], [1.15, 0.16], [0.95, 0.24], [0.9, 0.56], [1.04, 0.62], [1.04, PLINTH_HIGH], [0, PLINTH_HIGH]], [0, 0, 0], { sides: 18 })
  .crate(BRASS, [0.7, 0.2, 0.06], [0, 0.4, 0.91], { bevel: 0.02 }).done();

export const createShowpiece = () => {
  const [root, stand] = [new THREE.Group(), new THREE.Group()];
  root.position.set(SHOWN_AT.x, 0, SHOWN_AT.z);
  stand.position.y = PLINTH_HIGH;
  root.add(plinth(), stand);
  let shown: Showpiece | undefined;
  let model: THREE.Object3D | undefined;
  let fits = 1;
  let grown = 0;
  let cheer: Effect3 | undefined;
  let cheeredAt = 0;
  const cheerFor = ({ id, count, share }: Showpiece): Effect3 => {
    const key = `shown-${id}-${count}`;
    return share === 1 ? { key, burst: "fireworks", since: 0, at: [SHOWN_AT.x, 0, SHOWN_AT.z] } : { key, burst: "stars", since: 0, at: [SHOWN_AT.x, PLINTH_HIGH + 0.4, SHOWN_AT.z + 1.2] };
  };
  const change = (next: Showpiece | undefined, time: number) => {
    if (next?.id === shown?.id) { if (next && shown && next.count > shown.count && shown.share < 1) { cheer = cheerFor(next); cheeredAt = time; } }
    else {
      if (model) discard(model);
      model = undefined; cheer = undefined; grown = 0;
      if (next) {
        const { blocks, width, height, depth } = designOf(next.thing);
        fits = Math.min(WIDEST / Math.max(width, depth), HIGHEST / height);
        stand.add((model = fromBlocks(blocks)));
      }
    }
    shown = next;
  };
  return {
    root,
    update: (next: Showpiece | undefined, passed: number, time: number, still = false) => {
      if (next?.id !== shown?.id || next?.count !== shown?.count) change(next, time);
      if (!shown) return;
      const size = SMALLEST + (1 - SMALLEST) * shown.share;
      grown = still ? size : size + (grown - size) * Math.exp(-passed * GROWS);
      stand.scale.setScalar(fits * grown);
      const since = time - cheeredAt;
      if (cheer) cheer = since >= 0 && since < lastsFor(cheer.burst) ? { ...cheer, since } : undefined;
    },
    /** What goes off when somebody has done something for the story. */
    get cheer() { return cheer; },
  };
};
