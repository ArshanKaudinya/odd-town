/** What everybody would do with a day if nothing happened to them. */
import type { Action, Mood } from "../../render/src/story-spec.ts";
import { chanceFor, type Chance } from "./chance.ts";
import { DAY, HOUR, MINUTE } from "./clock.ts";
import type { Resident } from "./residents.ts";
import { doorOf, FRONT, isOnSquare, LENGTH, onGround, SQUARE, workspotOf, type Spot } from "./street.ts";

export interface Pastime { readonly action: Action; readonly mood: Mood; /** What it looks like from outside, as it follows their name. */ readonly told: string; readonly holds?: string }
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

const NEWCOMER: readonly Pastime[] = [doing("look-up", "happy", "is getting to know the street"), doing("wave", "delighted", "is greeting everybody twice"), doing("think", "calm", "is deciding which door is theirs")];

const STAND = workspotOf("stand");
/** Nobody lingers in front of Dot's stand, where they would hide her. */
const besideStand = (x: number) => (Math.abs(x - STAND.x) < 1.7 ? STAND.x + (x < STAND.x ? -1.7 : 1.7) : x);
/** Most stay on the pavement, and some stand about further out. On the square, they are all over the place. */
const outside = (chance: Chance, near: number): Spot => (isOnSquare(near)
  ? onGround(near + chance.between(-13, 13), chance.between(-5, 5))
  : onGround(besideStand(near + chance.between(-7, 7)), chance.roll() < 0.6 ? chance.between(-1.9, -0.7) : chance.between(0.8, 4.5)));
const hours = (hour: number) => hour * HOUR;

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
      stays.push({ from: at, spot: work === "stand" ? { ...desk, x: desk.x + chance.between(-0.5, 0.5) } : outside(chance, near), pastime: chance.pick((Object.hasOwn(PASTIMES, id) && PASTIMES[id]) || NEWCOMER) });
      at += chance.between(8, 22) * MINUTE;
    } else {
      const working = at < start + hours(18);
      stays.push({ from: at, spot: working ? desk : indoors, pastime: working ? AT_WORK : AT_HOME });
      at += chance.between(4, 13) * MINUTE;
    }
  }
  if (sleeps <= 24) stays.push({ from: bed, spot: indoors, pastime: ASLEEP });
  return stays;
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
  return { x: from.x + (to.x - from.x) * share, z: straight + (lane - straight) * (bend * bend * (3 - 2 * bend)), inside: false };
};
