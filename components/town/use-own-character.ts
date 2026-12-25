import { useAction, useMutation } from "convex/react";
import type { FunctionArgs } from "convex/server";
import { api } from "@/convex/_generated/api";
import type { Mood } from "@/render/src/story-spec";
import { useRefusals } from "./use-refusals";

type Told = FunctionArgs<typeof api.town.characters.tell>["order"];

/** What somebody can have their own character do. Each answers whether the town took it. */
export const useOwnCharacter = (visitor: string | null, time: number) => {
  const tell = useMutation(api.town.characters.tell);
  const say = useAction(api.town.characters.say);
  const talk = useAction(api.town.characters.talk);
  const putUpSign = useAction(api.town.characters.putUpSign);
  const { attempt, ...state } = useRefusals(time);
  const told = async (work: (visitor: string) => Promise<unknown>) => visitor !== null && !state.busy && (await attempt(() => work(visitor))) !== undefined;
  return {
    ...state,
    tell: (order: Told) => told((by) => tell({ visitor: by, order })),
    say: (text: string, mood: Mood) => told((by) => say({ visitor: by, text, mood })),
    /** Returns what the other one says to it. */
    talk: async (other: string, text: string, mood: Mood) => (visitor !== null && !state.busy ? (await attempt(() => talk({ visitor, other, text, mood })))?.done.reply : undefined),
    putUpSign: (sign: string) => told((by) => putUpSign({ visitor: by, sign })),
  };
};
export type OwnCharacter = ReturnType<typeof useOwnCharacter>;
