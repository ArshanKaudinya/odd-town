import { createCanvas, GlobalFonts, type Canvas } from "@napi-rs/canvas";
import { moved, type Block, type Panel } from "../../design/block.ts";
import type { PlaceDesign } from "../../design/place.ts";
import type { ThingDesign } from "../../design/thing.ts";
import { COVER } from "../../cover.ts";
import { createDirector, type Performer, type Staged } from "../../director.ts";
import { apply, applyInverse, clamp, smooth, translate, type Transform, type Vec2, type Vec3 } from "../../geometry.ts";
import { fragmentAt } from "../../motion.ts";
import { createOverlay, PAPER_FONT } from "../../overlay.ts";
import type { Production } from "../../production.ts";
import type { Place } from "../../story-spec.ts";
import { FPS, HEIGHT, WIDTH } from "../../timing.ts";
import { STORYBOOK_PHYSIQUE } from "./body.ts";
import { createBrush, open, type Brush, type Part } from "./brush.ts";
import { clustered, cutOutAll, inkFor, type Cutout, type Print } from "./cutouts.ts";
import { createPalettes, lightIn, washOf, type Light, type Palette, type Palettes, type Wash } from "./dusk.ts";
import { contourAt, figure, type CutPiece, type Drawn, type Studio } from "./figure.ts";
import { createLens, type Lens } from "./lens.ts";
import { STORYBOOK_MANNER } from "./manner.ts";
import { layered } from "./order.ts";
import { BLEED, paintClosing, paintGround, paintLand, paintSky, paintWall, paintWeather, shine } from "./page.ts";
import { brightness, mixed, seeThrough, toRgb } from "./tones.ts";

GlobalFonts.registerFromPath(new URL("../../../assets/fonts/LilitaOne-Regular.ttf", import.meta.url).pathname, PAPER_FONT);

/** Anything that glows more than this is a light: never in shade, and shining into the air. */
const LAMP = 0.3;
/** Whatever hangs in the air this far back is sky, which this look paints itself. */
const HEAVENS = { back: -29, up: 5 };
const isSky = (blocks: readonly Block[]) => blocks.every(({ y, z }) => y > HEAVENS.up && z < HEAVENS.back);
/** A sheet this much deeper than it is high lies on the ground, like the sea. */
const LYING = 12;
/** The skirting along the walls of a room, which this look paints with the wall. */
const TRIM = 8;

/** Every piece on a page knows whose it is by number: the scenery comes first, then whatever drifts, then things, then people. */
const [FIRST_DRIFTING, FIRST_THING, FIRST_PERFORMER] = [10_000, 20_000, 30_000];
/** Anything lower than this casts its shadow on the ground. */
const ON_GROUND = 0.12;
/** Windows of a dark house glow a little in every style, but nobody is home. */
const isLit = ({ glow, color }: Pick<Panel, "glow" | "color">) => glow >= LAMP && brightness(color) > 130;
/** A bluish pane is a window with the sky behind it; any other lit one has a lamp behind it. */
const isGlass = (color: string) => { const [r, , b] = toRgb(color); return b > r; };

/** Looking down a little shows the tops of low things, however the camera stands. Tall things are seen straight on. */
const aboveFor = (top: number, down: number) => Math.max(0.2 * (1 - smooth((top - 0.6) / 1.6)), clamp(Math.sin(down), 0, 0.8) * 0.8);

