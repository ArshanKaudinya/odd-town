import { usePaginatedQuery } from "convex/react";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import type { LiveTown, LogEntry, Moment } from "@/town/live/engine";
import { clockFace, dayOf } from "@/town/src/clock";

const PAGE = 25;

/** Everything that ever happened. The last half hour is only known to the page itself, because the server writes the log in batches. */
export const TownLog = ({ town, mine, onReplay }: { town: LiveTown; mine: readonly { id: string; name: string }[]; onReplay: (moment: Moment) => void }) => {
  const [who, setWho] = useState("");
  const everything = usePaginatedQuery(api.town.log.all, who ? "skip" : {}, { initialNumItems: PAGE });
  const theirs = usePaginatedQuery(api.town.log.of, who ? { who } : "skip", { initialNumItems: PAGE });
  const { results, status, loadMore } = who ? theirs : everything;
  const written = results as readonly LogEntry[];
  const newest = written[0]?.at ?? 0;
  const entries: readonly LogEntry[] = status === "LoadingFirstPage" ? [] : [...town.since(newest, who || undefined).filter(({ scene }) => !scene || !written.some((one) => one.scene === scene)), ...written];
  return (
    <section>
      <h2>Everything that happened</h2>
      {mine.length > 0 && <p className="tl-controls">{[{ id: "", name: "Everybody" }, ...mine].map(({ id, name }) => <button key={id} type="button" className="ot-btn" aria-pressed={who === id} onClick={() => setWho(id)}>{name}</button>)}</p>}
      {entries.length === 0 && <p className="ot-soft">{status === "LoadingFirstPage" ? "Looking it up…" : "Nothing yet."}</p>}
      <ol className="tl-log">
        {entries.map((entry) => {
          const moment = entry.scene ? town.sceneOf(entry.scene) : undefined;
          return (
            <li key={`${entry.kind}-${entry.id}`}>
              <span className="ot-small ot-soft">Day {dayOf(entry.at) + 1}, {clockFace(entry.at)}{entry.kind === "idea" && ", somebody’s idea"}</span>
              <span>{entry.title && <strong>{entry.title}. </strong>}{entry.told}{/[.!?]$/.test(entry.told) ? "" : "."} {moment && <button type="button" className="ot-link" onClick={() => onReplay(moment)}>Watch again</button>}</span>
            </li>
          );
        })}
      </ol>
      {status === "CanLoadMore" && <button type="button" className="ot-btn" onClick={() => loadMore(PAGE)}>Earlier</button>}
    </section>
  );
};
