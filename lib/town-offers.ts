/** What the page offers to do, from where somebody's character stands and what has become of them. The same moment and turn always give the same offers. */
import { deedCalled, isWorthwhile, DEEDS, type Deed } from "../town/src/deeds.ts";
import type { BondKind, Life } from "../town/src/lives.ts";
import { ACTS } from "../town/src/deeds/acts.ts";
import { placeCalled, type PlaceId } from "../town/src/places.ts";
import { deedWith, nameWithin, type Neighbour } from "./town-words.ts";

export type Offer = { readonly id: string; readonly label: string } & (
  | { readonly kind: "deed"; readonly deed: Deed; readonly other?: string; /** The id of what is in their hand, if that is what they would give. */ readonly gift?: string }
  | { readonly kind: "talk"; readonly other: string }
);
export interface Now {
  readonly life: Pick<Life, "coins" | "holds" | "habit" | "done" | "paid"> & { readonly bonds: readonly (Neighbour & { readonly kind: BondKind })[] };
  /** The nearest first, by the names they go by, with how many metres away they are. */ readonly around: readonly (Neighbour & { readonly away: number })[];
  /** What they stand at. */ readonly at?: PlaceId; /** What would help the town's story along. */ readonly wanted: readonly string[];
  readonly time: number; /** Goes up whenever others are to be shown. */ readonly turn: number;
}

/** Metres. Somebody this near is somebody one is standing with. */
const WITH_THEM = 6;
/** Whoever has less than this cannot buy much. */
const BROKE = 3;
const AT_ONE_PLACE = 3;
/** With whoever happens to be near. The others need a reason, or have one of their own. */
const [NEEDS_A_REASON, UNSAID] = [new Set(["befriend", "propose", "marry", "part", "sorry", "give"]), new Set(["stop", "put-down"])];
const CASUAL = DEEDS.filter(({ id, needs, place }) => needs === "somebody" && !place && !NEEDS_A_REASON.has(id));
const ANYWHERE = DEEDS.filter(({ id, needs, place, group }) => needs === "nobody" && !place && group === "moves" && !UNSAID.has(id));
/** Next to each other in the list are deeds of the same kind, so what is offered at once comes from all over it. */
const STRIDE = 17;

const nth = <T,>(all: readonly T[], turn: number): T | undefined => all[turn % all.length];
const promised = (bonds: Now["life"]["bonds"]) => bonds.find(({ kind }) => kind === "engaged" || kind === "married");
const offer = (life: Now["life"], deed: Deed | undefined, other?: Neighbour): Offer[] => {
  if (!deed || (deed.needs === "somebody" && !other)) return [];
  const them = deed.needs === "somebody" ? other : undefined;
  return [{ kind: "deed", id: them ? `${deed.id}>${them.id}` : deed.id, deed, ...(them && { other: them.id }), ...(deed.id === "give" && life.holds && { gift: life.holds.id }), label: them ? deedWith(deed, them.name, life.holds) : deed.label }];
};
/** What two people are to each other decides what comes next between them. */
const nextBetween = ({ bonds }: Now["life"], them: string) => {
  const bond = bonds.find(({ id }) => id === them)?.kind;
  if (bond === "engaged") return "marry";
  if (bond === "married") return "waltz";
  return !bond || bond === "rivals" ? "befriend" : promised(bonds) ? "hug" : "propose";
};
const once = (all: readonly Offer[]) => all.filter(({ id }, i) => all.findIndex((one) => one.id === id) === i);
const strewn = <T,>(all: readonly T[], turn: number): readonly T[] => { const stride = all.length % STRIDE ? STRIDE : 1; return all.map((_, i) => all[((turn + i) * stride) % all.length]!); };
/** Whatever has not been done yet comes first, and `turn` goes through all of it. */
const inTurn = (all: readonly Deed[], done: Life["done"], turn: number): readonly Deed[] => { const [fresh, known] = [all.filter(({ id }) => !done[id]), all.filter(({ id }) => done[id])]; return [...strewn(fresh, turn), ...strewn(known, turn)]; };

/** Everything worth doing right here, the best first. */
export const offersHere = ({ life, around, at, wanted, time, turn }: Now): readonly Offer[] => {
  const near = around.filter(({ away }) => away < WITH_THEM);
  const [one] = near;
  const partner = promised(life.bonds);
  const isPaying = (deed: Deed | undefined) => deed !== undefined && isWorthwhile(life, deed, time);
  const here = DEEDS.filter(({ place }) => place !== undefined && place === at).flatMap((deed) => offer(life, deed, around[0]));
  const helping = deedCalled(nth(wanted, turn) ?? "");
  return once([
    ...here.slice(0, AT_ONE_PLACE), ...(life.habit ? offer(life, deedCalled("stop")) : []), ...(partner?.kind === "engaged" ? offer(life, deedCalled("marry"), partner) : []),
    ...(one ? [{ kind: "talk", id: `talk>${one.id}`, other: one.id, label: `Talk to ${nameWithin(one.name)}` } as const, ...offer(life, inTurn(CASUAL, life.done, turn)[0], one)] : []),
    ...(isPaying(helping) ? offer(life, helping, around[0]) : []), ...(life.coins < BROKE && isPaying(deedCalled("withdraw")) ? offer(life, deedCalled("withdraw")) : []), ...(life.holds && one ? offer(life, deedCalled("give"), one) : []),
    ...inTurn(ANYWHERE, life.done, turn).flatMap((deed) => offer(life, deed)),
  ]);
};
/** Where that is. */
export const hereCalled = ({ at, around }: Pick<Now, "at" | "around">) => (at ? `At ${placeCalled(at)!.name}` : around[0] && around[0].away < WITH_THEM ? `With ${nameWithin(around[0].name)}` : undefined);

/** What one can always do on the spot, and one that has not been done yet. */
export const onOnesOwn = ({ life, turn }: Pick<Now, "life" | "turn">): readonly Offer[] =>
  once(["wave", "disco", ...inTurn(ANYWHERE, life.done, turn).map(({ id }) => id)].flatMap((id) => offer(life, deedCalled(id)))).slice(0, 4);
/** What there is to do with somebody who was pressed, besides talking. */
export const dealingsWith = ({ life, them, turn }: Pick<Now, "life" | "turn"> & { readonly them: Neighbour }): readonly Offer[] =>
  once([nextBetween(life, them.id), "fight", life.holds ? "give" : "waltz", ...inTurn(CASUAL, life.done, turn).map(({ id }) => id)].flatMap((id) => offer(life, deedCalled(id), them))).slice(0, 5);
/** Something nobody would have thought of, that can be done right now. `roll` is anything from 0 to 1. */
export const surpriseFor = ({ life, around, time }: Pick<Now, "life" | "around" | "time">, roll: number): Offer | undefined => {
  const near = around.filter(({ away }) => away < WITH_THEM);
  const all = [...ACTS, ...DEEDS.filter(({ place, needs }) => place && needs === "nobody"), ...(near.length ? CASUAL : [])].filter((deed) => isWorthwhile(life, deed, time));
  const fresh = all.filter(({ id }) => !life.done[id]);
  const from = fresh.length ? fresh : all;
  return offer(life, from[Math.floor(roll * from.length)], near[0])[0];
};
/** What there is to do at a place. What takes two is offered with whoever is nearest. */
export const deedsAt = (place: PlaceId, { life, around }: Pick<Now, "life" | "around">): readonly Offer[] => DEEDS.filter((deed) => deed.place === place).flatMap((deed) => offer(life, deed, around[0]));
