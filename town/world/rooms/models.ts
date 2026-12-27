/** What every piece of furniture looks like and what it does when it is used. */
import type { FurnitureId } from "../../src/room.ts";
import type { Model } from "./craft.ts";
import { bearRug, bookcase, ceilingTree, cloudBed, doorMat, echoJar, foldedGhost, footStool, mushroomTable, plant, roundRug, rubberDuck, smallestTown, sockDrawer, table, volcano } from "./curios.ts";
import { crookedPicture, cuckooClock, portrait, singingFish, tinyDoor, windowPiece } from "./hangings.ts";
import { discoBall, fireflyJar, floorLamp, moonLamp, neonSock } from "./lights.ts";
import { aquarium, fridge, globe, grandfatherClock, jukebox, piano, stove, toaster } from "./machines.ts";
import { armchair, bath, bed, hammock, sofa, stool, throne, trampoline } from "./seats.ts";

export const MODELS: Readonly<Record<FurnitureId, Model>> = {
  bed, stool, table, "round-rug": roundRug, "floor-lamp": floorLamp, plant, "crooked-picture": crookedPicture, armchair, sofa, bookcase, bath, fridge, stove, "grandfather-clock": grandfatherClock, jukebox, aquarium, toaster, globe, "disco-ball": discoBall,
  "singing-fish": singingFish, "cuckoo-clock": cuckooClock, portrait, window: windowPiece, "neon-sock": neonSock, hammock, trampoline, "rubber-duck": rubberDuck, "bear-rug": bearRug, "door-mat": doorMat, "sock-drawer": sockDrawer, piano, throne, volcano,
  "firefly-jar": fireflyJar, "tiny-door": tinyDoor, "cloud-bed": cloudBed, "moon-lamp": moonLamp, "mushroom-table": mushroomTable, "folded-ghost": foldedGhost, "ceiling-tree": ceilingTree, "echo-jar": echoJar, "foot-stool": footStool, "smallest-town": smallestTown,
};
