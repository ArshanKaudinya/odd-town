import { useAction, useMutation } from "convex/react";
import type { FunctionArgs } from "convex/server";
import { api } from "@/convex/_generated/api";
import { useRefusals } from "./use-refusals";

type Told = FunctionArgs<typeof api.town.characters.tell>["order"];

/** What somebody can have their own character do. Each answers whether the town took it. */
export const useOwnCharacter = (visitor: string | null, time: number) => {
  const tell = useMutation(api.town.characters.tell);
  const putUpSign = useAction(api.town.characters.putUpSign);
  const { attempt, ...state } = useRefusals(time);
  const told = async (work: (visitor: string) => Promise<unknown>) => visitor !== null && !state.busy && (await attempt(() => work(visitor))) !== undefined;
  return { ...state, tell: (order: Told) => told((by) => tell({ visitor: by, order })), putUpSign: (sign: string) => told((by) => putUpSign({ visitor: by, sign })) };
};
export type OwnCharacter = ReturnType<typeof useOwnCharacter>;
