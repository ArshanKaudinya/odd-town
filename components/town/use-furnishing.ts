import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Life } from "@/town/src/lives";
import { furnitureCalled, hasFurniture, MOST_PIECES, type FurnitureId, type Room } from "@/town/src/room";
import type { Settled } from "@/town/world/rooms/open-room";
import { firstPlace, pushed, turnedOn } from "@/town/world/rooms/placing";

/** The room as it stands in front of whoever furnishes it. Every piece has a number for as long as it is there. */
export interface Draft extends Pick<Room, "paper" | "floor"> { readonly pieces: readonly Settled[] }
export type Means = Pick<Life, "coins" | "furniture" | "done">;

const UNDOES = 60;
let lastId = 0;
const numbered = (room: Room): Draft => ({ ...room, pieces: room.pieces.map((one) => ({ ...one, id: lastId++ })) });
const roomIn = ({ paper, floor, pieces }: Draft): Room => ({ paper, floor, pieces: pieces.map(({ kind, x, z, turns }) => ({ kind, x, z, turns })) });
const written = (room: Room) => JSON.stringify([room.paper.kind, room.paper.color, room.floor.kind, room.floor.color, room.pieces.map(({ kind, x, z, turns }) => [kind, x, z, turns])]);
const spokenPlace = ({ kind, x, z }: Settled) => `${furnitureCalled(kind).label}, ${x + 1} from the left${furnitureCalled(kind).hangs ? "" : `, ${z + 1} from the back`}.`;

/** Everything somebody changes in their room, kept once when they are done. */
export const useFurnishing = ({ room, life, onAcquire, onFurnish }: { room: Room; life: Means; onAcquire: (id: FurnitureId) => void; onFurnish: (room: Room) => void }) => {
  const [draft, setDraft] = useState(() => numbered(room));
  const [past, setPast] = useState<readonly Draft[]>([]);
  const [isFurnishing, setFurnishing] = useState(false);
  const [chosen, setChosen] = useState<number>();
  const [note, setNote] = useState("");
  /** Paid for, while nobody has heard back yet. */
  const [bought, setBought] = useState<readonly FurnitureId[]>([]);
  const [told, setTold] = useState(() => written(room));
  const kept = useRef(told);
  /** Somebody else's news about this room only counts while nobody is at work in it. */
  if (written(room) !== told) { setTold(written(room)); if (!isFurnishing && written(room) !== written(draft)) setDraft(numbered(room)); }

  const waiting = bought.filter((id) => !hasFurniture(life, id));
  const coins = life.coins - waiting.reduce((sum, id) => sum + (furnitureCalled(id).price ?? 0), 0);
  const has = (id: FurnitureId) => waiting.includes(id) || hasFurniture(life, id);

  const change = (next: Draft) => { setPast([...past.slice(1 - UNDOES), draft]); setDraft(next); };
  const others = (id: number) => draft.pieces.filter((one) => one.id !== id);
  /** In the order they came, so that nothing is drawn anew. */
  const replace = (next: Settled) => { change({ ...draft, pieces: draft.pieces.map((one) => (one.id === next.id ? next : one)) }); setNote(spokenPlace(next)); };
  const put = (kind: FurnitureId) => {
    const place = draft.pieces.length < MOST_PIECES ? firstPlace(kind, draft.pieces) : undefined;
    if (!place) { setNote(draft.pieces.length < MOST_PIECES ? "There is no room for it. Put something away first." : `${MOST_PIECES} things are all this floor can carry.`); return; }
    const one = { ...place, id: lastId++ };
    change({ ...draft, pieces: [...draft.pieces, one] });
    setChosen(one.id);
    setNote(spokenPlace(one));
  };
  const keep = () => {
    if (!isFurnishing || written(draft) === kept.current) return;
    kept.current = written(draft);
    onFurnish(roomIn(draft));
  };
  const keepNow = useEffectEvent(keep);
  useEffect(() => { const leaves = () => keepNow(); addEventListener("pagehide", leaves); return () => { removeEventListener("pagehide", leaves); leaves(); }; }, []);

  return {
    draft, chosen, note, coins, has, isFurnishing, canUndo: past.length > 0,
    piece: draft.pieces.find(({ id }) => id === chosen),
    begin: () => { kept.current = written(draft); setPast([]); setNote(""); setFurnishing(true); },
    finish: () => { keep(); setFurnishing(false); setChosen(undefined); setNote(""); },
    choose: (id: number | undefined) => { setChosen(id); setNote(""); },
    put,
    /** Theirs at once, and into the room at once. */
    buy: (id: FurnitureId) => { if (has(id) || (furnitureCalled(id).price ?? Infinity) > coins) return; setBought([...bought, id]); onAcquire(id); put(id); },
    moveTo: (id: number, x: number, z: number) => { const one = draft.pieces.find((piece) => piece.id === id); if (one) replace({ ...one, x, z }); },
    refuse: () => setNote("It does not fit there, so it went back."),
    push: (id: number, dx: number, dz: number) => { const one = draft.pieces.find((piece) => piece.id === id); const next = one && pushed(one, dx, furnitureCalled(one.kind).hangs ? 0 : dz, others(id)); if (next && (dx || !furnitureCalled(next.kind).hangs)) replace(next); else setNote("It does not go any further that way."); },
    turn: (id: number) => { const one = draft.pieces.find((piece) => piece.id === id); const next = one && turnedOn(one, others(id)); if (next) replace(next); else setNote(one && furnitureCalled(one.kind).hangs ? "It hangs. There is only one way round." : "There is no room to turn it."); },
    putAway: (id: number) => { change({ ...draft, pieces: others(id) }); setChosen(undefined); setNote("Put away. You can put it down again whenever you like."); },
    cover: (next: Partial<Pick<Room, "paper" | "floor">>) => change({ ...draft, ...next }),
    undo: () => { const before = past.at(-1); if (!before) return; setPast(past.slice(0, -1)); setDraft(before); if (!before.pieces.some(({ id }) => id === chosen)) setChosen(undefined); setNote("Undone."); },
  };
};
export type Furnishing = ReturnType<typeof useFurnishing>;
