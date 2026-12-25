import { useEffect, useEffectEvent, useState } from "react";
import type { LiveTown } from "@/town/live/engine";
import { GESTURES, GESTURE_IDS, type GestureId } from "@/town/src/footing";
import { TalkIcon } from "./icons";
import { isTyping } from "./typing";

/** Pressed at any time, wherever the character is. */
const KEYS: Readonly<Record<string, GestureId>> = { Space: "jump", KeyH: "hello", KeyF: "follow-me", KeyG: "dance", KeyL: "laugh" };
const AT_HAND: readonly GestureId[] = ["hello", "follow-me", "dance", "laugh", "jump"];
const keyFor = (id: GestureId) => { const code = Object.keys(KEYS).find((one) => KEYS[one] === id); return code?.replace("Key", ""); };

/** What can be done or said in passing. Everybody who is there sees it at once. */
export const Greetings = ({ town }: { town: LiveTown }) => {
  const [isOpen, setOpen] = useState(false);
  const pressed = useEffectEvent((event: KeyboardEvent) => {
    const id = Object.hasOwn(KEYS, event.code) ? KEYS[event.code] : undefined;
    if (!id || event.metaKey || event.ctrlKey || event.altKey || isTyping(event) || (id === "jump" && event.target instanceof Element && event.target.closest("button, a"))) return;
    event.preventDefault();
    if (!event.repeat) town.gesture(id);
  });
  useEffect(() => { document.addEventListener("keydown", pressed); return () => document.removeEventListener("keydown", pressed); }, []);
  const button = (id: GestureId) => { const key = keyFor(id); return <button key={id} type="button" className="lv-greeting" onClick={() => { town.gesture(id); setOpen(false); }}>{GESTURES[id].label}{key && <kbd>{key}</kbd>}</button>; };
  return (
    <div className={`lv-greetings${isOpen ? " is-open" : ""}`} role="group" aria-label="Say or do in passing">
      {(isOpen ? GESTURE_IDS : AT_HAND).map(button)}
      <button type="button" className="lv-greeting is-more" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}><TalkIcon />{isOpen ? "Less" : "More"}</button>
    </div>
  );
};
