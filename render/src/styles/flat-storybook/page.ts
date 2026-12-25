/** What a page starts with, before anything stands on it: the sky or the wall, the land behind, and the ground. */
import { createCanvas, type Canvas } from "@napi-rs/canvas";
import type { GroundDesign } from "../../design/place.ts";
import { clamp, noise, type Vec2 } from "../../geometry.ts";
import type { Backdrop, Sky } from "../../story-spec.ts";
import { HEIGHT, WIDTH } from "../../timing.ts";
import { cornered, drawn, type Pen } from "./brush.ts";
import type { Light, Palettes } from "./dusk.ts";
import type { Lens } from "./lens.ts";
import { brightness, mixed, seeThrough } from "./tones.ts";

/** The page is painted past its edges, because the camera may tilt. */
export const BLEED = 420;
const LEFT = -BLEED;
const ACROSS = WIDTH + 2 * BLEED;
const BELOW = HEIGHT + BLEED;

const GLOW_SIZE = 256;
const glows = new Map<string, Canvas>();
/** Soft light, to be added to whatever is behind it. */
export const glowOf = (color: string): Canvas => {
  let glow = glows.get(color);
  if (!glow) {
    glows.set(color, (glow = createCanvas(GLOW_SIZE, GLOW_SIZE)));
    const pen = glow.getContext("2d");
    const fade = pen.createRadialGradient(GLOW_SIZE / 2, GLOW_SIZE / 2, 0, GLOW_SIZE / 2, GLOW_SIZE / 2, GLOW_SIZE / 2);
    for (const [at, alpha] of [[0, 0.8], [0.3, 0.38], [0.6, 0.12], [1, 0]] as const) fade.addColorStop(at, seeThrough(color, alpha));
    pen.fillStyle = fade;
    pen.fillRect(0, 0, GLOW_SIZE, GLOW_SIZE);
  }
  return glow;
};
export const shine = (pen: Pen, color: string, [x, y]: Vec2, radius: number, strength: number) => {
  pen.save();
  pen.globalCompositeOperation = "screen";
  pen.globalAlpha = clamp(strength);
  pen.drawImage(glowOf(color), x - radius, y - radius, radius * 2, radius * 2);
  pen.restore();
};

const SUN_AT = -0.1;
/** The sky moves with the camera, but only a little, so that the sun never leaves the picture for long. */
const FAR_AWAY = 0.35;
const discAt = ({ azimuth, horizon }: Lens, kind: "sun" | "moon"): Vec2 => [WIDTH * (0.5 + Math.tan((SUN_AT + azimuth * FAR_AWAY) * 1.2)), kind === "sun" ? Math.min(horizon - 190, HEIGHT * 0.52) : Math.min(horizon - 640, HEIGHT * 0.2)];

