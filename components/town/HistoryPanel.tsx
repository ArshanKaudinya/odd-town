import { usePaginatedQuery } from "convex/react";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import type { Card, LiveTown, LogEntry, Moment } from "@/town/live/engine";
import { clockFace, dayOf } from "@/town/src/clock";
import { Chips } from "./Pickers";
import { capital, shortName } from "./wording";

const PAGE = 25;
const GHOSTS = 5;
const EVERYBODY = "";
const TAGS: Partial<Record<LogEntry["kind"], string>> = { idea: "Somebody’s idea", chapter: "The town’s story" };
const ended = (text: string) => capital(/[.!?]$/.test(text) ? text : `${text}.`);

/** Everything that ever happened. The last half hour is only known to the page itself, because the server writes the log in batches. */
export const HistoryPanel = ({ town, today, own, onReplay }: { town: LiveTown; today: number; own?: Card; onReplay: (moment: Moment) => void }) => {
  const [who, setWho] = useState(EVERYBODY);
  const everything = usePaginatedQuery(api.town.log.all, who ? "skip" : {}, { initialNumItems: PAGE });
  const theirs = usePaginatedQuery(api.town.log.of, who ? { who } : "skip", { initialNumItems: PAGE });
  const { results, status, loadMore } = who ? theirs : everything;
  const written = results as readonly LogEntry[];
  const isLoading = status === "LoadingFirstPage";
  const entries: readonly LogEntry[] = isLoading ? [] : [...town.since(written[0]?.at ?? 0, who || undefined).filter(({ scene }) => !scene || !written.some((one) => one.scene === scene)), ...written];
  const days = Map.groupBy(entries, ({ at }) => dayOf(at) + 1);
  const ownName = own ? shortName(own.name) : "";
  return (
    <div className="lv-body">
      {own && <Chips options={[EVERYBODY, own.id]} value={who} nameOf={(id) => (id ? ownName : "Everybody")} onChoose={setWho} />}
      {isLoading && <ul className="lv-list lv-log lv-ghost" aria-label="Loading">{Array.from({ length: GHOSTS }, (_, i) => <li key={i}><i /><div><i /><i /></div></li>)}</ul>}
      {!isLoading && entries.length === 0 && <div className="lv-stack"><p className="lv-want">Nothing has happened{who && ` to ${ownName}`} yet.</p>{who && <p className="lv-soft">Send them to see somebody. That usually does it.</p>}</div>}
      {[...days].map(([day, all]) => (
        <section key={day} className="lv-stack">
          <h3>{day === today ? `Today, day ${day}` : `Day ${day}`}</h3>
          <ul className="lv-list lv-log">
            {all.map((entry) => {
              const moment = entry.scene ? town.sceneOf(entry.scene) : undefined;
              return (
                <li key={`${entry.kind}-${entry.id}`}><time>{clockFace(entry.at)}</time><div>
                  {entry.title && <><b>{entry.title}</b> </>}{TAGS[entry.kind] && <span className={`lv-tag${entry.kind === "chapter" ? " is-quiet" : ""}`}>{TAGS[entry.kind]}</span>}
                  <p className={entry.title ? "lv-soft" : undefined}>{ended(entry.told)}</p>
                  {moment && <button type="button" className="lv-link" onClick={() => onReplay(moment)}>Watch it again</button>}
                </div></li>
              );
            })}
          </ul>
        </section>
      ))}
      {(status === "CanLoadMore" || status === "LoadingMore") && <button type="button" className="lv-btn is-wide" disabled={status === "LoadingMore"} onClick={() => loadMore(PAGE)}>Go further back</button>}
    </div>
  );
};
