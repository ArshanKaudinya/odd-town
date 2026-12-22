/** A thing from the story, whole or in pieces. */
import * as THREE from "three";
import type { ThingDesign } from "../../design/thing.ts";
import type { StagedThing } from "../../director.ts";
import type { Transform } from "../../geometry.ts";
import { fragmentAt } from "../../motion.ts";
import { addBlocks, rounded } from "./blocks.ts";

export const matrixOf = (at: Transform) => new THREE.Matrix4().set(at[0]!, at[1]!, at[2]!, at[3]!, at[4]!, at[5]!, at[6]!, at[7]!, at[8]!, at[9]!, at[10]!, at[11]!, 0, 0, 0, 1);
export class Model {
  readonly root = new THREE.Group();
  private readonly blocks: ThingDesign["blocks"];
  private readonly meshes: readonly THREE.Mesh[];
  constructor({ blocks }: ThingDesign) {
    this.blocks = blocks.map(rounded);
    this.root.matrixAutoUpdate = false;
    this.meshes = addBlocks(this.root, this.blocks);
  }
  show({ at, broken }: Pick<StagedThing, "at" | "broken">) {
    this.root.matrix.copy(matrixOf(at));
    this.root.matrixWorldNeedsUpdate = true;
    this.meshes.forEach((mesh, i) => {
      const block = this.blocks[i]!;
      const { x, y, z, tilt } = fragmentAt(block, i, broken);
      mesh.position.set(x, y + block.height / 2, z);
      mesh.rotation.z = tilt;
    });
    return this.root;
  }
}
