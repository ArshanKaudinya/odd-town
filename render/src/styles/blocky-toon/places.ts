/** Lays the ground and stands a place's solids on it. The cobbles are ported from roblox-reels (MIT), see THIRD_PARTY_NOTICES.md. */
import * as THREE from "three";
import { scaled } from "../../design/block.ts";
import type { GroundDesign, PlaceDesign } from "../../design/place.ts";
import { noise } from "../../geometry.ts";
import { addBlocks } from "./blocks.ts";
import { UNITS } from "./proportions.ts";
import { canvasTexture, painted } from "./kit.ts";

const TILE = 512;
type Ink = CanvasRenderingContext2D;
const dashes = (g: Ink, detail: string) => {
  g.fillStyle = detail;
  for (let i = 0; i < 60; i++) g.fillRect(noise(i) * 490, noise(i + 99) * 490, 26, 10);
};
const PATTERNS: Record<GroundDesign["pattern"], (g: Ink, detail: string) => void> = {
  plain: () => {},
  slabs: (g, detail) => {
    const each = (paint: (x: number, y: number) => void) => { for (let y = 0; y < 8; y++) for (let x = -1; x < 8; x++) paint(x * 64 + (y % 2) * 32 + 4, y * 64 + 4); };
    each((x, y) => {
      g.fillStyle = detail;
      g.globalAlpha = 0.72 + noise(x + y * 3) * 0.28;
      g.beginPath();
      g.roundRect(x, y, 56, 56, 12);
      g.fill();
    });
    g.globalAlpha = 1;
    g.strokeStyle = "rgba(60,50,40,0.55)";
    g.lineWidth = 3;
    each((x, y) => { g.beginPath(); g.roundRect(x, y, 56, 56, 12); g.stroke(); });
  },
  checks: (g, detail) => {
    g.fillStyle = detail;
    for (let i = 0; i < 16; i++) if ((i + Math.floor(i / 4)) % 2) g.fillRect((i % 4) * 128, Math.floor(i / 4) * 128, 128, 128);
  },
  planks: (g, detail) => {
    for (let row = 0; row < 8; row++) {
      if (row % 2) { g.fillStyle = detail; g.fillRect(0, row * 64, TILE, 64); }
      g.strokeStyle = "rgba(40,25,15,0.6)";
      g.lineWidth = 4;
      g.strokeRect(-4, row * 64, TILE + 8, 64);
      const seam = noise(row) * TILE;
      g.beginPath();
      g.moveTo(seam, row * 64);
      g.lineTo(seam, row * 64 + 64);
      g.stroke();
    }
  },
  tufts: dashes,
  grit: dashes,
  ripples: (g, detail) => {
    g.fillStyle = detail;
    for (let i = 0; i < 26; i++) g.fillRect(noise(i) * 420, noise(i + 99) * 500, 40 + noise(i + 7) * 60, 6);
  },
};
const REPEATS = 24;
const layGround = ({ color, detail, pattern }: GroundDesign) => {
  const texture = canvasTexture(TILE, TILE, (g) => {
    g.fillStyle = color;
    g.fillRect(0, 0, TILE, TILE);
    PATTERNS[pattern](g, detail);
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(REPEATS, REPEATS);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), painted(texture));
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  return mesh;
};

export interface BlockyPlace { readonly root: THREE.Group; readonly animate: (t: number) => void }
export const createBlockyPlace = ({ ground, blocks, living }: PlaceDesign): BlockyPlace => {
  const root = new THREE.Group();
  root.add(layGround(ground));
  addBlocks(root, scaled(blocks, UNITS));
  const movers = living.map(({ blocks: moving, at }) => {
    const group = new THREE.Group();
    addBlocks(group, scaled(moving, UNITS));
    root.add(group);
    return { group, at };
  });
  return {
    root,
    animate: (t) => { for (const { group, at } of movers) { const [x, y, z] = at(t); group.position.set(x * UNITS, y * UNITS, z * UNITS); } },
  };
};
