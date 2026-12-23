/** Builds the shared solids out of what lies on a model maker's desk: painted wood, printed card, foam, cotton wool and clay. */
import * as THREE from "three";
import { inkOn } from "../../colors.ts";
import type { Block, Matter, Panel } from "../../design/block.ts";
import type { ThingDesign } from "../../design/thing.ts";
import type { StagedThing } from "../../director.ts";
import type { Transform } from "../../geometry.ts";
import { fragmentAt } from "../../motion.ts";
import { PAPER_FONT } from "../../overlay.ts";
import { blank, textureOf } from "./canvas.ts";
import { INK, mix } from "./ink.ts";
import { BACKGROUND, madeWith, picture } from "./shading.ts";
import { boxSolid, lumpSolid, sheetSolid, solidOf, type Lump } from "./solids.ts";
import type { Surface } from "./surfaces.ts";

const SURFACE_OF: Record<Matter, Surface> = { plain: "painted", wood: "timber", leaf: "foam", stone: "clay", earth: "felt", cloud: "cotton", cloth: "felt", shingle: "shingles", masonry: "bricks", wallpaper: "wallpaper" };
/** Nothing that grew or drifted is square: what stands in for its box, and how much wider and taller. */
const LUMP_OF: Partial<Record<Matter, { readonly lump: Lump; readonly wider: number; readonly taller: number }>> = {
  leaf: { lump: "foam", wider: 1.22, taller: 1.34 }, cloud: { lump: "cotton", wider: 1.14, taller: 1.6 }, stone: { lump: "pebble", wider: 1.12, taller: 1.34 }, earth: { lump: "mound", wider: 1.3, taller: 2.3 },
};
/** A block at the size of the lump that replaces it, so that broken pieces fly from where they are drawn. */
const swollen = (block: Block): Block => {
  const lump = block.shape === "box" ? LUMP_OF[block.matter] : undefined;
  if (!lump) return block;
  const [width, height, depth] = [block.width * lump.wider, block.height * lump.taller, block.depth * lump.wider];
  return { ...block, width, height, depth, y: block.matter === "earth" ? block.y + block.height - height : block.y - (height - block.height) / 2 };
};
const geometryOf = (block: Block) => {
  const lump = block.shape === "box" ? LUMP_OF[block.matter] : undefined;
  return lump ? lumpSolid(lump.lump, block.width, block.height, block.depth) : solidOf(block);
};

/** Pixels along the longer side. */
const LETTERING = 640;
const labels = new Map<string, THREE.ShaderMaterial>();
export const forgetLabels = () => { for (const { uniforms } of labels.values()) (uniforms.surface!.value as THREE.Texture).dispose(); labels.clear(); };
/** Printed words on a label `aspect` times as wide as it is tall. */
const labelled = (text: string, color: string, aspect: number, glow: number) => {
  const key = [text, color, aspect, glow].join("|");
  let material = labels.get(key);
  if (!material) {
    const [wide, high] = [aspect, 1].map((side) => Math.max(16, Math.round((LETTERING * side) / Math.max(1, aspect)))) as [number, number];
    const { canvas, g } = blank(wide, high);
    g.fillStyle = color;
    g.fillRect(0, 0, wide, high);
    const ink = inkOn(color) === "#26242e" ? INK : inkOn(color);
    const margin = Math.min(wide, high) * 0.07;
    g.strokeStyle = mix(color, ink, 0.6);
    g.lineWidth = margin * 0.35;
    g.strokeRect(margin, margin, wide - margin * 2, high - margin * 2);
    g.fillStyle = ink;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const words = text.toUpperCase();
    const largest = Math.min(high * 0.72, 230);
    g.font = `${largest}px "${PAPER_FONT}"`;
    g.font = `${Math.min(largest, (largest * (wide - margin * 5)) / g.measureText(words).width)}px "${PAPER_FONT}"`;
    g.fillText(words, wide / 2, high / 2 + high * 0.02);
    const map = textureOf(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    labels.set(key, (material = picture(map, { glow })));
  }
  return material;
};

const PANEL_DEPTH = 0.022;
/** Each panel lies a hair above the one before, as card glued on card does. */
const STACKED = 0.008;
const gluedOn = ({ x, y, width, height, color, glow }: Panel, layer: number, front: number) => {
  const mesh = new THREE.Mesh(boxSolid(width, height, PANEL_DEPTH), madeWith("card", color, glow));
  mesh.position.set(x, y, front + layer * STACKED);
  mesh.receiveShadow = true;
  return mesh;
};
/** Walls and skylines this tall would keep the lamp off the whole set. */
const TOO_TALL_FOR_SHADOWS = 9.8;
const SHINES = 0.55;
/** Bricks are too small to see on something the size of a shelf, and planks only show on something large. */
const surfaceOf = ({ matter, width, height, depth }: Block): Surface => (matter === "wood" && Math.max(width, height, depth) > 2.4 && Math.min(width, height) > 0.6 ? "planks" : SURFACE_OF[matter]);

const standing = (block: Block): THREE.Mesh => {
  const { width, height, depth, x, y, z, tilt, color, glow, text, panels, matter } = block;
  const mesh = new THREE.Mesh(geometryOf(block), madeWith(surfaceOf(block), color, glow));
  mesh.position.set(x, y + height / 2, z);
  mesh.rotation.z = tilt;
  mesh.castShadow = height < TOO_TALL_FOR_SHADOWS && glow <= SHINES && matter !== "cloud";
  mesh.receiveShadow = glow <= SHINES;
  if (matter === "wallpaper") mesh.renderOrder = BACKGROUND - 2;
  if (text) {
    const label = new THREE.Mesh(sheetSolid(width * 0.96, height * 0.96), labelled(text, color, width / height, glow));
    label.position.z = depth / 2 + 0.004;
    label.receiveShadow = true;
    mesh.add(label);
  }
  panels.forEach((panel, i) => mesh.add(gluedOn(panel, i, depth / 2)));
  return mesh;
};
/** One mesh per block, in the same order. */
export const stand = (parent: THREE.Object3D, blocks: readonly Block[]) => { for (const block of blocks) parent.add(standing(swollen(block))); };

export const matrixOf = (at: Transform) => new THREE.Matrix4().set(at[0]!, at[1]!, at[2]!, at[3]!, at[4]!, at[5]!, at[6]!, at[7]!, at[8]!, at[9]!, at[10]!, at[11]!, 0, 0, 0, 1);
/** A thing from the story, whole or in pieces. */
export class Model {
  readonly root = new THREE.Group();
  private readonly blocks: readonly Block[];
  private readonly meshes: readonly THREE.Mesh[];
  constructor({ blocks }: ThingDesign) {
    this.blocks = blocks.map(swollen);
    this.root.matrixAutoUpdate = false;
    this.meshes = this.blocks.map(standing);
    for (const mesh of this.meshes) this.root.add(mesh);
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
