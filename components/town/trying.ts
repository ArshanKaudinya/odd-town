import type { LiveTown } from "@/town/live/engine";
import { gestureWith } from "@/town/src/footing";
import { belongingCalled, type BelongingId } from "@/town/src/shop";

/** Shows at once what something is good for, where that takes a single press. The small door asks where to first. */
export const tryOut = (town: LiveTown, id: BelongingId, onDoor: () => void): (() => void) | undefined => {
  const { gives } = belongingCalled(id);
  if (id === "pocket-door") return onDoor;
  if (gives?.flight) return () => { town.climb(1); town.climb(0); };
  const gesture = gestureWith(id) ?? (gives?.leap ? "jump" : undefined);
  return gesture && (() => town.gesture(gesture));
};
