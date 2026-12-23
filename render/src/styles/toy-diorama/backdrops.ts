/** The sheet of card that curves around the back of a set, painted for the hour. Indoors it is the dim room beyond the open box. */
import * as THREE from "three";
import type { SkyDesign } from "../../design/place.ts";
import { noise } from "../../geometry.ts";
import { blank, textureOf } from "./canvas.ts";
import type { Hour } from "./hour.ts";
import { darker, lighter, mix, PAPER } from "./ink.ts";
import { BACKGROUND, plain } from "./shading.ts";

const [WIDE, HIGH] = [2048, 1024];
/** It is always out of focus, so half of that is sharp enough. */
const SHRUNK = 0.5;
const RADIUS = 42;
const HEIGHT = 58;
/** Most of the picture's sky is painted by this height; the rest of the sheet only shows when a giant is filmed from below. */
const PAINTED = 24;
const pixels = (metres: number) => (metres / HEIGHT) * HIGH;
type Paint = CanvasRenderingContext2D;

const wash = (g: Paint, stops: readonly (readonly [number, string])[]) => {
  const fade = g.createLinearGradient(0, HIGH, 0, HIGH - pixels(PAINTED));
  for (const [at, color] of stops) fade.addColorStop(at, color);
  g.fillStyle = fade;
  g.fillRect(0, 0, WIDE, HIGH);
};
/** Broad dry strokes, as a wide brush leaves them. */
const brushed = (g: Paint, count: number, colors: readonly string[], alpha: number, seed: number) => {
  g.lineCap = "round";
  for (let i = 0; i < count; i++) {
    const [x, y] = [noise(seed + i) * WIDE, HIGH - noise(seed + i + 0.4) ** 1.3 * pixels(PAINTED * 1.4)];
    const length = 60 + noise(seed + i + 0.7) * 220;
    const color = colors[i % colors.length]!;
    for (let hair = 0; hair < 7; hair++) {
      const offset = (hair - 3) * 2.4;
      g.globalAlpha = alpha * (0.3 + noise(seed + i * 9 + hair) * 0.7);
      g.strokeStyle = color;
      g.lineWidth = 1 + noise(seed + i * 7 + hair) * 3;
      g.beginPath();
      g.moveTo(x + noise(i + hair) * 24, y + offset);
      g.quadraticCurveTo(x + length / 2, y + offset - 6 + noise(seed + i) * 12, x + length - noise(i * 3 + hair) * 30, y + offset + 3);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
};
const dabs = (g: Paint, count: number, color: string, [small, large]: readonly [number, number], alpha: number, seed: number, highest = PAINTED * 1.8) => {
  g.fillStyle = color;
  for (let i = 0; i < count; i++) {
    g.globalAlpha = alpha * (0.3 + noise(seed + i + 0.6) * 0.7);
    g.beginPath();
    g.arc(noise(seed + i) * WIDE, HIGH - noise(seed + i + 0.3) * pixels(highest), small + noise(seed + i + 0.8) ** 3 * (large - small), 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
};
const sponged = (g: Paint, color: string, seed: number, alpha = 0.1) => {
  for (let i = 0; i < 26; i++) {
    const [x, y, r] = [noise(seed + i) * WIDE, HIGH - pixels(4 + noise(seed + i + 0.5) * 16), 40 + noise(seed + i + 0.2) * 90];
    const spot = g.createRadialGradient(x, y, 0, x, y, r);
    spot.addColorStop(0, color);
    spot.addColorStop(1, `${color}00`);
    g.globalAlpha = alpha + noise(seed + i + 0.9) * alpha;
    g.fillStyle = spot;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.globalAlpha = 1;
};
/** The hard glints of a crumpled, see-through sheet. */
const crinkled = (g: Paint, seed: number) => {
  for (let i = 0; i < 110; i++) {
    const [x, y, r] = [noise(seed + i) * WIDE, HIGH - noise(seed + i + 0.5) * pixels(PAINTED * 1.3), 20 + noise(seed + i + 0.2) * 70];
    const angle = noise(seed + i + 0.7) * 6;
    g.globalAlpha = 0.05 + noise(seed + i + 0.4) * 0.13;
    g.fillStyle = i % 3 ? "#d6fbff" : "#0d4f86";
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
    g.lineTo(x + Math.cos(angle + 0.35) * r * 1.5, y + Math.sin(angle + 0.35) * r * 1.5);
    g.fill();
  }
  g.globalAlpha = 1;
};
/** The rest of the room at night: warm, dark and far out of focus. */
const roomBeyond = (g: Paint) => {
  wash(g, [[0, "#4a2c26"], [0.5, "#35202c"], [1, "#22162a"]]);
  dabs(g, 26, "#ffb765", [10, 30], 0.35, 7);
};

const SKIES: Record<Hour, (g: Paint, sky: SkyDesign) => void> = {
  indoors: roomBeyond, "evening indoors": roomBeyond,
  day: (g, { top, low }) => { wash(g, [[0, lighter(low, 0.45)], [0.35, low], [1, top]]); brushed(g, 150, [PAPER, low, top], 0.13, 3); },
  sunset: (g, { top, low }) => { wash(g, [[0, "#ffd9a0"], [0.25, low], [0.55, mix(low, top, 0.45)], [1, top]]); brushed(g, 190, ["#ffe3b8", "#f58f7c", "#8b63ad"], 0.18, 13); },
  night: (g, { top, low }) => { wash(g, [[0, low], [0.45, mix(low, top, 0.6)], [1, top]]); brushed(g, 110, [low, "#141d4f"], 0.13, 23); dabs(g, 260, "#fff4cf", [0.8, 2.4], 0.7, 29); },
  storm: (g, { top, low }) => { wash(g, [[0, low], [0.5, mix(low, top, 0.6)], [1, top]]); sponged(g, darker(top, 0.25), 33, 0.3); brushed(g, 220, [low, darker(top, 0.2)], 0.17, 37); },
  space: (g, { top, low }) => { wash(g, [[0, low], [0.6, top], [1, top]]); sponged(g, "#7a3f9e", 43, 0.2); sponged(g, "#2f6fae", 47, 0.16); dabs(g, 900, "#fff8e4", [0.6, 2.8], 0.9, 53); },
  underwater: (g, { top, low }) => { wash(g, [[0, mix(low, top, 0.5)], [0.4, low], [1, lighter(low, 0.3)]]); crinkled(g, 61); },
};

export const backdropFor = (hour: Hour, sky: SkyDesign) => {
  const { canvas, g } = blank(WIDE * SHRUNK, HIGH * SHRUNK);
  g.scale(SHRUNK, SHRUNK);
  SKIES[hour](g, sky);
  const map = textureOf(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.MirroredRepeatWrapping;
  const sheet = new THREE.CylinderGeometry(RADIUS, RADIUS, HEIGHT, 64, 1, true).translate(0, HEIGHT / 2 - 0.7, 0);
  const uv = sheet.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 4);
  /** Lit from the front and below, so it is brightest behind the set. */
  const mesh = new THREE.Mesh(sheet, plain({ map: { value: map } }, "uniform sampler2D map; void main() { gl_FragColor = vec4(exposed(texture2D(map, at).rgb * 1.02), 1.0); }", { side: THREE.BackSide }));
  mesh.renderOrder = BACKGROUND;
  return mesh;
};
