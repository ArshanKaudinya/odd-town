/** Hand-painted surfaces in shades of grey, tinted by whatever colour a block has. Grey 170 leaves the colour as it is. */
import * as THREE from "three";
import { noise } from "../../geometry.ts";

type Paint = CanvasRenderingContext2D;
const SIZE = 512;
const LIGHT = "255,240,214";
const DARK = "44,22,58";
const grey = (value: number) => `rgb(${value},${value},${value})`;

const blotches = (g: Paint, count: number, strength: number, seed: number) => {
  for (let i = 0; i < count; i++) {
    const [x, y, r] = [noise(seed + i) * SIZE, noise(seed + i + 0.31) * SIZE, 24 + noise(seed + i + 0.67) * 96];
    const tone = noise(seed + i + 0.83) > 0.5 ? LIGHT : DARK;
    // Drawn at every edge it crosses, so the tiles join up.
    for (const dx of [-SIZE, 0, SIZE]) for (const dy of [-SIZE, 0, SIZE]) {
      if (x + dx + r < 0 || x + dx - r > SIZE || y + dy + r < 0 || y + dy - r > SIZE) continue;
      const spot = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      spot.addColorStop(0, `rgba(${tone},${strength})`);
      spot.addColorStop(1, `rgba(${tone},0)`);
      g.fillStyle = spot;
      g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }
};
const strokes = (g: Paint, count: number, alpha: number, seed: number) => {
  for (let i = 0; i < count; i++) {
    g.strokeStyle = `rgba(${noise(seed + i) > 0.5 ? LIGHT : DARK},${alpha})`;
    g.lineWidth = 1 + noise(seed + i + 0.2) * 3.5;
    const [x, y] = [30 + noise(seed + i + 0.4) * (SIZE - 130), 10 + noise(seed + i + 0.6) * (SIZE - 20)];
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 20, y + noise(seed + i + 0.8) * 12 - 6, x + 30 + noise(seed + i + 0.9) * 50, y + noise(seed + i + 0.1) * 8 - 4);
    g.stroke();
  }
};
const rows = (count: number, columns: number, draw: (x: number, y: number, w: number, h: number, seed: number) => void) => {
  const [w, h] = [SIZE / columns, SIZE / count];
  for (let row = 0; row < count; row++) for (let i = -1; i <= columns; i++) draw(i * w + (row % 2 ? w / 2 : 0), row * h, w, h, row * 17 + ((i + columns) % columns));
};

