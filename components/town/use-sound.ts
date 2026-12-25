import { useEffect, useSyncExternalStore } from "react";
import { browserStorage } from "@/lib/storage";
import type { LiveTown } from "@/town/live/engine";

const SOUND = "town-sound";
const OFF = "off";
/** What counts as a press for one browser or another. */
const PRESSES = ["pointerdown", "pointerup", "touchend", "click", "keydown"] as const;
/** The button for the sound decides for itself. */
export const SOUND_BUTTON = "data-sound";
const never = () => () => {};
const isFromButton = ({ target }: Event) => target instanceof Element && target.closest(`[${SOUND_BUTTON}]`) !== null;

/** The sound of the town. It is on unless somebody turned it off, but no browser lets it begin before the first press. */
export const useSound = (town: LiveTown | null) => {
  const sound = town?.sound;
  const isOn = useSyncExternalStore(sound?.onChange ?? never, () => sound?.isOn() ?? false, () => false);
  useEffect(() => {
    if (!sound) return;
    const begin = () => { if (!sound.isOn() && browserStorage.read(SOUND) !== OFF) sound.turnOn(); };
    if (navigator.userActivation?.hasBeenActive) begin();
    const press = (event: Event) => { if (!isFromButton(event)) begin(); };
    for (const kind of PRESSES) addEventListener(kind, press, { capture: true, passive: true });
    return () => { for (const kind of PRESSES) removeEventListener(kind, press, { capture: true }); };
  }, [sound]);
  const toggle = () => {
    if (isOn) { browserStorage.write(SOUND, OFF); sound?.turnOff(); }
    else { browserStorage.remove(SOUND); sound?.turnOn(); }
  };
  return { isOn, toggle };
};
export type TownSound = ReturnType<typeof useSound>;
