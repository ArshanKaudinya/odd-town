/** What everybody would do with a day if nothing happened to them. */
import type { Action, Mood, Thing } from "../drawing/vocabulary.ts";
import { chanceFor, type Chance } from "./chance.ts";
import { DAY, HOUR, MINUTE } from "./clock.ts";
import type { AnyMove, MoveName } from "./moves.ts";
import { clearOf, PLACES, type PlaceId } from "./places.ts";
import type { Resident } from "./residents.ts";
import { doorOf, FRONT, isOnSquare, LENGTH, onGround, SQUARE, stretchAt, workspotOf, type Spot } from "./street.ts";

export interface Pastime { readonly action: Action; readonly mood: Mood; /** What it looks like from outside, as it follows their name. */ readonly told: string; readonly holds?: string | Thing; /** Done over and over instead of `action`. */ readonly move?: AnyMove }
export interface Stay { /** When they are there. They set out early enough. */ readonly from: number; readonly spot: Spot; readonly pastime: Pastime }

const ASLEEP: Pastime = { action: "sleep", mood: "tired", told: "is asleep" };
const AT_HOME: Pastime = { action: "stand", mood: "calm", told: "is at home" };
const AT_WORK: Pastime = { action: "work", mood: "calm", told: "is at work" };

const doing = (action: Action, mood: Mood, told: string, holds?: string): Pastime => ({ action, mood, told, holds });
/** What each of them does on the pavement, when they have a moment. */
const PASTIMES: Record<string, readonly Pastime[]> = {
  odile: [doing("work", "happy", "is sweeping flour out of the bakery", "broom"), doing("wave", "delighted", "is waving goodbye to a loaf"), doing("think", "calm", "is thinking of a name for a bun")],
  gus: [doing("look-down", "angry", "is measuring the pavement again"), doing("work", "proud", "is tightening something that was fine", "hammer"), doing("refuse", "angry", "is not looking at the bakery")],
  mayor: [doing("stand", "proud", "is standing where a statue would go"), doing("present", "proud", "is practising a speech to nobody"), doing("wave", "happy", "is waving in case someone is looking")],
  nell: [doing("think", "sly", "is writing down everything she sees", "book"), doing("look-up", "worried", "is checking the sky for news"), doing("whisper", "sly", "is interviewing a lamp post")],
  dot: [doing("stand", "sly", "is raising the price of lemonade"), doing("clap", "delighted", "is counting her money", "coin"), doing("present", "proud", "is selling lemonade", "glass")],
  kevin: [doing("wave", "happy", "is saying hello the way people do"), doing("stand", "worried", "is waiting to be invited to something"), doing("nod", "calm", "is agreeing with a bench")],
  bertrand: [doing("sulk", "sad", "is standing in the sun to seem warmer"), doing("present", "calm", "is reading out the menu, which is cold cuts"), doing("shiver", "worried", "is humming, and hoping nobody noticed")],
  stoop: [doing("look-down", "sly", "is looking for the sandwich"), doing("point", "angry", "is suspicious of a flower bed"), doing("stand", "proud", "is guarding the street from sandwich thieves")],
  ivo: [doing("look-up", "scared", "is checking whether it might rain"), doing("dance", "happy", "is dancing a sea dance, well away from the sea"), doing("stand", "proud", "is telling a hedge about the ocean")],
  agnes: [doing("work", "sly", "is knitting and listening"), doing("whisper", "delighted", "is telling a cat what she heard"), doing("look-up", "sly", "is watching an upstairs window")],
  tobias: [doing("walk", "happy", "is delivering the post to the wrong doors", "letter"), doing("laugh", "delighted", "is reading somebody's postcard", "letter"), doing("think", "sad", "is checking whether any of it is for him", "letter")],
  lorna: [doing("look-up", "happy", "is waving at one particular star"), doing("stand", "calm", "is standing like a local"), doing("nod", "worried", "is learning how doors work here")],
};

