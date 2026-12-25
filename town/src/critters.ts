/** Those who only pass by. Where each of them is follows from the time alone, so everybody sees the same one, and pressing it in time puts it into the book. */
import { hourOf, MINUTE } from "./clock.ts";
import { fact, type Around, type Enacted } from "./deeds/deed.ts";
import { keepsake } from "./keepsakes.ts";
import { LOTS } from "./street.ts";

/** Where somebody passing by is, along the road and out from the houses, like a `Spot`. */
export interface Sighting {
  readonly x: number; readonly z: number; /** Above the ground. */ readonly y: number;
  /** Which way it goes, like `faces` of a place: 0 is to the front, a quarter turn to the right. */ readonly heading: number;
  /** Seconds since it turned up, and until it is gone. */ readonly since: number; readonly left: number;
}
export interface Critter {
  /** That of its deed, too. */ readonly id: string; readonly title: string; readonly hint: string;
  /** What stands on its tag. */ readonly name: string; readonly note: string;
  readonly at: (time: number) => Sighting | undefined; readonly enact: (around: Around) => Enacted;
}
/** Turns up every so often, for so long. Answers how long ago it did, or nothing while it is away. */
export const passes = (time: number, { every, lasts, first = 0 }: { readonly every: number; readonly lasts: number; readonly first?: number }) => { const since = (((time - first) % every) + every) % every; return since < lasts ? since : undefined; };

/** In minutes, but `lasts` in seconds. The hours are those of the town's clock, and may run past midnight. */
interface Visits { readonly every: number; readonly first: number; readonly lasts: number; readonly hours?: readonly [from: number, until: number] }
const isWithin = (hour: number, [from, until]: readonly [number, number]) => (from < until ? hour >= from && hour < until : hour >= from || hour < until);
const ONCE_A_DAY = 24 * 60;

type Spot = Pick<Sighting, "x" | "y" | "z" | "heading">;
/** `nth` tells one visit from another. */
type Path = (since: number, lasts: number, nth: number) => Spot;
/** Somewhere to go, and how many seconds to stay there. */
type Stop = readonly [x: number, z: number, stays?: number];
const TURNS_FOR = 0.7;
const smooth = (k: number) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
const turned = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * smooth(k);
/** From stop to stop at one pace, so that it gets to the last one just in time. */
const along = (...stops: readonly Stop[]): Path => {
  const legs = stops.slice(1).map(([x, z, stays = 0], i) => { const [fromX, fromZ] = stops[i]!; return { fromX, fromZ, x, z, stays, long: Math.hypot(x - fromX, z - fromZ), heading: Math.atan2(x - fromX, z - fromZ) }; });
  const [far, resting] = [legs.reduce((sum, { long }) => sum + long, 0), legs.reduce((sum, { stays }) => sum + stays, 0)];
  return (since, lasts) => {
    const pace = far / (lasts - resting);
    let [begins, before] = [0, legs[0]!.heading];
    for (const { fromX, fromZ, x, z, stays, long, heading } of legs) {
      const into = since - begins;
      const walks = long / pace;
      if (into < walks + stays) { const k = Math.min(1, into / walks); return { x: fromX + (x - fromX) * k, z: fromZ + (z - fromZ) * k, y: 0, heading: turned(before, heading, into / TURNS_FOR) }; }
      begins += walks + stays;
      before = heading;
    }
    const [x, z] = stops.at(-1)!;
    return { x, z, y: 0, heading: before };
  };
};
/** The same way, so far above the ground. */
const above = (path: Path, height: (since: number, lasts: number, spot: Spot) => number): Path => (since, lasts, nth) => { const spot = path(since, lasts, nth); return { ...spot, y: height(since, lasts, spot) }; };