interface Card { readonly cutouts: readonly Cutout[]; readonly anchor: Vec3; readonly left: number; readonly right: number; readonly bottom: number; readonly top: number; readonly front: number; readonly back: number }
const HERE = translate(0, 0, 0);
const cardOf = (blocks: readonly Block[]): Card => {
  const [left, right, front, back, bottom, top] = [Math.min(...blocks.map((b) => b.x - b.width / 2)), Math.max(...blocks.map((b) => b.x + b.width / 2)), Math.max(...blocks.map((b) => b.z + b.depth / 2)), Math.min(...blocks.map((b) => b.z - b.depth / 2)), Math.min(...blocks.map((b) => b.y)), Math.max(...blocks.map((b) => b.y + b.height))];
  const anchor: Vec3 = [(left + right) / 2, bottom, (front + back) / 2];
  const above = aboveFor(top, 0);
  const cutouts = cutOutAll(moved(blocks, -anchor[0], -anchor[1], -anchor[2]), HERE, above);
  return { cutouts, anchor, left: left - anchor[0], right: right - anchor[0], bottom: 0, top: top - bottom, front: front - anchor[2], back: back - anchor[2] };
};
interface Scenery { readonly cards: readonly Card[]; readonly lying: readonly Block[]; readonly wall?: { readonly color: string; readonly back: number } }
const sceneryOf = ({ blocks }: PlaceDesign, indoors: boolean): Scenery => {
  const wall = blocks.find(({ matter, width }) => matter === "wallpaper" && width > 1);
  const kept = blocks.filter(({ matter, depth }) => matter !== "wallpaper" && !(indoors && depth > TRIM));
  const lies = ({ height, depth }: Block) => depth > LYING && height < 0.2;
  return { cards: clustered(kept.filter((b) => !lies(b))).filter((cluster) => !isSky(cluster)).map(cardOf), lying: kept.filter(lies), wall: wall && { color: wall.color, back: wall.z + wall.depth / 2 } };
};

const sizeOf = (at: Transform) => Math.hypot(at[0]!, at[4]!, at[8]!);
/** Whether one hand can carry it. */
const isSmall = ({ width, depth }: ThingDesign, at: Transform) => Math.min(width, depth) * sizeOf(at) < 0.32 || Math.max(width, depth) * sizeOf(at) < 0.6;
/** Whether a hand can close around a part of it, like the pole of an umbrella. */
const isBar = ({ width, depth }: Block, at: Transform) => Math.max(width, depth) * sizeOf(at) < 0.16;

/** A picture being made. */
interface Exposed { readonly lens: Lens; readonly light: Light; readonly palettes: Palettes; readonly t: number }

/** One moment of anything this look can draw, whether it comes from a finished reel or from a town that never stops. */
export interface Page extends Pick<Staged, "t" | "camera" | "place" | "performers" | "things"> {
  readonly setting: Pick<Place, "indoors" | "sky" | "ground" | "backdrop">;
  readonly light: Light; readonly palettes: Palettes;
  readonly wash: Wash;
}

