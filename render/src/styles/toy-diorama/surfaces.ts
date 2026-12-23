/** What a model maker has in the drawer, painted in greys and tinted by whatever colour a block has. Grey 128 leaves the colour as it is. */
import * as THREE from "three";
import { noise } from "../../geometry.ts";

type Paint = CanvasRenderingContext2D;
const SIZE = 512;
const grey = (value: number, alpha = 1) => { const v = Math.round(value); return `rgba(${v},${v},${v},${alpha})`; };

/** Draws at every edge a mark crosses, so that tiles join up. */
const wrapped = (g: Paint, x: number, y: number, reach: number, draw: () => void) => {
  for (const dx of [-SIZE, 0, SIZE]) for (const dy of [-SIZE, 0, SIZE]) {
    if (x + dx + reach < 0 || x + dx - reach > SIZE || y + dy + reach < 0 || y + dy - reach > SIZE) continue;
    g.save();
    g.translate(x + dx, y + dy);
    draw();
    g.restore();
  }
};
const clouded = (g: Paint, count: number, strength: number, seed: number) => {
  for (let i = 0; i < count; i++) {
    const r = 40 + noise(seed + i + 0.67) * 110;
    wrapped(g, noise(seed + i) * SIZE, noise(seed + i + 0.31) * SIZE, r, () => {
      const spot = g.createRadialGradient(0, 0, 0, 0, 0, r);
      const tone = noise(seed + i + 0.83) > 0.5 ? 255 : 0;
      spot.addColorStop(0, grey(tone, strength));
      spot.addColorStop(1, grey(tone, 0));
      g.fillStyle = spot;
      g.fillRect(-r, -r, r * 2, r * 2);
    });
  }
};
const specks = (g: Paint, count: number, [small, large]: readonly [number, number], alpha: number, seed: number) => {
  for (let i = 0; i < count; i++) {
    const r = small + noise(seed + i + 0.2) ** 2 * (large - small);
    wrapped(g, noise(seed + i) * SIZE, noise(seed + i + 0.5) * SIZE, r * 2, () => {
      g.fillStyle = grey(noise(seed + i + 0.7) > 0.5 ? 255 : 0, alpha * (0.4 + noise(seed + i + 0.9) * 0.6));
      g.beginPath();
      g.ellipse(0, 0, r * (1 + noise(seed + i + 0.3)), r, noise(seed + i + 0.6) * 3, 0, 7);
      g.fill();
    });
  }
};
/** Long marks of a brush or a saw, along x. */
const streaks = (g: Paint, count: number, alpha: number, width: number, seed: number) => {
  for (let i = 0; i < count; i++) {
    const y = noise(seed + i + 0.4) * SIZE;
    const sway = (noise(seed + i + 0.6) - 0.5) * 16;
    wrapped(g, SIZE / 2, y, SIZE / 2, () => {
      g.strokeStyle = grey(noise(seed + i) > 0.5 ? 255 : 0, alpha * (0.3 + noise(seed + i + 0.8) * 0.7));
      g.lineWidth = 0.6 + noise(seed + i + 0.2) * width;
      g.beginPath();
      g.moveTo(-SIZE / 2, 0);
      g.bezierCurveTo(-SIZE / 6, sway, SIZE / 6, -sway, SIZE / 2, 0);
      g.stroke();
    });
  }
};
const knots = (g: Paint, seed: number) => {
  for (let i = 0; i < 2; i++) wrapped(g, noise(seed + i) * SIZE, noise(seed + i + 0.5) * SIZE, 60, () => {
    for (let ring = 6; ring > 0; ring--) { g.strokeStyle = grey(0, 0.1 + 0.02 * (6 - ring)); g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, ring * 8, ring * 3.4, 0, 0, 7); g.stroke(); }
  });
};
const seams = (g: Paint, rows: number, joints: boolean) => {
  const h = SIZE / rows;
  for (let row = 0; row < rows; row++) {
    g.fillStyle = grey(noise(row + 2) > 0.5 ? 255 : 0, noise(row + 9) * 0.12);
    g.fillRect(0, row * h, SIZE, h);
    g.fillStyle = grey(0, 0.5);
    g.fillRect(0, row * h, SIZE, 4);
    g.fillStyle = grey(255, 0.22);
    g.fillRect(0, row * h + 4, SIZE, 3);
    if (!joints) continue;
    g.fillStyle = grey(0, 0.45);
    g.fillRect(Math.round(noise(row + 40) * SIZE), row * h, 4, h);
  }
};
const laid = (g: Paint, rows: number, columns: number, gap: number, corner: number, mortar: number, spread: number) => {
  g.fillStyle = grey(mortar);
  g.fillRect(0, 0, SIZE, SIZE);
  const [w, h] = [SIZE / columns, SIZE / rows];
  for (let row = 0; row < rows; row++) for (let i = -1; i <= columns; i++) {
    const seed = row * 17 + ((i + columns) % columns);
    const x = i * w + (row % 2 ? w / 2 : 0);
    g.fillStyle = grey(128 + (noise(seed) - 0.5) * spread);
    g.beginPath();
    g.roundRect(x + gap / 2, row * h + gap / 2, w - gap, h - gap, corner);
    g.fill();
    g.fillStyle = grey(255, 0.13);
    g.beginPath();
    g.roundRect(x + gap, row * h + gap, w - gap * 2.4, Math.min(7, h * 0.14), 4);
    g.fill();
  }
};

