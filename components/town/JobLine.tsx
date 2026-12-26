import type { Snapshot } from "@/town/live/engine";
import { isDone, jobAt, type JobId } from "@/town/src/odd-jobs";

/** What whoever they stand at would like to have done. */
export const jobHere = ({ at, ownLife }: Pick<Snapshot, "at" | "ownLife">) => {
  const job = at && ownLife ? jobAt(at) : undefined;
  return job && !isDone(ownLife!, job) ? job : undefined;
};

interface Props { readonly following: Snapshot["following"]; /** What they could help with right here. */ readonly offered: ReturnType<typeof jobHere>; readonly onGo: () => void; readonly onHelp: (job: JobId) => void; readonly onStop: () => void }
/** The next step of the odd job they are at, or an odd job that begins right here. */
export const JobLine = ({ following, offered, onGo, onHelp, onStop }: Props) => {
  if (offered) return <div className="lv-here is-asked is-job" role="status"><p><b>“{offered.asks}”</b></p><button type="button" className="lv-stop" onClick={() => onHelp(offered.id)}>Help</button></div>;
  return following && (
    <div className="lv-here is-asked is-job" role="status">
      <p><b>{following.told}{following.wanted > 1 && `, ${following.found} of ${following.wanted}`}</b><span>{following.hint}</span></p>
      <button type="button" className="lv-stop" onClick={onGo}>Take me there</button>
      <button type="button" className="lv-stop is-quiet" aria-label={`Leave it: ${following.job.title}`} onClick={onStop}>Leave it</button>
    </div>
  );
};
