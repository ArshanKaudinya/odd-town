/** Runs inside headless Chrome and draws any style that needs a 3D engine. */
import * as THREE from "three";
import dejavuUrl from "../../assets/fonts/DejaVuSans-Bold.ttf";
import lilitaUrl from "../../assets/fonts/LilitaOne-Regular.ttf";
import { COVER } from "../cover.ts";
import { createDirector, type Staged } from "../director.ts";
import { applyTint, BOLD_FONT, createOverlay, PAPER_FONT, type OverlayLook } from "../overlay.ts";
import type { Manner } from "../manner.ts";
import type { Physique } from "../pose.ts";
import type { Production } from "../production.ts";
import { FPS, HEIGHT, WIDTH } from "../timing.ts";
import { BLOCKY_PHYSIQUE } from "./blocky-toon/figure.ts";
import { BLOCKY_MANNER } from "./blocky-toon/manner.ts";
import { createBlockyWorld } from "./blocky-toon/world.ts";
import { CARTOON_PHYSIQUE } from "./cartoon-3d/body.ts";
import { CARTOON_MANNER } from "./cartoon-3d/manner.ts";
import { createCartoonWorld } from "./cartoon-3d/world.ts";
import { TOY_PHYSIQUE } from "./toy-diorama/bodies.ts";
import { TOY_MANNER } from "./toy-diorama/manner.ts";
import { createToyWorld } from "./toy-diorama/world.ts";
import { VOXEL_PHYSIQUE } from "./voxel-world/figure.ts";
import { VOXEL_MANNER } from "./voxel-world/manner.ts";
import { createVoxelWorld } from "./voxel-world/world.ts";
import type { Drawing } from "./browser-style.ts";
import { makeShadowsThrifty } from "./thrifty-shadows.ts";
import type { BrowserStyle } from "../style-names.ts";

interface Design {
  readonly physique: Physique;
  readonly manner: Manner;
  readonly overlay: OverlayLook;
  /** The style draws into a picture of its own and only hands over the finished one, so the page keeps no buffers for depth and smooth edges. */
  readonly bringsPicture?: true;
  readonly open: (renderer: THREE.WebGLRenderer) => (staged: Staged) => Drawing;
}
const DESIGNS: Record<BrowserStyle, Design> = {
  "cartoon-3d": { physique: CARTOON_PHYSIQUE, manner: CARTOON_MANNER, overlay: "bold", open: createCartoonWorld },
  "blocky-toon": { physique: BLOCKY_PHYSIQUE, manner: BLOCKY_MANNER, overlay: "bold", open: createBlockyWorld },
  "voxel-world": { physique: VOXEL_PHYSIQUE, manner: VOXEL_MANNER, overlay: "bold", open: createVoxelWorld },
  "toy-diorama": { physique: TOY_PHYSIQUE, manner: TOY_MANNER, overlay: "paper", bringsPicture: true, open: createToyWorld },
};

/** Whatever stands in front hides what is behind it, and hidden parts cost nothing if they come later. */
interface InOrder { readonly groupOrder: number; readonly renderOrder: number; readonly z: number; readonly id: number }
const nearestFirst = (a: InOrder, b: InOrder) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id;

/** Reads a finished picture out of the graphics engine, which costs a tenth of drawing it on a canvas. The engine counts its rows from the bottom. */
const createReader = (gl: WebGLRenderingContext | WebGL2RenderingContext) => {
  const upsideDown = new Uint8Array(WIDTH * HEIGHT * 4);
  const picture = new ImageData(WIDTH, HEIGHT);
  const row = WIDTH * 4;
  return () => {
    gl.readPixels(0, 0, WIDTH, HEIGHT, gl.RGBA, gl.UNSIGNED_BYTE, upsideDown);
    for (let y = 0; y < HEIGHT; y++) picture.data.set(upsideDown.subarray(y * row, (y + 1) * row), (HEIGHT - 1 - y) * row);
    return picture;
  };
};

const load = (style: BrowserStyle, production: Production) => {
  const { physique, manner, overlay, bringsPicture, open } = DESIGNS[style];
  const renderer = new THREE.WebGLRenderer({ antialias: !bringsPicture, depth: !bringsPicture, preserveDrawingBuffer: true });
  makeShadowsThrifty();
  renderer.setOpaqueSort(nearestFirst);
  renderer.setPixelRatio(1);
  renderer.setSize(WIDTH, HEIGHT);
  const gl = renderer.getContext();
  const output = document.createElement("canvas");
  output.width = WIDTH;
  output.height = HEIGHT;
  const g = output.getContext("2d", { willReadFrequently: true })!;
  const director = createDirector(production, physique, manner);
  const readPicture = createReader(gl);
  const drawOverlay = createOverlay(production, overlay);
  const draw = open(renderer);
  const drawFrame = (index: number) => {
    const isCover = index === COVER;
    const frame = isCover ? director.coverFrame() : index;
    const staged = director.stageAt(frame / FPS);
    const { tint } = draw(staged);
    g.putImageData(readPicture(), 0, 0);
    applyTint(g, tint);
    drawOverlay(g, staged, isCover);
    const picture = output.toDataURL("image/jpeg", 1).slice("data:image/jpeg;base64,".length);
    if (gl.isContextLost()) throw new Error(`the graphics engine was lost while drawing frame ${frame}`);
    return picture;
  };
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  Object.assign(window, { drawFrame });
  return info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "unknown";
};

await Promise.all([[PAPER_FONT, lilitaUrl], [BOLD_FONT, dejavuUrl]].map(async ([name, url]) => {
  const font = new FontFace(name!, `url(${url})`);
  document.fonts.add(await font.load());
}));
Object.assign(window, { load });
