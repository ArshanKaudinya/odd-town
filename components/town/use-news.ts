import { useEffect, useState } from "react";
import { paidFor } from "@/lib/town-secrets";
import type { LiveTown, LifeNow } from "@/town/live/engine";
import { ERRANDS, isPaidFor, type Errand } from "@/town/src/errands";
import { FINDS, type Find } from "@/town/src/secrets";
import { PAYS_A_SOCK, PAYS_ALL_SOCKS, SOCKS_A_DAY } from "@/town/src/socks";

const SHOWS_FOR = 7000;
/** Something one's own character has just found, or been paid for. */
export type News = { readonly key: string } & ({ readonly kind: "find"; readonly find: Find; /** How many are in the book by then. */ readonly count: number; /** In coins. Now and then, it costs some. */ readonly pays: number } | { readonly kind: "errand"; readonly errand: Errand } | { readonly kind: "sock"; /** How many they have today. */ readonly count: number; readonly pays: number });

const isNewSock = (before: LifeNow, now: LifeNow) => now.socks !== undefined && (now.socks.day !== before.socks?.day || now.socks.found.length > before.socks.found.length);
const newsBetween = (before: LifeNow, now: LifeNow): readonly News[] => [
  ...(isNewSock(before, now) ? [{ kind: "sock", key: `sock ${now.socks!.day} ${now.socks!.found.length}`, count: now.socks!.found.length, pays: PAYS_A_SOCK + (now.socks!.found.length === SOCKS_A_DAY ? PAYS_ALL_SOCKS : 0) } satisfies News] : []),
  ...FINDS.filter(({ id }) => now.done[id] && !before.done[id]).map((find): News => ({ kind: "find", key: find.id, find, pays: paidFor(find.id), count: FINDS.filter(({ id }) => now.done[id]).length })),
  ...ERRANDS.filter((errand) => isPaidFor(now, errand) && !isPaidFor(before, errand)).map((errand): News => ({ kind: "errand", key: errand.id, errand })),
];
/** Tells of each once, one after the other, with its sound. */
export const useNews = (town: LiveTown | null, life: LifeNow | undefined, /** Something else is in its place just now. */ isHeld: boolean) => {
  const [seen, setSeen] = useState(life);
  const [waiting, setWaiting] = useState<readonly News[]>([]);
  if (life && life.done !== seen?.done) {
    setSeen(life);
    const news = seen ? newsBetween(seen, life) : [];
    if (news.length) setWaiting([...waiting, ...news]);
  }
  const [now] = waiting;
  useEffect(() => {
    if (!now || isHeld) return;
    /** The sock was heard when it was picked up. */
    if (now.kind !== "sock") town?.sound.play(now.kind === "find" ? "found" : "paid");
    const timer = setTimeout(() => setWaiting((all) => all.slice(1)), SHOWS_FOR);
    return () => clearTimeout(timer);
  }, [town, now, isHeld]);
  return { news: isHeld ? undefined : now, dismiss: () => setWaiting((all) => all.slice(1)) };
};
