import { useEffect, useRef } from "react";
import type { LifeNow, LiveTown } from "@/town/live/engine";
import { isFirstTime } from "@/town/src/deeds";
import { gainsBetween } from "@/town/src/petition";

/** Whatever one's own character earns rises from them as it happens. */
export const useRewards = (town: LiveTown | null, life: LifeNow | undefined) => {
  const before = useRef<LifeNow>(undefined);
  useEffect(() => {
    const had = before.current;
    before.current = life;
    if (!town || !life || !had || had.done === life.done) return;
    const earned = life.coins - had.coins;
    if (earned > 0) town.letRise(`+${earned}`);
    const isForward = gainsBetween(had, life).some(({ isSigned }) => !isSigned) || Object.keys(life.done).some((deed) => isFirstTime(had, deed));
    if (isForward) town.sound.play("step");
  }, [town, life]);
};
