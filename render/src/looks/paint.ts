/** Hand-painted surface textures, drawn in code so every asset is ours. */
export type Paint = CanvasRenderingContext2D;

export const random = (seed: number) => {
  let state = (seed * 2654435761) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let r = Math.imul(state ^ (state >>> 15), 1 | state);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
};

export const canvas = (width: number, height: number, draw: (g: Paint) => void) => {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  draw(c.getContext("2d")!);
  return c;
};

/** Moves a hex colour towards white (positive) or plum shadow (negative). */
export const tint = (hex: string, amount: number) => {
  const n = Number.parseInt(hex.slice(1), 16);
  const towards = amount > 0 ? [255, 246, 226] : [46, 24, 58];
  const k = Math.abs(amount);
  const channel = (shift: number, i: number) => Math.round(((n >> shift) & 255) * (1 - k) + towards[i]! * k);
  return `rgb(${channel(16, 0)},${channel(8, 1)},${channel(0, 2)})`;
};

export type Trace = (path: Path2D) => void;
export interface Outline { readonly ink: string; readonly line: number; /** Moves the lit area, leaving one hard shadow on the far side. */ readonly shade: readonly [number, number] }
export const outlined = (g: Paint, trace: Trace, color: string, { ink, line, shade }: Outline) => {
  const shape = new Path2D();
  trace(shape);
  g.fillStyle = color;
  g.fill(shape);
  const shadow = new Path2D();
  shadow.rect(-9, -9, 18, 18);
  shadow.addPath(shape, new DOMMatrix().translate(...shade));
  g.save();
  g.clip(shape);
  g.fillStyle = "rgba(62,24,92,0.26)";
  g.fill(shadow, "evenodd");
  g.restore();
  g.strokeStyle = ink;
  g.lineWidth = line;
  g.stroke(shape);
};

const SIZE = 512;
const blotches = (g: Paint, next: () => number, count: number, strength: number) => {
  for (let i = 0; i < count; i++) {
    const [x, y, r] = [next() * SIZE, next() * SIZE, 20 + next() * 90];
    const shade = g.createRadialGradient(x, y, 0, x, y, r);
    const ink = next() > 0.5 ? "255,240,210" : "50,24,70";
    shade.addColorStop(0, `rgba(${ink},${strength})`);
    shade.addColorStop(1, `rgba(${ink},0)`);
    g.fillStyle = shade;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
};
export const planks = (color: string, seed: number) => canvas(SIZE, SIZE, (g) => {
  const next = random(seed);
  const count = 6;
  const w = SIZE / count;
  for (let i = 0; i < count; i++) {
    g.fillStyle = tint(color, next() * 0.26 - 0.13);
    g.fillRect(i * w, 0, w, SIZE);
    for (let line = 0; line < 9; line++) {
      const x = i * w + 6 + next() * (w - 12);
      g.strokeStyle = `rgba(48,22,40,${0.1 + next() * 0.18})`;
      g.lineWidth = 1 + next() * 2;
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(x + next() * 12 - 6, SIZE / 3, x + next() * 12 - 6, (SIZE * 2) / 3, x, SIZE);
      g.stroke();
    }
    g.fillStyle = "rgba(40,18,40,0.65)";
    g.fillRect(i * w - 2, 0, 4, SIZE);
  }
});

export const roofTiles = (color: string, seed: number) => canvas(SIZE, SIZE, (g) => {
  const next = random(seed);
  g.fillStyle = tint(color, -0.4);
  g.fillRect(0, 0, SIZE, SIZE);
  const rows = 8;
  const h = SIZE / rows;
  const w = SIZE / 8;
  for (let row = -1; row <= rows; row++) for (let i = -1; i < 9; i++) {
    const x = i * w + (row % 2 ? w / 2 : 0);
    const y = row * h;
    g.fillStyle = tint(color, next() * 0.3 - 0.12);
    g.beginPath();
    g.moveTo(x + 2, y - 8);
    g.lineTo(x + w - 2, y - 8);
    g.lineTo(x + w - 2, y + h * 0.55);
    g.quadraticCurveTo(x + w / 2, y + h * 1.18, x + 2, y + h * 0.55);
    g.fill();
    g.strokeStyle = "rgba(40,16,50,0.55)";
    g.lineWidth = 3;
    g.stroke();
  }
});

export const cobbles = (color: string, seed: number, gap = tint(color, -0.45)) => canvas(SIZE, SIZE, (g) => {
  const next = random(seed);
  g.fillStyle = gap;
  g.fillRect(0, 0, SIZE, SIZE);
  const cells = 7;
  const s = SIZE / cells;
  const stones = Array.from({ length: cells * cells }, (_, i) => ({
    x: (i % cells) * s + (Math.floor(i / cells) % 2 ? s / 2 : 0), y: Math.floor(i / cells) * s, w: s * (0.84 + next() * 0.1), h: s * (0.8 + next() * 0.13), tone: next() * 0.34 - 0.14, turn: next() * 0.16 - 0.08,
  }));
  for (const { x, y, w, h, tone, turn } of stones) for (const wrap of [0, -SIZE]) {
    g.save();
    g.translate(x + wrap + s / 2, y + s / 2);
    g.rotate(turn);
    g.fillStyle = tint(color, tone);
    g.beginPath();
    g.roundRect(-w / 2, -h / 2, w, h, s * 0.3);
    g.fill();
    g.strokeStyle = "rgba(255,244,222,0.3)";
    g.lineWidth = 4;
    g.beginPath();
    g.arc(-w * 0.1, h * 0.02, w * 0.33, Math.PI * 1.05, Math.PI * 1.6);
    g.stroke();
    g.restore();
  }
  blotches(g, next, 10, 0.1);
});

/** Grey speckle used as a height map for stone, felt and cardboard. */
export const grit = (seed: number, scale: number) => canvas(SIZE, SIZE, (g) => {
  const next = random(seed);
  g.fillStyle = "#808080";
  g.fillRect(0, 0, SIZE, SIZE);
  for (let i = 0; i < 2600; i++) {
    const v = Math.round(next() * 255);
    g.fillStyle = `rgba(${v},${v},${v},0.16)`;
    const r = (0.4 + next() * next() * 5) * scale;
    g.beginPath();
    g.ellipse(next() * SIZE, next() * SIZE, r * (1 + next()), r, next() * 3, 0, 7);
    g.fill();
  }
});
