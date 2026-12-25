import { useEffect, useRef, useState } from "react";
import type { Action } from "@/town/drawing/vocabulary";
import type { House } from "@/town/src/house";
import type { Look } from "@/town/src/look";
import type { FittingRoom as Room } from "@/town/world/fitting-room";
import { HousePicture } from "./pictures";

/** Something they do once. Another `at` makes them do it again. */
export interface Deed { readonly action: Action; readonly at: number }
/** Somebody in front of their house, as large as there is room for. They can be turned round. */
export const FittingRoom = ({ look, house, deed, isAboutHouse }: { look: Look; house: House; deed?: Deed; /** Shows all of the house as well, which they stand in front of. */ isAboutHouse?: boolean }) => {
  const host = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<Room | null>(null);
  useEffect(() => {
    let opened: Room | undefined;
    let left = false;
    import("@/town/world/fitting-room").then(({ openFittingRoom }) => { if (left || !host.current) return; opened = openFittingRoom(host.current); setRoom(opened); }).catch((error) => console.error("could not open the fitting room:", error));
    return () => { left = true; opened?.close(); };
  }, []);
  useEffect(() => { room?.show({ look, house }); }, [room, look, house]);
  useEffect(() => { if (deed) room?.play(deed.action); }, [room, deed]);
  return <><div ref={host} className="lv-room" />{isAboutHouse && <div className="lv-postcard"><HousePicture house={house} /></div>}</>;
};
