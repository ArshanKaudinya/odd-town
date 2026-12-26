/** Small pictures of characters and houses. Each takes a few thousandths of a second, so they are drawn one after another whenever the browser has nothing better to do. */
import { useEffect, useEffectEvent, useState } from "react";
import type { Thing } from "@/town/drawing/vocabulary";
import type { House } from "@/town/src/house";
import { changed, type Look } from "@/town/src/look";
import { belongingCalled, isOnThem, type BelongingId } from "@/town/src/shop";
import type { Framing } from "@/town/world/fitting-room";

type Studio = Pick<typeof import("@/town/world/fitting-room"), "pictureOf" | "pictureOfHouse" | "pictureOfThing">;
interface Sitting { readonly draw: (studio: Studio) => string; readonly show: (picture: string) => void }
const waiting = new Set<Sitting>();
let isDrawing = false;
/** Safari has no idle time to offer. */
const whenIdle = (work: () => void) => (typeof requestIdleCallback === "function" ? requestIdleCallback(work, { timeout: 400 }) : setTimeout(work, 16));
const drawNext = (studio: Studio) => whenIdle(() => {
  const [sitting] = waiting;
  if (!sitting) { isDrawing = false; return; }
  waiting.delete(sitting);
  try { sitting.show(sitting.draw(studio)); } catch (error) { console.error("could not draw a picture:", error); }
  drawNext(studio);
});
const sitFor = (sitting: Sitting) => {
  waiting.add(sitting);
  if (!isDrawing) {
    isDrawing = true;
    import("@/town/world/fitting-room").then(drawNext).catch((error) => { isDrawing = false; console.error("could not open the studio:", error); });
  }
  return () => { waiting.delete(sitting); };
};

/** The last picture stays until the next one is ready. */
const usePicture = (key: string, draw: (studio: Studio) => string) => {
  const [picture, setPicture] = useState<string>();
  const drawLatest = useEffectEvent(draw);
  useEffect(() => sitFor({ draw: (studio) => drawLatest(studio), show: setPicture }), [key]);
  return picture;
};
const Shot = ({ picture }: { picture?: string }) => <i className={`lv-shot${picture ? "" : " is-coming"}`} style={picture ? { backgroundImage: `url(${picture})` } : undefined} aria-hidden />;
export const LookPicture = ({ look, framing }: { look: Look; framing: Framing }) => <Shot picture={usePicture(framing + JSON.stringify(look), ({ pictureOf }) => pictureOf(look, framing))} />;
export const HousePicture = ({ house }: { house: House }) => <Shot picture={usePicture(JSON.stringify(house), ({ pictureOfHouse }) => pictureOfHouse(house))} />;
export const ThingPicture = ({ thing }: { thing: Thing }) => <Shot picture={usePicture(thing.id, ({ pictureOfThing }) => pictureOfThing(thing))} />;
/** Something to own by itself, or on whoever would wear it. */
export const BelongingPicture = ({ id, look }: { id: BelongingId; look: Look }) => {
  const one = belongingCalled(id);
  const alone = one.toy ?? one.pet;
  return alone ? <ThingPicture thing={alone} /> : <LookPicture look={one.wears && !isOnThem(one, look.garments) ? changed(look, one.wears) : look} framing="body" />;
};