const stars = (pen: Pen, count: number, slide: number, t: number) => {
  for (let i = 0; i < count; i++) {
    const [x, y, size] = [((noise(i) * ACROSS * 1.2 + slide) % ACROSS + ACROSS) % ACROSS + LEFT, noise(i + 300) ** 1.4 * HEIGHT * 0.62 - 60, 2 + noise(i + 600) * 3.6];
    pen.fillStyle = seeThrough("#fff2cf", 0.35 + 0.5 * noise(i + 900) + 0.2 * Math.sin(t * 2 + i * 1.7));
    if (i % 7) { pen.beginPath(); pen.arc(x, y, size, 0, Math.PI * 2); pen.fill(); }
    else pen.fill(cornered([[x, y - size * 3], [x + size * 0.7, y - size * 0.7], [x + size * 3, y], [x + size * 0.7, y + size * 0.7], [x, y + size * 3], [x - size * 0.7, y + size * 0.7], [x - size * 3, y], [x - size * 0.7, y - size * 0.7]]));
  }
};
/** Long flat banks of cloud, the nearer ones lower, brighter and quicker. */
const banks = (pen: Pen, { sky }: Light, slide: number, t: number, horizon: number) => {
  for (let layer = 0; layer < 3; layer++) {
    pen.fillStyle = mixed(sky[Math.min(sky.length - 1, layer + 1)]![1], sky.at(-1)![1], 0.34);
    for (let i = 0; i < 4; i++) {
      const seed = layer * 10 + i;
      const [w, h] = [300 + noise(seed) * 420, 26 + noise(seed + 5) * 34];
      const x = (((noise(seed + 9) * ACROSS + slide * (0.6 + layer * 0.3) + t * (5 + layer * 4)) % (ACROSS + 700)) + ACROSS + 700) % (ACROSS + 700) + LEFT - 350;
      const y = horizon * (0.2 + layer * 0.22 + noise(seed + 13) * 0.14);
      pen.beginPath();
      pen.roundRect(x - w / 2, y, w, h, h / 2);
      pen.roundRect(x - w * 0.24, y - h * 0.72, w * 0.55, h * 1.2, h / 2);
      pen.fill();
    }
  }
};
const RAIN = 90;
const rain = (pen: Pen, t: number) => {
  pen.beginPath();
  for (let i = 0; i < RAIN; i++) {
    const [x, y] = [noise(i) * ACROSS + LEFT, ((noise(i + 77) + t * (1.5 + noise(i + 5) * 0.6)) % 1) * (HEIGHT + 300) - 150];
    pen.moveTo(x, y);
    pen.lineTo(x - 14, y + 66 + noise(i + 9) * 50);
  }
  pen.strokeStyle = "rgba(226,226,246,0.3)";
  pen.lineWidth = 3.4;
  pen.lineCap = "round";
  pen.stroke();
};
const rays = (pen: Pen, t: number) => {
  for (let i = 0; i < 5; i++) {
    const x = WIDTH * (i * 0.27 - 0.1) + Math.sin(t * 0.5 + i * 2) * 40;
    pen.fillStyle = `rgba(226,255,226,${0.07 + 0.035 * Math.sin(t * 0.9 + i)})`;
    pen.fill(cornered([[x, -BLEED], [x + 130, -BLEED], [x - 120, HEIGHT * 0.86], [x - 420, HEIGHT * 0.86]]));
  }
};
const nebula = (pen: Pen, slide: number) => {
  shine(pen, "#c2478c", [250 + slide * 0.5, 620], 760, 0.5);
  shine(pen, "#e58a4e", [860 + slide * 0.5, 980], 620, 0.4);
  shine(pen, "#4a55c8", [840 + slide * 0.5, 240], 640, 0.45);
};

export const paintSky = (pen: Pen, lens: Lens, light: Light, sky: Sky, t: number) => {
  const slide = lens.azimuth * 420;
  const wash = pen.createLinearGradient(0, Math.min(0, lens.horizon - HEIGHT * 0.75), 0, lens.horizon);
  for (const [at, color] of light.sky) wash.addColorStop(at, color);
  pen.fillStyle = wash;
  pen.fillRect(LEFT, -BLEED, ACROSS, Math.max(0, lens.horizon + BLEED + 4));
  if (sky === "night") stars(pen, 70, slide, t);
  if (sky === "space") { nebula(pen, slide); stars(pen, 130, slide, t); }
  if (light.disc) {
    const { kind, color, glow, size } = light.disc;
    const [at, radius] = [discAt(lens, kind), 165 * size];
    shine(pen, glow, at, radius * 4.6, 0.95);
    pen.fillStyle = color;
    pen.beginPath();
    pen.arc(...at, radius, 0, Math.PI * 2);
    pen.fill();
    if (kind === "moon") for (const [dx, dy, r] of [[-0.3, -0.2, 0.2], [0.28, 0.3, 0.26], [0.34, -0.36, 0.12]] as const) { pen.fillStyle = mixed(color, glow, 0.35); pen.beginPath(); pen.arc(at[0] + dx * radius, at[1] + dy * radius, r * radius, 0, Math.PI * 2); pen.fill(); }
  }
  if (sky === "day" || sky === "sunset" || sky === "storm") banks(pen, light, slide, t, lens.horizon);
  if (sky === "underwater") rays(pen, t);
};
/** What is between us and everything else. */
export const paintWeather = (pen: Pen, light: Light, { sky, indoors, ground }: { readonly sky: Sky; readonly indoors: boolean; readonly ground: string }, t: number) => {
  if (sky === "storm" && !indoors) return rain(pen, t);
  const snowing = ground === "snow" && !indoors;
  for (let i = 0; i < (snowing ? 80 : indoors ? 16 : 34); i++) {
    const [sway, speed] = [Math.sin(t * 0.7 + i * 2.1) * 26, snowing ? 0.05 + noise(i + 4) * 0.05 : -0.012 - noise(i + 4) * 0.014];
    const [x, y] = [noise(i) * WIDTH + sway, ((((noise(i + 50) + t * speed) % 1) + 1) % 1) * (HEIGHT + 60) - 30];
    pen.fillStyle = seeThrough(snowing ? "#fffdf6" : light.specks, (snowing ? 0.75 : 0.18 + noise(i + 8) * 0.34) * (indoors ? 0.7 : 1));
    pen.beginPath();
    pen.arc(x, y, (snowing ? 3.5 : 1.8) + noise(i + 12) * 4, 0, Math.PI * 2);
    pen.fill();
  }
};