/** `tile` is how many metres one painting covers, `gloss` how much the lamp glints on it, and `relief` how strongly the light catches its marks. */
interface Finish { readonly paint: (g: Paint) => void; readonly tile: number; readonly gloss: number; readonly relief: number }
const finish = (tile: number, gloss: number, relief: number, paint: Finish["paint"]): Finish => ({ tile, gloss, relief, paint });
export const SURFACES = {
  painted: finish(1.6, 0.2, 0.5, (g) => { clouded(g, 12, 0.05, 3); streaks(g, 150, 0.05, 2.4, 11); specks(g, 90, [0.6, 1.8], 0.1, 5); }),
  card: finish(1.2, 0.03, 0.35, (g) => { clouded(g, 10, 0.05, 8); specks(g, 1500, [0.5, 1.7], 0.06, 31); }),
  timber: finish(1.3, 0.14, 0.6, (g) => { clouded(g, 8, 0.08, 9); streaks(g, 120, 0.2, 3.2, 21); knots(g, 4); }),
  planks: finish(2.2, 0.16, 0.6, (g) => { streaks(g, 130, 0.17, 3, 41); knots(g, 7); seams(g, 8, true); }),
  foam: finish(0.8, 0, 0.9, (g) => { specks(g, 1500, [2, 9], 0.3, 51); }),
  cotton: finish(1.6, 0, 0.5, (g) => { clouded(g, 26, 0.09, 61); specks(g, 260, [3, 14], 0.04, 63); }),
  clay: finish(1.5, 0.12, 0.9, (g) => { clouded(g, 24, 0.13, 71); specks(g, 240, [2, 12], 0.07, 73); }),
  felt: finish(1.5, 0, 0.7, (g) => { clouded(g, 14, 0.07, 81); specks(g, 3200, [0.7, 2.6], 0.16, 83); }),
  sanded: finish(1.8, 0.02, 0.7, (g) => { clouded(g, 18, 0.1, 91); specks(g, 3600, [0.5, 2], 0.28, 93); }),
  shingles: finish(1.6, 0.05, 0.5, (g) => { laid(g, 7, 6, 5, 3, 66, 54); specks(g, 700, [0.5, 1.6], 0.08, 101); }),
  bricks: finish(1.7, 0.03, 0.4, (g) => { laid(g, 10, 5, 7, 4, 156, 30); specks(g, 900, [0.5, 1.6], 0.09, 111); clouded(g, 10, 0.05, 113); }),
  cobbles: finish(2.5, 0.12, 0.5, (g) => { laid(g, 8, 6, 9, 18, 74, 44); clouded(g, 12, 0.07, 121); }),
  tiles: finish(2.4, 0.3, 0.3, (g) => {
    for (let i = 0; i < 16; i++) { g.fillStyle = grey((i + Math.floor(i / 4)) % 2 ? 152 : 112); g.fillRect((i % 4) * 128, Math.floor(i / 4) * 128, 128, 128); }
    for (let i = 0; i < 4; i++) { g.fillStyle = grey(70, 0.8); g.fillRect(i * 128, 0, 4, SIZE); g.fillRect(0, i * 128, SIZE, 4); }
    clouded(g, 10, 0.05, 131);
  }),
  resin: finish(4.5, 0.9, 1.0, (g) => {
    clouded(g, 30, 0.12, 141);
    g.lineCap = "round";
    for (let i = 0; i < 46; i++) {
      const w = 40 + noise(i + 7) * 80;
      wrapped(g, noise(i) * SIZE, noise(i + 99) * SIZE, w, () => {
        g.strokeStyle = grey(i % 3 ? 255 : 0, i % 3 ? 0.2 : 0.12);
        g.lineWidth = 3 + noise(i + 3) * 5;
        g.beginPath();
        g.moveTo(-w / 2, 0);
        g.quadraticCurveTo(-w / 4, -9, 0, 0);
        g.quadraticCurveTo(w / 4, 9, w / 2, 0);
        g.stroke();
      });
    }
  }),
  wallpaper: finish(2.1, 0.02, 0.0, (g) => {
    for (let row = 0; row < 8; row++) for (let i = 0; i < 8; i++) {
      const [x, y] = [i * 64 + 32, row * 64 + 32];
      const large = (i + row) % 2 === 0;
      g.fillStyle = grey(large ? 146 : 114);
      g.beginPath();
      for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2 + (large ? 0 : Math.PI / 4); g.moveTo(x, y); g.ellipse(x + Math.cos(a) * 10, y + Math.sin(a) * 10, large ? 11 : 6, large ? 6 : 3.5, a, 0, 7); }
      g.fill();
    }
    specks(g, 800, [0.5, 1.5], 0.05, 151);
  }),
} satisfies Record<string, Finish>;
export type Surface = keyof typeof SURFACES;

/** Lights every mark from the upper left, so that grain and joints look carved without any work for the lens. */
const raised = (g: Paint, relief: number) => {
  const image = g.getImageData(0, 0, SIZE, SIZE);
  const flat = Uint8ClampedArray.from({ length: SIZE * SIZE }, (_, i) => image.data[i * 4]!);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = y * SIZE + x;
    const uphill = flat[((y + SIZE - 1) % SIZE) * SIZE + ((x + SIZE - 1) % SIZE)]!;
    image.data.fill(flat[i]! + (flat[i]! - uphill) * relief, i * 4, i * 4 + 3);
  }
  g.putImageData(image, 0, 0);
};
const textures = new Map<Surface, THREE.Texture>();
export const surfaceTexture = (surface: Surface) => {
  let texture = textures.get(surface);
  if (!texture) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE;
    const g = canvas.getContext("2d", { willReadFrequently: true })!;
    g.fillStyle = grey(128);
    g.fillRect(0, 0, SIZE, SIZE);
    SURFACES[surface].paint(g);
    raised(g, SURFACES[surface].relief);
    texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 2;
    textures.set(surface, texture);
  }
  return texture;
};
