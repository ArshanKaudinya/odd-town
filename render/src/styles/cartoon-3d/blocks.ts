/** Stands the shared solids in the set: painted by what they are made of, with leaves, hills and clouds rounded off. */
import * as THREE from "three";
import { inkOn } from "../../colors.ts";
import type { Block, Matter, Panel } from "../../design/block.ts";
import { clamp } from "../../geometry.ts";
import { INK } from "./pen.ts";
import { BACKGROUND, inked, outlineMaterial } from "./shading.ts";
import { boxSolid, solidOf } from "./solids.ts";
import type { Surface } from "./surfaces.ts";

const SURFACES: Record<Exclude<Matter, "wallpaper">, Surface> = { plain: "brushed", wood: "planks", leaf: "brushed", stone: "plaster", earth: "tufts", cloud: "brushed", cloth: "brushed", shingle: "shingles", masonry: "bricks" };
/** Nothing that grew or drifted is square: how much wider and taller its rounded shape is than its box. */
const ROUNDED: Partial<Record<Matter, readonly [wider: number, taller: number]>> = { leaf: [1.24, 1.3], cloud: [1.16, 1.5], stone: [1.12, 1.35], earth: [1.3, 2.3] };
export const rounded = (block: Block): Block => {
  const growth = ROUNDED[block.matter];
  if (!growth || block.shape !== "box") return block;
  const [width, height, depth] = [block.width * growth[0], block.height * growth[1], block.depth * growth[0]];
  return { ...block, shape: "ball", width, height, depth, y: block.matter === "earth" ? block.y + block.height - height : block.y - (height - block.height) / 2 };
};

/** Anything this tall is a wall or a skyline, whose shadow would swallow the set. */
const ROOM_WALL = 9.8;
const PANEL_DEPTH = 0.024;
const panelBox = ({ x, y, width, height, color, glow }: Panel, layer: number, front: number) => {
  const mesh = new THREE.Mesh(boxSolid(width, height, PANEL_DEPTH), inked("brushed", color, glow));
  mesh.position.set(x, y, front + layer * 0.007);
  mesh.receiveShadow = true;
  return mesh;
};

const SIGN_FONT = "DejaVu Sans";
const signs = new Map<string, THREE.MeshBasicMaterial>();
/** Hand-lettered words across a board `aspect` times as wide as it is tall. */
const signMaterial = (text: string, color: string, aspect: number) => {
  const key = [text, color, aspect].join("|");
  let material = signs.get(key);
  if (!material) {
    const [wide, high] = [640, Math.round(640 / aspect)];
    const canvas = document.createElement("canvas");
    canvas.width = wide;
    canvas.height = high;
    const g = canvas.getContext("2d")!;
    g.fillStyle = color;
    g.fillRect(0, 0, wide, high);
    const paper = g.createLinearGradient(wide, 0, 0, high);
    paper.addColorStop(0, "rgba(255,244,220,0.16)");
    paper.addColorStop(1, "rgba(44,22,58,0.2)");
    g.fillStyle = paper;
    g.fillRect(0, 0, wide, high);
    g.strokeStyle = inkOn(color);
    g.globalAlpha = 0.55;
    g.lineWidth = 5;
    g.strokeRect(18, 18, wide - 36, high - 36);
    g.globalAlpha = 1;
    g.fillStyle = inkOn(color) === "#26242e" ? INK : inkOn(color);
    g.textAlign = "center";
    g.textBaseline = "middle";
    const words = text.toUpperCase();
    const largest = Math.min(high * 0.58, 190);
    g.font = `900 ${largest}px "${SIGN_FONT}"`;
    g.font = `900 ${Math.min(largest, (largest * (wide - 90)) / g.measureText(words).width)}px "${SIGN_FONT}"`;
    g.fillText(words, wide / 2, high / 2 + 4);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    signs.set(key, (material = new THREE.MeshBasicMaterial({ map })));
  }
  return material;
};

const standBlock = (block: Block, walls: Surface): THREE.Mesh => {
  const { width, height, depth, x, y, z, tilt, color, glow, text, panels, matter } = block;
  const mesh = new THREE.Mesh(solidOf(block), inked(matter === "wallpaper" ? walls : SURFACES[matter], color, glow));
  mesh.position.set(x, y + height / 2, z);
  mesh.rotation.z = tilt;
  mesh.castShadow = height < ROOM_WALL && glow <= 0.55 && matter !== "cloud";
  mesh.receiveShadow = glow <= 0.55;
  if (matter === "wallpaper") mesh.renderOrder = BACKGROUND;
  const thinnest = Math.min(width, height, depth);
  if (thinnest > 0.02 && glow <= 0.85 && height < ROOM_WALL) {
    const reach = clamp(0.006 + thinnest * 0.012, 0.007, 0.024);
    const rim = new THREE.Mesh(mesh.geometry, outlineMaterial);
    rim.scale.set(1 + (2 * reach) / width, 1 + (2 * reach) / height, 1 + (2 * reach) / depth);
    mesh.add(rim);
  }
  if (text) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.985, height * 0.985), signMaterial(text, color, width / height));
    sign.position.z = depth / 2 + 0.006;
    mesh.add(sign);
  }
  panels.forEach((panel, i) => mesh.add(panelBox(panel, i, depth / 2)));
  return mesh;
};
/** One mesh per block, in the same order, so a broken thing can move them one by one. `walls` is what a room is papered with. */
export const addBlocks = (parent: THREE.Object3D, blocks: readonly Block[], walls: Surface = "wallpaper") => blocks.map((block) => { const mesh = standBlock(block, walls); parent.add(mesh); return mesh; });