/** How high the land behind everything rises, in pixels, and how sharp it is. */
const LAND: Record<Backdrop, readonly [height: number, jagged: number]> = { none: [120, 0.1], town: [150, 0.1], city: [110, 0.1], hills: [230, 0], mountains: [330, 0.9], forest: [200, 0.35], desert: [130, 0], sea: [0, 0] };
export const paintLand = (pen: Pen, lens: Lens, light: Light, { sky, backdrop }: { readonly sky: Sky; readonly backdrop: Backdrop }, ground: string) => {
  const [height, jagged] = LAND[backdrop];
  const { horizon } = lens;
  if (!height || horizon < -BLEED) return;
  const low = light.sky.at(-1)![1];
  for (const layer of [0, 1, 2]) {
    const rise = height * (1 - layer * 0.26) * (sky === "underwater" || sky === "space" ? 0.6 : 1);
    pen.fillStyle = mixed(mixed(low, light.haze, 0.5 + layer * 0.2), ground, 0.1 + layer * 0.14);
    pen.fill(drawn((path) => {
      path.moveTo(LEFT, horizon + 3);
      for (let x = LEFT; x <= WIDTH + BLEED; x += 30) {
        const at = lens.azimuthAt(x) * (3.2 + layer * 1.3) + layer * 2.3;
        const soft = 0.55 + 0.32 * Math.sin(at * 1.7) + 0.13 * Math.sin(at * 4.1 + layer);
        const sharp = Math.abs(((at * 0.9) % 1 + 1) % 1 - 0.5) * 2;
        path.lineTo(x, horizon - rise * (soft * (1 - jagged) + sharp * jagged));
      }
      path.lineTo(WIDTH + BLEED, horizon + 3);
      path.closePath();
    }));
  }
};

