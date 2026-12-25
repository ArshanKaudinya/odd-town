import type { LiveTown } from "@/town/live/engine";
import { LookPicture } from "./pictures";

/** Somebody's face in a circle. Whoever has left has none. */
export const Face = ({ town, id }: { town: LiveTown; id: string }) => {
  const look = town.lookOf(id);
  return <span className="lv-face">{look && <LookPicture look={look} framing="face" />}</span>;
};
