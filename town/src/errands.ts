/** Small things to do next, each with a reward. They lead somebody new through the town one after the other, and are counted from what is known about a life anyway. */
import { CRITTERS } from "./critters.ts";
import { ANIMALS, DANCES, GAMES } from "./deeds/kinds.ts";
import { AT_PLACES } from "./deeds/places.ts";
import type { Bond, BondKind, Life, Lives } from "./lives.ts";
import { bondsOf, lifeOf, MOST_COINS } from "./lives.ts";
import type { PlaceId } from "./places.ts";
import { FINDS, foundBy } from "./secrets.ts";
import { SOCK } from "./socks.ts";
import { SPRINT } from "./sprint.ts";

export interface Lived { readonly life: Life; readonly bonds: readonly Bond[] }
type Count = (lived: Lived) => number;
export interface Errand {
  readonly id: string; /** What to do, as a short order. */ readonly label: string; /** Where or how, for whoever does not know. */ readonly how: string;
  readonly goal: number; readonly count: Count; /** Pretend coins. */ readonly pays: number;
  /** Does it, or helps along, with one press. */ readonly deed?: string; readonly place?: PlaceId; /** Something that is no deed, but has a card of its own. */ readonly opens?: "race";
}
/** How often they did any of these. */
const times = (...deeds: readonly string[]): Count => ({ life: { done } }) => deeds.reduce((sum, deed) => sum + (done[deed] ?? 0), 0);
/** How many of these they have done at all. */
const kinds = (deeds: readonly string[]): Count => ({ life: { done } }) => deeds.filter((deed) => done[deed]).length;
const heldThings: Count = ({ life: { done } }) => Object.keys(done).filter((deed) => deed.startsWith("hold-")).length;
const finds: Count = ({ life }) => foundBy(life).length;
const purse: Count = ({ life }) => life.coins;
/** Whoever is more to them than a neighbour, apart from rivals. */
const CLOSE: readonly BondKind[] = ["friends", "sweethearts", "engaged", "married"];
const friends: Count = ({ bonds }) => bonds.filter(({ kind }) => CLOSE.includes(kind)).length;
const met = kinds(CRITTERS.map(({ id }) => id));
/** The town itself counts these: `chat` once for every talk, `story` for every time the story was helped along. A joke or a secret will do for a talk as well. */
const TALKS = ["chat", "secret", "joke"] as const;

