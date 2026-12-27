import { useEffect, useEffectEvent, useState } from "react";
import { paidFor } from "@/lib/town-secrets";
import type { LiveTown, LifeNow } from "@/town/live/engine";
import { isDone, jobsKnownTo, type OddJob } from "@/town/src/odd-jobs";
import { FINDS, type Find } from "@/town/src/secrets";
import { PAYS_A_SOCK, PAYS_ALL_SOCKS, SOCKS_A_DAY } from "@/town/src/socks";

/** Something one's own character has just found, or been paid for. */
export type News = { readonly key: string } & ({ readonly kind: "find"; readonly find: Find; /** How many are in the book by then. */ readonly count: number; /** In coins. Now and then, it costs some. */ readonly pays: number } | { readonly kind: "sock"; /** How many they have today. */ readonly count: number; readonly pays: number });
/** Milliseconds. */
const [NEWS_SHOWS_FOR, REWARD_SHOWS_FOR] = [7000, 20_000];

const isNewSock = (before: LifeNow, now: LifeNow) => now.socks !== undefined && (now.socks.day !== before.socks?.day || now.socks.found.length > before.socks.found.length);
const newsBetween = (before: LifeNow, now: LifeNow): readonly News[] => [
  ...(isNewSock(before, now) ? [{ kind: "sock", key: `sock ${now.socks!.day} ${now.socks!.found.length}`, count: now.socks!.found.length, pays: PAYS_A_SOCK + (now.socks!.found.length === SOCKS_A_DAY ? PAYS_ALL_SOCKS : 0) } satisfies News] : []),
  ...FINDS.filter(({ id }) => now.done[id] && !before.done[id]).map((find): News => ({ kind: "find", key: find.id, find, pays: paidFor(find.id), count: FINDS.filter(({ id }) => now.done[id]).length })),
];
const finishedBetween = (before: LifeNow, now: LifeNow): readonly OddJob[] => jobsKnownTo(now).filter((job) => isDone(now, job) && !isDone(before, job));

/** Shows one after the other, each for so many milliseconds. */
const useInTurn = <One>(showsFor: number, isHeld: boolean, onShow: (one: One) => void) => {
  const [waiting, setWaiting] = useState<readonly One[]>([]);
  const now = isHeld ? undefined : waiting[0];
  const next = () => setWaiting((all) => all.slice(1));
  const show = useEffectEvent(onShow);
  useEffect(() => {
    if (now === undefined) return;
    show(now);
    const timer = setTimeout(() => setWaiting((all) => all.slice(1)), showsFor);
    return () => clearTimeout(timer);
  }, [now, showsFor]);
  return { now, next, add: (more: readonly One[]) => { if (more.length) setWaiting([...waiting, ...more]); } };
};
/** Tells of each thing once, with its sound. What they get for an odd job has a place of its own, and waits for nothing else. */
export const useNews = (town: LiveTown | null, life: LifeNow | undefined, /** Something else is in its place just now. */ isHeld: boolean) => {
  const [seen, setSeen] = useState(life);
  const ring = () => town?.sound.play("found");
  /** A sock was heard when it was picked up. */
  const news = useInTurn<News>(NEWS_SHOWS_FOR, isHeld, ({ kind }) => { if (kind !== "sock") ring(); });
  const rewards = useInTurn<OddJob>(REWARD_SHOWS_FOR, isHeld, ring);
  if (life && life.done !== seen?.done) {
    setSeen(life);
    if (seen) { news.add(newsBetween(seen, life)); rewards.add(finishedBetween(seen, life)); }
  }
  return { news: news.now, dismissNews: news.next, reward: rewards.now, dismissReward: rewards.next };
};
