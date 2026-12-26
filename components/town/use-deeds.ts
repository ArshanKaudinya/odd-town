import { useState } from "react";
import { deedWith } from "@/lib/town-words";
import type { LiveTown } from "@/town/live/engine";
import { chatCalled } from "@/town/src/chats";
import { deedCalled } from "@/town/src/deeds";
import { shortName } from "@/town/src/residents";
import type { OwnCharacter } from "./use-own-character";

/** Has one's own character do a deed. Answers whether the town took it. */
export type Doing = (deed: string, how?: { readonly other?: string; readonly always?: boolean }) => Promise<boolean>;
/** What is about to happen, as it was asked for. They walk there first. */
export interface Asked { readonly label: string; readonly at: number; /** They are there, and the town knows. */ readonly isTold: boolean; /** What they were at when asked, which may have to end first. */ readonly during?: string }

/** Seconds. Whatever has not begun by then was dropped for something else. */
const LONGEST_WAY = 45;

interface Means { readonly town: LiveTown | null; readonly time: number; readonly own?: { readonly id: string }; /** Whoever is meant when nobody is named. */ readonly nearest?: string; readonly character: OwnCharacter; readonly onDone: () => void }
/** Everything the page can have one's own character do. */
export const useDeeds = ({ town, time, own, nearest, character, onDone }: Means) => {
  const [asked, setAsked] = useState<Asked>();
  const now = asked?.isTold && own ? town?.portrait(own.id) : undefined;
  if (asked?.isTold && (time - asked.at > LONGEST_WAY || (now?.activity === "busy" && now.told !== asked.during))) setAsked(undefined);
  const ask = async (order: Parameters<OwnCharacter["tell"]>[0], label: string, getThere: (town: LiveTown) => ReturnType<LiveTown["getReady"]>) => {
    if (!town || !own || character.busy) return false;
    const mine = { label, at: town.now(), isTold: false };
    const drop = () => { setAsked((now) => (now?.at === mine.at ? undefined : now)); return false; };
    onDone();
    setAsked(mine);
    const from = await getThere(town);
    if (!from) return drop();
    town.heard();
    setAsked({ ...mine, at: town.now(), isTold: true, during: town.portrait(own.id)?.told });
    const isTaken = await character.tell(order, from);
    if (!isTaken) setAsked(undefined);
    return isTaken;
  };
  const doDeed: Doing = async (id, { other: named, always } = {}) => {
    const deed = deedCalled(id);
    if (!town || !own || !deed) return false;
    const other = deed.needs === "somebody" ? (named ?? nearest) : undefined;
    const them = other && town.portrait(other)?.name;
    return ask({ do: "deed", deed: id, ...(other && { other }), ...(always && { always }) }, them ? (deed.needs === "somebody" && deed.isFeast ? "Everybody is coming to the square" : deedWith(deed, shortName(them), town.portrait(own.id)?.life.holds)) : deed.label, (here) => (deed.place ? here.getToPlace(deed.place) : other ? here.getToSomebody(other) : here.getReady()));
  };
  return {
    /** What they are on their way to do, until it has begun. */
    underWay: asked, doDeed,
    answer: async (other: string, yes: boolean) => ask({ do: "answer", other, yes }, yes ? "Say yes" : "Say no", (here) => here.getToSomebody(other)),
    vote: async (choice: number, label: string) => ask({ do: "vote", choice }, `Go and stand at “${label}”`, (here) => here.getToSign(choice)),
    say: async (other: string, chat: string) => ask({ do: "chat", other, chat }, chatCalled(chat)?.label ?? "Talk", (here) => here.getToSomebody(other)),
  };
};
export type Deeds = ReturnType<typeof useDeeds>;