/** The strings of flags hang between the lamps, which stand in every other gap between the houses. */
export const [FLAGS_Z, FLAGS_HIGH, FLAGS_SAG] = [-2.55, 4.05, 0.42];
export const LAMPS_X = LOTS.slice(1).flatMap((lot, i) => (i % 2 ? [] : [(LOTS[i]!.x + LOTS[i]!.width / 2 + lot.x - lot.width / 2) / 2]));
const flagsAt = (x: number) => {
  const next = Math.max(1, LAMPS_X.findIndex((lamp) => lamp > x));
  const [from, until] = [LAMPS_X[next - 1]!, LAMPS_X[next]!];
  const k = (x - from) / (until - from);
  const toLamp = Math.min(x - from, until - x);
  return FLAGS_HIGH - FLAGS_SAG * 4 * k * (1 - k) + 0.3 * smooth(1 - toLamp / 0.45);
};
/** How long the mole looks out of each of its holes. */
export const MOLE_STAYS = 12;
const HOLES: readonly Stop[] = [[16.4, 2.5], [20.4, 1.7], [18.2, 3.3]];
/** The paper plane turns over once: when, and for how long, in shares of the whole way, and how wide. */
export const LOOP = { from: 0.42, takes: 0.17, radius: 1.1 } as const;
const flightOfThePlane = along([42.4, -1], [4, 2.4]);
const glide: Path = (since, lasts) => {
  const k = since / lasts;
  const spot = flightOfThePlane(since, lasts, 0);
  const round = Math.min(1, Math.max(0, (k - LOOP.from) / LOOP.takes)) * Math.PI * 2;
  return { ...spot, x: spot.x - Math.sin(round) * LOOP.radius, y: 4.3 - k * 2.9 + Math.sin(since * 1.1) * 0.35 + (1 - Math.cos(round)) * LOOP.radius };
};
/** Seconds until it lies on the road. */
export const STAR_FALLS = 2.6;
const LANDS_AT: readonly Stop[] = [[21, 2.2], [48, 1.6], [8, 2.4], [-24, 3.2], [35, 1.8], [57, 2.6]];
const falling: Path = (since, _lasts, nth) => {
  const [x, z] = LANDS_AT[nth % LANDS_AT.length]!;
  const left = Math.max(0, 1 - since / STAR_FALLS);
  const after = since - STAR_FALLS;
  return { x: x + left * 16, z, y: left > 0 ? left * 12 : Math.abs(Math.sin(after * 5)) * 1.1 * Math.exp(-after * 2.4), heading: -Math.PI / 2 };
};
/** Comes down from the sky, and is gone the same way. */
const hovering = (since: number, lasts: number) => 4.9 + Math.sin(since * 0.9) * 0.25 + 12 * (1 - smooth(since / 4) + smooth((since - lasts + 3) / 3));

const critter = (about: Omit<Critter, "at">, visits: readonly Visits[], path: Path): Critter => ({
  ...about,
  at: (time) => {
    for (const { every, first, lasts, hours } of visits) {
      const since = passes(time, { every: every * MINUTE, first: first * MINUTE, lasts });
      if (since !== undefined && (!hours || isWithin(hourOf(time - since), hours))) return { ...path(since, lasts, Math.floor(time / (every * MINUTE))), since, left: lasts - since };
    }
    return undefined;
  },
});

