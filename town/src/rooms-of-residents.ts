/** Behind the doors of those who were here from the start. They did not choose any of it for visitors. */
import { COLORS, type Color } from "../drawing/colors.ts";
import type { Hex } from "./paint.ts";
import { FIRST_ROOM, type FLOORS, type FurnitureId, type PAPERS, type Room } from "./room.ts";

type Put = readonly [kind: FurnitureId, x: number, z: number, turns?: number];
const room = ([paper, papered]: readonly [(typeof PAPERS)[number], Color], [floor, floored]: readonly [(typeof FLOORS)[number], Color], ...pieces: readonly Put[]): Room => ({
  paper: { kind: paper, color: COLORS[papered] as Hex }, floor: { kind: floor, color: COLORS[floored] as Hex }, pieces: pieces.map(([kind, x, z, turns = 0]) => ({ kind, x, z, turns })),
});
const ROOMS: Readonly<Record<string, Room>> = {
  /** Three stoves, and a throne that is kept free for the prize. */
  odile: room(["checks", "pink"], ["tiles", "cream"], ["stove", 0, 0], ["stove", 2, 0], ["stove", 4, 0], ["portrait", 7, 0], ["throne", 7, 0], ["bed", 11, 0], ["table", 5, 5], ["toaster", 0, 4], ["toaster", 0, 6], ["toaster", 0, 8], ["cloud-bed", 11, 7], ["door-mat", 2, 9]),
  /** Nothing in the middle, so that it can be measured. */
  gus: room(["plain", "yellow"], ["herringbone", "tan"], ["crooked-picture", 0, 0], ["crooked-picture", 3, 0], ["crooked-picture", 6, 0], ["crooked-picture", 9, 0], ["table", 0, 0], ["table", 3, 0], ["bookcase", 7, 0], ["bookcase", 9, 0], ["bed", 11, 0], ["stool", 1, 9], ["stool", 4, 9], ["stool", 7, 9], ["stool", 10, 9], ["grandfather-clock", 13, 9]),
  /** Three portraits, one throne, and one stool for the public. */
  mayor: room(["stripes", "purple"], ["carpet", "dark-red"], ["portrait", 2, 0], ["portrait", 6, 0], ["portrait", 10, 0], ["bear-rug", 5, 2], ["throne", 6, 1], ["plant", 4, 1], ["plant", 9, 1], ["floor-lamp", 0, 0], ["floor-lamp", 13, 0], ["piano", 11, 3], ["bed", 0, 3], ["stool", 6, 9], ["door-mat", 9, 9]),
  /** The same desk four times, each correcting the one before. */
  nell: room(["bricks", "peach"], ["boards", "brown"], ["bookcase", 0, 0], ["bookcase", 2, 0], ["window", 5, 0], ["bookcase", 9, 0], ["bookcase", 11, 0], ["floor-lamp", 13, 0], ["table", 1, 3], ["table", 5, 3], ["table", 1, 6], ["table", 5, 6], ["stool", 4, 4], ["stool", 8, 4], ["stool", 4, 7], ["stool", 8, 7], ["echo-jar", 9, 9], ["bed", 11, 5]),
  /** She sits high, and whoever wants something sits low. */
  dot: room(["spots", "yellow"], ["tiles", "light-blue"], ["throne", 0, 3, 1], ["table", 2, 2, 1], ["stool", 5, 3], ["window", 1, 0], ["fridge", 5, 0], ["neon-sock", 8, 0], ["bed", 11, 0], ["trampoline", 7, 5], ["rubber-duck", 10, 6], ["door-mat", 1, 9]),
  /** Everything is ready. He put out six chairs. */
  kevin: room(["plain", "light-blue"], ["tiles", "light-grey"], ["jukebox", 5, 0], ["cuckoo-clock", 9, 0], ["toaster", 0, 5], ["bed", 0, 0], ["round-rug", 5, 4], ["table", 6, 5], ["stool", 5, 5], ["stool", 9, 5], ["stool", 5, 7], ["stool", 9, 7], ["stool", 7, 4], ["stool", 7, 8], ["disco-ball", 11, 3], ["sofa", 10, 0], ["door-mat", 11, 9]),
  /** He keeps warm. The other two are family. */
  bertrand: room(["flowers", "orange"], ["carpet", "red"], ["fridge", 0, 0], ["fridge", 2, 0], ["portrait", 5, 0], ["stove", 5, 0], ["stove", 8, 0], ["stove", 11, 0], ["bear-rug", 1, 4], ["volcano", 6, 4], ["armchair", 10, 4, 3], ["floor-lamp", 13, 3], ["floor-lamp", 13, 9], ["mushroom-table", 9, 7]),
  /** The fridge has said nothing for nine years. */
  stoop: room(["checks", "grey"], ["boards", "dark-brown"], ["bookcase", 0, 0], ["bookcase", 2, 0], ["crooked-picture", 5, 0], ["bookcase", 10, 0], ["bookcase", 12, 0], ["fridge", 6, 3], ["floor-lamp", 4, 5], ["floor-lamp", 9, 5], ["stool", 6, 7], ["stool", 8, 7], ["toaster", 0, 3], ["bed", 11, 4], ["grandfather-clock", 0, 9]),
  /** The aquarium faces the wall. He can feel them looking. */
  ivo: room(["stripes", "teal"], ["boards", "tan"], ["hammock", 0, 0], ["globe", 6, 0], ["aquarium", 9, 0, 2], ["plant", 8, 0], ["plant", 12, 0], ["plant", 13, 0], ["round-rug", 4, 4], ["table", 5, 5], ["armchair", 9, 5, 3], ["sock-drawer", 0, 8, 1], ["firefly-jar", 13, 8], ["crooked-picture", 9, 0]),
  /** Three windows, and plants that listen when she can not. */
  agnes: room(["flowers", "lavender"], ["carpet", "pink"], ["window", 0, 0], ["window", 4, 0], ["window", 8, 0], ["cuckoo-clock", 12, 0], ["armchair", 1, 1, 2], ["plant", 0, 0], ["plant", 3, 0], ["plant", 7, 0], ["echo-jar", 11, 0], ["grandfather-clock", 13, 0], ["sock-drawer", 9, 0], ["round-rug", 4, 4], ["sofa", 4, 6, 2], ["bed", 11, 5], ["sock-drawer", 0, 6, 1]),
  /** The stool faces the little door. One day something will come through it. */
  tobias: room(["fish", "light-blue"], ["herringbone", "brown"], ["tiny-door", 6, 0], ["door-mat", 6, 1], ["stool", 6, 4, 2], ["window", 1, 0], ["singing-fish", 9, 0], ["bed", 0, 1], ["globe", 13, 0], ["echo-jar", 4, 0], ["table", 9, 5], ["door-mat", 0, 9], ["door-mat", 3, 9], ["door-mat", 6, 9], ["door-mat", 9, 9], ["floor-lamp", 13, 5]),
  /** Everything a local has, going by the pictures. */
  lorna: room(["eyes", "lime"], ["clouds", "light-blue"], ["sofa", 0, 0, 2], ["portrait", 5, 0], ["neon-sock", 8, 0], ["bath", 5, 4], ["ceiling-tree", 11, 0], ["moon-lamp", 0, 4], ["toaster", 3, 4], ["round-rug", 9, 5], ["toaster", 11, 6], ["bed", 2, 7, 3], ["globe", 13, 4], ["globe", 13, 6], ["plant", 7, 2, 2]),
};
/** Whoever is not known here has what everybody finds at first. */
export const roomOfResident = (id: string): Room => (Object.hasOwn(ROOMS, id) ? ROOMS[id]! : FIRST_ROOM);
