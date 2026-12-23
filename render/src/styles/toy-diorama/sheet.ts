/** Printed sheets: a drawing cut out with a white edge, or a clear one that is laid over another. */
import * as THREE from "three";
import type { Vec3 } from "../../geometry.ts";
import { PAPER } from "./ink.ts";
import { Press } from "./press.ts";
import { printed, shadowOf } from "./shading.ts";

/** The part of a drawing that is on the sheet, in the drawing's own units. */
export interface Extent { readonly left: number; readonly right: number; readonly bottom: number; readonly top: number }
/** How a drawing becomes a picture: pixels in a unit, width of the brown line, distance of the dots, and width of the white edge. */
export interface Stock { readonly pixels: number; readonly line: number; readonly dot: number; readonly edge: number }
export interface Print { readonly map: THREE.CanvasTexture; readonly extent: Extent }

const STAMPS = 28;
const RIM = "#c9ab86";
const canvasOf = (width: number, height: number) => { const canvas = document.createElement("canvas"); [canvas.width, canvas.height] = [width, height]; return canvas; };
/** Kept as painted, edges and all: the shader turns the colours into light once they are filtered. */
const paper = (map: THREE.CanvasTexture) => { map.anisotropy = 4; map.premultiplyAlpha = true; return map; };

const drawnOn = (canvas: HTMLCanvasElement, { left, top }: Extent, { pixels, line, dot }: Stock, draw: (press: Press) => void) => {
  const g = canvas.getContext("2d", { willReadFrequently: true })!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.setTransform(pixels, 0, 0, -pixels, -left * pixels, top * pixels);
  draw(new Press(g, line, dot));
};
/** The outline of a drawing, `reach` pixels wider on every side. */
const spread = (art: HTMLCanvasElement, reach: number, color: string) => {
  const canvas = canvasOf(art.width, art.height);
  const g = canvas.getContext("2d")!;
  for (let i = 0; i < STAMPS; i++) g.drawImage(art, Math.cos((i / STAMPS) * Math.PI * 2) * reach, Math.sin((i / STAMPS) * Math.PI * 2) * reach);
  g.drawImage(art, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = color;
  g.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
};
/** Gives a canvas's memory back at once instead of when the browser finds the time. */
const discard = (canvas: HTMLCanvasElement) => { canvas.width = canvas.height = 0; };
/** Prints a drawing and cuts it out along a white edge. */
export const cutOut = (extent: Extent, stock: Stock, draw: (press: Press) => void): Print => {
  const margin = stock.edge * 1.3;
  const roomy = { left: extent.left - margin, right: extent.right + margin, bottom: extent.bottom - margin, top: extent.top + margin };
  const art = canvasOf(Math.ceil((roomy.right - roomy.left) * stock.pixels), Math.ceil((roomy.top - roomy.bottom) * stock.pixels));
  drawnOn(art, roomy, stock, draw);
  const edge = stock.edge * stock.pixels;
  const canvas = canvasOf(art.width, art.height);
  const g = canvas.getContext("2d")!;
  if (edge) for (const [reach, color] of [[edge * 1.16, RIM], [edge, PAPER]] as const) { const under = spread(art, reach, color); g.drawImage(under, 0, 0); discard(under); }
  g.drawImage(art, 0, 0);
  discard(art);
  const map = paper(new THREE.CanvasTexture(canvas));
  const [width, height] = [canvas.width, canvas.height];
  map.onUpdate = () => discard(canvas);
  return { map, extent: { ...roomy, right: roomy.left + width / stock.pixels, bottom: roomy.top - height / stock.pixels } };
};
/** A sheet that can be printed again and again, and is only when `key` says that something on it changed. */
export class ChangingPrint implements Print {
  readonly map: THREE.CanvasTexture;
  readonly extent: Extent;
  private readonly canvas: HTMLCanvasElement;
  private readonly stock: Stock;
  private shown: string | undefined;
  constructor(extent: Extent, stock: Stock) {
    this.extent = extent;
    this.stock = stock;
    this.canvas = canvasOf(Math.round((extent.right - extent.left) * stock.pixels), Math.round((extent.top - extent.bottom) * stock.pixels));
    this.map = paper(new THREE.CanvasTexture(this.canvas));
  }
  show(key: string, draw: (press: Press) => void) {
    if (key === this.shown) return;
    this.shown = key;
    drawnOn(this.canvas, this.extent, this.stock, draw);
    this.map.needsUpdate = true;
  }
}

/** How a sheet stands in the set: where the drawing's origin is, and how far one unit across and one unit up reach. */
export interface Stand { readonly at: Vec3; readonly across: Vec3; readonly up: Vec3 }
const square = new THREE.PlaneGeometry(1, 1);
const materials = new WeakMap<THREE.Texture, { readonly seen: THREE.Material; readonly shadow: THREE.Material }>();
const materialsFor = (map: THREE.Texture) => {
  let made = materials.get(map);
  if (!made) materials.set(map, (made = { seen: printed(map), shadow: shadowOf(map) }));
  return made;
};
/** One piece of paper in the set. The pieces of one person are laid on each other in order, however their joints bend. */
export class Piece {
  private readonly mesh = new THREE.Mesh<THREE.PlaneGeometry, THREE.Material>(square);
  constructor() {
    this.mesh.matrixAutoUpdate = this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
  }
  place(print: Print, { at, across, up }: Stand, order: number) {
    const { map, extent: { left, right, bottom, top } } = print;
    const { seen, shadow } = materialsFor(map);
    this.mesh.material = seen;
    this.mesh.customDepthMaterial = shadow;
    /** What is printed on a clear sheet lies on another one, which casts the shadow of both. */
    this.mesh.castShadow = !(print instanceof ChangingPrint);
    this.mesh.renderOrder = order;
    const [w, h, x, y] = [right - left, top - bottom, (left + right) / 2, (bottom + top) / 2];
    const middle = [0, 1, 2].map((i) => at[i]! + across[i]! * x + up[i]! * y) as unknown as Vec3;
    const out = new THREE.Vector3(...across).cross(new THREE.Vector3(...up)).normalize();
    this.mesh.matrix.set(across[0] * w, up[0] * h, out.x, middle[0], across[1] * w, up[1] * h, out.y, middle[1], across[2] * w, up[2] * h, out.z, middle[2], 0, 0, 0, 1);
    this.mesh.matrixWorldNeedsUpdate = true;
    return this.mesh;
  }
}
