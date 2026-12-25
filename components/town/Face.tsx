import type { LiveTown } from "@/town/live/engine";

/** Somebody's face in a circle. Whoever has left has none. */
export const Face = ({ town, id }: { town: LiveTown; id: string }) => {
  const picture = town.faceOf(id);
  return <span className="lv-face" style={picture ? { backgroundImage: `url(${picture})` } : undefined} />;
};
