/** What the page offers to do next, from what is going on around somebody's character. The same moment and turn always give the same offers. */
import { deedCalled, isWorthwhile, DEEDS, type Deed } from "../town/src/deeds.ts";
import type { BondKind, Life } from "../town/src/lives.ts";
import { deedWith, type Neighbour } from "./town-words.ts";

export type Suggestion = { readonly id: string; readonly label: string } & (
  | { readonly kind: "deed"; readonly deed: Deed; readonly other?: string }
  | { readonly kind: "talk"; readonly other: string }
  /** Something bigger, to be typed or changed first. */
  | { readonly kind: "idea" }
);
export interface Now {
  readonly life: Pick<Life, "coins" | "holds" | "habit" | "done" | "paid"> & { readonly bonds: readonly (Neighbour & { readonly kind: BondKind })[] };
  /** The nearest first, by the names they go by. */ readonly around: readonly Neighbour[];
  /** What would help the town's story along. */ readonly wanted: readonly string[];
  readonly time: number; /** Goes up whenever others are to be shown. */ readonly turn: number;
}

const MOST = 5;
/** Whoever has less than this cannot buy much. */
const BROKE = 3;
const NEAR = 4;
const IDEAS = ["Ride a giant snail", "Let it rain doughnuts", "Turn Gus into a frog", "Paint the bank pink", "Open a zoo on the square", "Walk a very small elephant", "Dig for treasure", "Swap hats with the mayor"] as const;
/** What anybody does with somebody they happen to meet. The others need a reason. */
const CASUAL = ["fight", "waltz", "high-five", "pie", "arm-wrestle", "secret", "race", "tickle", "hug", "chess", "serenade", "box", "handshake"] as const;
/** As it is said out of the blue, where the button on its own would be too short. */
const ALONE: Readonly<Record<string, string>> = { withdraw: "Go to the bank", bounce: "Try the trampoline", disco: "Hit the dance floor", wish: "Toss a coin in the fountain", "hold-letter": "Always hold a letter", worm: "Do the worm" };
const HELD = ["hold-letter", "hold-balloon", "hold-wooden-sword", "hold-crown", "hold-umbrella"] as const;

const nth = <T,>(all: readonly T[], turn: number): T | undefined => all[turn % all.length];
const promised = (bonds: Now["life"]["bonds"]) => bonds.find(({ kind }) => kind === "engaged" || kind === "married");
const pays = ({ life, time }: Pick<Now, "life" | "time">, deed: Deed) => isWorthwhile(life, deed, time);

const offer = (now: Pick<Now, "life" | "time">, id: string | undefined, other?: Neighbour): Suggestion[] => {
  const deed = id === undefined ? undefined : deedCalled(id);
  if (!deed || !pays(now, deed) || (deed.needs === "somebody" && !other)) return [];
  const them = deed.needs === "somebody" ? other : undefined;
  return [{ kind: "deed", id: them ? `${deed.id}>${them.id}` : deed.id, deed, ...(them && { other: them.id }), label: them ? deedWith(deed, them.name, now.life.holds) : (ALONE[deed.id] ?? deed.label) }];
};
/** What two people are to each other decides what comes next between them. */
const nextBetween = ({ bonds }: Now["life"], them: string) => {
  const bond = bonds.find(({ id }) => id === them)?.kind;
  if (bond === "engaged") return "marry";
  if (bond === "married") return "waltz";
  return !bond || bond === "rivals" ? "befriend" : promised(bonds) ? "hug" : "propose";
};
const once = (all: readonly Suggestion[]) => all.filter(({ id }, i) => all.findIndex((one) => one.id === id) === i);

export const suggestionsFor = (now: Now): readonly Suggestion[] => {
  const { life, around, wanted, turn } = now;
  const near = around.slice(0, NEAR);
  const [one, another] = [nth(near, turn), nth(near, turn + 1)];
  const partner = promised(life.bonds);
  const untried = DEEDS.filter((deed) => deed.needs === "nobody" && deed.group !== "hands" && deed.id !== "stop" && !life.done[deed.id] && pays(now, deed));
  /** Whatever this moment calls for comes first, and stays while others change. */
  const timely = [...offer(now, nth(wanted, turn), one), ...(partner?.kind === "engaged" ? offer(now, "marry", partner) : []), ...(life.coins < BROKE ? offer(now, "withdraw") : []), ...(life.holds ? offer(now, "give", near[0]) : [])];
  return once([
    ...timely.slice(0, 3), ...(life.habit ? offer(now, "stop") : []), ...offer(now, nth(CASUAL, turn), one), ...(another ? [{ kind: "talk", id: `talk>${another.id}`, other: another.id, label: `Talk to ${another.name}` } as const] : []),
    ...offer(now, nth(untried, turn * 7)?.id), { kind: "idea", id: "idea", label: nth(IDEAS, turn)! }, ...(turn % 2 && !life.holds ? offer(now, nth(HELD, turn >> 1)) : offer(now, one && nextBetween(life, one.id), one)), ...offer(now, nth(untried, turn * 7 + 3)?.id),
  ]).slice(0, MOST);
};

/** What there is to do with somebody who was pressed, besides talking. */
export const dealingsWith = ({ life, time, them }: Pick<Now, "life" | "time"> & { readonly them: Neighbour }): readonly Suggestion[] =>
  once([nextBetween(life, them.id), "fight", life.holds ? "give" : "waltz", "high-five"].flatMap((id) => offer({ life, time }, id, them))).slice(0, 3);
