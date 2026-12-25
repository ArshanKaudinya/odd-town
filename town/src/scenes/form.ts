/** What a way of writing scenes gets to work with, and what it hands back. */
import type { Thing } from "../../../render/src/story-spec.ts";
import type { Chance } from "../chance.ts";
import type { Resident } from "../residents.ts";
import type { Scene, TownState } from "../town.ts";

export type Sketch = Pick<Scene, "title" | "form" | "script" | "told" | "whispers" | "because" | "feelings" | "keeps" | "settles">;
export interface Occasion { readonly town: TownState; /** Who is up and has nothing on. */ readonly free: readonly Resident[]; readonly time: number; readonly chance: Chance }
export interface Form { readonly id: string; /** Seconds before it may be used again. */ readonly rests: number; readonly weight: number; readonly write: (occasion: Occasion) => Omit<Sketch, "form"> | undefined }

export const thing = (id: string, base: Thing["base"], color: Thing["color"] = "natural", text = ""): Thing => ({ id, base, color, text, pieces: [] });
/** Counts one that is still going on, too. */
export const timesPlayed = ({ played, log, time }: TownState, form: string) => (played[form] ?? 0) + log.filter((scene) => scene.form === form && scene.until > time).length;
export const timesMentioned = ({ mentions, log, time }: TownState, form: string, about: string) => (mentions[`${form}>${about}`] ?? 0) + log.filter((scene) => scene.form === form && scene.until > time && scene.because.includes(about)).length;
