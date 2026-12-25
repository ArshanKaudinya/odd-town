/** What comes of pressing somebody who only passes by. */
import { CRITTERS } from "../critters.ts";
import type { Deed } from "./deed.ts";

export const PASSING: readonly Deed[] = CRITTERS.map(({ id, title, note, enact }) => ({ id, group: "passing", label: title, about: note, words: [], needs: "nobody", enact }));
