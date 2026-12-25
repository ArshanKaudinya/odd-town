import { useEffect, useRef, useState } from "react";
import type { Making } from "@/convex/town/shapes";
import { loadEngine } from "@/lib/live-town";
import type { FittingRoom as Room } from "@/town/live/engine";

/** Whoever is being made, in front of their house. It can be turned round. */
export const FittingRoom = ({ making }: { making: Making }) => {
  const host = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<Room | null>(null);
  useEffect(() => {
    let opened: Room | undefined;
    let left = false;
    loadEngine().then(({ openFittingRoom }) => { if (left || !host.current) return; opened = openFittingRoom(host.current); setRoom(opened); }).catch((error) => console.error("could not show the resident:", error));
    return () => { left = true; opened?.close(); };
  }, []);
  useEffect(() => { room?.show({ ...making, id: "", madeOf: "" }, making); }, [room, making]);
  return <div ref={host} />;
};