export const CRITTERS: readonly Critter[] = [
  critter({
    id: "meet-ducks", title: "The duck family", hint: "Every so often, five of them cross the road in a line, the smallest one late.", name: "The duck family", note: "Off to the town hall. It is about the bread.",
    enact: ({ me, chance }) => ({ title: "Quack", told: `${me.name} was counted by the ducks and counted as one of them`, play: `= ${me.id} chicken-dance 2\n${me.id} delighted: ${chance.pick(["They let me go last.", "I am the sixth one now.", "The small one saluted. I think."])}\n! ${me.id} hearts` }),
  }, [{ every: 10, first: 2, lasts: 50, hours: [6, 21] }], along([13, 4.3], [31.75, 0.1])),
  critter({
    id: "meet-snail", title: "The snail with the parcel", hint: "The post office has a second postman. It takes four minutes to get next door.", name: "The express post", note: "Next door by teatime, if nobody hurries it.",
    enact: ({ me, chance }) => ({ title: "Express", told: `${me.name} walked with the snail for a while and got nowhere, pleasantly`, play: `= ${me.id} tiptoe 2\n${me.id} happy: ${chance.pick(["Take your time. You were going to anyway.", "Is that for me? It will be, by Thursday.", "It overtook me while I was reading the label."])}\n= ${me.id} salute` }),
  }, [{ every: 10, first: 5, lasts: 240 }], along([8.6, -0.4], [13.2, -0.4])),
  critter({
    id: "meet-cat", title: "The cat on the flags", hint: "Look up now and then. Somebody uses the flags as a pavement.", name: "The cat on the flags", note: "Has never once looked down. Will not start now.",
    enact: ({ me, chance }) => ({ title: "High up", told: `${me.name} tried to walk like the cat, on a much lower line`, play: `* ${me.id} look-up shocked\n= ${me.id} tiptoe 3\n${me.id} proud: ${chance.pick(["The trick is not to look down. Or up.", "I did that too, only on the ground.", "It blinked at me. Slowly. I have been chosen."])}` }),
  }, [{ every: 20, first: 8, lasts: 100 }], above(along([LAMPS_X[0]! + 0.02, FLAGS_Z], [LAMPS_X.at(-1)! - 0.02, FLAGS_Z]), (_since, _lasts, { x }) => flagsAt(x))),
  critter({
    id: "meet-hat", title: "The hat with nobody in it", hint: "When the wind is in the mood, a hat goes out by itself.", name: "A hat, going out", note: "Its owner is somewhere behind it, out of breath.",
    enact: ({ me, chance }) => ({ title: "Hold on to it", told: `${me.name} nearly caught the hat, and the hat nearly noticed`, play: `= ${me.id} catch\n= ${me.id} catch\n${me.id} tired: ${chance.pick(["It let me get close. It was playing with me.", "I had it by the brim.", "It is faster than whoever wears it."])}\n= ${me.id} bow` }),
  }, [{ every: 12, first: 3, lasts: 30, hours: [7, 22] }], above(along([-6, 2.2], [14, 1.2], [33, 2.1], [62, 1.2]), (since) => Math.abs(Math.sin(since * 1.9)) * (0.5 + 0.45 * Math.sin(since * 0.7)))),
  critter({
    id: "meet-balloon", title: "The runaway balloon", hint: "Dot sells lemonade and, by accident, balloons.", name: "A balloon on the run", note: "Free at last. Has not thought any further.",
    enact: ({ me, chance }) => ({ title: "Up it goes", told: `${me.name} waved the balloon off, and the balloon went without a word`, play: `= ${me.id} star-jump 2\n* ${me.id} wave sad\n${me.id} calm: ${chance.pick(["Write when you get there.", "I would have done the same.", "It will be back. Lower."])}` }),
  }, [{ every: 20, first: 0, lasts: 55, hours: [7, 20] }], above(along([17.4, 0.6], [23, 1.4], [32, -1.5]), (since, lasts) => 0.5 + 8.6 * (since / lasts) ** 1.3 + Math.sin(since * 1.3) * 0.12)),
  critter({
    id: "meet-plane", title: "The paper plane", hint: "The newspaper has an air edition. It does one loop and lands somewhere else.", name: "The air edition", note: "Yesterday’s news, at twice the speed.",
    enact: ({ me, chance }) => ({ title: "Air mail", told: `${me.name} read the paper plane as it went by and got as far as the weather`, things: [keepsake("letter")], play: `= ${me.id} catch\n$ ${me.id} letter\n= ${me.id} read\n${me.id} ${chance.pick(["shocked: It says a paper plane was seen over the bakery.", "happy: It is the crossword. Somebody got nine across wrong.", "worried: It says duck. Do they mean me, or the duck?"])}\n= ${me.id} throw\n$ ${me.id} nothing` }),
  }, [{ every: 6, first: 4, lasts: 22, hours: [7, 21] }], glide),
  critter({
    id: "meet-hedgehog", title: "The hedgehog", hint: "After eight in the evening, somebody small does the shopping between the bakery and the hardware shop.", name: "The hedgehog", note: "One apple, no bag. Knows what it is about.",
    enact: ({ me, chance }) => ({ title: "Mind the points", told: `${me.name} said good evening to the hedgehog, from a sensible distance`, play: `= ${me.id} kneel\n${me.id} happy: ${chance.pick(["Good evening. Is that an apple or a hat?", "I would shake hands, but I have seen you.", "It rolled up. I took that as a yes."])}\n= ${me.id} tiptoe\n* ${me.id} wave happy` }),
  }, [{ every: 10, first: 6, lasts: 100, hours: [20, 6] }], along([17.6, 0.9], [19.4, 0.5, 6], [21.9, 1.5, 8], [23.6, 0.7, 5], [25.6, 1.2])),
  critter({
    id: "meet-elephant", title: "A very small elephant", hint: "Twice an hour, something large crosses the square in a small size.", name: "A very small elephant", note: "Full grown. Please do not bring it up.",
    enact: ({ me, chance }) => ({ title: "Not that small", told: `${me.name} was given a flower by a very small elephant, and stood taller all day`, things: [keepsake("bouquet")], play: `= ${me.id} bow\n$ ${me.id} bouquet\n${me.id} delighted: ${chance.pick(["For me? It must have carried this for metres.", "It remembered me. We had never met.", "It shook my hand. With its nose."])}\n! ${me.id} hearts\n= ${me.id} stomp 2\n$ ${me.id} nothing` }),
  }, [{ every: 30, first: 17, lasts: 75, hours: [8, 22] }], along([-35.5, 2.8], [-29, 1.4], [-18, 2.4], [-1.5, 1.7])),
  critter({
    id: "meet-mole", title: "The mole", hint: "Three holes in the road near the bakery, and one mole. It is never in the one you look at.", name: "The mole", note: "Is this the beach? It said left at the bakery.",
    enact: ({ me, chance }) => ({ title: "Wrong turn", told: `${me.name} told the mole the way, and the mole went the other one`, play: `= ${me.id} peer\n* ${me.id} point calm\n${me.id} ${chance.pick(["happy: The sea is down there. You cannot miss it. You will.", "worried: It asked whether this is the seaside.", "sly: I told it left. It has my best left."])}\n= ${me.id} dig` }),
  }, [{ every: 5, first: 1, lasts: MOLE_STAYS * HOLES.length, hours: [6, 23] }], (since) => { const [x, z] = HOLES[Math.min(HOLES.length - 1, Math.floor(since / MOLE_STAYS))]!; return { x, z, y: 0, heading: 0.35 }; }),
  critter({
    id: "meet-bush", title: "The walking bush", hint: "One of the bushes near the café was not there before. It wears shoes.", name: "An ordinary bush", note: "Nobody is in it, says the bush.",
    enact: ({ me, chance }) => ({ title: "Nothing to see", told: `${me.name} greeted a bush, and the bush said good morning before it remembered`, whispers: ["the bush by the café takes a size nine"], play: `= ${me.id} peer 2\n! ${me.id} question\n${me.id} sly: ${chance.pick(["Lovely shoes, for a bush.", "It sneezed. Bless you, bush.", "I will water you, then, shall I?"])}\n= ${me.id} tiptoe 2` }),
  }, [{ every: 20, first: 13, lasts: 80, hours: [7, 24] }], along([33.6, -0.3], [35.6, -0.3, 11], [38.3, -0.3, 14], [40.6, -0.3, 9], [42.8, -0.3])),
  critter({
    id: "meet-ghost", title: "The late ghost", hint: "It is meant to come at midnight. It has never managed it by less than seven minutes.", name: "The late ghost", note: "So sorry. The stairs, and then the wall.",
    enact: ({ me, chance }) => ({ title: "Seven past", told: `${me.name} met the ghost, who apologised for being late and then for being a ghost`, whispers: ["the ghost is only late because it is polite at every door"], leaves: [fact(me, "Stayed up for the late ghost.")], play: `= ${me.id} reel-back\n* ${me.id} shiver scared\n${me.id} ${chance.pick(["worried: No, no. Midnight-ish is fine.", "happy: Boo to you, too.", "sly: You are seven minutes late. Again."])}\n= ${me.id} handshake\n! ${me.id} stars` }),
  }, [{ every: ONCE_A_DAY, first: 7, lasts: 300 }], above(along([48, 0.5], [36, 0.5, 4], [48, 0.7, 4], [40, 0.5]), (since) => 0.35 + Math.sin(since * 1.4) * 0.12)),
  critter({
    id: "meet-saucer", title: "The flying saucer", hint: "At 3:33 there is somebody over the bank. For early sleepers it looks in at 21:33, but only for a minute.", name: "Not a flying saucer", note: "A weather balloon, says Lorna, quickly.",
    enact: ({ me, chance }) => ({ title: "Take me to your baker", told: `${me.name} was looked at from above, and given a good mark`, whispers: ["Lorna waved at the sky and then said she was stretching"], leaves: [fact(me, "Has been seen by a flying saucer.")], play: `* ${me.id} look-up shocked\n! ${me.id} exclamation\n${me.id} ${chance.pick(["shocked: It asked for our baker. Not our leader. Our baker.", "delighted: They waved. With everything they had.", "worried: They want to know who won. I said we all did."])}\n= ${me.id} robot-dance 2\n! ${me.id} stars` }),
  }, [{ every: ONCE_A_DAY, first: 3 * 60 + 33, lasts: 180 }, { every: ONCE_A_DAY, first: 21 * 60 + 33, lasts: 60 }], above(along([60, 0.8], [54, 1.4, 14], [58.6, 0.9, 14], [51.5, 1.2]), hovering)),
  critter({
    id: "meet-whale", title: "The whale", hint: "Behind the square there is the sea, and four times an hour the sea looks back.", name: "The whale", note: "Comes up for air and to see what we are doing.",
    enact: ({ me, chance }) => ({ title: "Thar", told: `${me.name} waved at the whale, and the whale waved with the end that was free`, play: `= ${me.id} peer\n* ${me.id} wave delighted\n${me.id} delighted: ${chance.pick(["It is the size of the town hall, and better run.", "It spouted. I shall take that as hello.", "Do not tell Ivo."])}\n! ${me.id} splash` }),
  }, [{ every: 15, first: 10, lasts: 70 }], along([-26, -58], [-44, -56])),
  critter({
    id: "meet-star", title: "A falling star", hint: "On dark evenings a star comes down on the road every few minutes, has a short rest, and is gone.", name: "A falling star", note: "Missed the sky. Will have another go in a minute.",
    enact: ({ me, chance }) => ({ title: "Quick", told: `${me.name} wished on a star while it was catching its breath`, play: `= ${me.id} kneel\n${me.id} ${chance.pick(["happy: I wished for another one.", "delighted: I got the whole wish in. With commas.", "worried: I panicked and wished for soup."])}\n! ${me.id} stars` }),
  }, [{ every: 3, first: 0, lasts: 16, hours: [19, 5] }], falling),
  critter({
    id: "meet-crab", title: "The crab with the sandwich", hint: "A certain sandwich has been missing for nine years. It crosses the square sideways.", name: "The crab with the sandwich", note: "Found it. Keeping it. Going sideways.",
    enact: ({ me, chance }) => ({ title: "The sandwich case", told: `${me.name} saw the sandwich go by, and told the police it went both ways`, whispers: ["Officer Stoop has a drawing of a crab with a moustache"], play: `* ${me.id} point shocked\n${me.id} ${chance.pick(["shocked: Officer! It is wearing the sandwich!", "sly: Cheese and pickle. Nine years old. Still walking.", "worried: It looked at me. I saw nothing, crab."])}\n= ${me.id} tiptoe 2\n= ${me.id} salute` }),
  }, [{ every: 12, first: 9, lasts: 45, hours: [7, 22] }], along([-34.5, 1.6], [-29, 4.4, 2], [-23, 2.4], [-18, 4.6, 2], [-13.5, 1.8])),
  critter({
    id: "meet-fireflies", title: "The fireflies", hint: "Once it is dark, somebody small leaves the lights on near the pond.", name: "The fireflies", note: "Rehearsing. They will not say what for.",
    enact: ({ me, chance }) => ({ title: "Lights", told: `${me.name} conducted the fireflies, who were going to do that anyway`, play: `= ${me.id} conduct 3\n! ${me.id} sparks\n${me.id} ${chance.pick(["delighted: That was nearly in time.", "happy: One of them is a street lamp. I will not tell it.", "calm: Now the slow part."])}\n= ${me.id} bow` }),
  }, [{ every: 10, first: 0, lasts: 300, hours: [19, 5] }], above(along([15.2, 4.4], [18, 4.9, 30], [16.2, 3.6, 30], [15.4, 4.6]), (since) => 1.2 + Math.sin(since * 0.5) * 0.15)),
  critter({
    id: "meet-vacuum", title: "The robot vacuum", hint: "Somebody tidies up in front of the bank. Kevin finds it very well spoken.", name: "The robot vacuum", note: "Has done this bit. Is doing it again.",
    enact: ({ me, chance }) => ({ title: "Spotless", told: `${me.name} lifted both feet for the vacuum, one after the other, which is harder than it sounds`, whispers: ["Kevin has asked the vacuum to lunch"], play: `= ${me.id} robot-dance 2\n${me.id} ${chance.pick(["happy: You missed a bit. No, you got it.", "calm: Kevin says it has beautiful manners.", "proud: It went round me. That is respect."])}\n= ${me.id} bow` }),
  }, [{ every: 20, first: 1, lasts: 180, hours: [7, 22] }], along([52.4, 0.9], [60.3, 0.7], [60.8, 1.9], [52.9, 2.1], [52.5, 1.2], [58, 1.4], [59.4, 0.9])),
  critter({
    id: "meet-socks", title: "The sock parade", hint: "All the socks that never came back from the wash meet twice an hour. No two of them match.", name: "The sock parade", note: "Single, all five of them, and glad about it.",
    enact: ({ me, chance }) => ({ title: "Left, left, left", told: `${me.name} marched with the lost socks and came back with cold feet`, play: `= ${me.id} conga 2\n${me.id} ${chance.pick(["shocked: The striped one is mine. It pretended not to know me.", "delighted: Left, left, left. They are all left ones.", "proud: They asked me to join. I said I have a pair."])}\n= ${me.id} salute\n! ${me.id} notes` }),
  }, [{ every: 30, first: 22, lasts: 55, hours: [9, 21] }], along([30, 1.6], [62, 1.4])),
];
