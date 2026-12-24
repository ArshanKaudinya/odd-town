import { createCanvas, GlobalFonts, type Canvas } from "@napi-rs/canvas";
import { COVER } from "../../cover.ts";
import { createDirector } from "../../director.ts";
import type { PlaceDesign } from "../../design/place.ts";
import { clamp, convexHull, noise, translate, type Vec2, type Vec3 } from "../../geometry.ts";
import { fragmentAt } from "../../motion.ts";
import { createOverlay, PAPER_FONT } from "../../overlay.ts";
import type { Production, TimedShot } from "../../production.ts";
import { FPS, HEIGHT, WIDTH } from "../../timing.ts";
import { posedAt, setClock } from "./exposure.ts";
import { figure, PAPER_PHYSIQUE } from "./figure.ts";
import { createGloom, createPlates, haloOf } from "./finish.ts";
import { crossfaded, css, dimmed, FULL_LIGHT, lightingFor, lightOn, lit, mixed, type Lighting, type Rgb } from "./light.ts";
import { createPaperManner } from "./manner.ts";
import { createProjector, paintOrder, type Drawable, type Projector } from "./projection.ts";
import { GROUND, pavingFor, SKY_SHEETS, skyColor, threadsFor } from "./scenery.ts";
import { folded, FRONT, groundShadow, wallShadow, type Solid } from "./solids.ts";

GlobalFonts.registerFromPath(new URL("../../../assets/fonts/LilitaOne-Regular.ttf", import.meta.url).pathname, PAPER_FONT);

/** Anything that glows more than this is a light: never in shade, and shining into the air. */
const LAMP = 0.3;
const FURTHEST_HALO = 460;
const BOILS_PER_SECOND = 7;
const RELIGHT_SECONDS = 0.2;
const SHADE: Rgb = [40, 26, 66];
const CUT_EDGE = "#fffaf0";
/** Faces of the cast at least this big, in pixels, show the paper bowing away from the light. */
const BOWED_AREA = 14_000;
const FACING_VIEWER: Vec3 = [0, 0, 1];
/** Where the light falls: everything further than this from the middle of the scene, in metres, gets darker. */
const POOL = { from: 1.6, reach: 7 };
/** Extra light on the cast in a dark set, so faces stay readable. */
const CAST_LIGHT = 0.3;

/** One picture being made. */
interface Exposed { readonly view: Projector; readonly lighting: Lighting; readonly haze: Rgb; readonly middle: Vec3; readonly near: number; readonly posed: number; /** Where lights already shine in this picture. */ readonly shining: Vec2[] }

