/** What the camera adds to every picture: paper fibres, darker corners and the glow around lights. */
import { createCanvas, type Canvas } from "@napi-rs/canvas";
import { noise } from "../../geometry.ts";
import { HEIGHT, WIDTH } from "../../timing.ts";

const TILE = 512;
const fibres = (): Canvas => {
  const tile = createCanvas(TILE, TILE);
  const ctx = tile.getContext("2d");
  const pixels = ctx.createImageData(TILE, TILE);
  for (let i = 0; i < TILE * TILE; i++) {
    const v = 255 - Math.floor(noise(i) * 13 + noise(Math.floor(i / 3) + 9e5) * 8);
    pixels.data.set([v, v, v, 255], i * 4);
  }
  ctx.putImageData(pixels, 0, 0);
  for (let i = 0; i < 420; i++) {
    const [x, y, a] = [noise(i) * TILE, noise(i + 500) * TILE, noise(i + 900) * Math.PI * 2];
    const reach = 8 + noise(i + 1300) * 20;
    ctx.strokeStyle = i % 3 ? "rgba(96,78,104,0.1)" : "rgba(255,255,255,0.5)";
    ctx.lineWidth = 0.7 + noise(i + 1700) * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * reach * 0.5, y + Math.sin(a) * reach * 0.5 + 4, x + Math.cos(a) * reach, y + Math.sin(a) * reach);
    ctx.stroke();
  }
  return tile;
};

const PLATES = 3;
/** Ready to multiply over a picture. Swapping between them makes the paper boil. */
export const createPlates = (): Canvas[] => {
  const tile = fibres();
  return Array.from({ length: PLATES }, (_, i) => {
    const plate = createCanvas(WIDTH, HEIGHT);
    const ctx = plate.getContext("2d");
    const [dx, dy] = [Math.floor(noise(i + 40) * TILE), Math.floor(noise(i + 77) * TILE)];
    const pattern = ctx.createPattern(tile, "repeat");
    if (!pattern) throw new Error("could not create the paper texture");
    ctx.translate(-dx, -dy);
    ctx.fillStyle = pattern;
    ctx.fillRect(dx, dy, WIDTH, HEIGHT);
    ctx.resetTransform();
    const corners = ctx.createRadialGradient(WIDTH / 2, HEIGHT * 0.45, WIDTH * 0.55, WIDTH / 2, HEIGHT * 0.45, HEIGHT * 0.68);
    corners.addColorStop(0, "rgba(40,24,60,0)");
    corners.addColorStop(1, "rgba(40,24,60,0.42)");
    ctx.fillStyle = corners;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    return plate;
  });
};

/** Darkness around the middle of a set, to be laid over walls and ground as thickly as the light asks for. */
export const createGloom = (): Canvas => {
  const gloom = createCanvas(WIDTH, HEIGHT);
  const ctx = gloom.getContext("2d");
  const [x, y] = [WIDTH / 2, HEIGHT * 0.52];
  const falloff = ctx.createRadialGradient(x, y, 180, x, y, 1080);
  falloff.addColorStop(0, "rgba(26,16,48,0)");
  falloff.addColorStop(0.5, "rgba(26,16,48,0.45)");
  falloff.addColorStop(1, "rgba(26,16,48,0.95)");
  ctx.fillStyle = falloff;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  return gloom;
};

const HALO = 128;
const halos = new Map<string, Canvas>();
/** Light spilling into the air, to be added on top of whatever is behind it. */
export const haloOf = (color: string): Canvas => {
  let halo = halos.get(color);
  if (!halo) {
    halos.set(color, (halo = createCanvas(HALO, HALO)));
    const ctx = halo.getContext("2d");
    const glow = ctx.createRadialGradient(HALO / 2, HALO / 2, 0, HALO / 2, HALO / 2, HALO / 2);
    for (const [stop, alpha] of [[0, "d0"], [0.25, "78"], [0.55, "26"], [1, "00"]] as const) glow.addColorStop(stop, `${color}${alpha}`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, HALO, HALO);
  }
  return halo;
};
