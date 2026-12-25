/** Five golden socks, hidden somewhere else every day. Everybody looks for the same ones, and finds their own. */
import { chanceFor } from "./chance.ts";
import { dayOf } from "./clock.ts";
import { countedDeed, lifeOf, MOST_COINS, type Life, type Lives } from "./lives.ts";
import type { PlaceId } from "./places.ts";

export const SOCKS_A_DAY = 5;
interface Hidden { /** On the map. */ readonly x: number; readonly z: number; /** Where to look, for whoever wants to know. */ readonly hint: string; readonly near?: PlaceId }
/** Out of the way, but where anybody can walk. */
export const HIDING_PLACES: readonly Hidden[] = [
  { x: -25, z: -5.2, hint: "In front of the fountain, where the wishes land." }, { x: -28.8, z: -9.6, hint: "Behind the fountain, on the left." }, { x: -40.2, z: -10.6, hint: "At the back corner of the square, past the bandstand." },
  { x: -10.2, z: -10.6, hint: "At the back corner of the square, past the ices." }, { x: -38, z: 4, hint: "Beside the cannon." }, { x: -12.6, z: 5.6, hint: "Beside the lucky wheel." }, { x: -22, z: 5.8, hint: "At the front of the square, by the flowers." },
  { x: -40.6, z: 1.8, hint: "Beside the weather machine." }, { x: 1.4, z: 7.6, hint: "Round the back of the campfire." }, { x: 7.4, z: 8.4, hint: "To the left of the duck pond." }, { x: 14.6, z: 8.2, hint: "Behind the sandpit." },
  { x: 21, z: 8.2, hint: "Behind the trampoline." }, { x: 27, z: 8, hint: "Behind the piano." }, { x: 33.4, z: 7.6, hint: "Behind the dance floor, on the left." }, { x: 39.6, z: 7.4, hint: "Between the dance floor and the chess table." },
  { x: 45, z: 8.8, hint: "Behind the boxing ring." }, { x: 56, z: 8, hint: "Behind the seesaw." }, { x: 64.6, z: 7.6, hint: "Behind the telescope." }, { x: 70, z: 0, hint: "Past the last house of Main Street." }, { x: -3.6, z: 1, hint: "Between the square and the first house." },
  { x: 72.4, z: 5, hint: "At the far end of Main Street, by the woods." }, { x: 12, z: 11.6, hint: "Down on the lawn, behind the pond." }, { x: 34, z: 11.8, hint: "Down on the lawn, towards the beach." }, { x: 52, z: 11.8, hint: "Down on the lawn, below the seesaw." },
  { x: -30, z: 11, hint: "Below the square, past the flower beds." }, { x: -5, z: 10.6, hint: "On the grass between the square and the beach." },
];
export interface Sock extends Hidden { readonly nth: number }
const hiddenOn = (day: number): readonly Sock[] => chanceFor("socks", day).shuffled(HIDING_PLACES).slice(0, SOCKS_A_DAY).map((hidden, nth) => ({ ...hidden, nth }));
let today: { readonly day: number; readonly socks: readonly Sock[] } | undefined;
/** Asked for in every picture, and the same all day. */
export const socksOn = (day: number): readonly Sock[] => (today?.day === day ? today : (today = { day, socks: hiddenOn(day) })).socks;
/** Which ones of today somebody has. */
export const socksOf = ({ socks }: Pick<Life, "socks">, time: number): readonly number[] => (socks?.day === dayOf(time) ? socks.found : []);
export const socksLeft = (life: Pick<Life, "socks">, time: number): readonly Sock[] => { const found = socksOf(life, time); return socksOn(dayOf(time)).filter(({ nth }) => !found.includes(nth)); };
/** For each of them, and once more for having all of them. */
export const [PAYS_A_SOCK, PAYS_ALL_SOCKS] = [3, 15];
/** How near one has to come, in metres. */
export const PICKED_UP_WITHIN = 1.1;
/** Under this, it is written down among what they did. */
export const SOCK = "golden-sock";
/** Nothing, if it is not one of today's or they have it already. */
export const pickedUp = <Town extends Lives>(town: Town, who: string, { day, nth }: { readonly day: number; readonly nth: number }, time: number): { readonly town: Town; readonly found: number } | undefined => {
  const had = socksOf(lifeOf(town, who), time);
  if (day !== dayOf(time) || had.includes(nth) || !socksOn(day).some((one) => one.nth === nth)) return undefined;
  const found = [...had, nth];
  const next = countedDeed(town, who, SOCK);
  const life = lifeOf(next, who);
  const pays = PAYS_A_SOCK + (found.length === SOCKS_A_DAY ? PAYS_ALL_SOCKS : 0);
  return { found: found.length, town: { ...next, lives: { ...next.lives, [who]: { ...life, coins: Math.min(MOST_COINS, life.coins + pays), socks: { day, found } } } } };
};
