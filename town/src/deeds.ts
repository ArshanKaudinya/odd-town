/** Everything somebody can have their own character do with one press. The town plays these by itself, so they cost nothing, start at once and are never refused. */
import type { Chance } from "./chance.ts";
import { coins, type Around, type Between, type Deed, type Enacted } from "./deeds/deed.ts";
import { HANDS } from "./deeds/hands.ts";
import { MOVES, STOP } from "./deeds/moves.ts";
import { PASSING } from "./deeds/passing.ts";
import { PEOPLE } from "./deeds/people.ts";
import { PETITION } from "./deeds/petition.ts";
import { AT_PLACES } from "./deeds/places.ts";
import { lifeOf, type Life } from "./lives.ts";
import { placeCalled, type PlaceId } from "./places.ts";
import type { Resident } from "./residents.ts";
import type { Weather } from "./script.ts";
import { secretFor, type Moment } from "./secrets.ts";

export { GROUPS, type Deed, type Enacted, type Group } from "./deeds/deed.ts";

/** What can be done at any time. What is done with those who only pass by, or for the petition, is not on any list. */
export const DEEDS: readonly Deed[] = [...PEOPLE, ...AT_PLACES, ...MOVES, STOP, ...HANDS];
const BY_ID: ReadonlyMap<string, Deed> = new Map([...DEEDS, ...PASSING, ...PETITION].map((deed) => [deed.id, deed]));
export const deedCalled = (id: string): Deed | undefined => BY_ID.get(id);
/** Everything there is to have done at least once. Holding is not much of an achievement. */
export const ACHIEVEMENTS: readonly Deed[] = DEEDS.filter(({ id, group }) => group !== "hands" && id !== STOP.id);

const ACHIEVED = new Set(ACHIEVEMENTS.map(({ id }) => id));
/** Pretend coins for doing something for the first time. */
export const PAYS_FIRST_TIME = 1;
export const isFirstTime = ({ done }: Pick<Life, "done">, deed: string) => ACHIEVED.has(deed) && !done[deed];

/** When it cannot be done, that is a small scene too, because nothing anybody asks for may simply not happen. */
const cannotPay = ({ me, chance }: Around, { place, price = 0 }: Deed, coinsLeft: number): Enacted => ({ title: "A little short", isInVain: true, told: `${me.name} was ${price - coinsLeft} short${place ? ` at ${placeCalled(place)!.name}` : ""}`, play: `= ${me.id} peer\n${me.id} sad: ${chance.pick(["I am a little short. There is a bank for that.", "Do you take buttons?", "I had it a minute ago."])}\n* ${me.id} shrug sad` });
const tooSoon = ({ me, chance }: Around, { place }: Deed): Enacted => ({ title: "Come back later", isInVain: true, told: `${me.name} went back to ${place ? placeCalled(place)!.name : "it"} too soon`, play: `= ${me.id} knock 2\n${me.id} worried: ${chance.pick(["It says to come back later.", "It remembers me.", "Apparently I have had enough."])}\n* ${me.id} shrug calm` });
/** They do it alone, because whoever has had enough is left in peace. */
export const enoughForNow = ({ me, them, chance }: Pick<Between, "me" | "them" | "chance">): Enacted => ({ title: "Enough for now", isInVain: true, told: `${me.name} was asked to give ${them.name} a moment's peace`, play: `= ${me.id} knock\n${me.id} calm: ${chance.pick(["They need a minute. Or ten.", "I will find somebody else.", "Later, then."])}\n* ${me.id} shrug worried` });
/** Whether somebody has the coins for it, and is not back too soon. */
const canPay = ({ coins: purse }: Pick<Life, "coins">, { price = 0 }: Deed) => purse >= price;
const isPaidAgain = ({ paid }: Pick<Life, "paid">, { id, paysEvery = 0 }: Deed, time: number) => time - (paid[id] ?? -Infinity) >= paysEvery;
export const isWorthwhile = (life: Pick<Life, "coins" | "paid">, deed: Deed, time: number) => canPay(life, deed) && isPaidAgain(life, deed, time);
export interface Request {
  readonly me: Resident; readonly them?: Resident; readonly isSomebodys: boolean; readonly always: boolean; readonly town: Around["town"]; readonly time: number; readonly chance: Chance;
  /** What they did just before, the latest last. */ readonly before: readonly string[]; /** What they stand at. */ readonly place?: PlaceId; readonly weather?: Weather;
}
/** How a deed goes for somebody at a moment. Returns nothing if it takes two and there is only one. */
export const enactedBy = (deed: Deed, { me, them, isSomebodys, always, town, time, chance, before, place, weather }: Request): Enacted | undefined => {
  const around: Around = { me, town, chance };
  const life = lifeOf(town, me.id);
  if (!canPay(life, deed)) return cannotPay(around, deed, life.coins);
  const moment: Moment = { ...around, deed, life, them: deed.needs === "somebody" ? them : undefined, before, place, weather };
  const secret = always || (deed.needs === "somebody" && !them) ? undefined : secretFor({ ...moment, them: moment.them?.id });
  if (secret) { const enacted = secret.enact(moment); return { ...enacted, found: secret.id, leaves: [...(deed.price ? [coins(me, -deed.price)] : []), ...(enacted.leaves ?? [])] }; }
  if (!isPaidAgain(life, deed, time)) return tooSoon(around, deed);
  if (deed.needs === "somebody") return them && deed.enact({ ...around, them, isSomebodys });
  const enacted = deed.enact(around);
  return always && deed.habit ? { ...enacted, leaves: [...(enacted.leaves ?? []), { kind: "habit", who: me.id, habit: deed.habit }] } : enacted;
};
