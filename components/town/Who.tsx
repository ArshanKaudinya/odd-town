import type { Card, LiveTown } from "@/town/live/engine";
import { Face } from "./Face";

export const Who = ({ town, who: { id, name }, note, disabled, onPress }: { town: LiveTown; who: Card; note?: string; disabled?: boolean; onPress: (id: string) => void }) => (
  <button type="button" className="lv-who" disabled={disabled} onClick={() => onPress(id)}><Face town={town} id={id} /><span><b>{name}</b>{note && <span>{note}</span>}</span></button>
);