const NEAREST_MARK = 0.8;
/** A mark lying on the ground, level like everything else in the picture. */
interface Mark { readonly x: number; readonly z: number; readonly width: number; readonly depth: number; readonly kind: "dash" | "diamond" | "blade" }
const strewn = (count: number, build: (i: number, x: number, z: number) => Mark): readonly Mark[] => Array.from({ length: count }, (_, i) => build(i, noise(i) * 22 - 11, 5 - noise(i + 200) ** 0.8 * 17));
const MARKS: Record<GroundDesign["pattern"], readonly Mark[]> = {
  plain: strewn(26, (i, x, z) => ({ x, z, width: 0.8 + noise(i + 5) * 1.6, depth: 0.05, kind: "dash" })),
  slabs: Array.from({ length: 17 * 18 }, (_, i): Mark => { const row = Math.floor(i / 17); return { x: ((i % 17) - 8) * 1.1 + (row % 2) * 0.55, z: 4.5 - row * 0.62, width: 0.86 + noise(i) * 0.14, depth: 0.46, kind: "dash" }; }).filter((_, i) => noise(i * 1.3) > 0.42),
  checks: Array.from({ length: 24 * 22 }, (_, i): Mark => { const row = Math.floor(i / 24); return { x: ((i % 24) - 12) * 0.92 + (row % 2) * 0.46, z: 4.6 - row * 0.46, width: 0.88, depth: 0.88, kind: "diamond" }; }).filter((_, i) => Math.floor(i / 24) % 2 === 0),
  planks: Array.from({ length: 20 * 5 }, (_, i): Mark => { const row = Math.floor(i / 5); return { x: ((i % 5) - 2) * 3.6 + noise(row) * 2.4, z: 4.6 - row * 0.52, width: 3.52, depth: row % 2 ? 0.48 : 0.4, kind: "dash" }; }).filter((_, i) => noise(i * 2.7) > 0.3),
  tufts: [...strewn(90, (i, x, z) => ({ x, z, width: 0.16 + noise(i + 5) * 0.12, depth: 0.2, kind: "blade" })), ...strewn(24, (i, x, z) => ({ x: x + 0.7, z, width: 0.9 + noise(i) * 1.4, depth: 0.12, kind: "dash" }))],
  grit: strewn(80, (i, x, z) => ({ x, z, width: 0.2 + noise(i + 5) ** 2 * 1.3, depth: 0.07 + noise(i + 9) * 0.08, kind: "dash" })),
  ripples: strewn(80, (i, x, z) => ({ x, z, width: 0.4 + noise(i + 5) * 1.4, depth: 0.06, kind: "dash" })),
};

export const paintGround = (pen: Pen, lens: Lens, light: Light, palettes: Palettes, { color, detail, pattern, repeats }: GroundDesign, edge: number, t: number) => {
  const [near, far] = [palettes.setAt(0), palettes.setAt(light.reach * 1.2)];
  const wash = pen.createLinearGradient(0, edge, 0, Math.max(edge + 500, HEIGHT));
  wash.addColorStop(0, far.tone(color));
  wash.addColorStop(0.3, near.tone(color));
  wash.addColorStop(1, near.shaded(color));
  pen.fillStyle = wash;
  pen.fillRect(LEFT, edge, ACROSS, BELOW - edge);
  /** Light and dark marks both show on every ground. */
  const strong = brightness(detail) > brightness(color) ? mixed(detail, "#fff0d0", 0.3) : mixed(detail, light.ink, 0.12);
  const flat = clamp(Math.sin(lens.down) + 0.1, 0.12, 0.7);
  pen.save();
  pen.beginPath();
  pen.rect(LEFT, edge, ACROSS, BELOW - edge);
  pen.clip();
  const here = repeats ? Math.round(lens.eye[0] / repeats) : 0;
  const marks = repeats ? [here - 1, here, here + 1].flatMap((turn) => MARKS[pattern].map((mark) => ({ ...mark, x: mark.x + turn * repeats }))) : MARKS[pattern];
  for (const { x, z, width, depth, kind } of marks) {
    const drift = pattern === "ripples" ? Math.sin(t * 1.1 + x * 3) * 0.12 : 0;
    const metres = lens.depthOf([x + drift, 0, z]);
    if (metres < NEAREST_MARK || metres > 26) continue;
    const [px, py] = lens.place([x + drift, 0, z]);
    const scale = lens.scaleAt(metres);
    const [w, h] = [width * scale, depth * scale * flat];
    if (px + w < LEFT || px - w > WIDTH + BLEED || py < edge - h || py > BELOW) continue;
    pen.fillStyle = palettes.setAt(metres - 4).tone(strong);
    pen.globalAlpha = pattern === "checks" ? 0.85 : 0.6;
    pen.beginPath();
    if (kind === "dash") pen.roundRect(px - w / 2, py - h / 2, w, h, Math.min(h / 2, 12));
    else if (kind === "diamond") { pen.moveTo(px - w / 2, py); pen.lineTo(px, py - h / 2); pen.lineTo(px + w / 2, py); pen.lineTo(px, py + h / 2); }
    else for (const lean of [-0.7, 0, 0.75]) { pen.moveTo(px + (lean - 0.2) * w * 0.5, py); pen.quadraticCurveTo(px + lean * w * 0.5, py - depth * scale * 0.5, px + lean * w * 1.1 + Math.sin(t * 1.6 + x) * w * 0.12, py - depth * scale * (1 - Math.abs(lean) * 0.3)); pen.quadraticCurveTo(px + lean * w * 0.7, py - depth * scale * 0.4, px + (lean + 0.2) * w * 0.5, py); }
    pen.fill();
  }
  pen.restore();
};