export const createPaperRenderer = (production: Production) => {
  const manner = createPaperManner(production);
  const director = createDirector(production, PAPER_PHYSIQUE, manner);
  const drawOverlay = createOverlay(production, "paper");
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext("2d");
  const [plates, gloom] = [createPlates(), createGloom()];
  const places = new Map(production.story.places.map((place) => [place.id, place]));

  const trace = (points: readonly Vec2[], dx = 0, dy = 0) => {
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x + dx, y + dy) : ctx.moveTo(x + dx, y + dy)));
    ctx.closePath();
  };
  const fill = (points: readonly Vec2[], paint: typeof ctx.fillStyle, dx = 0, dy = 0) => {
    if (points.length < 3) return;
    ctx.beginPath();
    trace(points, dx, dy);
    ctx.fillStyle = paint;
    ctx.fill();
  };

  const scenery = new Map<PlaceDesign, Solid[]>();
  const sceneryOf = (place: PlaceDesign) => {
    let solids = scenery.get(place);
    if (!solids) scenery.set(place, (solids = place.blocks.map((b) => folded(b, translate(0, 0, 0)))));
    return solids;
  };

  const poolAt = ([x, , z]: Vec3, { lighting, middle }: Exposed) => 1 - lighting.pool * clamp((Math.hypot(x - middle[0], z - middle[2]) - POOL.from) / POOL.reach);
  const sky = (top: Rgb, low: Rgb, { view }: Exposed) => {
    ctx.fillStyle = css(top);
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    for (const { core, face, depth } of SKY_SHEETS) {
      const [coreShape, color] = [view.polygon(core), skyColor(top, low, depth)];
      if (Math.min(...coreShape.map(([, y]) => y)) > HEIGHT) continue;
      fill(coreShape, css(SHADE, 0.16), 0, -7);
      fill(coreShape, css(mixed(color, dimmed([255, 250, 240], 0.9), 0.5)));
      fill(view.polygon(face), css(color));
    }
  };

  const ground = ({ color, detail, pattern }: PlaceDesign["ground"], solids: readonly Solid[], exposed: Exposed) => {
    const { view, lighting } = exposed;
    const light = dimmed(lightOn([0, 1, 0], lighting), 0.86);
    fill(view.polygon(GROUND), css(lit(color, light)));
    pavingFor(pattern).forEach((stone, i) => fill(view.polygon(stone), css(lit(detail, dimmed(light, (0.97 + noise(i) * 0.08) * poolAt(stone[0]!, exposed))))));
    ctx.beginPath();
    for (const { vertices, invisible, glow, wall } of solids) {
      if (invisible || wall || glow >= LAMP) continue;
      const shadow = convexHull(vertices.map((v): Vec2 => { const [x, , z] = groundShadow(v, lighting.key.direction); return [x, z]; }));
      const polygon = view.polygon(shadow.map(([x, z]): Vec3 => [x, 0, z]));
      if (polygon.length > 2) trace(polygon);
    }
    ctx.fillStyle = css(SHADE, 0.26 + lighting.pool * 0.18);
    ctx.fill("nonzero");
  };

  /** Footlights throw the cast, larger than life, onto the wall behind them. */
  const looming = (wall: Solid, polygon: readonly Vec2[], casters: ReadonlySet<Solid>, { view, lighting: { foot } }: Exposed) => {
    const strength = Math.max(...foot.color);
    if (strength < 0.02) return;
    const wallZ = wall.vertices[0]![2];
    ctx.save();
    ctx.beginPath();
    trace(polygon);
    ctx.clip();
    ctx.beginPath();
    for (const { vertices } of casters) {
      const shadow = convexHull(vertices.map((v): Vec2 => { const [x, y] = wallShadow(v, foot.direction, wallZ); return [x, y]; }));
      const shape = view.polygon(shadow.map(([x, y]): Vec3 => [x, y, wallZ]));
      if (shape.length > 2) trace(shape);
    }
    ctx.fillStyle = css(SHADE, clamp(strength * 0.95, 0, 0.42));
    ctx.fill("nonzero");
    ctx.restore();
  };

  const glued = ({ solid }: Drawable, face: number, light: Rgb, thickness: number, { view }: Exposed) => {
    for (const { face: on, points, color, glow = 0, raised, edge } of solid.decals) {
      if (on !== face) continue;
      const polygon = view.polygon(points);
      if (raised) fill(polygon, css(SHADE, 0.3), thickness * 0.35, thickness * 0.6);
      fill(polygon, css(lit(color, mixed(light, FULL_LIGHT, glow))));
      if (!edge) continue;
      ctx.strokeStyle = css(lit(edge, light));
      ctx.lineWidth = Math.max(1, thickness * 0.3);
      ctx.stroke();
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
      ctx.fillStyle = css(lit(label.color, light));
      ctx.fillText(label.text, 0, 73);
      ctx.restore();
    }
  };

  const halo = ({ solid, bounds: [left, top, right, bottom] }: Drawable, pixels: number, { lighting, posed, shining }: Exposed) => {
    const size = Math.max(right - left, bottom - top);
    if (size < 12 || (solid.glow < 0.4 && size < pixels * 0.4)) return;
    const [x, y, reach] = [(left + right) / 2, (top + bottom) / 2, Math.min(FURTHEST_HALO, Math.max(size * 1.5, pixels * 0.7))];
    if (shining.some(([ox, oy]) => Math.hypot(ox - x, oy - y) < reach * 0.4)) return;
    shining.push([x, y]);
    const flicker = 1 + (noise(Math.floor(posed * 9) + size) - 0.5) * 0.14;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = clamp(lighting.bloom * Math.min(1, solid.glow + 0.25) * 0.62 * flicker);
    ctx.drawImage(haloOf(solid.color), x - reach, y - reach, reach * 2, reach * 2);
    ctx.restore();
  };

  /** Large sheets bow a little, so the side towards the light is brighter. */
  const bowed = (polygon: readonly Vec2[], color: Rgb, { lighting: { key } }: Exposed) => {
    const [xs, ys] = [polygon.map(([x]) => x), polygon.map(([, y]) => y)];
    const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    if ((right - left) * (bottom - top) < BOWED_AREA) return css(color);
    const [x, y] = [(left + right) / 2, (top + bottom) / 2];
    const [dx, dy] = [((right - left) / 2) * Math.sign(key.direction[0]) * 0.8, (bottom - top) / 2];
    const paint = ctx.createLinearGradient(x - dx, y - dy, x + dx, y + dy);
    paint.addColorStop(0, css(dimmed(color, 1.06)));
    paint.addColorStop(1, css(dimmed(color, 0.92)));
    return paint;
  };

  const block = (item: Drawable, casters: ReadonlySet<Solid>, exposed: Exposed) => {
    const { solid, faces, outline, depth } = item;
    const { view, lighting, haze, near } = exposed;
    if (solid.invisible) {
      for (const { index } of faces) glued(item, index, lightOn(solid.faces[index]!.normal, lighting), 4, exposed);
      return;
    }
    const pixels = view.pixelsPerUnitAt(depth);
    const lift = clamp(pixels * 0.022, 1.5, 15);
    const lamp = solid.glow >= LAMP;
    if (lamp) halo(item, pixels, exposed);
    fill(outline, css(SHADE, 0.22), lift * 0.6 * Math.sign(lighting.key.direction[0]), lift);
    const pool = solid.wall ? 1 : poolAt(solid.vertices[0]!, exposed) * (casters.has(solid) ? 1 + lighting.pool * CAST_LIGHT : 1);
    const washed = lighting.hazeReach ? 1 - Math.exp(-Math.max(0, depth - near) / lighting.hazeReach) : 0;
    ctx.lineJoin = "round";
    for (const { index, polygon } of faces) {
      const face = solid.faces[index]!;
      const light = mixed(dimmed(lightOn(face.normal, lighting), pool), FULL_LIGHT, lamp ? 1 : solid.glow);
      const color = mixed(lit(face.color, light), haze, washed);
      fill(polygon, casters.has(solid) && !lamp && !solid.rounded ? bowed(polygon, color, exposed) : css(color));
      ctx.lineWidth = solid.rounded ? 1.2 : clamp(pixels * 0.011, 1.2, 6);
      ctx.strokeStyle = css(solid.rounded ? color : mixed(color, lit(CUT_EDGE, light), 0.36));
      ctx.stroke();
      glued(item, index, light, lift, exposed);
      if (solid.wall && index === FRONT && face.normal[2] > 0.9) looming(solid, polygon, casters, exposed);
    }
  };

  const relit = ({ shot, hitAt }: TimedShot, posed: number): Lighting => {
    const place = places.get(shot.place)!;
    const lead = shot.cast[0];
    const mood = lead?.mood ?? "calm";
    return crossfaded(lightingFor(place, mood), lightingFor(place, lead?.moodAfter ?? mood), clamp((posed - hitAt) / RELIGHT_SECONDS));
  };

  return (index: number): Canvas => {
    const isCover = index === COVER;
    const frame = isCover ? director.coverFrame() : index;
    const t = frame / FPS;
    const timed = director.shots.findLast(({ from }) => t >= from) ?? director.shots[0]!;
    const posed = posedAt(setClock(timed), frame);
    const { place, camera, performers, things, ...staged } = director.stageAt(t, posed);
    const { indoors, sky: weather } = places.get(place.id)!;
    const lighting = relit(timed, posed);
    const front = lightOn(FACING_VIEWER, lighting);
    const [top, low] = [lit(place.sky.top, front), lit(place.sky.low, front)];
    const { eye, target } = camera;
    const exposed: Exposed = {
      view: createProjector(camera, WIDTH, HEIGHT), lighting, haze: low, middle: [target[0], 0, 0], posed, shining: [],
      near: Math.hypot(eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]) + 4,
    };

    const swapsFace = new Set(timed.shot.cast.filter(({ mood, moodAfter }) => moodAfter && moodAfter !== mood).map(({ who }) => who));
    const casters = new Set([
      ...performers.flatMap((performer) => figure(performer, swapsFace.has(performer.role.character.id) ? posed - timed.hitAt : -1)),
      ...things.flatMap(({ design, at, broken }) => design.blocks.map((b, i) => folded(broken ? { ...b, ...fragmentAt(b, i, broken) } : b, at))),
    ]);
    const solids = [
      ...sceneryOf(place),
      ...place.living.flatMap((living) => [...(weather === "underwater" ? [] : threadsFor(living, posed)), ...living.blocks.map((b) => folded(b, translate(...living.at(posed))))]),
      ...casters,
    ];
    if (indoors) {
      ctx.fillStyle = css(top);
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    } else sky(top, low, exposed);
    ground(place.ground, solids, exposed);
    const items = paintOrder(solids, exposed.view, WIDTH, HEIGHT);
    for (const item of items) if (item.solid.wall) block(item, casters, exposed);
    ctx.globalAlpha = lighting.pool;
    ctx.drawImage(gloom, 0, 0);
    ctx.globalAlpha = 1;
    for (const item of items) if (!item.solid.wall) block(item, casters, exposed);
    drawOverlay(ctx as unknown as CanvasRenderingContext2D, { ...staged, camera, place, performers, things }, isCover);
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(plates[Math.floor(noise(Math.floor(posed * BOILS_PER_SECOND)) * plates.length)]!, 0, 0);
    ctx.restore();
    return canvas;
  };
};
