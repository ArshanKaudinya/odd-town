import { useMutation, useQuery } from "convex/react";
import { useEffect, useEffectEvent, useState } from "react";
import { api } from "@/convex/_generated/api";
import type { LiveTown, Moment } from "@/town/live/engine";
import { useRefusals } from "./use-refusals";

/** The picture goes to where it will happen this long before. Until then, there is more to see elsewhere. */
const THERE_BEFORE = 7;

export type WishStep = "asked" | "soon" | "now" | "over";
export interface WishNow { readonly step: WishStep; readonly text: string; /** Seconds since it was asked for. */ readonly waited: number; /** Seconds until it begins. */ readonly startsIn: number; readonly scene?: Moment; readonly isPlain: boolean }

/** The last thing somebody typed that takes more than a deed, from asking to watching it again. */
export const useWish = (town: LiveTown | null, time: number, visitor: string | null) => {
  const send = useMutation(api.town.wishes.send);
  const last = useQuery(api.town.wishes.mine, visitor ? { visitor } : "skip");
  const [sent, setSent] = useState<{ readonly text: string; readonly at: number; readonly id?: string }>();
  const refusals = useRefusals(time);
  const known = last && last.id === sent?.id ? last : undefined;
  const scene = known?.eventId ? town?.sceneOf(known.eventId) : undefined;
  /** Something else may have to finish first, which only the town itself knows. */
  const startsIn = Math.ceil((scene?.from ?? known?.startsAt ?? time + 1) - time);
  const step: WishStep | undefined = !sent || known?.problem ? undefined : known?.stage !== "ready" ? "asked" : startsIn > 0 ? "soon" : !scene || time < scene.until ? "now" : "over";

  const visit = () => { if (!known) return; if (step === "now" && known.eventId) town?.attend(known.eventId); else town?.visit(scene?.x ?? known.x); };
  const visitOnce = useEffectEvent(visit);
  const place = step === "now" ? "scene" : step === "soon" && startsIn <= THERE_BEFORE ? "spot" : undefined;
  useEffect(() => { if (place) visitOnce(); }, [place]);

  return {
    problem: refusals.problem ?? known?.problem, isKind: refusals.isWaiting || Boolean(known?.problem), visit,
    now: sent && step ? { step, text: sent.text, waited: time - sent.at, startsIn, scene, isPlain: Boolean(known?.plain) } satisfies WishNow : undefined,
    /** Answers whether the town took it. */
    send: async (text: string) => {
      if (!visitor || !town || refusals.busy || refusals.isWaiting) return false;
      setSent({ text, at: time });
      const taken = await refusals.attempt(() => send({ visitor, text, x: town.lookingAt() }));
      setSent(taken && { text, at: time, id: taken.done });
      return Boolean(taken);
    },
    forget: () => setSent(undefined),
  };
};
export type Wish = ReturnType<typeof useWish>;