export const ERRANDS: readonly Errand[] = [
  { id: "say-hello", label: "Wave at the street", how: "Press your own character, and then Wave. The street likes to be greeted first.", goal: 1, count: times("wave"), pays: 3, deed: "wave" },
  { id: "toss-a-coin", label: "Toss a coin into the fountain", how: "It is in the middle of the square, under the brass goose. One coin will do.", goal: 1, count: times("wish"), pays: 4, deed: "wish", place: "fountain" },
  { id: "a-high-five", label: "Give somebody a high five", how: "Press anybody at all. If they are far away, you run.", goal: 1, count: times("high-five"), pays: 4, deed: "high-five" },
  { id: "a-word", label: "Have a word with somebody", how: "Press somebody and ask them something, or tell them a secret. They always answer.", goal: 1, count: times(...TALKS), pays: 4, deed: "secret" },
  { id: "first-find", label: "Find a secret", how: "Press the golden button at the bottom, and your character does the rest.", goal: 1, count: finds, pays: 10, place: "fountain" },
  { id: "first-money", label: "Fetch some money", how: "The cash machine at the bank has some every hour. Kevin counts it.", goal: 1, count: times("withdraw"), pays: 3, deed: "withdraw", place: "cash-machine" },
  { id: "first-buy", label: "Buy something in the shop", how: "Press Shop at the bottom. The confetti popper costs 10 coins and never runs out.", goal: 1, count: ({ life }) => life.owns?.length ?? 0, pays: 5 },
  { id: "an-ice", label: "Buy yourself an ice", how: "Three coins at the cart on the square. It does not melt until you put it down.", goal: 1, count: times("ice", "three-scoops"), pays: 4, deed: "ice", place: "ices" },
  { id: "one-dance", label: "Dance in the street", how: "Any dance will do. Nobody here has ever been asked to stop.", goal: 1, count: times(...DANCES), pays: 4, deed: "twist" },
  { id: "a-hug", label: "Hug somebody", how: "Press somebody and choose Hug. One of the neighbours has been waiting for years.", goal: 1, count: times("hug"), pays: 5, deed: "hug" },
  { id: "up-high", label: "Bounce on the trampoline", how: "It stands on the lawn across the road from the town hall.", goal: 1, count: times("bounce", "trampoline-flop"), pays: 5, deed: "bounce", place: "trampoline" },
  { id: "meet-one", label: "Meet somebody passing by", how: "Press whoever creeps, rolls or floats past. The snail outside the post office is easy to catch.", goal: 1, count: met, pays: 10, place: "letter-box" },
  { id: "a-present", label: "Give somebody a present", how: "They get what is in your hand. If there is nothing in it, they get flowers.", goal: 1, count: times("give"), pays: 6, deed: "give" },
  { id: "a-sprint", label: "Run the race on Main Street", how: "The gate at the start of the street is where it begins. It is to the flag and back, and the clock is honest.", goal: 1, count: times(SPRINT), pays: 5, opens: "race" },
  { id: "three-finds", label: "Get 3 finds into the book", how: "Secrets count, and so does everybody who only passes by.", goal: 3, count: finds, pays: 12 },
  { id: "a-picture", label: "Have your picture taken", how: "Put your head through the photo board. It improves most people.", goal: 1, count: times("photo", "funny-face"), pays: 4, deed: "photo", place: "photo-board" },
  { id: "three-dances", label: "Do three different dances", how: "They are all under “On your own”. The chicken one counts.", goal: 3, count: kinds(DANCES), pays: 8 },
  { id: "some-post", label: "See if there is any post", how: "The letter box is next to the post office. There is always something, if not for you.", goal: 1, count: times("post"), pays: 4, deed: "post", place: "letter-box" },
  { id: "helping-out", label: "Help the town’s story along", how: "There is something everybody can do for it, in the box with the story. It takes a few of you.", goal: 1, count: times("story"), pays: 8 },
  { id: "a-golden-sock", label: "Find a golden sock", how: "Five are hidden around town, somewhere else every day. They glitter.", goal: 1, count: times(SOCK), pays: 6 },
  { id: "a-friend", label: "Become friends with somebody", how: "Be kind to them first, and then ask. It has to be said out loud.", goal: 1, count: friends, pays: 12, deed: "befriend" },
  { id: "in-hand", label: "Hold two different things", how: "Look under “In your hands”. Most people begin with the banana.", goal: 2, count: heldThings, pays: 5 },
  { id: "two-fish", label: "Go fishing twice", how: "The duck pond is across the road from the post office. Not everything in it is a fish.", goal: 2, count: times("fish"), pays: 8, deed: "fish", place: "pond" },
  { id: "five-finds", label: "Get 5 finds into the book", how: "Ask anybody whether they know any secrets. They know one that you do not.", goal: 5, count: finds, pays: 15 },
  { id: "a-show", label: "Play the bandstand", how: "It is at the far end of the square. People throw coins, if only to help.", goal: 1, count: times("busk"), pays: 6, deed: "busk", place: "bandstand" },
  { id: "a-ghost-story", label: "Tell the fire a ghost story", how: "The campfire is at the start of the street. It crackles in the right places.", goal: 1, count: times("ghost-story"), pays: 6, deed: "ghost-story", place: "campfire" },
  { id: "sixty-coins", label: "Have 60 coins at once", how: "The bank, the bandstand and the pond all pay. So does the book, the first time.", goal: 60, count: purse, pays: 10 },
  { id: "three-games", label: "Play three different games", how: "Press somebody and choose Race, Tag or Chess. There are more, and nobody keeps score for long.", goal: 3, count: kinds(GAMES), pays: 10 },
  { id: "meet-three", label: "Meet 3 of those passing by", how: "Something comes along every few minutes. Look up now and then as well.", goal: 3, count: met, pays: 15 },
  { id: "pie-and-sorry", label: "Throw a pie, then say sorry", how: "In that order. The other way round only worries people.", goal: 2, count: kinds(["pie", "sorry"]), pays: 8 },
  { id: "the-cannon", label: "Go up in the cannon", how: "It stands at the front of the square, on the left. Coming down is included.", goal: 1, count: times("human-cannon", "confetti-cannon"), pays: 8, deed: "human-cannon", place: "cannon" },
  { id: "five-animals", label: "Be five different animals", how: "Crab, frog, kangaroo, penguin, seal, and so on. A worm is an animal.", goal: 5, count: kinds(ANIMALS), pays: 12 },
  { id: "ten-finds", label: "Get 10 finds into the book", how: "Read the hints again. Most of them mean exactly what they say.", goal: 10, count: finds, pays: 25 },
  { id: "ten-things", label: "Try 10 things around town", how: "Everything that stands about can be used, and most things in more than one way.", goal: 10, count: kinds(AT_PLACES.map(({ id }) => id)), pays: 15 },
  { id: "three-friends", label: "Have three friends", how: "Presents help. So does saying something nice, and not throwing pies.", goal: 3, count: friends, pays: 20 },
  { id: "meet-eight", label: "Meet 8 of those passing by", how: "Some come only after dark, and one of them is late even then.", goal: 8, count: met, pays: 25 },
  { id: "well-off", label: "Have 150 coins at once", how: "Finds pay best. The cash machine may have a word with you on the way there.", goal: 150, count: purse, pays: 20 },
  { id: "twenty-finds", label: "Get 20 finds into the book", how: "Try what you know with something else in your hand, or in the rain.", goal: 20, count: finds, pays: 30 },
  { id: "the-case", label: "Close the sandwich case", how: "Officer Stoop needs a witness. There was one, and it walks sideways.", goal: 1, count: times("sandwich-case"), pays: 35 },
  { id: "thirty-five-finds", label: "Get 35 finds into the book", how: "What is left needs a plan: one thing first, and the other straight after.", goal: 35, count: finds, pays: 40 },
  { id: "the-whole-book", label: "Fill the whole book", how: "Nobody has done it yet. Agnes says that somebody will.", goal: FINDS.length, count: finds, pays: 40 },
];

