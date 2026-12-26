"use client";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { useEscape } from "@/lib/use-escape";
import type { Look } from "@/town/src/look";
import { furnitureCalled, type FurnitureId, type Room } from "@/town/src/room";
import type { OpenRoom } from "@/town/world/rooms/open-room";
import { CoinIcon, DoorIcon, PaintIcon, TickIcon, UndoIcon } from "./icons";
import { RoomTray } from "./RoomTray";
import { useFurnishing, type Means } from "./use-furnishing";
import { coinsText } from "./wording";
import "./room.css";

export interface Visited { readonly name: string; readonly isOwn: boolean; readonly room: Room }
interface Props {
  readonly house: Visited; readonly look: Look; /** Of whoever watches: what they have and can pay. */ readonly life: Means;
  readonly onAcquire: (id: FurnitureId) => void; /** With the whole room, once, when they are done with it. */ readonly onFurnish: (room: Room) => void;
  readonly onLeave: () => void; readonly onSound?: (sound: "step" | "found" | "tap") => void;
}
const ARROWS: Readonly<Record<string, readonly [number, number]>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
/** Pixels that the name and the buttons take up at the top. */
const HEADER = 60;
const TurnIcon = () => <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M17.500 11a6.500 6.500 0 1 1-2.200-4.900M17.500 2.500v4.200h-4.200" /></svg>;
const AwayIcon = () => <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3.500 11.500v7h15v-7M11 2.500v11M7 9.500l4 4 4-4" /></svg>;

