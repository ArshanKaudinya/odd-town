import type { Card, LiveTown } from "@/town/live/engine";
import { shortName } from "@/town/src/residents";
import { Face } from "./Face";

/** Whoever is close by, to choose one of them. */
export const WithWhom = ({ town, people, value, onChoose }: { town: LiveTown; people: readonly Card[]; value: string | undefined; onChoose: (id: string) => void }) => (people.length
  ? <div className="lv-strip lv-with" role="group" aria-label="With whom">{people.map(({ id, name }) => <button key={id} type="button" className={id === value ? "is-on" : ""} aria-pressed={id === value} onClick={() => onChoose(id)}><Face town={town} id={id} /><span>{shortName(name)}</span></button>)}</div>
  : <p className="lv-soft">Nobody is up. Whoever wakes first gets it.</p>);