const PAINTERS = {
  brushed: (g) => { blotches(g, 18, 0.07, 3); strokes(g, 70, 0.06, 11); },
  plaster: (g) => { blotches(g, 26, 0.1, 5); strokes(g, 110, 0.07, 23); },
  bricks: (g) => {
    g.fillStyle = grey(226);
    g.fillRect(0, 0, SIZE, SIZE);
    rows(8, 4, (x, y, w, h, seed) => {
      g.fillStyle = grey(148 + noise(seed) * 40);
      g.beginPath();
      g.roundRect(x + 5, y + 5, w - 9, h - 9, 5);
      g.fill();
      g.fillStyle = `rgba(${LIGHT},0.2)`;
      g.fillRect(x + 11, y + 8, w - 26, 4);
      g.fillStyle = `rgba(${DARK},0.16)`;
      g.fillRect(x + 8, y + h - 12, w - 15, 6);
    });
    blotches(g, 12, 0.1, 7);
  },
  planks: (g) => {
    const h = SIZE / 6;
    for (let row = 0; row < 6; row++) {
      g.fillStyle = grey(156 + noise(row + 2) * 34);
      g.fillRect(0, row * h, SIZE, h);
      for (let line = 0; line < 7; line++) {
        const y = row * h + 8 + noise(row * 9 + line) * (h - 16);
        const sway = noise(row * 9 + line + 0.5) * 12 - 6;
        g.strokeStyle = `rgba(${DARK},${0.08 + noise(row + line * 3) * 0.14})`;
        g.lineWidth = 1 + noise(row * 5 + line) * 2;
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(SIZE / 3, y + sway, (SIZE * 2) / 3, y - sway, SIZE, y);
        g.stroke();
      }
      g.fillStyle = "rgba(36,18,40,0.75)";
      g.fillRect(0, row * h - 1.5, SIZE, 3.5);
      g.fillRect(noise(row + 40) * SIZE, row * h, 3.5, h);
    }
    blotches(g, 8, 0.07, 9);
  },
  shingles: (g) => {
    g.fillStyle = grey(96);
    g.fillRect(0, 0, SIZE, SIZE);
    for (let row = 8; row >= -1; row--) for (let i = -1; i < 9; i++) {
      const [x, y] = [i * 64 + (row % 2 ? 32 : 0), row * 64];
      const tile = new Path2D();
      tile.moveTo(x + 2, y - 20);
      tile.lineTo(x + 62, y - 20);
      tile.lineTo(x + 62, y + 34);
      tile.quadraticCurveTo(x + 32, y + 74, x + 2, y + 34);
      g.fillStyle = grey(142 + noise(((row + 8) % 8) * 13 + ((i + 8) % 8)) * 46);
      g.fill(tile);
      g.strokeStyle = "rgba(36,18,40,0.5)";
      g.lineWidth = 3;
      g.stroke(tile);
    }
  },
  wallpaper: (g) => {
    g.fillStyle = grey(176);
    for (let i = 0; i < 4; i++) g.fillRect(i * 128, 0, 64, SIZE);
    for (let row = 0; row < 4; row++) for (let i = 0; i < 4; i++) {
      const [x, y] = [i * 128 + (row % 2 ? 96 : 32), row * 128 + 64];
      g.fillStyle = grey(200);
      g.beginPath();
      g.moveTo(x, y - 20);
      g.quadraticCurveTo(x + 4, y - 4, x + 20, y);
      g.quadraticCurveTo(x + 4, y + 4, x, y + 20);
      g.quadraticCurveTo(x - 4, y + 4, x - 20, y);
      g.quadraticCurveTo(x - 4, y - 4, x, y - 20);
      g.fill();
    }
    blotches(g, 14, 0.06, 13);
  },
  cobbles: (g) => {
    g.fillStyle = grey(104);
    g.fillRect(0, 0, SIZE, SIZE);
    rows(8, 6, (x, y, w, h, seed) => {
      g.fillStyle = grey(150 + noise(seed + 5) * 44);
      g.beginPath();
      g.roundRect(x + 4, y + 4, w - 7, h - 7, 15);
      g.fill();
      g.fillStyle = `rgba(${LIGHT},0.18)`;
      g.beginPath();
      g.roundRect(x + 12, y + 9, w - 30, 9, 5);
      g.fill();
    });
    blotches(g, 12, 0.1, 15);
  },
  checks: (g) => {
    g.fillStyle = grey(206);
    for (let i = 0; i < 16; i++) if ((i + Math.floor(i / 4)) % 2) g.fillRect((i % 4) * 128, Math.floor(i / 4) * 128, 128, 128);
    g.strokeStyle = "rgba(36,18,40,0.32)";
    g.lineWidth = 3;
    for (let i = 0; i < 4; i++) { g.strokeRect(i * 128, -4, 128, SIZE + 8); g.strokeRect(-4, i * 128, SIZE + 8, 128); }
    blotches(g, 12, 0.08, 17);
  },
  boards: (g) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = grey(160 + noise(i + 60) * 26);
      g.fillRect(i * 64, 0, 64, SIZE);
      g.fillStyle = `rgba(${LIGHT},0.2)`;
      g.fillRect(i * 64 + 5, 0, 4, SIZE);
      g.fillStyle = "rgba(36,18,40,0.6)";
      g.fillRect(i * 64 - 1.5, 0, 4, SIZE);
    }
    strokes(g, 40, 0.06, 71);
    blotches(g, 10, 0.08, 73);
  },
  glazed: (g) => {
    g.fillStyle = grey(212);
    g.fillRect(0, 0, SIZE, SIZE);
    rows(8, 8, (x, y, w, h, seed) => {
      const left = x - (Math.round(y / h) % 2 ? w / 2 : 0);
      g.fillStyle = grey(158 + noise(seed + 80) * 26);
      g.beginPath();
      g.roundRect(left + 3, y + 3, w - 5, h - 5, 4);
      g.fill();
      g.fillStyle = `rgba(${LIGHT},0.4)`;
      g.fillRect(left + 10, y + 9, 18, 4);
    });
    blotches(g, 10, 0.08, 83);
  },
  tufts: (g) => {
    blotches(g, 24, 0.12, 19);
    for (let i = 0; i < 46; i++) {
      const [x, y] = [20 + noise(i) * (SIZE - 40), 24 + noise(i + 99) * (SIZE - 36)];
      g.strokeStyle = i % 3 ? "rgba(44,22,58,0.24)" : `rgba(${LIGHT},0.34)`;
      g.lineWidth = 4;
      for (const lean of [-8, 0, 8]) { g.beginPath(); g.moveTo(x + lean * 0.4, y); g.lineTo(x + lean, y - 13 - noise(i + lean) * 7); g.stroke(); }
    }
  },
  grit: (g) => {
    blotches(g, 26, 0.13, 27);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(${i % 3 ? DARK : LIGHT},${0.1 + noise(i) * 0.16})`;
      g.beginPath();
      g.ellipse(noise(i + 5) * SIZE, noise(i + 105) * SIZE, 1.5 + noise(i + 9) * 4, 1 + noise(i + 9) * 2.4, 0, 0, Math.PI * 2);
      g.fill();
    }
  },
  ripples: (g) => {
    blotches(g, 18, 0.1, 21);
    g.lineCap = "round";
    for (let i = 0; i < 26; i++) {
      const [x, y, w] = [20 + noise(i) * (SIZE - 150), 14 + noise(i + 99) * (SIZE - 28), 40 + noise(i + 7) * 60];
      g.strokeStyle = i % 4 ? `rgba(${LIGHT},0.5)` : `rgba(${DARK},0.2)`;
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + w / 4, y - 9, x + w / 2, y);
      g.quadraticCurveTo(x + (w * 3) / 4, y + 9, x + w, y);
      g.stroke();
    }
  },
} satisfies Record<string, (g: Paint) => void>;
export type Surface = keyof typeof PAINTERS;
/** How many metres one painted tile covers. */
export const TILE_METRES: Record<Surface, number> = { brushed: 1.6, plaster: 3.2, bricks: 1.7, planks: 1.5, boards: 1.5, glazed: 1.9, shingles: 1.7, wallpaper: 2.4, cobbles: 2.6, checks: 2.4, tufts: 3.4, grit: 2.8, ripples: 4 };

const textures = new Map<Surface, THREE.Texture>();
export const surfaceTexture = (surface: Surface) => {
  let texture = textures.get(surface);
  if (!texture) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE;
    const g = canvas.getContext("2d")!;
    g.fillStyle = grey(170);
    g.fillRect(0, 0, SIZE, SIZE);
    PAINTERS[surface](g);
    texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 4;
    textures.set(surface, texture);
  }
  return texture;
};
