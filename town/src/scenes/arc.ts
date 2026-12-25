/** Stories that go on: each instalment happens once, and the next one knows about it. */
import type { Thing } from "../../../render/src/story-spec.ts";
import { hourOf } from "../clock.ts";
import type { Feeling } from "../town.ts";
import { timesPlayed, type Form } from "./form.ts";
import { play } from "./play.ts";

export interface Instalment { readonly title: string; readonly cast: readonly string[]; readonly told: string; readonly whispers?: readonly string[]; readonly things?: readonly Thing[]; readonly keeps?: readonly string[]; readonly feelings?: readonly Feeling[]; readonly play: string }
export interface Arc { readonly id: string; readonly rests: number; readonly instalments: readonly Instalment[] }
export const MINUTES = 60;
export const feel = (who: string, about: string, by: number): Feeling => ({ who, about, by });
export const cross = (a: string, b: string): Feeling[] => [feel(a, b, -1), feel(b, a, -1)];
export const warm = (a: string, b: string): Feeling[] => [feel(a, b, 1), feel(b, a, 1)];

/** A story that plays at night waits for one. */
const isDark = (time: number) => hourOf(time) > 19.5 || hourOf(time) < 5;
/** The next instalment is played as soon as the people in it have time. */
export const formOf = ({ id, rests, instalments }: Arc): Form => ({
  id, rests, weight: 5,
  write: ({ town, free, time }) => {
    const next = instalments[timesPlayed(town, id)];
    const before = town.log.filter(({ form }) => form === id);
    if (!next || !next.cast.every((who) => free.some((one) => one.id === who))) return undefined;
    if (next.play.includes("^ night") && !isDark(time)) return undefined;
    const { title, cast, told, whispers = [], things = [], keeps = [], feelings = [] } = next;
    return { title, told, whispers, feelings, settles: [], because: before.slice(-1).map((scene) => scene.id), keeps: things.filter((one) => keeps.includes(one.id)), script: { cast, things, newcomers: [], steps: play(next.play) } };
  },
});
