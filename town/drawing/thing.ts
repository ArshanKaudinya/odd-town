/** Turns the description of a thing into solids. */
import { COLORS } from "./colors.ts";
import { noise, type Transform } from "./geometry.ts";
import { thingNamed, type Piece, type Thing } from "./vocabulary.ts";
import { block, boundsOf, box, moved, scaled, type Block } from "./block.ts";
import { readyMade } from "./ready-made.ts";

/** Stands on y = 0, centred on x and z. One design is one object, so it can be built once and reuse it. */
export interface ThingDesign { readonly name: string; readonly blocks: readonly Block[]; readonly width: number; readonly height: number; readonly depth: number; /** For the pieces of a broken thing: what it was. */ readonly whole?: ThingDesign }

/** A thing as it is seen at a moment. */
export interface StagedThing { readonly design: ThingDesign; readonly at: Transform; /** Seconds since it broke apart; 0 while whole. */ readonly broken: number }

const designOf = (name: string, loose: readonly Block[]): ThingDesign => {
  const { left, right, bottom, top, back, front } = boundsOf(loose);
  return { name, blocks: moved(loose, -(left + right) / 2, -bottom, -(back + front) / 2), width: right - left, height: top - bottom, depth: front - back };
};

const cut = ({ shape, color, width, height, depth, x, y, z, facing, tilt, text }: Piece): Block[] => {
  const solid = block(shape, COLORS[color], [width, height, depth], [x, y, z], { facing, tilt: (tilt * Math.PI) / 180, text: shape === "box" ? text : "" });
  if (!text || shape === "box") return [solid];
  return [solid, box(COLORS.cream, [width * 0.72, Math.min(height * 0.4, width * 0.3), 0.03], [x, y + height * 0.32, z + depth / 2 + 0.02], { text })];
};

export const createThings = (known: readonly Thing[]) => {
  const made = new Map<string, ThingDesign>();
  return (name: string): ThingDesign => {
    let design = made.get(name);
    if (!design) {
      const thing = thingNamed(known, name);
      if (!thing) throw new Error(`nothing is called ${name}`);
      const { base, color, text, pieces } = thing;
      made.set(name, (design = designOf(name, base === "custom" ? pieces.flatMap(cut) : readyMade(base, color === "natural" ? undefined : COLORS[color], text))));
    }
    return design;
  };
};
export type Things = ReturnType<typeof createThings>;

const SHARDS_AT_LEAST = 8;
const shards = new WeakMap<ThingDesign, ThingDesign>();
/** The same thing cut into enough pieces to shatter convincingly, none of them too small to see. */
export const shattered = (design: ThingDesign): ThingDesign => {
  let cutUp = shards.get(design);
  if (!cutUp) {
    const biggest = [...design.blocks].sort((a, b) => b.width * b.height - a.width * a.height).slice(0, SHARDS_AT_LEAST);
    const each = Math.max(1, Math.ceil(SHARDS_AT_LEAST / biggest.length));
    const size = Math.max(design.width, design.height);
    const blocks = design.blocks.length >= SHARDS_AT_LEAST ? design.blocks : biggest.flatMap((b, k) => Array.from({ length: each }, (_, i): Block => {
      const seed = k * 17 + i;
      const [width, height] = [size * (0.3 + 0.25 * noise(seed)), size * (0.2 + 0.2 * noise(seed + 5))];
      return { ...b, shape: "box", facing: "up", tilt: 0, text: "", panels: [], width, height, depth: size * 0.1, x: b.x + (noise(seed + 2) - 0.5) * b.width, y: b.y + ((i + 0.5) / each) * b.height * 0.8, z: b.z + (noise(seed + 3) - 0.5) * b.depth };
    }));
    shards.set(design, (cutUp = { ...design, blocks, whole: design }));
  }
  return cutUp;
};

const alive = new WeakMap<ThingDesign, ThingDesign>();
/** A thing at the size of a head and torso, ready to be given arms, legs and a face. */
export const aliveDesign = (design: ThingDesign): ThingDesign => {
  let grown = alive.get(design);
  if (!grown) alive.set(design, (grown = designOf(design.name, scaled(design.blocks, Math.min(1.25 / design.width, 1.2 / design.height, 1.1 / design.depth)))));
  return grown;
};
/** The front of the biggest surface facing the viewer, where a living thing wears its face. `edge` is how far that surface reaches sideways. */
export const faceSpotOf = ({ blocks, height }: ThingDesign) => {
  const area = (b: Block) => Math.min(b.width, 1.4 * b.height) * Math.min(b.height, 1.4 * b.width);
  const face = blocks.reduce((best, b) => (area(b) > area(best) * 1.05 || (area(b) > area(best) * 0.6 && b.z + b.depth / 2 > best.z + best.depth / 2) ? b : best));
  const y = face.y + face.height * (face.shape === "cone" || face.shape === "roof" ? 0.32 : 0.54);
  const across = face.shape === "box" ? 0.82 : 0.6;
  return { color: face.color, x: face.x, y: Math.min(y, height), z: Math.max(...blocks.filter((b) => Math.abs(b.x - face.x) < b.width / 2 && y > b.y && y < b.y + b.height).map((b) => b.z + b.depth / 2)) + 0.015, size: Math.min(face.width * across, face.height * 0.9, 0.85), edge: Math.abs(face.x) + face.width / 2 };
};
