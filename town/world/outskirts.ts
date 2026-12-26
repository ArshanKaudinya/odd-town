/** The two pieces of land off the ends of Main Street: what grows and stands there apart from its places. */
import type { Pair } from "./carving.ts";

/** What nobody walks through there, on the map, and how wide it is from its middle. */
export const OBSTACLES: readonly (readonly [...Pair, radius: number])[] = [];
