/** Printed sheets: a drawing cut out with a white edge, or a clear one that is laid over another. */
import * as THREE from "three";
import type { Vec3 } from "../../geometry.ts";
import { blank, discard } from "./canvas.ts";
import { PAPER } from "./ink.ts";
import { Press } from "./press.ts";
import { printed, shadowOf } from "./shading.ts";

/** The part of a drawing that is on the sheet, in the drawing's own units. */
export interface Extent { readonly left: number; readonly right: number; readonly bottom: number; readonly top: number }
/** How a drawing becomes a picture: metres in a unit, and in units the width of the brown line, the distance of the dots and the width of the white edge. */
export interface Stock { readonly metres: number; readonly line: number; readonly dot: number; readonly edge: number }
export interface Print { readonly extent: Extent; readonly seen: THREE.Material; /** What is printed on a clear sheet lies on another one, which casts the shadow of both. */ readonly shadow?: THREE.Material }

/** Pixels in a metre. A sheet is printed in the coarsest of these that still looks sharp from where the lens is. */
const DENSITIES = [125, 250, 500, 760] as const;
type Density = (typeof DENSITIES)[number];
export const densityFor = (pixelsInAMetre: number): Density => DENSITIES.find((density) => density >= pixelsInAMetre) ?? 760;

const STAMPS = 28;
const RIM = "#c9ab86";
type Draw = (press: Press) => void;
const drawOn = (g: CanvasRenderingContext2D, { left, top }: Extent, { line, dot }: Stock, pixels: number, draw: Draw) => {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, g.canvas.width, g.canvas.height);
  g.setTransform(pixels, 0, 0, -pixels, -left * pixels, top * pixels);
  draw(new Press(g, line, dot));
};
/** The outline of a drawing, `reach` pixels wider on every side. */
const spread = (art: HTMLCanvasElement, reach: number, color: string) => {
  const { canvas, g } = blank(art.width, art.height);
  for (let i = 0; i < STAMPS; i++) g.drawImage(art, Math.cos((i / STAMPS) * Math.PI * 2) * reach, Math.sin((i / STAMPS) * Math.PI * 2) * reach);
  g.drawImage(art, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = color;
  g.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
};

/** What the prints of a story may take up on the graphics side. Those longest out of sight go first. */
const ROOM = 32 * 2 ** 20;
/** `usedIn` is the number of the last picture it was in. */
interface Kept { readonly print: Print; readonly map: THREE.CanvasTexture; readonly bytes: number; usedIn: number }
/** Prints every sheet once for everybody who looks the same, and throws away what has long been out of sight. */
export class PrintShop {
  private readonly renderer: THREE.WebGLRenderer;
  /** The one used last is the last. */
  private readonly kept = new Map<string, Kept>();
  private readonly slates = new Map<string, ReturnType<typeof blank>>();
  private picture = 0;
  constructor(renderer: THREE.WebGLRenderer) { this.renderer = renderer; }

  /** Cuts a drawing out along a white edge. */
  cutOut(name: string, extent: Extent, stock: Stock, density: Density, draw: Draw): Print {
    const key = `${name}|${density}`;
    const found = this.lookUp(key);
    if (found) return found;
    const pixels = density * stock.metres;
    const margin = stock.edge * 1.3;
    const roomy = { left: extent.left - margin, right: extent.right + margin, bottom: extent.bottom - margin, top: extent.top + margin };
    const { canvas: art, g: draft } = blank(Math.ceil((roomy.right - roomy.left) * pixels), Math.ceil((roomy.top - roomy.bottom) * pixels));
    drawOn(draft, roomy, stock, pixels, draw);
    const edge = stock.edge * pixels;
    const { canvas, g } = blank(art.width, art.height);
    for (const [reach, color] of [[edge * 1.16, RIM], [edge, PAPER]] as const) { const under = spread(art, reach, color); g.drawImage(under, 0, 0); discard(under); }
    g.drawImage(art, 0, 0);
    discard(art);
    const { width, height } = canvas;
    const map = this.upload(new THREE.CanvasTexture(canvas));
    discard(canvas);
    return this.keep(key, map, width * height, { extent: { ...roomy, right: roomy.left + width / pixels, bottom: roomy.top - height / pixels }, seen: printed(map), shadow: shadowOf(map) });
  }

  /** Prints something that changes all the time on a clear sheet, over whatever has been out of use longest. */
  onClear(name: string, extent: Extent, stock: Stock, density: Density, draw: Draw): Print {
    const key = `${name}|${density}`;
    const found = this.lookUp(key);
    if (found) return found;
    const pixels = density * stock.metres;
    const [width, height] = [Math.round((extent.right - extent.left) * pixels), Math.round((extent.top - extent.bottom) * pixels)];
    const size = `${width}x${height}`;
    const slate = this.slates.get(size) ?? blank(width, height);
    this.slates.set(size, slate);
    drawOn(slate.g, extent, stock, pixels, draw);
    const [oldKey, spare] = [...this.kept].find(([, { map, usedIn }]) => map.image === slate.canvas && usedIn !== this.picture) ?? [];
    if (!spare) { const map = this.upload(new THREE.CanvasTexture(slate.canvas)); return this.keep(key, map, width * height, { extent, seen: printed(map) }); }
    this.kept.delete(oldKey!);
    spare.map.needsUpdate = true;
    this.upload(spare.map);
    this.kept.set(key, spare);
    spare.usedIn = this.picture;
    return spare.print;
  }

  /** Call after every picture. */
  tidy() {
    let bytes = [...this.kept.values()].reduce((sum, one) => sum + one.bytes, 0);
    for (const [key, { map, usedIn, bytes: freed }] of this.kept) {
      if (bytes <= ROOM || usedIn === this.picture) break;
      map.dispose();
      this.kept.delete(key);
      bytes -= freed;
    }
    this.picture++;
  }

  private lookUp(key: string) {
    const found = this.kept.get(key);
    if (!found) return undefined;
    found.usedIn = this.picture;
    this.kept.delete(key);
    this.kept.set(key, found);
    return found.print;
  }
  private keep(key: string, map: THREE.CanvasTexture, pixels: number, print: Print) {
    /** Four bytes a pixel, and a third more for the smaller copies. */
    this.kept.set(key, { print, map, bytes: (pixels * 16) / 3, usedIn: this.picture });
    return print;
  }
  /** At once, because the canvas is wanted back. Colours are kept as painted, edges and all: the shader turns them into light once they are filtered. */
  private upload(map: THREE.CanvasTexture) {
    map.anisotropy = 4;
    map.premultiplyAlpha = true;
    this.renderer.initTexture(map);
    return map;
  }
}

/** How a sheet stands in the set: where the drawing's origin is, and how far one unit across and one unit up reach. */
export interface Stand { readonly at: Vec3; readonly across: Vec3; readonly up: Vec3 }
const square = new THREE.PlaneGeometry(1, 1);
/** One piece of paper in the set. The pieces of one person are laid on each other in order, however their joints bend. */
export class Piece {
  private readonly mesh = new THREE.Mesh<THREE.PlaneGeometry, THREE.Material>(square);
  constructor() {
    this.mesh.matrixAutoUpdate = this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
  }
  place({ seen, shadow, extent: { left, right, bottom, top } }: Print, { at, across, up }: Stand, order: number) {
    this.mesh.material = seen;
    this.mesh.customDepthMaterial = shadow;
    this.mesh.castShadow = shadow !== undefined;
    this.mesh.renderOrder = order;
    const [w, h, x, y] = [right - left, top - bottom, (left + right) / 2, (bottom + top) / 2];
    const middle = [0, 1, 2].map((i) => at[i]! + across[i]! * x + up[i]! * y) as unknown as Vec3;
    const out = new THREE.Vector3(...across).cross(new THREE.Vector3(...up)).normalize();
    this.mesh.matrix.set(across[0] * w, up[0] * h, out.x, middle[0], across[1] * w, up[1] * h, out.y, middle[1], across[2] * w, up[2] * h, out.z, middle[2], 0, 0, 0, 1);
    this.mesh.matrixWorldNeedsUpdate = true;
    return this.mesh;
  }
}
