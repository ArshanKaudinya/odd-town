/** Runs inside headless Chrome and draws any style that needs a 3D engine. */
import * as THREE from "three";
import dejavuUrl from "../../assets/fonts/DejaVuSans-Bold.ttf";
import lilitaUrl from "../../assets/fonts/LilitaOne-Regular.ttf";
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
import type { Drawing } from "./browser-style.ts";
import type { BrowserStyle } from "../style-names.ts";

interface Design { readonly physique: Physique; readonly manner: Manner; readonly overlay: OverlayLook; /** The style smooths edges in a picture of its own, so the page keeps no second one for it. */ readonly smoothsEdges?: true; readonly open: (renderer: THREE.WebGLRenderer) => (staged: Staged) => Drawing }
const DESIGNS: Record<BrowserStyle, Design> = {
  "cartoon-3d": { physique: CARTOON_PHYSIQUE, manner: CARTOON_MANNER, overlay: "bold", open: createCartoonWorld },
  "blocky-toon": { physique: BLOCKY_PHYSIQUE, manner: BLOCKY_MANNER, overlay: "bold", open: createBlockyWorld },
  "toy-diorama": { physique: TOY_PHYSIQUE, manner: TOY_MANNER, overlay: "paper", smoothsEdges: true, open: createToyWorld },
};

const load = (style: BrowserStyle, production: Production) => {
  const { physique, manner, overlay, smoothsEdges, open } = DESIGNS[style];
  const renderer = new THREE.WebGLRenderer({ antialias: !smoothsEdges, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(WIDTH, HEIGHT);
  const output = document.createElement("canvas");
  output.width = WIDTH;
  output.height = HEIGHT;
  const g = output.getContext("2d")!;
  const director = createDirector(production, physique, manner);
  const drawOverlay = createOverlay(production, overlay);
  const draw = open(renderer);
  const drawFrame = (frame: number) => {
    const staged = director.stageAt(frame / FPS);
    const { tint } = draw(staged);
    g.drawImage(renderer.domElement, 0, 0);
    applyTint(g, tint);
    drawOverlay(g, staged);
    return output.toDataURL("image/jpeg", 0.95).slice("data:image/jpeg;base64,".length);
  };
  const gl = renderer.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  Object.assign(window, { drawFrame });
  return info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "unknown";
};

await Promise.all([[PAPER_FONT, lilitaUrl], [BOLD_FONT, dejavuUrl]].map(async ([name, url]) => {
  const font = new FontFace(name!, `url(${url})`);
  document.fonts.add(await font.load());
}));
Object.assign(window, { load });