export const createPagePainter = (canvas: Canvas) => {
  const pen = canvas.getContext("2d");
  const scenery = new WeakMap<PlaceDesign, Scenery>();
  const sceneryIn = (design: PlaceDesign, { indoors }: Page["setting"]) => { let made = scenery.get(design); if (!made) scenery.set(design, (made = sceneryOf(design, indoors))); return made; };
  const drifting = new WeakMap<readonly Block[], Card>();
  const driftingCard = (blocks: readonly Block[]) => { let card = drifting.get(blocks); if (!card) drifting.set(blocks, (card = cardOf(blocks))); return card; };

  const printed = (brush: Brush, { block }: Cutout, { middle: [mx, my], right, up, width, height }: Print, light: Light) => {
    const at = (x: number, y: number): Vec2 => [mx + right[0] * x + up[0] * y, my + right[1] * x + up[1] * y];
    for (const { x, y, width: w, height: h, color, glow } of block.panels) {
      const corners = [at(x - w / 2, y - h / 2), at(x + w / 2, y - h / 2), at(x + w / 2, y + h / 2), at(x - w / 2, y + h / 2)];
      const pane = open([...corners, corners[0]!]);
      if (!isLit({ glow, color })) { brush.fill(pane, color); continue; }
      if (isGlass(color)) {
        const [top, bottom] = [at(x, y + h / 2), at(x, y - h / 2)];
        const view = pen.createLinearGradient(...top, ...bottom);
        view.addColorStop(0, mixed(light.sky[1]![1], "#ffffff", 0.12));
        view.addColorStop(1, light.sky.at(-1)![1]);
        pen.fillStyle = view;
        pen.fill(pane);
        continue;
      }
      pen.fillStyle = mixed(color, light.sky.at(-1)![1], 0.25);
      pen.fill(pane);
      brush.inside(pane, () => { pen.fillStyle = mixed(color, "#fff6d8", 0.45); pen.fill(open([at(x - w / 2, y - h / 2), at(x + w / 2, y - h / 2), at(x + w / 2, y - h * 0.05), at(x - w / 2, y + h * 0.35)])); });
    }
    if (!block.text) return;
    pen.save();
    pen.transform(right[0], right[1], -up[0], -up[1], mx, my);
    pen.font = `100px "${PAPER_FONT}"`;
    const size = Math.min((width * 0.86) / pen.measureText(block.text).width, (height * 0.62) / 72);
    pen.scale(size, size);
    pen.textAlign = "center";
    pen.fillStyle = brush.tone(inkFor(block));
    pen.fillText(block.text, 0, 36);
    pen.restore();
  };
  /** One cutout after another. Neighbours of one colour become one shape, as they would in a drawing. */
  const cutoutsDrawn = (brush: Brush, cutouts: readonly Cutout[], weight: number, light: Light) => {
    for (let i = 0; i < cutouts.length;) {
      const { block: { color, matter, glow } } = cutouts[i]!;
      let next = i + 1;
      while (next < cutouts.length && cutouts[next]!.block.color === color && cutouts[next]!.block.matter === matter && !cutouts[next - 1]!.print) next++;
      const run = cutouts.slice(i, next);
      const lamp = glow >= LAMP;
      brush.mass(run.map(({ mass, shade, rooted }): Part => ({ path: mass, color, shade: lamp ? 0 : shade, lit: rooted })), weight);
      if (lamp) { pen.fillStyle = mixed(color, "#fff4d4", 0.25); for (const { mass } of run) pen.fill(mass); }
      for (const cutout of run) {
        const { face, lid, grain, print } = cutout;
        if (lid && !lamp) brush.fill(lid, mixed(color, "#fff0d4", 0.26));
        if (face) { pen.save(); brush.line(face, 0.012); pen.restore(); brush.fill(face, color); }
        if (grain) brush.line(grain, 0.018, mixed(color, light.ink, 0.24));
        if (print) printed(brush, cutout, print, light);
      }
      i = next;
    }
  };

  const onCard = (anchor: Vec3, { lens, light }: Exposed, palette: Palette, faded: number, draw: (brush: Brush, scale: number) => void) => {
    const [x, y] = lens.place(anchor);
    const scale = lens.scaleAt(lens.depthOf(anchor));
    pen.save();
    pen.transform(scale, 0, 0, -scale, x, y);
    draw(createBrush(pen, { ...palette, ink: faded > 0 ? mixed(light.ink, light.haze, faded) : light.ink, contour: contourAt(scale) / scale }), scale);
    pen.restore();
  };
  /** Lamps and lit windows shine into the air around them. */
  const shining = (cutouts: readonly Cutout[], anchor: Vec3, { lens, light, t }: Exposed) => {
    const [ax, ay] = lens.place(anchor);
    const scale = lens.scaleAt(lens.depthOf(anchor));
    for (const { block: { glow, color, panels, width, height }, left, right, bottom, top, print } of cutouts) {
      const flicker = 1 + 0.05 * Math.sin(t * 7 + left * 9);
      if (glow >= LAMP) shine(pen, color, [ax + ((left + right) / 2) * scale, ay - ((bottom + top) / 2) * scale], clamp(Math.max(width, height) * 2.2 * scale, 60, 420) * flicker, light.lamps * glow * 0.55);
      if (!print) continue;
      for (const { x, y, glow: lit, color: pane, width: w, height: h } of panels) if (isLit({ glow: lit, color: pane }) && !isGlass(pane) && Math.max(w, h) * scale > 14) shine(pen, pane, [ax + (print.middle[0] + print.right[0] * x + print.up[0] * y) * scale, ay - (print.middle[1] + print.right[1] * x + print.up[1] * y) * scale], Math.max(w, h) * 1.7 * scale * flicker, light.lamps * 0.4);
    }
  };

  /** Things lie on the page as if seen from straight ahead, wherever the camera is. */
  const flattened = (design: ThingDesign, at: Transform, lens: Lens) => {
    const anchor: Vec3 = [at[3]!, at[7]!, at[11]!];
    const turned = [...at.slice(0, 3), 0, ...at.slice(4, 7), 0, ...at.slice(8, 11), 0];
    const size = Math.hypot(at[1]!, at[5]!, at[9]!);
    const above = aboveFor(anchor[1] + size * Math.max(...design.blocks.map((b) => b.y + b.height)), lens.down);
    return { anchor, turned, above, scale: lens.scaleAt(lens.depthOf(anchor)), corner: lens.place(anchor) };
  };
  const spotOnThing = (design: ThingDesign, at: Transform, point: Vec3, lens: Lens): Vec2 => {
    const { turned, above, scale, corner: [ax, ay] } = flattened(design, at, lens);
    const [x, y, z] = apply(turned, point);
    return [ax + x * scale, ay - (y - above * z) * scale];
  };
  const thingPieces = (design: ThingDesign, at: Transform, broken: number, owner: number, rank: number, exposed: Exposed): CutPiece[] => {
    const { lens, palettes, light } = exposed;
    const { blocks } = design;
    if (lens.depthOf([at[3]!, at[7]!, at[11]!]) < 0.4) return [];
    const { anchor, turned, above, scale, corner: [ax, ay] } = flattened(design, at, lens);
    const cutouts = cutOutAll(broken ? blocks.map((b, i) => ({ ...b, ...fragmentAt(b, i, broken) })) : blocks, turned, above, broken > 0);
    const away = lens.awayOf(anchor);
    const pieceOf = (some: readonly Cutout[], i: number): CutPiece => ({
      cutouts: some, owner, rank: rank + i * 1e-3,
      near: away - Math.max(...some.map(({ front }) => front)), far: away - Math.min(...some.map(({ back }) => back)), low: anchor[1] + Math.min(...some.map(({ bottom }) => bottom)), high: anchor[1] + Math.max(...some.map(({ top }) => top)),
      left: ax + Math.min(...some.map(({ left }) => left)) * scale - 8, right: ax + Math.max(...some.map(({ right }) => right)) * scale + 8,
      top: ay - Math.max(...some.map(({ top, back }) => top - above * back)) * scale - 8, bottom: ay - Math.min(...some.map(({ bottom, front }) => bottom - above * front)) * scale + 8,
      paint: (run) => {
        onCard(anchor, exposed, palettes.near, 0, (brush) => { brush.mass(run.map(({ mass, block: { color } }) => ({ path: mass, color }))); cutoutsDrawn(brush, run, 0.5, light); });
        shining(run, anchor, exposed);
      },
    });
    /** People can sit between the parts of a sofa, but not between those of a mug. */
    return isSmall(design, at) && !broken ? [pieceOf(cutouts, 0)] : cutouts.map((cutout, i) => pieceOf([cutout], i));
  };
  const cardPiece = (card: Card, anchor: Vec3, owner: number, exposed: Exposed, nearest: number): Drawn[] => {
    const { lens, palettes, light } = exposed;
    const depth = lens.depthOf(anchor);
    if (depth - card.front < 0.6) return [];
    const scale = lens.scaleAt(depth);
    const [ax, ay] = lens.place(anchor);
    const box = { left: ax + card.left * scale - 20, right: ax + card.right * scale + 20, top: ay - (card.top + 0.3) * scale, bottom: ay - (card.bottom - 0.3) * scale };
    if (box.right < -BLEED / 2 || box.left > WIDTH + BLEED / 2 || box.bottom < -BLEED || box.top > HEIGHT + BLEED) return [];
    const away = depth - nearest;
    const faded = light.reach ? 0.75 * (1 - Math.exp(-Math.max(0, away) / light.reach)) : 0;
    return [{
      ...box, owner, rank: 0, near: lens.awayOf(anchor) - card.front, far: lens.awayOf(anchor) - card.back, low: anchor[1], high: anchor[1] + card.top,
      draw: () => {
        onCard(anchor, exposed, palettes.setAt(away), faded, (brush) => cutoutsDrawn(brush, card.cutouts, away > 14 ? 0 : 0.6, light));
        shining(card.cutouts, anchor, exposed);
      },
    }];
  };

  /** Shadows lie on the ground, towards us because the light is low and behind, and to the right because it is on the left. */
  const shadow = ([x, y, z]: Vec3, half: number, tall: number, { lens, light }: Exposed) => {
    const [reach, aside] = [Math.min(2.6, tall * light.stretch * 0.7), Math.min(1.6, tall * light.stretch * 0.36)];
    const corner = (dx: number, dz: number) => lens.place([x + dx, y + 0.002, z + dz]);
    if (lens.depthOf([x, y, z + reach]) < 0.7) return;
    const [start, end] = [corner(0, 0), corner(aside, reach)];
    const fade = pen.createLinearGradient(...start, ...end);
    fade.addColorStop(0, seeThrough(light.ink, light.shadow));
    fade.addColorStop(1, seeThrough(light.ink, light.shadow * 0.12));
    pen.fillStyle = fade;
    const [flat, scale] = [clamp(Math.sin(lens.down), 0.1, 0.9), lens.scaleAt(lens.depthOf([x, y, z]))];
    const near = lens.scaleAt(lens.depthOf([x + aside, y, z + reach]));
    pen.beginPath();
    pen.ellipse(...start, half * scale, half * scale * flat, 0, Math.PI, Math.PI * 2);
    pen.ellipse(...end, half * 0.86 * near, half * 0.86 * near * flat, 0, 0, Math.PI);
    pen.closePath();
    pen.fill();
  };

  return ({ t, camera, place, performers, things, setting, light, palettes, wash }: Page): void => {
    const lens = createLens(camera);
    const exposed: Exposed = { lens, light, palettes, t };
    const { cards, lying, wall } = sceneryIn(place, setting);
    const nearest = lens.depthOf([0, 0, -1]);

    pen.save();
    pen.translate(WIDTH / 2, HEIGHT / 2);
    pen.rotate(-camera.roll);
    pen.translate(-WIDTH / 2, -HEIGHT / 2);
    if (wall) paintGround(pen, lens, light, palettes, place.ground, paintWall(pen, lens, palettes, light, wall.color, wall.back), t);
    else {
      paintSky(pen, lens, light, setting.sky, t);
      paintLand(pen, lens, light, setting, place.ground.color);
      paintGround(pen, lens, light, palettes, place.ground, lens.horizon, t);
    }
    for (const { color, z, depth } of lying) {
      const [, shore] = lens.place([0, 0, Math.min(z + depth / 2, lens.eye[2] - 1)]);
      const water = pen.createLinearGradient(0, lens.horizon, 0, shore);
      water.addColorStop(0, mixed(light.sky.at(-1)![1], color, 0.35));
      water.addColorStop(1, palettes.setAt(6).tone(color));
      pen.fillStyle = water;
      pen.fillRect(-BLEED, lens.horizon, WIDTH + 2 * BLEED, Math.max(0, shore - lens.horizon));
    }

    for (const { anchor: [x, y, z], left, right, top, front } of cards) if (y < ON_GROUND && top > 0.25 && z > -14) shadow([x, y, z + front * 0.4], ((right - left) / 2) * 0.96, Math.min(top, 2.4), exposed);
    for (const { design, at } of things) if (at[7]! < ON_GROUND) shadow([at[3]!, 0, at[11]! + design.depth * 0.3], (design.width / 2) * sizeOf(at), design.height * at[5]!, exposed);
    for (const { pose, role: { build } } of performers) if (pose.y < build.hip * pose.size) shadow([pose.x, 0, pose.z], build.shoulder * 0.8 * pose.size, build.neck * pose.size, exposed);

    const surfaces = things.flatMap(({ design, at, broken }) => (broken ? [] : design.blocks.map(({ x, y, z, width, height, depth, tilt }) => ({ at, x, z, width, depth, top: y + height, tilt })))).filter(({ tilt }) => Math.abs(tilt) < 0.2);
    const studio: Studio = {
      pen, lens, t, paints: { ink: light.ink, ...palettes.cast },
      cutouts: (design, at, owner, rank) => thingPieces(design, at, 0, owner, rank, exposed),
      spotOn: (design, at, point) => spotOnThing(design, at, point, lens),
      floorUnder: (x, z, height) => surfaces.reduce((highest, { at, top, ...surface }) => {
        const [lx, , lz] = applyInverse(at, [x, 0, z]);
        const [, y] = apply(at, [lx, top, lz]);
        return y > highest && y <= height + 0.03 && Math.abs(lx - surface.x) < surface.width / 2 && Math.abs(lz - surface.z) < surface.depth / 2 ? y : highest;
      }, 0),
      heldAt: (performer, side, hand) => {
        const touched = things.flatMap(({ design, at, broken }, i) => {
          if (broken) return [];
          const [x, y, z] = applyInverse(at, hand);
          const near = 0.1 / Math.hypot(at[1]!, at[5]!, at[9]!);
          const within = Math.abs(x) < design.width / 2 + near && y > -near && y < design.height + near && Math.abs(z) < design.depth / 2 + near;
          if (!within || isSmall(design, at)) return within ? [i] : [];
          /** A hand on furniture is on top of it or in front of it. */
          const under = design.blocks.filter((b) => Math.abs(x - b.x) < b.width / 2 + near && Math.abs(z - b.z) < b.depth / 2 + near);
          const on = z > design.depth / 2 - near || under.some((b) => isBar(b, at) && y > b.y && y < b.y + b.height) || (under.length > 0 && y > Math.max(...under.map((b) => b.y + b.height)) - near * 0.4);
          return on ? [i] : [];
        });
        const holding = things.findIndex(({ inHand }) => inHand?.performer === performer && inHand.side === side);
        /** The other hand helps to hold it, even over the furniture somebody sits on. */
        const held = holding >= 0 ? holding : touched.findLast((i) => things[i]!.inHand) ?? touched.at(-1);
        if (held === undefined) return undefined;
        const { design, at } = things[held]!;
        return { owner: FIRST_THING + held, small: isSmall(design, at) };
      },
      isBlocked: (shoulder, hand) => things.some(({ design, at, broken }) => {
        if (broken || isSmall(design, at)) return false;
        const [[, , from], [x, y, to]] = [applyInverse(at, shoulder), applyInverse(at, hand)];
        return design.blocks.some((b) => b.z - b.depth / 2 > from && b.z - b.depth / 2 < to && Math.abs(x - b.x) < b.width / 2 && y > b.y && y < b.y + b.height - 0.03);
      }),
    };
    const pieces = [
      ...cards.flatMap((card, i) => cardPiece(card, card.anchor, i, exposed, nearest)),
      ...place.living.flatMap(({ blocks, at }, i) => { const card = driftingCard(blocks); const [x, y, z] = at(t); return cardPiece(card, [card.anchor[0] + x, card.anchor[1] + y, card.anchor[2] + z], FIRST_DRIFTING + i, exposed, nearest); }),
      ...things.flatMap(({ design, at, broken }, i) => thingPieces(design, at, broken, FIRST_THING + i, 0, exposed)),
      ...performers.flatMap((performer: Performer, i) => figure(performer, FIRST_PERFORMER + i, studio)),
    ];
    let washed = false;
    const order = layered<Drawn | CutPiece>(pieces);
    for (let i = 0; i < order.length;) {
      const piece = order[i]!;
      if (!washed && piece.owner >= FIRST_THING) {
        washed = true;
        pen.fillStyle = seeThrough(wash.color, wash.strength);
        pen.fillRect(-BLEED, -BLEED, WIDTH + 2 * BLEED, HEIGHT + 2 * BLEED);
      }
      if ("draw" in piece) { piece.draw(); i++; continue; }
      const run: Cutout[] = [];
      for (let next = order[i]; next && "cutouts" in next && next.owner === piece.owner; next = order[++i]) run.push(...next.cutouts);
      piece.paint(run);
    }
    paintWeather(pen, light, { sky: setting.sky, indoors: setting.indoors, ground: setting.ground }, t);
    pen.restore();
    paintClosing(pen, light.ink, wash.closing);
  };
};

export const createStorybookRenderer = (production: Production, canvas: Canvas = createCanvas(WIDTH, HEIGHT)) => {
  const director = createDirector(production, STORYBOOK_PHYSIQUE, STORYBOOK_MANNER);
  const drawOverlay = createOverlay(production, "storybook");
  const paint = createPagePainter(canvas);
  const pen = canvas.getContext("2d");
  const settings = new Map(production.story.places.map((place) => [place.id, { setting: place, light: lightIn(place), palettes: createPalettes(lightIn(place)) }]));

  return (index: number): Canvas => {
    const isCover = index === COVER;
    const t = (isCover ? director.coverFrame() : index) / FPS;
    const timed = director.shots.findLast(({ from }) => t >= from) ?? director.shots[0]!;
    const staged = director.stageAt(t);
    const lead = timed.shot.cast[0];
    const mood = lead?.mood ?? "calm";
    const wash = washOf(mood, lead?.moodAfter ?? mood, smooth((t - timed.hitAt) / 0.3));
    paint({ ...staged, ...settings.get(staged.place.id)!, t, wash });
    drawOverlay(pen as unknown as CanvasRenderingContext2D, staged, isCover);
    return canvas;
  };
};
