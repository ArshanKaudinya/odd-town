import type { LiveTown } from "@/town/live/engine";
import { shortName } from "@/town/src/residents";
import { judged, PAYS_FIRST } from "@/town/src/sprint";
import { CloseIcon } from "./icons";
import type { RaceNow } from "./use-race";
import { coinsText } from "./wording";
import "./race-and-photo.css";

const GO_STAYS = 1;
const Records = ({ town, own }: { readonly town: LiveTown; readonly own: string }) => {
  const records = town.records();
  return records.length > 0 && <ol>{records.map(({ id, name, seconds }) => <li key={id} className={id === own ? "is-own" : ""}><span>{shortName(name)}</span><b>{seconds.toFixed(1)}</b></li>)}</ol>;
};
interface Props { readonly town: LiveTown; readonly race: RaceNow; /** The town did not take the time. */ readonly isLost: boolean; readonly own: string; readonly onRun: () => void; readonly onStop: () => void }
/** What a race looks like before it, while it is run, and how it went. */
export const RaceBoard = ({ town, race, isLost, own, onRun, onStop }: Props) => {
  const stop = (label = "Stop racing") => <button type="button" className="lv-ico" aria-label={label} onClick={onStop}><CloseIcon /></button>;
  switch (race.phase) {
    case "ready": return (
      <section className="lv-card lv-race is-list" aria-label="The race">
        <div className="lv-head"><h2>The race</h2>{stop("Close")}</div>
        <p>Run to the flag at the far end of the street, and back over the line. The first time pays {coinsText(PAYS_FIRST)}.</p>
        <Records town={town} own={own} />
        <button type="button" className="lv-btn is-pop is-wide" onClick={onRun}>Run it</button>
      </section>
    );
    case "waiting": return <section className="lv-card lv-race" role="status"><p>{race.isEarly ? <><b>Too early.</b> Back to the line, under the gate.</> : <><b>To the line first.</b> You are counted in as soon as you are there.</>}</p>{stop()}</section>;
    case "counting": return <section className="lv-card lv-race is-big"><strong role="status">{Math.max(1, Math.ceil(race.startsAt - race.time))}</strong><p><span className="lv-keys">Then run right. Hold Shift and D.</span><span className="lv-touch">Then push the stick all the way right.</span></p>{stop()}</section>;
    case "out": case "back": {
      const seconds = race.time - race.startsAt;
      return <section className="lv-card lv-race is-big"><strong>{seconds < GO_STAYS ? "Go!" : seconds.toFixed(1)}</strong><p role="status">{race.phase === "out" ? "To the flag, on the right" : "Back to the line"}</p>{stop()}</section>;
    }
    case "off": return <section className="lv-card lv-race" role="status"><p><b>{race.why}</b></p><button type="button" className="lv-btn is-pop" onClick={onRun}>Again</button>{stop("Close")}</section>;
    case "done": {
      const { isBest, isRecord, pays } = judged(race.seconds, race.standing);
      const verdict = isRecord ? "Nobody in town has ever been faster." : race.standing.own === undefined ? "That is your first time, so it is your best." : isBest ? `Your best yet. It was ${race.standing.own.toFixed(1)} before.` : `Your best is still ${race.standing.own.toFixed(1)}.`;
      return (
        <section className="lv-card lv-race is-list" role="status">
          <div className="lv-head"><h2>{race.seconds.toFixed(1)} seconds</h2>{stop("Close")}</div>
          <p>{isLost ? "But the town did not hear of it, so this one does not count." : <>{verdict}{pays > 0 && ` ${coinsText(pays)} for you.`}</>}</p>
          <Records town={town} own={own} />
          <button type="button" className="lv-btn is-pop is-wide" onClick={onRun}>Run it again</button>
        </section>
      );
    }
  }
};
