/** Draws the shared solids as inked toon blocks, in this look's own units. */
import * as THREE from "three";
import { inkOn } from "../../colors.ts";
import type { Block, Panel } from "../../design/block.ts";
import { clamp } from "../../geometry.ts";
import type { Shape } from "../../story-spec.ts";
import { boxGeometry, signTexture, solid, toon } from "./kit.ts";

/** Each fills a 1 x 1 x 1 box around the origin, its long axis pointing up. */
const UNIT_SHAPES: Record<Exclude<Shape, "box">, () => THREE.BufferGeometry> = {
  ball: () => new THREE.SphereGeometry(0.5, 20, 14),
  cylinder: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 22),
  cone: () => new THREE.CylinderGeometry(0.001, 0.5, 1, 20),
  roof: () => new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-0.5, -0.5), new THREE.Vector2(0.5, -0.5), new THREE.Vector2(0, 0.5)]), { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5),
};
const geometries = new Map<string, THREE.BufferGeometry>();
const geometryOf = ({ shape, facing, width, height, depth }: Block) => {
  if (shape === "box") return boxGeometry(width, height, depth);
  const key = [shape, facing, width, height, depth].join("|");
  let geometry = geometries.get(key);
  if (!geometry) {
    geometry = UNIT_SHAPES[shape]();
    if (shape === "roof") { if (facing === "side") geometry.rotateY(Math.PI / 2); }
    else if (facing === "front") geometry.rotateX(Math.PI / 2);
    else if (facing === "side") geometry.rotateZ(-Math.PI / 2);
    geometries.set(key, geometry.scale(width, height, depth));
  }
  return geometry;
};
/** Anything this tall is a wall or a skyline, whose shadow would swallow the set. */
const ROOM_WALL = 30;
const PANEL_DEPTH = 0.07;
const panelBox = ({ x, y, width, height, color, glow }: Panel, layer: number, front: number) => {
  const mesh = new THREE.Mesh(boxGeometry(width, height, PANEL_DEPTH), toon(color, glow));
  mesh.position.set(x, y, front + layer * 0.02);
  mesh.receiveShadow = true;
  return mesh;
};

const addBlock = (parent: THREE.Object3D, block: Block): THREE.Mesh => {
  const { width, height, depth, x, y, z, tilt, color, glow, text, panels } = block;
  const thinnest = Math.min(width, height, depth);
  const plain = toon(color, glow);
  const paint = text ? [plain, plain, plain, plain, new THREE.MeshBasicMaterial({ map: signTexture(text, color, inkOn(color), width / height) }), plain] : plain;
  const outline = thinnest < 0.06 || glow > 0.85 ? false : clamp(0.018 + thinnest * 0.03, 0.02, 0.06);
  const mesh = solid(parent, geometryOf(block), [width, height, depth], paint, x, y + height / 2, z, outline);
  mesh.rotation.z = tilt;
  // Side sun turns painted signs grey, and lights cast no shadow.
  if (text || glow > 0.55) mesh.castShadow = mesh.receiveShadow = false;
  if (height > ROOM_WALL) mesh.castShadow = false;
  panels.forEach((panel, i) => mesh.add(panelBox(panel, i, depth / 2)));
  return mesh;
};
/** One mesh per block, in the same order, so a broken thing can move them one by one. */
export const addBlocks = (parent: THREE.Object3D, blocks: readonly Block[]) => blocks.map((block) => addBlock(parent, block));
