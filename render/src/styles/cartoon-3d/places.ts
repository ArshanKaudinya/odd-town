/** Lays painted ground and stands a place's solids on it. */
import * as THREE from "three";
import type { GroundDesign, PlaceDesign } from "../../design/place.ts";
import { addBlocks, rounded } from "./blocks.ts";
import { EDGES, inked, NO_EDGE } from "./shading.ts";
import type { Surface } from "./surfaces.ts";

const GROUNDS: Record<GroundDesign["pattern"], Surface> = { plain: "plaster", slabs: "cobbles", checks: "checks", planks: "planks", tufts: "tufts", grit: "grit", ripples: "ripples" };
const REACH = 140;
const layGround = ({ color, pattern }: GroundDesign) => {
  const geometry = new THREE.PlaneGeometry(REACH, REACH).rotateX(-Math.PI / 2);
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * REACH, uv.getY(i) * REACH);
  geometry.setAttribute(EDGES, new THREE.Float32BufferAttribute(new Float32Array(uv.count * 4).fill(NO_EDGE), 4));
  const mesh = new THREE.Mesh(geometry, inked(GROUNDS[pattern], color));
  mesh.receiveShadow = true;
  return mesh;
};

export interface CartoonPlace { readonly root: THREE.Group; readonly animate: (t: number) => void }
export const createCartoonPlace = ({ ground, blocks, living }: PlaceDesign): CartoonPlace => {
  const root = new THREE.Group();
  root.add(layGround(ground));
  addBlocks(root, blocks.map(rounded));
  const movers = living.map(({ blocks: moving, at }) => {
    const group = new THREE.Group();
    addBlocks(group, moving.map(rounded));
    root.add(group);
    return { group, at };
  });
  return { root, animate: (t) => { for (const { group, at } of movers) group.position.set(...at(t)); } };
};
