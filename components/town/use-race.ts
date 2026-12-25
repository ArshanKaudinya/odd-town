import { useEffect, useEffectEvent, useState } from "react";
import type { LiveTown, Sprint } from "@/town/live/engine";
import type { Standing } from "@/town/src/sprint";
import type { OwnCharacter } from "./use-own-character";

const LOOKS_EVERY = 100;
/** Milliseconds until the town is told again, if it did not take it the first time. */
const TRIES_AGAIN_AFTER = 1500;
/** `ready` is before anybody runs. */
export type RaceNow = { readonly phase: "ready" } | (Sprint & { /** By the same clock as the race. */ readonly time: number; /** What there was to beat. */ readonly standing: Standing });

/** One's own character runs to the flag and back, and the town hears how long it took. */
export const useRace = (town: LiveTown | null, tell: OwnCharacter["tell"]) => {
  const [standing, setStanding] = useState<Standing>();
  const [race, setRace] = useState<RaceNow>();
  /** The town would not hear of how it went. */
  const [isLost, setLost] = useState(false);
  const stop = () => { town?.stopRacing(); setStanding(undefined); setRace(undefined); setLost(false); };
  const look = () => { stop(); setRace({ phase: "ready" }); };
  const start = (toBeat: Standing) => { if (!town) return; stop(); town.race(); setStanding(toBeat); };
  const send = useEffectEvent((seconds: number) => tell({ do: "sprint", seconds }));
  useEffect(() => {
    if (!town || !standing) return;
    let hasLeft = false;
    let counted: number | undefined;
    const finish = async (seconds: number) => {
      town.sound.play("found");
      if (await send(seconds)) return;
      await new Promise((over) => { setTimeout(over, TRIES_AGAIN_AFTER); });
      if (!hasLeft && !(await send(seconds)) && !hasLeft) setLost(true);
    };
    const timer = setInterval(() => {
      const sprint = town.sprint();
      if (!sprint) return;
      setRace({ ...sprint, standing });
      const left = sprint.phase === "counting" ? Math.ceil(sprint.startsAt - sprint.time) : sprint.phase === "out" ? 0 : undefined;
      if (left !== undefined && left !== counted) town.sound.play(left ? "press" : "found");
      counted = left;
      if (sprint.phase !== "done" && sprint.phase !== "off") return;
      clearInterval(timer);
      if (sprint.phase === "done") void finish(sprint.seconds);
    }, LOOKS_EVERY);
    return () => { hasLeft = true; clearInterval(timer); };
  }, [town, standing]);
  return { race, isLost, look, start, stop };
};