/** The inside of a house, over the whole page. Everybody can try everything in it, and whoever lives there can change it. */
export const RoomView = ({ house: { name, isOwn, room: given }, look, life, onAcquire, onFurnish, onLeave, onSound }: Props) => {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  const handles = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<OpenRoom>();
  const [hasFailed, setFailed] = useState(false);
  const [near, setNear] = useState<number>();
  const furnishing = useFurnishing({ room: given, life, onAcquire: (id) => { onSound?.("found"); onAcquire(id); }, onFurnish });
  const { draft, chosen, piece, isFurnishing } = furnishing;
  const at = draft.pieces.find(({ id }) => id === near);

  const heard = useEffectEvent((sound: "step" | "found" | "tap") => onSound?.(sound));
  const moved = useEffectEvent(furnishing.moveTo);
  const refused = useEffectEvent(furnishing.refuse);
  const picked = useEffectEvent(furnishing.choose);
  const left = useEffectEvent(onLeave);
  useEffect(() => {
    let opened: OpenRoom | undefined;
    let isGone = false;
    import("@/town/world/rooms/open-room").then(({ openRoom }) => {
      if (isGone || !stage.current) return;
      /** Whoever only passes by does not take away what is written about the last one. */
      const seen = (id: number | undefined) => { if (id !== undefined) setNear(id); };
      opened = openRoom(stage.current, { onUse: seen, onNear: seen, onChoose: (id) => picked(id), onMoved: (...to) => moved(...to), onRefused: () => refused(), onLeave: () => left(), onSound: (sound) => heard(sound) });
      setRoom(opened);
    }).catch((error) => { console.error("could not open the room:", error); setFailed(true); });
    return () => { isGone = true; opened?.close(); };
  }, []);
  useEffect(() => { room?.show({ look, ...draft }); }, [room, look, draft]);
  useEffect(() => { room?.furnish(isFurnishing); }, [room, isFurnishing]);
  useEffect(() => { room?.choose(chosen); room?.follow(chosen === undefined ? undefined : handles.current ?? undefined); }, [room, chosen]);
  useEffect(() => { root.current?.focus({ preventScroll: true }); }, [isFurnishing]);
  /** A button that has done its work is gone, and the keyboard must not go with it. */
  useEffect(() => { if (document.activeElement === document.body) root.current?.focus({ preventScroll: true }); });
  /** The house moves out of the way of the tray, which is beside it where the page is low. */
  useLayoutEffect(() => {
    const box = tray.current;
    if (!room || !box) { room?.inset({ top: HEADER, bottom: 84, right: 0 }); return; }
    const sizes = new ResizeObserver(() => { const isBeside = box.offsetTop < HEADER; room.inset({ top: HEADER, bottom: isBeside ? 0 : box.offsetHeight, right: isBeside ? box.offsetWidth : 0 }); });
    sizes.observe(box);
    return () => sizes.disconnect();
  }, [room, isFurnishing]);

  useEscape(true, () => { if (chosen !== undefined) furnishing.choose(undefined); else if (isFurnishing) furnishing.finish(); else onLeave(); });
  const pressed = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const isOnStage = event.target === root.current;
    if (!isFurnishing) { if (isOnStage && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); room?.useNearest(); } return; }
    if (!piece) return;
    const way = ARROWS[event.key];
    if (way) furnishing.push(piece.id, ...way);
    else if (event.key.toLowerCase() === "r") furnishing.turn(piece.id);
    else if (event.key === "Delete" || event.key === "Backspace") furnishing.putAway(piece.id);
    else return;
    event.preventDefault();
  };
  return (
    <section ref={root} className={`rv${isFurnishing ? " is-furnishing" : ""}`} role="dialog" aria-modal="true" aria-label={name} tabIndex={-1} onKeyDown={pressed}>
      <div ref={stage} className="rv-stage" onPointerDown={() => root.current?.focus({ preventScroll: true })} />
      {!room && <p className="lv-card lv-fetching" role="status">{hasFailed ? "The door is stuck. Try again in a moment." : "Opening the door…"}</p>}
      <header className="rv-top">
        <h2 className="lv-card">{name}</h2>
        {isFurnishing ? <div className="rv-top__acts">
          <span className="lv-card lv-price" role="status" aria-label={`You have ${coinsText(furnishing.coins)}`}><CoinIcon />{furnishing.coins}</span>
          <button type="button" className="lv-btn" aria-label="Undo the last change" disabled={!furnishing.canUndo} onClick={furnishing.undo}><UndoIcon /></button>
          <button type="button" className="lv-btn is-pop" onClick={furnishing.finish}><TickIcon />Done</button>
        </div> : <button type="button" className="lv-btn" onClick={onLeave}><DoorIcon />Leave</button>}
      </header>
      <ul className="lv-hide" aria-label="In this room">
        {draft.pieces.map(({ id, kind }) => { const { label, use } = furnitureCalled(kind); return <li key={id}>{isFurnishing
          ? <button type="button" aria-pressed={id === chosen} onFocus={() => furnishing.choose(id)} onClick={() => furnishing.choose(id)}>{`Move the ${label.toLowerCase()}: arrow keys, R to turn it, Delete to put it away`}</button>
          : <button type="button" onFocus={() => { setNear(id); room?.pointOut(id); }} onClick={() => room?.use(id)}>{`${label}: ${use}`}</button>}</li>; })}
      </ul>
      {isFurnishing && <div ref={handles} className="rv-handles lv-card" hidden={!piece} role="group" aria-label={piece && furnitureCalled(piece.kind).label}>
        {piece && !furnitureCalled(piece.kind).hangs && <button type="button" className="lv-btn" onClick={() => furnishing.turn(piece.id)}><TurnIcon />Turn</button>}
        {piece && <button type="button" className="lv-btn" onClick={() => furnishing.putAway(piece.id)}><AwayIcon />Put away</button>}
      </div>}
      {isFurnishing && room
        ? <div ref={tray} className="rv-tray lv-card"><RoomTray room={room} furnishing={furnishing} /></div>
        : room && <footer className="rv-foot">
          <div className="lv-card rv-about">
            <p role="status">{at ? <><b>{furnitureCalled(at.kind).label}</b><span>{furnitureCalled(at.kind).about}</span></> : <span>Everything in here does something. Press it and see.</span>}</p>
            {at && <button type="button" className="lv-btn" onClick={() => room.use(at.id)}>{furnitureCalled(at.kind).use}</button>}
          </div>
          {isOwn && <button type="button" className="lv-btn is-pop is-tall" onClick={furnishing.begin}><PaintIcon />Decorate</button>}
        </footer>}
    </section>
  );
};
