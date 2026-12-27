import type { Look } from "@/town/src/look";
import type { Life } from "@/town/src/lives";
import { isDone, jobsFor, ODD_JOBS, stepsDone, stepsOf } from "@/town/src/odd-jobs";
import { placeCalled } from "@/town/src/places";
import { belongingCalled } from "@/town/src/shop";
import { BelongingPicture } from "./pictures";
import type { Helping } from "./use-odd-job";
import { capital } from "./wording";

interface Props { readonly life: Pick<Life, "jobs">; readonly look: Look; readonly job: Helping; /** They go and see to it. */ readonly onHelp: Helping["help"] }
/** Who needs a hand, and what they give for it. */
export const OddJobs = ({ life, look, job: { helping }, onHelp }: Props) => {
  const open = jobsFor(life);
  const done = ODD_JOBS.filter((job) => isDone(life, job)).length;
  if (!open.length) return null;
  return (
    <section className="lv-stack">
      <h3>{done < ODD_JOBS.length ? `Odd jobs: ${done} of ${ODD_JOBS.length} done` : "One more odd job"}</h3>
      <p className="lv-soft">Help a thing that can not walk, and it gives you something no shop has. A white glove waves over whoever needs you.</p>
      <ul className="lv-wares">{open.map((job) => (
        <li key={job.id} className={job.id === helping ? "is-theirs" : ""}>
          <BelongingPicture id={job.gives} look={look} />
          <div className="lv-job"><b>{job.title}</b><span className="lv-soft">{capital(placeCalled(job.giver)!.name)}</span></div>
          <div><p>“{job.asks}”</p><p className="lv-job__gives">Gives you {belongingCalled(job.gives).called}. {belongingCalled(job.gives).about}</p></div>
          <div className="lv-ware__do"><button type="button" className="lv-btn is-pop" disabled={job.id === helping} onClick={() => onHelp(job.id)}>{job.id === helping ? `Step ${stepsDone(life, job.id) + 1} of ${stepsOf(job).length}` : stepsDone(life, job.id) ? "Go on" : "Help"}</button></div>
        </li>
      ))}</ul>
    </section>
  );
};
