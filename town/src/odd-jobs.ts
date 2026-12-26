/** Small favours for things that can not walk. Each takes a minute or two, and is paid with something odd that no coin buys. */
import { countedDeed, lifeOf, MOST_COINS, type Life, type Lives } from "./lives.ts";
import { placeCalled, type PlaceId } from "./places.ts";
import type { OddityId } from "./shop.ts";
import { LOTS } from "./street.ts";

/** In metres on the map. */
export interface Spot { readonly x: number; readonly z: number }
/** What lies or floats at a spot until somebody comes for it. */
export const TOKENS = ["firefly", "key", "doorbell", "cloud", "slipper", "mushroom", "minutes", "sheet", "watering-can", "leaf", "word"] as const;
export type Token = (typeof TOKENS)[number];
export interface Errand {
  readonly told: string; /** Where to look. */ readonly hint: string; readonly spots: readonly Spot[]; /** Without it, there is nothing to pick up, only somewhere to be. */ readonly token?: Token;
  /** There is only one of it, and it is off to the next spot whenever somebody comes near. At the last one it gives up. */ readonly runsAway?: boolean;
}
export interface OddJob {
  /** Also under which it is written down among what they did. */ readonly id: string; readonly giver: PlaceId; readonly title: string; /** What is the matter, in the words of whatever has the trouble. */ readonly asks: string;
  readonly errands: readonly Errand[]; /** The last thing to do, at the giver. */ readonly back: string; readonly thanks: string; readonly gives: OddityId;
}
const lotX = (id: string) => LOTS.find((one) => one.id === id)!.x;
const at = (x: number, z: number): Spot => ({ x, z });
export const ODD_JOBS = [
  {
    id: "job-dark", giver: "lighthouse", title: "Afraid of the dark", asks: "The light is not for the ships. It is for me.", gives: "pocket-lighthouse",
    errands: [{ told: "Catch three fireflies", hint: "They rehearse on the lawn behind the duck pond.", token: "firefly", spots: [at(7.6, 9.4), at(11.2, 10.6), at(15, 9.6)] }],
    back: "Bring them to the lighthouse", thanks: "They will sit with me. Take my small one, I do not need two now.",
  },
  {
    id: "job-door", giver: "lone-door", title: "Nobody ever knocks", asks: "I was built to be opened. Then they forgot the house.", gives: "pocket-door",
    errands: [
      { told: "Dig up its key", hint: "In the sandpit on Main Street, under the cross.", token: "key", spots: [at(15.7, 6.2)] },
      { told: "Catch its doorbell", hint: "It ran away to Main Street. It rings when it runs.", token: "doorbell", runsAway: true, spots: [at(30.6, 2.2), at(42, 1.2), at(33, 3), at(21.4, 1.4)] },
    ],
    back: "Ring at the door", thanks: "Somebody! At me! Here, take my little one. It opens anywhere.",
  },
  {
    id: "job-cloud", giver: "weather-machine", title: "One cloud short", asks: "I had eleven. The small one did not like it in there.", gives: "cloud",
    errands: [{ told: "Catch the small cloud", hint: "It keeps low over the square, and it is shy.", token: "cloud", runsAway: true, spots: [at(-30, 3.4), at(-15, -3.4), at(-5.4, 9.8), at(-20, 12)] }],
    back: "Take it back to the machine", thanks: "Look at it. It likes you better. Go on, then, both of you.",
  },
  {
    id: "job-moon", giver: "spare-moon", title: "The moon’s slippers", asks: "I only came down for a minute, and I have cold feet.", gives: "moon-slippers",
    errands: [{ told: "Find both slippers", hint: "One is at the end of the pier, the other behind the telescope.", token: "slipper", spots: [at(50.6, 34.4), at(64.2, 8)] }],
    back: "Bring them to the moon", thanks: "Wrong pair. Keep them. They do not weigh much, and nor will you.",
  },
  {
    id: "job-meeting", giver: "mushroom-ring", title: "Four members missing", asks: "We can not begin. We have not been able to begin since spring.", gives: "biscuits",
    errands: [
      { told: "Round up four mushrooms", hint: "They are somewhere in the Wrong Woods, avoiding the meeting.", token: "mushroom", spots: [at(-60, 8), at(-81, -3.4), at(-91, 7), at(-71, -12)] },
      { told: "Fetch the minutes", hint: "They are at the door of the town hall.", token: "minutes", spots: [at(lotX("townhall"), -1.2)] },
    ],
    back: "Bring everything to the meeting", thanks: "Item one: biscuits. Item two: give two of them away. Carried.",
  },
  {
    id: "job-sheet", giver: "lost-property", title: "Handed in, still moving", asks: "Somebody left a sheet here. Now the sheet has left, too.", gives: "spare-sheet",
    errands: [{ told: "Catch the sheet", hint: "It was last seen on the lawn below the telescope.", token: "sheet", runsAway: true, spots: [at(67, 11.6), at(55, 12), at(72, 3.6), at(80.6, 9)] }],
    back: "Hand it in at the lost property", thanks: "Nobody has asked for it in seven years. It is yours. Mind the walls. Or do not.",
  },
  {
    id: "job-tree", giver: "wrong-tree", title: "Planted by the book", asks: "They held the book the wrong way up. I have said nothing so far.", gives: "bush",
    errands: [
      { told: "Fetch the watering can", hint: "It is by the fountain on the square.", token: "watering-can", spots: [at(-28.2, -4.8)] },
      { told: "Pick up five leaves", hint: "They fell around the tree, in whatever direction that is.", token: "leaf", spots: [at(-81.4, 7.6), at(-90, 0), at(-83, -1), at(-91.4, 5.4), at(-78.6, 3)] },
    ],
    back: "Water the tree, at the top", thanks: "That went right to my feet. A bush left its coat here. You have it.",
  },
  {
    id: "job-echo", giver: "echo-horn", title: "Somebody said sock", asks: "Sock. Sock. Sock. I did not start it. Who did? Did. Did.", gives: "sock-magnet",
    errands: [{ told: "Find who said it", hint: "Listen at the telephone box, at the bakery and at the dance floor.", token: "word", spots: [at(placeCalled("phone-box")!.spot.x, -0.4), at(lotX("bakery"), -0.8), at(36.7, 2)] }],
    back: "Tell the echo", thanks: "The socks! Of course. Take this, they can not resist it. Sist it. Sist it.",
  },
] as const satisfies readonly OddJob[];
export type JobId = (typeof ODD_JOBS)[number]["id"];
export const jobCalled = (id: string): (OddJob & { readonly id: JobId }) | undefined => ODD_JOBS.find((one) => one.id === id);
/** What something that can not walk wants done. */
export const jobAt = (place: PlaceId) => jobCalled(ODD_JOBS.find(({ giver }) => giver === place)?.id ?? "");
/** Everything there is to do for one, with the way back. */
export const stepsOf = ({ errands, back, giver }: OddJob): readonly Errand[] => { const { name, spot } = placeCalled(giver)!; return [...errands, { told: back, hint: `${name[0]!.toUpperCase()}${name.slice(1)} is waiting.`, spots: [spot] }]; };
/** How many steps of it somebody has done. */
export const stepsDone = ({ jobs }: Pick<Life, "jobs">, id: string) => jobs?.[id] ?? 0;
export const isDone = (life: Pick<Life, "jobs">, job: OddJob) => stepsDone(life, job.id) >= stepsOf(job).length;

/** On top of what it gives. */
export const PAYS_A_JOB = 15;
/** Nothing, if that is not the step they are at. */
export const helped = <Town extends Lives>(town: Town, who: string, { job: id, step }: { readonly job: string; readonly step: number }): { readonly town: Town; readonly job: OddJob; readonly isOver: boolean } | undefined => {
  const [job, life] = [jobCalled(id), lifeOf(town, who)];
  if (!job || isDone(life, job) || stepsDone(life, id) !== step) return undefined;
  const isOver = step + 1 === stepsOf(job).length;
  const next: Life = { ...life, jobs: { ...life.jobs, [id]: step + 1 }, ...(isOver && { coins: Math.min(MOST_COINS, life.coins + PAYS_A_JOB), owns: [...new Set([...(life.owns ?? []), job.gives])] }) };
  const after: Town = { ...town, lives: { ...town.lives, [who]: next } };
  return { job, isOver, town: isOver ? countedDeed(after, who, id) : after };
};
