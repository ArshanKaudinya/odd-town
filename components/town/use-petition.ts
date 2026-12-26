import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { browserStorage } from "@/lib/storage";
import type { GoalNow, LifeNow, LiveTown } from "@/town/live/engine";
import { hasStatue, isBegun } from "@/town/src/petition";
import { placeCalled } from "@/town/src/places";

const TOLD = "petition-told";
const PEDESTAL = placeCalled("pedestal")!.spot;
/** From where the statue can be seen, and whoever it is of beside it. */
const BESIDE_IT = { x: PEDESTAL.x + 2.4, z: PEDESTAL.z + 2.6 };
const never = () => () => {};

interface Means {
  readonly town: LiveTown | null; readonly life?: LifeNow; readonly goal?: GoalNow; /** The camera has found one's own character. */ readonly isMet: boolean; /** Something else has the page to itself just now. */ readonly isHeld: boolean; /** They are still being shown how to walk. */ readonly isLearning: boolean; /** They are about to do something, or doing it. */ readonly isActing: boolean;
  readonly onDeed: (deed: string, other?: string) => void; readonly onOpen: (what: NonNullable<GoalNow["opens"]>) => void; /** What was opened for it has served its purpose. */ readonly onOpened: () => void; readonly onSetOff: () => void; readonly onBack: () => void;
}
/** What the game is about: it is told once, then there is always one thing to do next, and in the end there is a statue. */
export const usePetition = ({ town, life, goal, isMet, isHeld, isLearning, isActing, onDeed, onOpen, onOpened, onSetOff, onBack }: Means) => {
  const wasTold = useSyncExternalStore(never, () => browserStorage.read(TOLD) !== null, () => true);
  const [story, setStory] = useState<"untold" | "telling" | "told">("untold");
  const [headingFor, setHeadingFor] = useState<string>();
  const [hadStatue, setHadStatue] = useState<boolean>();
  const [isOver, setOver] = useState(false);
  if (story === "untold" && life && isMet && !isHeld) setStory(wasTold || isBegun(life) || hasStatue(life) ? "told" : "telling");
  if (life && hadStatue !== hasStatue(life)) { setHadStatue(hasStatue(life)); if (hadStatue === false) setOver(true); }
  const isTelling = story === "telling";
  useEffect(() => { if (!town || !isTelling) return; town.lookAtSpot(PEDESTAL); town.imagineStatue(true); return () => town.imagineStatue(false); }, [town, isTelling]);
  useEffect(() => { if (!town || !isOver) return; town.sound.play("end"); town.walkTo(BESIDE_IT); town.lookAtSpot(PEDESTAL); }, [town, isOver]);
  const isShowing = story === "told" && !isHeld && !isLearning && !isOver && goal !== undefined;
  useEffect(() => { town?.pointTheWay(isShowing); }, [town, isShowing]);
  const openedFor = useRef<string>(undefined);
  const key = goal?.key;
  const putAway = useEffectEvent(onOpened);
  useEffect(() => { if (!openedFor.current || openedFor.current === key) return; openedFor.current = undefined; putAway(); }, [key]);
  const isOnTheWay = goal !== undefined && headingFor === goal.key;
  const pursue = () => {
    if (!town || !goal || isOnTheWay || isActing) return;
    if (goal.isThere && goal.deed) return onDeed(goal.deed, goal.with);
    if (goal.isThere && goal.opens) { openedFor.current = goal.key; return onOpen(goal.opens); }
    onSetOff();
    setHeadingFor(goal.key);
    void town.getToGoal().then((ground) => { setHeadingFor(undefined); if (ground) town.sound.play("press"); });
  };
  return {
    isTelling, isOver, isOnTheWay, pursue, goal: isShowing ? goal : undefined,
    begin: () => { browserStorage.write(TOLD, "yes"); setStory("told"); onBack(); },
    tellAgain: () => setStory("telling"),
    goOn: () => { setOver(false); onBack(); },
  };
};
export type Petition = ReturnType<typeof usePetition>;