/** Under this, it is written down among what they did that they have been paid for one. */
const paidFor = ({ id }: Errand) => `errand:${id}`;
export const isPaidFor = ({ done }: Pick<Life, "done">, errand: Errand) => Boolean(done[paidFor(errand)]);
const AT_ONCE = 3;
export interface ErrandNow extends Errand { readonly so: number }
/** The next few, with how far along they are. */
export const errandsNow = (lived: Lived): readonly ErrandNow[] => ERRANDS.filter((one) => !isPaidFor(lived.life, one)).slice(0, AT_ONCE).map((one) => ({ ...one, so: Math.min(one.goal, one.count(lived)) }));
export const errandsDone = ({ life }: Pick<Lived, "life">) => ERRANDS.filter((one) => isPaidFor(life, one)).length;
/** Pays for whatever of the next few somebody has just finished. Answers with those, too. */
export const rewarded = <Town extends Lives>(town: Town, who: string): { readonly town: Town; readonly finished: readonly Errand[] } => {
  const life = lifeOf(town, who);
  const finished = errandsNow({ life, bonds: bondsOf(town, who) }).filter(({ so, goal }) => so >= goal);
  if (!finished.length) return { town, finished };
  const coins = Math.min(MOST_COINS, life.coins + finished.reduce((sum, { pays }) => sum + pays, 0));
  return { finished, town: { ...town, lives: { ...town.lives, [who]: { ...life, coins, done: { ...life.done, ...Object.fromEntries(finished.map((one) => [paidFor(one), 1])) } } } } };
};
