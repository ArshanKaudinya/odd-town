/** Builds the street once: the houses with their signs, what stands between them, and the town behind. */
import { moved, type Block } from "../../render/src/design/block.ts";
import type { PlaceDesign } from "../../render/src/design/place.ts";
import { designOf, type ThingDesign } from "../../render/src/design/thing.ts";
import { house, pine, readyMade, tree } from "../../render/src/design/ready-made.ts";
import type { ReadyMade } from "../../render/src/story-spec.ts";
import { chanceFor } from "../src/chance.ts";
import { FRONT, LENGTH, LOTS, workspotOf } from "../src/street.ts";

const HOUSE_DEPTH = 3;
/** How wide the engine's pattern of slabs is. */
const SLABS = 18.7;
const at = (design: ThingDesign, x: number, z: number) => moved(design.blocks, x, 0, z);
const ready = (name: ReadyMade, color?: string, text = "") => designOf(name, readyMade(name, color, text));

const BEHIND = [...Array(17).keys()].flatMap((i): Block[] => {
  const chance = chanceFor("behind", i);
  const x = -9 + i * 5.4 + chance.between(-0.8, 0.8);
  return i % 4 === 3 ? moved(pine(chance.between(2, 2.8)), x, 0, -13) : moved(house({ wall: chance.pick(["#d9a98a", "#b9c7a7", "#c9b0c4", "#9fb8c9", "#e6d2b5"]), roof: chance.pick(["#7a5a3c", "#6a4a6e", "#566a8c", "#8a4a40"]), width: chance.between(3.6, 4.6), height: chance.between(4.4, 7) }), x, 0, -13 - chance.between(0, 2));
});
const BETWEEN = LOTS.slice(1).flatMap((lot, i): Block[] => {
  const gap = lot.x - lot.width / 2 - 0.75;
  if (i % 3 === 1) return at(ready("street-lamp"), gap, FRONT + 0.5);
  if (i % 3 === 2) return moved(tree(1.5), gap, 0, FRONT + 0.3);
  return at(ready("flowers", ["#cf3f34", "#6f4a9e", "#e88132"][i % 3]), gap, FRONT + 0.35);
});
const stand = workspotOf("stand");
const STAND = [...at(ready("counter", "#f4c62f", "LEMONADE"), stand.x, stand.z + 0.55).map((block): Block => ({ ...block, width: block.width * 0.6, height: block.height * 0.62, y: block.y * 0.62, x: stand.x + (block.x - stand.x) * 0.6 }))];
const BENCHES = [LOTS[4]!, LOTS[8]!].flatMap((lot) => at(ready("bench"), lot.x - 1.3, FRONT + 0.7));

export const STREET: PlaceDesign = {
  id: "street", landmarks: new Map(), lane: -1.7, giantAt: -9,
  sky: { top: "#3e7fd2", low: "#b8d0ec" }, ground: { color: "#c9b79a", detail: "#d8c9ae", pattern: "slabs", repeats: SLABS },
  blocks: [
    ...BEHIND,
    ...LOTS.flatMap(({ x, width, height, wall, roof, sign }) => moved(house({ wall, roof, width, height, text: sign }), x, 0, FRONT - HOUSE_DEPTH / 2)),
    ...BETWEEN, ...BENCHES, ...STAND,
    ...[-1.6, LENGTH + 1.6].flatMap((x) => moved(tree(2), x, 0, FRONT)),
  ],
  living: [],
};
