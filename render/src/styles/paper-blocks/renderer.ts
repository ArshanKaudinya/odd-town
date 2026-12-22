import { createCanvas, GlobalFonts, type Canvas } from "@napi-rs/canvas";
import { createDirector } from "../../director.ts";
import { clamp, noise, translate, type Vec2 } from "../../geometry.ts";
import { fragmentAt } from "../../motion.ts";
import { applyTint, createOverlay, PAPER_FONT } from "../../overlay.ts";
import type { Production } from "../../production.ts";
import { FPS, HEIGHT, WIDTH } from "../../timing.ts";
import { lightened, lightOn, shaded } from "./color.ts";
import type { PlaceDesign, SkyDesign } from "../../design/place.ts";
import { figure, PAPER_PHYSIQUE } from "./figure.ts";
import { GROUND, pavingFor } from "./ground.ts";
import { createProjector, paintOrder, type Drawable, type Projector } from "./projection.ts";
import { folded, groundShadow, type Solid } from "./solids.ts";

GlobalFonts.registerFromPath(new URL("../../../assets/fonts/LilitaOne-Regular.ttf", import.meta.url).pathname, PAPER_FONT);

/** Puppets move at 12 poses a second, like stop motion. The camera stays smooth. */
const POSES_PER_SECOND = 12;
const SHADOW = "rgba(58,38,92,0.24)";

const makeGrain = (): Canvas => {
  const tile = createCanvas(512, 512);
  const ctx = tile.getContext("2d");
  const pixels = ctx.createImageData(512, 512);
  for (let i = 0; i < 512 * 512; i++) {
    const v = 255 - Math.floor(noise(i) * 11 + noise(Math.floor(i / 3) + 9e5) * 6);
    pixels.data.set([v, v, v, 255], i * 4);
  }
  ctx.putImageData(pixels, 0, 0);
  for (let i = 0; i < 260; i++) {
    const x = noise(i) * 512;
    const y = noise(i + 500) * 512;
    const a = noise(i + 900) * Math.PI;
    ctx.strokeStyle = i % 2 ? "rgba(110,90,120,0.10)" : "rgba(255,255,255,0.4)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9 + 4, x + Math.cos(a) * 20, y + Math.sin(a) * 20);
    ctx.stroke();
  }
  return tile;
};

