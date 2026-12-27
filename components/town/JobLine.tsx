import type { Snapshot } from "@/town/live/engine";
import { jobAt, type JobId } from "@/town/src/odd-jobs";

/** What whoever they stand at would like to have done. */
export const jobHere = ({ at, ownLife }: Pick<Snapshot, "at" | "ownLife">) => (at && ownLife ? jobAt(at, ownLife) : undefined);

interface Props { readonly following: Snapshot["following"]; /** What they could help with right here. */ readonly offered: ReturnType<typeof jobHere>; readonly onGo: () => void; /** Which one of the answers, counted from 0. */ readonly onAnswer: (chose: number) => void; readonly onHelp: (job: JobId) => void; readonly onStop: () => void }
/** The next step of the odd job they are at, or an odd job that begins right here. */
export const JobLine = ({ following, offered, onGo, onAnswer, onHelp, onStop }: Props) => {
  if (offered) return <div className="lv-here is-asked is-job" role="status"><p><b>“{offered.asks}”</b></p><button type="button" className="lv-stop" onClick={() => onHelp(offered.id)}>Help</button></div>;
  return following && (
    <div className="lv-here is-asked is-job" role="status">
      <p><b>{following.told}{following.wanted > 1 && `, ${following.found} of ${following.wanted}`}</b><span>{following.hint}</span></p>
      {following.answers.map((answer, i) => <button key={answer} type="button" className="lv-stop" onClick={() => onAnswer(i)}>{answer}</button>)}
      {following.goal && <button type="button" className="lv-stop" onClick={onGo}>Take me there</button>}
      <button type="button" className="lv-stop is-quiet" aria-label={`Leave it: ${following.job.title}`} onClick={onStop}>Leave it</button>
    </div>
  );
};
