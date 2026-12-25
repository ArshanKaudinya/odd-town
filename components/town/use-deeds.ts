import { useState } from "react";
import type { Mood } from "@/render/src/story-spec";
import { deedWith, lineIn, talkIn } from "@/lib/town-words";
import type { LiveTown } from "@/town/live/engine";
import { deedCalled, type Deed } from "@/town/src/deeds";
import { intentIn } from "@/town/src/intent";
import { shortName } from "@/town/src/residents";
import type { OwnCharacter } from "./use-own-character";
import type { Wish } from "./use-wish";

/** Has one's own character do a deed. Answers whether the town took it. */
export type Doing = (deed: string, how?: { readonly other?: string; readonly always?: boolean }) => Promise<boolean>;
export interface Line { readonly by: "me" | "them"; readonly text: string }
const LINES_KEPT = 12;
/** A deed the town has taken, as it was asked for. They may have to walk there first. */
export interface Asked { readonly deed: Deed; readonly label: string; readonly at: number; /** What they were at when asked, which may have to end first. */ readonly during?: string }

interface Means { readonly town: LiveTown | null; readonly own?: { readonly id: string }; /** Whoever is meant when nobody is named. */ readonly nearest?: string; readonly character: OwnCharacter; readonly wish: Wish; readonly onDone: () => void; readonly onTalk: (other: string) => void }
/** Everything the page can have one's own character do, by pressing or in words. */
export const useDeeds = ({ town, own, nearest, character, wish, onDone, onTalk }: Means) => {
  const [asked, setAsked] = useState<Asked>();
  const [talks, setTalks] = useState<Readonly<Record<string, readonly Line[]>>>({});
  const change = (other: string, by: (lines: readonly Line[]) => readonly Line[]) => setTalks((now) => ({ ...now, [other]: by(now[other] ?? []) }));
  const taken = (isTaken: boolean) => { if (isTaken) onDone(); return isTaken; };
  const doDeed: Doing = async (id, { other: named, always } = {}) => {
    const deed = deedCalled(id);
    if (!town || !own || !deed) return false;
    const other = named ?? (deed.needs === "somebody" ? nearest : undefined);
    wish.forget();
    const isTaken = await character.tell({ do: "deed", deed: id, ...(other && { other }), ...(always && { always }) });
    const them = other && town.portrait(other)?.name;
    if (isTaken) setAsked({ deed, label: them ? deedWith(deed, shortName(them), town.portrait(own.id)?.life.holds) : deed.label, at: town.now(), during: town.portrait(own.id)?.told });
    return taken(isTaken);
  };
  return {
    asked, doDeed, linesWith: (other: string) => talks[other] ?? [],
    answer: async (other: string, yes: boolean) => taken(await character.tell({ do: "answer", other, yes })),
    say: async (other: string, text: string, mood: Mood) => {
      if (character.busy) return false;
      change(other, (lines) => [...lines, { by: "me", text }]);
      const reply = await character.talk(other, text, mood);
      change(other, (lines) => (reply === undefined ? lines.slice(0, -1) : [...lines, { by: "them" as const, text: reply }].slice(-LINES_KEPT)));
      return taken(reply !== undefined);
    },
    /** Plain deeds start at once, and only what has more in it has to be worked out. */
    typed: async (text: string) => {
      if (!town || !own) return false;
      const everybody = town.neighbours();
      const [intent, companion, line] = [intentIn(text, everybody, own.id), talkIn(text, everybody), lineIn(text, everybody)];
      if (intent) return doDeed(intent.deed.id, intent);
      if (companion && companion.id !== own.id) { onTalk(companion.id); return true; }
      return line ? taken(await character.say(line, "happy")) : wish.send(text);
    },
  };
};
export type Deeds = ReturnType<typeof useDeeds>;
