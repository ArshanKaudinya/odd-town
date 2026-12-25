import { useEffect, useState } from "react";
import type { LiveTown, LifeNow } from "@/town/live/engine";
import { ERRANDS, isPaidFor, type Errand } from "@/town/src/errands";
import { FINDS, type Find } from "@/town/src/secrets";

const SHOWS_FOR = 7000;
/** Something one's own character has just found, or been paid for. */
export type News = { readonly key: string } & ({ readonly kind: "find"; readonly find: Find; readonly count: number } | { readonly kind: "errand"; readonly errand: Errand });

const newsBetween = (before: LifeNow, now: LifeNow): readonly News[] => [
  ...FINDS.filter(({ id }) => now.done[id] && !before.done[id]).map((find): News => ({ kind: "find", key: find.id, find, count: FINDS.filter(({ id }) => now.done[id]).length })),
  ...ERRANDS.filter((errand) => isPaidFor(now, errand) && !isPaidFor(before, errand)).map((errand): News => ({ kind: "errand", key: errand.id, errand })),
];
/** Tells of each once, one after the other, with its sound. */
export const useNews = (town: LiveTown | null, life: LifeNow | undefined) => {
  const [seen, setSeen] = useState(life);
  const [waiting, setWaiting] = useState<readonly News[]>([]);
  if (life && life.done !== seen?.done) {
    setSeen(life);
    const news = seen ? newsBetween(seen, life) : [];
    if (news.length) setWaiting([...waiting, ...news]);
  }
  const [now] = waiting;
  useEffect(() => {
    if (!now) return;
    town?.sound.play(now.kind === "find" ? "found" : "paid");
    const timer = setTimeout(() => setWaiting((all) => all.slice(1)), SHOWS_FOR);
    return () => clearTimeout(timer);
  }, [town, now]);
  return { news: now, dismiss: () => setWaiting((all) => all.slice(1)) };
};