/** The back wall fills the page behind the floor. Its pattern slides with it. */
export const paintWall = (pen: Pen, lens: Lens, palettes: Palettes, light: Light, wall: string, back: number) => {
  const { tone, shaded } = palettes.setAt(0);
  const metres = lens.depthOf([0, 0, back]);
  const scale = lens.scaleAt(metres);
  const [middle, floor] = lens.place([0, 0, back]);
  const wash = pen.createLinearGradient(0, floor - 5.4 * scale, 0, floor);
  wash.addColorStop(0, shaded(wall));
  wash.addColorStop(0.55, tone(wall));
  wash.addColorStop(1, tone(mixed(wall, "#ffd9a0", 0.12)));
  pen.fillStyle = wash;
  pen.fillRect(LEFT, -BLEED, ACROSS, floor + BLEED);
  const pale = brightness(wall) > 110;
  pen.fillStyle = tone(mixed(wall, pale ? light.ink : "#ffe6c0", 0.07));
  const stripe = 0.62;
  for (let i = Math.floor((LEFT - middle) / (stripe * scale)); i * stripe * scale + middle < WIDTH + BLEED; i++) if (i % 2 === 0) pen.fillRect(middle + i * stripe * scale, -BLEED, stripe * scale, floor + BLEED);
  /** A slanting patch of light from a window we cannot see. */
  pen.fillStyle = seeThrough(light.disc?.glow ?? light.specks, light.lamps > 0.9 ? 0.1 : 0.2);
  const beam = (x: number, y: number): Vec2 => [middle + x * scale, floor - y * scale];
  for (const x of [-1.5, -0.55]) pen.fill(cornered([beam(x, 1.35), beam(x + 0.8, 1.35), beam(x + 1.7, 3.7), beam(x + 0.9, 3.7)]));
  const board = mixed(wall, light.ink, 0.42);
  pen.fillStyle = tone(board);
  pen.fillRect(LEFT, floor - 0.3 * scale, ACROSS, 0.3 * scale);
  pen.fillStyle = tone(mixed(wall, "#ffeccb", 0.5));
  pen.fillRect(LEFT, floor - 0.35 * scale, ACROSS, 0.06 * scale);
  return floor;
};

const closings = new Map<string, Canvas>();
/** Darker corners. Kept ready for each ink, because a gradient this large is slow to paint. */
export const paintClosing = (pen: Pen, ink: string, strength: number) => {
  let closing = closings.get(ink);
  if (!closing) {
    closings.set(ink, (closing = createCanvas(WIDTH / 4, HEIGHT / 4)));
    const small = closing.getContext("2d");
    const fade = small.createRadialGradient(WIDTH / 8, HEIGHT / 8.4, WIDTH / 8, WIDTH / 8, HEIGHT / 8.4, HEIGHT / 5.6);
    fade.addColorStop(0, seeThrough(ink, 0));
    fade.addColorStop(1, seeThrough(ink, 1));
    small.fillStyle = fade;
    small.fillRect(0, 0, WIDTH / 4, HEIGHT / 4);
  }
  pen.save();
  pen.globalAlpha = strength;
  pen.drawImage(closing, 0, 0, WIDTH, HEIGHT);
  pen.restore();
};
