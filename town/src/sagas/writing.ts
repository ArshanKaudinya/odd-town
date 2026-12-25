/** The words the sagas are written in. Every one makes a piece of a draft, and knows which moods, hats and motions there are. */
import type { Color } from "../../../render/src/colors.ts";
import type { Action, Effect, Mood, Motion, Piece, ReadyMade, Shape, Sky, Thing } from "../../../render/src/story-spec.ts";
import type { HouseChange } from "../house.ts";
import type { BodyShape, EyeStyle, FaceWear, GarmentKind, Hair, Hat, Part, PatternKind, Species } from "../look.ts";
import type { Burst, Gait, Weather } from "../script.ts";
import type { TaskPlan } from "../story.ts";
import type { Feeling } from "../town.ts";
import type { SagaChapter, SagaChoice } from "./saga.ts";

type Worn = readonly { readonly kind: GarmentKind; readonly color: Color }[];
interface Dress {
  readonly height?: number; readonly build?: Partial<Record<BodyShape, number>>; readonly paint?: Partial<Record<Part, Color>>;
  readonly eyes?: EyeStyle; readonly hair?: Hair; readonly hat?: Hat; readonly face?: FaceWear; readonly pattern?: { readonly kind: PatternKind; readonly color: Color };
}
interface Redress extends Dress { readonly on?: Worn; readonly off?: readonly GarmentKind[] }
type Repaint = Partial<Pick<HouseChange, "style" | "sign" | "yard">> & Partial<Record<"wall" | "roof" | "door" | "trim", Color>>;
export interface Newcomer extends Dress { readonly id: string; readonly species: Species; readonly madeOf?: string; readonly paint: Partial<Record<Part, Color>>; readonly garments?: Worn }

type WrittenStep = Readonly<{ kind: string } & Record<string, unknown>>;
export const say = (who: string, mood: Mood, text: string, action?: Action): WrittenStep => ({ kind: "say", who, mood, text, ...(action && { action }) });
export const act = (who: string, action: Action, mood: Mood): WrittenStep => ({ kind: "act", who, action, mood });
export const all = (action: Action, mood: Mood): WrittenStep => ({ kind: "all", action, mood });
export const arrive = (who: string): WrittenStep => ({ kind: "arrive", who });
export const leave = (who: string): WrittenStep => ({ kind: "leave", who });
/** `to` is somebody, a thing, or a way such as "round". */
export const move = (who: string, to: string, gait: Gait): WrittenStep => ({ kind: "move", who, to, gait });
/** The first motion of a thing brings it in. */
export const prop = (thing: string, motion: Motion): WrittenStep => ({ kind: "thing", thing, motion });
export const change = (who: string, effect: Effect, level: number, pileOf = ""): WrittenStep => ({ kind: "change", who, effect, level, pileOf });
export const wear = (who: string, dress: Redress): WrittenStep => ({ kind: "wear", who, change: dress });
export const become = (who: string, job: string): WrittenStep => ({ kind: "become", who, job });
export const paint = (place: string, repaint: Repaint): WrittenStep => ({ kind: "paint", place, change: repaint });
export const weather = (kind: Weather, of = ""): WrittenStep => ({ kind: "weather", weather: kind, of });
export const burst = (at: string, kind: Burst): WrittenStep => ({ kind: "burst", at, burst: kind });
export const sky = (kind: Sky): WrittenStep => ({ kind: "sky", sky: kind });

type Trio = readonly [number, number, number];
/** Width, height and depth, then where it is: its middle, its underside, and how far forward. */
export const solid = (shape: Shape, color: Color, [width, height, depth]: Trio, [x, y, z]: Trio, more: Partial<Pick<Piece, "facing" | "tilt" | "text">> = {}): Piece => ({ shape, color, width, height, depth, x, y, z, facing: "up", tilt: 0, text: "", ...more });
export const disc = (color: Color, size: Trio, spot: Trio) => solid("cylinder", color, size, spot, { facing: "front" });
export const built = (id: string, pieces: Piece[]): Thing => ({ id, base: "custom", color: "natural", text: "", pieces });
export const readyMade = (id: string, base: ReadyMade, color: Thing["color"] = "natural", text = ""): Thing => ({ id, base, color, text, pieces: [] });

interface Written {
  readonly heading: string; readonly told: string; readonly whispers: readonly [string, string, string];
  readonly cast: readonly string[]; readonly newcomers?: readonly Newcomer[]; readonly things?: readonly Thing[];
  readonly steps: readonly WrittenStep[]; readonly task?: TaskPlan;
  readonly feelings?: readonly Feeling[]; readonly keeps?: readonly string[]; readonly settles?: readonly string[];
}
export const chapter = ({ heading, task, ...draft }: Written, question: string, ...choices: readonly SagaChoice[]): SagaChapter => ({ heading, draft: { title: heading, ...draft }, question, choices, ...(task && { task }) });
/** The label says `{goal}` where the number goes. */
export const task = (label: string, deeds: readonly string[], done: string): TaskPlan => ({ label, deeds, done });
export const ending = (written: Written) => chapter(written, "");
export const choice = (label: string, means: string, next: string): SagaChoice => ({ label, means, next });
