import { useEffect, useState } from "react";
import { paidFor } from "@/lib/town-secrets";
import type { LiveTown, LifeNow } from "@/town/live/engine";
import { CHAPTERS, chapterOf, gainsBetween, signedBy, type Favour } from "@/town/src/petition";
import { FINDS, type Find } from "@/town/src/secrets";
import { PAYS_A_SOCK, PAYS_ALL_SOCKS, SOCKS_A_DAY } from "@/town/src/socks";

/** Something one's own character has just found, or been paid for. */
export type News = { readonly key: string } & ({ readonly kind: "find"; readonly find: Find; /** How many are in the book by then. */ readonly count: number; /** In coins. Now and then, it costs some. */ readonly pays: number } | { readonly kind: "signed"; readonly favour: Favour; /** How many have by then. */ readonly count: number; readonly pays: number; /** The one that is over with this. */ readonly chapterDone?: number } | { readonly kind: "sock"; /** How many they have today. */ readonly count: number; readonly pays: number });
/** Milliseconds. What there is nothing to press on is gone sooner. */
const [SHOWS_FOR, SIGNED_SHOWS_FOR, CHAPTER_SHOWS_FOR] = [7000, 4200, 6500];
const shownFor = (news: News) => (news.kind !== "signed" ? SHOWS_FOR : news.chapterDone === undefined ? SIGNED_SHOWS_FOR : CHAPTER_SHOWS_FOR);
const soundOf = (news: News) => (news.kind === "find" ? "found" : news.kind === "signed" ? (news.chapterDone === undefined ? "signed" : "chapter") : undefined);

const isNewSock = (before: LifeNow, now: LifeNow) => now.socks !== undefined && (now.socks.day !== before.socks?.day || now.socks.found.length > before.socks.found.length);
const newsBetween = (before: LifeNow, now: LifeNow): readonly News[] => [
  ...(isNewSock(before, now) ? [{ kind: "sock", key: `sock ${now.socks!.day} ${now.socks!.found.length}`, count: now.socks!.found.length, pays: PAYS_A_SOCK + (now.socks!.found.length === SOCKS_A_DAY ? PAYS_ALL_SOCKS : 0) } satisfies News] : []),
  ...FINDS.filter(({ id }) => now.done[id] && !before.done[id]).map((find): News => ({ kind: "find", key: find.id, find, pays: paidFor(find.id), count: FINDS.filter(({ id }) => now.done[id]).length })),
  ...gainsBetween(before, now).filter(({ isSigned }) => isSigned).map(({ favour, pays }): News => ({ kind: "signed", key: favour.who, favour, pays, count: signedBy(now).length, ...(chapterOf(now) > chapterOf(before) && { chapterDone: CHAPTERS.findIndex(({ favours }) => favours.includes(favour)) }) })),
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
    const sound = soundOf(now);
    /** The sock was heard when it was picked up. */
    if (sound) town?.sound.play(sound);
    const timer = setTimeout(() => setWaiting((all) => all.slice(1)), shownFor(now));
    return () => clearTimeout(timer);
  }, [town, now, isHeld]);
  return { news: isHeld ? undefined : now, dismiss: () => setWaiting((all) => all.slice(1)) };
};