const moving = (move: MoveName, mood: Mood, told: string): Pastime => ({ action: "stand", mood, told, move });
/** What anybody might be at between two other things. */
const PASSING: readonly Pastime[] = [
  doing("look-up", "calm", "is looking at a cloud that looks back"), doing("wave", "happy", "is waving at the wrong person"), doing("nod", "calm", "is agreeing with a lamp post"), doing("think", "calm", "has forgotten why they came out"), doing("look-down", "sly", "is stepping over the cracks"),
  moving("stretch", "calm", "is stretching for no reason"), moving("yawn", "tired", "is yawning"), moving("sing", "happy", "is humming loudly"), moving("peer", "sly", "is having a closer look"), moving("sneeze", "worried", "is about to sneeze"), moving("spin", "delighted", "is trying a turn when nobody looks"), moving("flex", "proud", "is checking their arms"),
];
/** What people who come by do with the things that stand about on the road and the square. Nobody happens to come by the others. */
const AT_PLACES: Readonly<Partial<Record<PlaceId, Pastime>>> = {
  "cash-machine": moving("knock", "worried", "is asking the cash machine to be reasonable"), "letter-box": moving("read", "shocked", "is reading a letter that is not theirs"), "lemonade": moving("drink", "happy", "is having a lemonade"), "ices": moving("eat-up", "delighted", "is having an ice"), "pies": moving("eat-up", "happy", "is on their second pie"),
  "flowers": moving("peer", "happy", "is smelling the flowers one by one"), "fountain": moving("throw", "happy", "is throwing a coin and wishing"), "bandstand": moving("strum", "proud", "is playing to an empty square"), "ring": moving("karate", "proud", "is fighting nobody and winning"), "trampoline": moving("bounce", "delighted", "is on the trampoline"),
  "dance-floor": moving("twist", "delighted", "has the dance floor to themselves"), "campfire": doing("sit", "happy", "is keeping the fire company"), "pond": moving("fish", "calm", "is fishing for something"), "telescope": moving("peer", "shocked", "has seen something out there"), "chess": doing("think", "calm", "is losing at chess against themselves"),
  "photo-board": doing("present", "proud", "is waiting for somebody with a camera"), "bench": doing("sit", "calm", "is sitting and seeing how it goes"),
  "swings": doing("sit", "happy", "is on the swings, next to a bear"), "sandpit": moving("dig", "sly", "is digging where the cross is"), "piano": moving("drum", "delighted", "is playing the piano with all fingers at once"), "seesaw": doing("sit", "shocked", "is being held up by a goose"),
  "hopscotch": moving("frog-hop", "happy", "is on the eighth round of hopscotch"), "mirror": moving("flex", "proud", "is flexing at the bendy mirror"), "phone-box": moving("peer", "worried", "is waiting for the telephone to stop"), "lucky-wheel": moving("peer", "calm", "is working out the lucky wheel"),
  "cannon": moving("salute", "proud", "is in the cannon and ready"), "weather-machine": moving("knock", "worried", "is asking the weather machine for sun"), "pedestal": moving("statue", "calm", "is standing in for the statue"), "clock-tower": doing("look-up", "sly", "is looking at the bell and then at the rope"),
};
const NEWCOMER: readonly Pastime[] = [doing("look-up", "happy", "is getting to know the street"), doing("wave", "delighted", "is greeting everybody twice"), doing("think", "calm", "is deciding which door is theirs")];

const STAND = workspotOf("stand");
/** Nobody lingers in front of Dot's stand, where they would hide her. */
const besideStand = (x: number) => (Math.abs(x - STAND.x) < 1.7 ? STAND.x + (x < STAND.x ? -1.7 : 1.7) : x);
/** Most stay on the pavement, and some stand about further out. On the square, they are all over the place. */
const outside = (chance: Chance, near: number): Spot => {
  if (isOnSquare(near)) return onGround(near + chance.between(-13, 13), chance.between(-5, 5));
  const x = besideStand(near + chance.between(-7, 7));
  return onGround(x, chance.roll() < 0.6 ? chance.between(-1.9, -0.7) : Math.min(clearOf(x), chance.between(0.8, 4.5)));
};
const hours = (hour: number) => hour * HOUR;
/** Nobody stands still for long. They stroll from one spot to the next around where they went. */
const [STROLLS, NEARBY] = [[24, 85], 24] as const;
const strolling = (id: string, chance: Chance, near: number, from: number, until: number): Stay[] => {
  const own = (Object.hasOwn(PASTIMES, id) && PASTIMES[id]) || NEWCOMER;
  const places = PLACES.flatMap(({ id, spot }) => { const pastime = AT_PLACES[id]; return pastime && Math.abs(spot.x - near) < NEARBY && isOnSquare(spot.x) === isOnSquare(near) && stretchAt(spot.x) === stretchAt(near) ? [{ spot, pastime }] : []; });
  const stays: Stay[] = [];
  for (let at = from; at < until; at += chance.between(...STROLLS)) {
    const place = places.length && chance.roll() < 0.3 ? chance.pick(places) : undefined;
    const beside = chance.between(-0.5, 0.5);
    stays.push(place ? { from: at, spot: onGround(place.spot.x + beside, place.spot.z), pastime: place.pastime } : { from: at, spot: outside(chance, near), pastime: chance.pick(chance.roll() < 0.6 ? own : PASSING) });
  }
  return stays;
};

