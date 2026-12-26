import { useEffect, useState } from "react";
import type { LiveTown } from "@/town/live/engine";

/** Whose house one's own character is in, if any. The street is not drawn meanwhile. */
export const useVisit = (town: LiveTown | null) => {
  const [visiting, setVisiting] = useState<string>();
  const isInside = visiting !== undefined;
  useEffect(() => { if (!town || !isInside) return; town.setCovered(true); return () => town.setCovered(false); }, [town, isInside]);
  return {
    visiting,
    /** They walk to the door first. */
    goIn: async (whose: string) => { if (await town?.getToDoor(whose)) { town?.sound.play("press"); setVisiting(whose); } },
    leave: () => setVisiting(undefined),
  };
};