export const createPaperRenderer = (production: Production) => {
  const director = createDirector(production, PAPER_PHYSIQUE);
  const drawOverlay = createOverlay(production, "paper");
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext("2d");
  const grain = ctx.createPattern(makeGrain(), "repeat");
  if (!grain) throw new Error("could not create the paper texture");

  const trace = (points: readonly Vec2[], dx = 0, dy = 0) => {
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x + dx, y + dy) : ctx.moveTo(x + dx, y + dy)));
    ctx.closePath();
  };
  const fill = (points: readonly Vec2[], color: string) => {
    ctx.beginPath();
    trace(points);
    ctx.fillStyle = color;
    ctx.fill();
  };

  const scenery = new Map<PlaceDesign, Solid[]>();
  const sceneryOf = (place: PlaceDesign) => {
    let solids = scenery.get(place);
    if (!solids) scenery.set(place, (solids = place.blocks.map((b) => folded(b, translate(0, 0, 0)))));
    return solids;
  };
  const backdrop = ({ top, low }: SkyDesign) => {
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT * 0.62);
    sky.addColorStop(0, top);
    sky.addColorStop(1, low);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  };

  const ground = (view: Projector, { color, detail, pattern }: PlaceDesign["ground"], solids: readonly Solid[]) => {
    fill(view.polygon(GROUND), color);
    pavingFor(pattern).forEach((stone, i) => {
      const polygon = view.polygon(stone);
      if (polygon.length > 2) fill(polygon, shaded(detail, 0.97 + noise(i) * 0.07));
    });
    ctx.beginPath();
    for (const solid of solids) {
      if (solid.invisible || solid.glowing) continue;
      for (const face of solid.faces) {
        const polygon = view.polygon(face.indices.map((i) => groundShadow(solid.vertices[i]!)));
        if (polygon.length < 3) continue;
        const area = polygon.reduce((sum, [x, y], i) => {
          const [nx, ny] = polygon[(i + 1) % polygon.length]!;
          return sum + x * ny - nx * y;
        }, 0);
        trace(area > 0 ? polygon : polygon.reverse());
      }
    }
    ctx.fillStyle = SHADOW;
    ctx.fill("nonzero");
  };

  const glued = ({ solid }: Drawable, face: number, light: number, view: Projector) => {
    for (const decal of solid.decals) {
      if (decal.face !== face) continue;
      const polygon = view.polygon(decal.points);
      if (polygon.length > 2) fill(polygon, shaded(decal.color, light));
    }
    for (const label of solid.labels) {
      if (label.face !== face) continue;
      const corners = view.polygon([label.topLeft, label.topRight, label.bottomLeft]);
      if (corners.length !== 3) continue;
      const [[ax, ay], [bx, by], [cx, cy]] = corners as [Vec2, Vec2, Vec2];
      ctx.save();
      ctx.font = `100px "${PAPER_FONT}"`;
      const width = ctx.measureText(label.text).width;
      ctx.transform((bx - ax) / width, (by - ay) / width, (cx - ax) / 74, (cy - ay) / 74, ax, ay);
      ctx.fillStyle = label.color;
      ctx.fillText(label.text, 0, 73);
      ctx.restore();
    }
  };

  const block = (item: Drawable, view: Projector) => {
    if (item.solid.invisible) {
      for (const { index } of item.faces) glued(item, index, 1, view);
      return;
    }
    const pixels = view.pixelsPerUnitAt(item.depth);
    const lift = clamp(pixels * 0.022, 1.5, 15);
    ctx.beginPath();
    trace(item.outline, lift * 0.6, lift);
    ctx.fillStyle = "rgba(48,30,80,0.2)";
    ctx.fill();
    ctx.lineJoin = "round";
    ctx.lineWidth = clamp(pixels * 0.011, 1.2, 6);
    for (const { index, polygon } of item.faces) {
      const face = item.solid.faces[index]!;
      const light = item.solid.glowing ? 1.05 : lightOn(face.normal);
      ctx.beginPath();
      trace(polygon);
      ctx.fillStyle = shaded(face.color, light);
      ctx.fill();
      ctx.strokeStyle = lightened(face.color, light, 0.42);
      ctx.stroke();
      glued(item, index, light, view);
    }
  };

  const texture = (poseIndex: number) => {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    const dx = Math.floor(noise(poseIndex) * 512);
    const dy = Math.floor(noise(poseIndex + 77) * 512);
    ctx.translate(-dx, -dy);
    ctx.fillStyle = grain;
    ctx.fillRect(dx, dy, WIDTH, HEIGHT);
    ctx.restore();
  };

  return (frame: number): Canvas => {
    const t = frame / FPS;
    const poseIndex = Math.floor(t * POSES_PER_SECOND);
    const staged = director.stageAt(t, poseIndex / POSES_PER_SECOND);
    const { place } = staged;
    const solids = [
      ...sceneryOf(place), ...place.living.flatMap(({ blocks, at }) => blocks.map((b) => folded(b, translate(...at(poseIndex / POSES_PER_SECOND))))),
      ...staged.performers.flatMap(figure),
      ...staged.things.flatMap(({ design, at, broken }) => design.blocks.map((b, i) => folded(broken ? { ...b, ...fragmentAt(b, i, broken) } : b, at))),
    ];
    const view = createProjector(staged.camera, WIDTH, HEIGHT);
    backdrop(place.sky);
    ground(view, place.ground, solids);
    for (const item of paintOrder(solids, view, WIDTH, HEIGHT)) block(item, view);
    const ink = ctx as unknown as CanvasRenderingContext2D;
    applyTint(ink, place.sky.tint);
    drawOverlay(ink, t);
    texture(poseIndex);
    return canvas;
  };
};
