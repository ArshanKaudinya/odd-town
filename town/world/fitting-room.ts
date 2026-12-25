/** Somebody on their own, for choosing how they look and for the small pictures of their face. */
import * as THREE from "three";
import { COLORS } from "../../render/src/colors.ts";
import { house } from "../../render/src/design/ready-made.ts";
import type { Character } from "../../render/src/story-spec.ts";
import type { House } from "../src/residents.ts";
import { HOUSE_WIDTH } from "../src/street.ts";
import { passing } from "./acting.ts";
import { createFigure, type Figure } from "./figure.ts";
import { discard, fromBlocks, setLineScale, Solids } from "./solids.ts";

const standing = (look: Character, x: number, z: number, t: number, action: "stand" | "wave") => passing({ look }, { x, z, inside: false }, { t, action, mood: action === "wave" ? "delighted" : "happy", since: 9 }).performers[0]!;
const lights = (strength: number) => { const sun = new THREE.DirectionalLight("#fff1d6", strength); return { sun, fill: new THREE.HemisphereLight("#e6dccb", "#c9a58d", 1.6) }; };

export const openFittingRoom = (host: HTMLElement) => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.createElement("canvas");
  Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", touchAction: "pan-y", cursor: "grab" });
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Your resident in front of the house");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  host.append(canvas);
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const room = new THREE.Scene();
  room.background = new THREE.Color("#c9e0d8");
  const lens = new THREE.PerspectiveCamera(26, 1.6, 0.1, 80);
  const { sun, fill } = lights(2.9);
  sun.position.set(-7, 12, 12); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 });
  room.add(sun, fill, new Solids().tube("#9dbb68", [7, 7, 0.5], [0, -0.26, -1.4], { sides: 48 }).box("#cbb797", [9, 0.05, 2.6], [0, 0.01, 0.7], { bare: true }).done());

  let who: { readonly key: string; readonly look: Character; readonly figure: Figure } | undefined;
  let home: { readonly key: string; readonly root: THREE.Object3D } | undefined;
  let changedAt = 0;
  let [turned, wanted] = [0, 0];
  let dragged: number | undefined;
  let running = 0;
  const frame = (at: number) => {
    running = requestAnimationFrame(frame);
    if (!who || !host.clientWidth || document.hidden) return;
    const since = (at - changedAt) / 1000;
    const { pose } = standing(who.look, 1.05, 0.7, (at / 1000) % 3600, "wave");
    turned += (wanted - turned) * 0.2;
    if (dragged === undefined) wanted *= 0.97;
    const pop = still ? 0 : Math.exp(-since * 6) * Math.cos(since * 20);
    who.figure.pose({ ...pose, yaw: turned + 0.08, size: pose.size * (1 - pop * 0.12) });
    renderer.render(room, lens);
  };
  const resize = () => {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    lens.aspect = width / height;
    lens.position.set(1.5, 1.9, 9.6); lens.lookAt(-0.1, 1.42, 0);
    lens.updateProjectionMatrix();
  };
  const sizes = new ResizeObserver(resize);
  sizes.observe(host);
  resize();
  canvas.onpointerdown = (event) => { dragged = event.clientX; canvas.setPointerCapture(event.pointerId); };
  canvas.onpointermove = (event) => { if (dragged !== undefined) { wanted += (event.clientX - dragged) * 0.014; dragged = event.clientX; } };
  canvas.onpointerup = canvas.onpointercancel = () => { dragged = undefined; };
  running = requestAnimationFrame(frame);
  return {
    show: (look: Character, { wall, roof, sign }: House) => {
      const [lookKey, homeKey] = [JSON.stringify(look), [wall, roof, sign].join()];
      if (who?.key !== lookKey) { if (who) discard(who.figure.root); who = { key: lookKey, look, figure: createFigure({ character: look }) }; room.add(who.figure.root); changedAt = performance.now(); }
      if (home?.key !== homeKey) { if (home) discard(home.root); home = { key: homeKey, root: fromBlocks(house({ wall: COLORS[wall], roof: COLORS[roof], width: HOUSE_WIDTH, height: 3.4, text: sign })) }; home.root.position.set(-0.9, 0, -3); room.add(home.root); }
    },
    close: () => { cancelAnimationFrame(running); sizes.disconnect(); discard(room); renderer.dispose(); canvas.remove(); },
  };
};
export type FittingRoom = ReturnType<typeof openFittingRoom>;

const FACE_PIXELS = 144;
const FACE_LINE = 0.0014;
const faces = new Map<string, string>();
let booth: { readonly renderer: THREE.WebGLRenderer; readonly room: THREE.Scene; readonly lens: THREE.PerspectiveCamera } | undefined;
/** A small picture of somebody's face, as an address for an image. */
export const faceOf = (look: Character): string => {
  const key = JSON.stringify({ ...look, id: "" });
  const known = faces.get(key);
  if (known) return known;
  if (!booth) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1); renderer.setSize(FACE_PIXELS, FACE_PIXELS, false); renderer.setClearColor(0, 0);
    const { sun, fill } = lights(2.45);
    sun.position.set(-3, 5, 6);
    booth = { renderer, room: new THREE.Scene().add(sun, fill), lens: new THREE.PerspectiveCamera(20, 1, 0.1, 60) };
  }
  const { role, pose } = standing(look, 0, 0, 3.1, "stand");
  const figure = createFigure(role);
  figure.pose({ ...pose, yaw: 0.3, size: 1 });
  booth.room.add(figure.root);
  const height = role.alive ? 1.45 : 1.62;
  booth.lens.position.set(0, height + 0.2, 3.7); booth.lens.lookAt(0, height, 0);
  const restore = setLineScale(FACE_LINE);
  booth.renderer.render(booth.room, booth.lens);
  restore();
  discard(figure.root);
  const picture = booth.renderer.domElement.toDataURL("image/png");
  faces.set(key, picture);
  return picture;
};
