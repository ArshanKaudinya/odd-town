/** Lays painted ground and stands a place's solids on it. */
import * as THREE from "three";
import type { GroundDesign, PlaceDesign } from "../../design/place.ts";
import { brightness } from "./pen.ts";
import { addBlocks, rounded } from "./blocks.ts";
import { airOf, dress, isIndoors, isNight, lampStrength, seedOf, wallSurface } from "./dressing.ts";
import { BACKGROUND, EDGES, inked, LIGHT, MOONLIGHT, NO_EDGE, SUNLIGHT } from "./shading.ts";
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
  mesh.renderOrder = BACKGROUND + 1;
  return mesh;
};

export interface CartoonPlace { readonly root: THREE.Group; /** Moves whatever lives here and lights the lamps. */ readonly animate: (t: number) => void }
export const createCartoonPlace = (place: PlaceDesign): CartoonPlace => {
  const { ground, blocks, living, sky } = place;
  const root = new THREE.Group();
  const { parts, lamps } = dress(place);
  root.add(layGround(ground), ...parts);
  addBlocks(root, blocks.map(rounded), wallSurface(place));
  const movers = living.map(({ blocks: moving, at }) => {
    const group = new THREE.Group();
    addBlocks(group, moving.map(rounded));
    root.add(group);
    return { group, at };
  });
  const air = airOf(place);
  if (air) root.add(air.mesh);

  const indoors = isIndoors(place);
  const sunny = !indoors && brightness(sky.top) > 0.4 && brightness(sky.low) > 0.7;
  const strength = lampStrength(place);
  const light = isNight(place) ? MOONLIGHT : SUNLIGHT;
  const [left, right = left] = lamps;
  const flicker = (t: number) => strength * (1 + 0.03 * Math.sin(t * 9 + seedOf(place.id)));
  return { root, animate: (t) => {
    for (const { group, at } of movers) group.position.set(...at(t));
    air?.animate(t);
    LIGHT.bright.value.set(...light.bright);
    LIGHT.shade.value.set(...light.shade);
    LIGHT.panes.value = indoors ? 0.8 : 0;
    LIGHT.leaves.value = sunny ? 0.75 : 0;
    LIGHT.ceiling.value = indoors ? 1 : 0;
    LIGHT.lamplight.value = left ? flicker(t) : 0;
    if (!left || !right) return;
    LIGHT.lampX.value.set(left.at[0], right.at[0]);
    LIGHT.lampY.value.set(left.at[1], right.at[1]);
    LIGHT.lampZ.value.set(left.at[2], right.at[2]);
    LIGHT.leftLamp.value.set(left.color);
    LIGHT.rightLamp.value.set(lamps.length > 1 ? right.color : "#000000");
  } };
};
