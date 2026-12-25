/** What a way of writing scenes gets to work with, and what it hands back. */
import type { Thing } from "../../../render/src/story-spec.ts";
import type { Chance } from "../chance.ts";
import type { Resident } from "../residents.ts";
import type { Scene, TownState } from "../town.ts";

export type Sketch = Pick<Scene, "title" | "form" | "script" | "told" | "whispers" | "because" | "feelings" | "keeps" | "settles">;
export interface Occasion { readonly town: TownState; /** Who is up and has nothing on. */ readonly free: readonly Resident[]; readonly time: number; readonly chance: Chance }
export interface Form { readonly id: string; /** Seconds before it may be used again. */ readonly rests: number; readonly weight: number; readonly write: (occasion: Occasion) => Omit<Sketch, "form"> | undefined }

export const thing = (id: string, base: Thing["base"], color: Thing["color"] = "natural", text = ""): Thing => ({ id, base, color, text, pieces: [] });
export const timesPlayed = ({ log }: TownState, form: string) => log.filter((scene) => scene.form === form).length;
