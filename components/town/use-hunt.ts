import { useEffect, useEffectEvent, useState } from "react";
import { secretNow, type SecretNow } from "@/lib/town-secrets";
import type { Snapshot } from "@/town/live/engine";
import type { PlaceId } from "@/town/src/places";
import type { Secret } from "@/town/src/secrets";
import type { Doing } from "./use-deeds";

/** Seconds. If nothing has come of a step by then, something else came up. */
const GIVES_UP = 45;
interface Hunt { readonly secret: Secret; readonly since: number; /** The step they are at. */ readonly at: number }
interface Means { readonly looks: Snapshot | null; readonly onDeed: Doing; readonly onGo: (place: PlaceId) => void }
/** Does everything there is to do for one secret, one step after the other. */
export const useHunt = ({ looks, onDeed, onGo }: Means) => {
  const [hunt, setHunt] = useState<Hunt>();
  const seeking = looks?.seeking;
  const now = hunt && seeking && secretNow(hunt.secret, seeking);
  if (hunt && looks && (!seeking || seeking.life.done[hunt.secret.id] || looks.time - hunt.since > GIVES_UP)) setHunt(undefined);
  else if (hunt && looks && now && now.stepsDone > hunt.at) setHunt({ ...hunt, at: now.stepsDone, since: looks.time });
  /** Answers whether the town went along with it. */
  const take = useEffectEvent(async () => {
    const step = now?.steps[hunt!.at]?.step;
    if (step?.kind === "go") onGo(step.place);
    return step?.kind === "deed" ? onDeed(step.deed, { other: step.other }) : true;
  });
  const [secret, at] = [hunt?.secret.id, hunt?.at];
  useEffect(() => { if (secret !== undefined) void take().then((isTaken) => { if (!isTaken) setHunt(undefined); }); }, [secret, at]);
  return {
    hunting: hunt && now,
    seek: ({ secret: sought, stepsDone }: SecretNow) => { if (looks) setHunt({ secret: sought, at: stepsDone, since: looks.time }); },
    stop: () => setHunt(undefined),
  };
};
export type Hunting = ReturnType<typeof useHunt>;