/** Puts off whatever they could not have walked to by then. */
const withinReach = (stays: readonly Stay[]): readonly Stay[] => {
  let before: Stay | undefined;
  return stays.map((stay) => (before = before ? { ...stay, from: Math.max(stay.from, before.from + walkingSeconds(before.spot, stay.spot) + LOOKS_ROUND) } : stay));
};
const LOOKS_ROUND = 4;
/** From one midnight to the next. Whoever goes to bed late is still up when the day begins. */
export const routineOf = (resident: Resident, day: number): readonly Stay[] => {
  const { id, home, work, wakes, sleeps } = resident;
  const chance = chanceFor("routine", id, day);
  const start = day * DAY;
  const [indoors, desk] = [doorOf(home), workspotOf(work)];
  const stays: Stay[] = [{ from: start, spot: indoors, pastime: sleeps > 24 ? AT_HOME : ASLEEP }];
  if (sleeps > 24) stays.push({ from: start + hours(sleeps - 24) + chance.between(-10, 10) * MINUTE, spot: indoors, pastime: ASLEEP });
  const up = start + hours(wakes) + chance.between(-12, 12) * MINUTE;
  const bed = start + Math.min(DAY - MINUTE, hours(Math.min(24, sleeps)) + chance.between(-15, 0) * MINUTE);
  stays.push({ from: up, spot: indoors, pastime: AT_HOME });
  for (let at = up + chance.between(10, 25) * MINUTE, goesOut = true; at < bed - 20 * MINUTE; goesOut = !goesOut) {
    if (goesOut) {
      /** Most time outside is spent near home. The rest is spent on Main Street and the square, where everybody meets. */
      const near = work === "stand" ? desk.x : chance.pick([desk.x, desk.x, indoors.x, chance.between(3, LENGTH - 3), SQUARE.x]);
      const until = at + chance.between(8, 22) * MINUTE;
      stays.push(...(work === "stand" ? [{ from: at, spot: { ...desk, x: desk.x + chance.between(-0.5, 0.5) }, pastime: chance.pick(PASTIMES[id] ?? NEWCOMER) }] : strolling(id, chance, near, at, until)));
      at = until;
    } else {
      const working = at < start + hours(18);
      stays.push({ from: at, spot: working ? desk : indoors, pastime: working ? AT_WORK : AT_HOME });
      at += chance.between(4, 13) * MINUTE;
    }
  }
  if (sleeps <= 24) stays.push({ from: bed, spot: indoors, pastime: ASLEEP });
  return withinReach(stays);
};
export const isAsleep = ({ pastime }: Pick<Stay, "pastime">) => pastime === ASLEEP;

const WALKING = 1.35;
const HURRYING = 3.4;
export const walkingSeconds = (from: Spot, to: Spot, hurried = false) => Math.sqrt((to.x - from.x) ** 2 + (to.z - from.z) ** 2) / (hurried ? HURRYING : WALKING);
/** How somebody gets from one spot to another in so many seconds. */
export const paceOf = (from: Spot, to: Spot, seconds: number) => ({ hurried: seconds < walkingSeconds(from, to) * 0.7, flying: seconds < walkingSeconds(from, to, true) * 0.6 });
/** Where somebody is between two spots. The middle of the way is along the pavement, clear of whatever stands in front of the houses. */
const LANE = FRONT + 1.6;
export const alongTheWay = (from: Spot, to: Spot, share: number): Spot => {
  const lane = Math.max(LANE, (from.z + to.z) / 2);
  const out = Math.min(1, 1.2 / (Math.abs(to.x - from.x) + 1e-6));
  const bend = Math.min(1, Math.min(share, 1 - share) / Math.min(0.5, out));
  const straight = from.z + (to.z - from.z) * share;
  const beside = to.beside ?? from.beside;
  return { x: from.x + (to.x - from.x) * share, z: straight + (lane - straight) * (bend * bend * (3 - 2 * bend)), inside: false, ...(beside !== undefined && { beside }) };
};
