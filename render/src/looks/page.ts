/** Runs inside headless Chrome and draws one proposed style. */
import * as THREE from "three";
import fontUrl from "../../assets/fonts/LilitaOne-Regular.ttf";
import { drawOverlay, FONT, type OverlayLook } from "../overlay.ts";
import { HEIGHT, WIDTH } from "../timing.ts";
import { flatStorybook } from "./flat-storybook.ts";
import type { LookName } from "./index.ts";
import { CAPTION_TIME } from "./moment.ts";
import { toyDiorama } from "./toy-diorama.ts";
import { voxelWorld } from "./voxel-world.ts";

const SETS: Record<Exclude<LookName, "flat-storybook">, (renderer: THREE.WebGLRenderer) => void> = {
  "voxel-world": voxelWorld, "toy-diorama": toyDiorama,
};
const CAPTIONS: Record<LookName, OverlayLook> = { "flat-storybook": "outlined", "voxel-world": "outlined", "toy-diorama": "paper" };

const drawLook = async (name: LookName) => {
  const output = document.createElement("canvas");
  output.width = WIDTH;
  output.height = HEIGHT;
  const g = output.getContext("2d")!;
  if (name === "flat-storybook") flatStorybook(g);
  else {
    const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(WIDTH, HEIGHT);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    SETS[name](renderer);
    g.drawImage(renderer.domElement, 0, 0);
  }
  drawOverlay(g, CAPTION_TIME, CAPTIONS[name]);
  return output.toDataURL("image/png").slice("data:image/png;base64,".length);
};

const font = new FontFace(FONT, `url(${fontUrl})`);
await font.load();
document.fonts.add(font);
Object.assign(window, { drawLook });
