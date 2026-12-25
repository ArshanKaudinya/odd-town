/** A small piece of everything the town may have to draw later. It takes a while to get a graphics card ready for a new kind of material, and it forgets those that nothing is made of any more. */
import * as THREE from "three";
import { box } from "../../render/src/design/block.ts";
import { manyOf } from "./many.ts";
import { Puppet } from "./puppet.ts";
import { fromBlocks, highlight } from "./solids.ts";

const somebody = () => {
  const puppet = new Puppet(false);
  puppet.on(puppet.body).ball("#fff", [1, 1, 1], [0, 0, 0]).ball("#fff", [1, 1, 1], [0, 0, 0], { lit: true });
  puppet.finish();
  return puppet.root;
};
const something = () => fromBlocks([box("#fff", [1, 1, 1], [0, 0, 0], { text: "ODD" })]);
/** Nobody ever sees it. */
export const layOutSwatches = (): THREE.Group => {
  const picked = [somebody(), something()];
  for (const one of picked) highlight(one, true);
  const root = new THREE.Group().add(somebody(), something(), manyOf(something(), [new THREE.Matrix4()]).root, ...picked);
  root.visible = false;
  return root;
};
