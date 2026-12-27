import { useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { keepPass } from "@/lib/town-pass";
import { keptDraft, makingOf, type Draft } from "./making";
import { useRefusals } from "./use-refusals";

export interface Arrival { readonly id: string; readonly home: string; readonly name: string; /** Whether this device will know them next time. */ readonly isKept: boolean }
/** Makes the one character somebody will be. Without a plot of their choice, the town finds them one that is free. */
export const useMovingIn = ({ visitor, isSignedIn, time }: { readonly visitor: string | null; readonly isSignedIn: boolean; readonly time: number }) => {
  const create = useAction(api.town.characters.create);
  const { attempt, busy, problem } = useRefusals(time);
  const moveIn = async (draft: Draft, plot?: string): Promise<Arrival | undefined> => {
    if (!visitor || busy) return undefined;
    const tidy = { ...draft, name: draft.name.trim(), job: draft.job.trim(), want: draft.want.trim(), house: { ...draft.house, sign: draft.house.sign.trim() } };
    const settled = await attempt(() => create({ visitor, making: makingOf(tidy), home: plot }));
    if (!settled) return undefined;
    keptDraft.forget();
    const isKept = isSignedIn || (await keepPass(visitor).catch((error) => { console.error("could not keep the town pass:", error); return false; }));
    return { ...settled.done, name: tidy.name, isKept };
  };
  return { moveIn, busy, problem };
};
