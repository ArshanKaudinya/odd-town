import { memo, useEffect, useEffectEvent, useState } from "react";
import type { LiveTown } from "@/town/live/engine";
import { gestureCalled, GESTURES, GESTURE_IDS, type GestureId } from "@/town/src/footing";
import type { BelongingId } from "@/town/src/shop";
import { Flying } from "./Flying";
import { TalkIcon } from "./icons";
import { isTyping } from "./typing";

/** Pressed at any time, wherever the character is. */
const KEYS: Readonly<Record<string, GestureId>> = { Space: "jump", KeyH: "hello", KeyF: "follow-me", KeyG: "dance", KeyL: "laugh", KeyX: "squirt", KeyB: "bubbles", KeyP: "pop", KeyK: "rockets", KeyT: "small-door", KeyI: "shine", KeyN: "biscuit", KeyM: "magnet" };
const AT_HAND: readonly GestureId[] = ["hello", "dance", "jump", "follow-me", "laugh"];
/** So many buttons are in the row before the others wait under More, and so many of those greetings on a narrow page. */
const [ROW, NARROW_ROW] = [5, 3];
const keyFor = (id: GestureId) => { const code = Object.keys(KEYS).find((one) => KEYS[one] === id); return code?.replace("Key", ""); };
const toyFor = (id: GestureId) => gestureCalled(id)?.toy;

interface Props { readonly town: LiveTown; readonly owns?: readonly BelongingId[]; readonly canFly: boolean; readonly isUp: boolean; /** There is room for the one that is taught, and for nothing else. */ readonly isLearning: boolean; /** The small door has to know where to. */ readonly onDoor: () => void }
/** What can be done or said in passing. Everybody who is there sees it at once. */
export const Greetings = memo(function Greetings({ town, owns = [], canFly, isUp, isLearning, onDoor }: Props) {
  const [isOpen, setOpen] = useState(false);
  const make = (id: GestureId) => (toyFor(id) === "pocket-door" ? onDoor() : town.gesture(id));
  const isTheirs = (id: GestureId) => { const toy = toyFor(id); return !toy || owns.includes(toy); };
  const pressed = useEffectEvent((event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event)) return;
    const id = Object.hasOwn(KEYS, event.code) ? KEYS[event.code] : undefined;
    if (!id || !isTheirs(id) || (isUp && id === "jump")) return;
    if (event.code === "Space" && event.target instanceof Element && event.target.closest("button, a")) return;
    event.preventDefault();
    if (!event.repeat) make(id);
  });
  useEffect(() => { document.addEventListener("keydown", pressed); return () => document.removeEventListener("keydown", pressed); }, []);
  const button = (id: GestureId, isSpare = false) => { const key = keyFor(id); return <button key={id} type="button" className={`lv-greeting${toyFor(id) ? " is-toy" : isSpare ? " is-spare" : ""}${id === "jump" ? " is-jump" : ""}`} onClick={() => { make(id); setOpen(false); }}>{GESTURES[id].label}{key && <kbd>{key}</kbd>}</button>; };
  if (isLearning) return <div className="lv-greetings">{button("jump")}</div>;
  const mine = GESTURE_IDS.filter((id) => toyFor(id) && isTheirs(id));
  const room = ROW - mine.length - (isUp ? 3 : Number(canFly));
  /** Jumping has no other button on a phone. */
  const atHand = AT_HAND.filter((id, i) => (id === "jump" ? !isUp : i < room));
  return (
    <div className={`lv-greetings${isOpen ? " is-open" : ""}${isUp ? " is-flying" : ""}`} role="group" aria-label="Say or do in passing">
      {canFly && <Flying town={town} isUp={isUp} />}
      {mine.map((id) => button(id))}
      {isOpen ? GESTURE_IDS.filter((id) => !toyFor(id)).map((id) => button(id)) : atHand.map((id, i) => button(id, i + ROW - room >= NARROW_ROW))}
      <button type="button" className="lv-greeting is-more" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}><TalkIcon />{isOpen ? "Less" : "More"}</button>
    </div>
  );
});
