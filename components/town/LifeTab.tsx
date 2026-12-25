import { HOURS, JOBS, LONGEST_JOB, LONGEST_WANT, VOICES, WANTS, type Voice } from "@/town/src/making";
import { VOICES as TALK } from "@/town/src/scenes/voices";
import { RHYTHMS, type Draft } from "./making";
import { Chips, Group, Typed } from "./Pickers";
import { capital } from "./wording";

const HOURS_A_DAY = 24;
const hoursOf = (rhythm: Draft["rhythm"]) => { const [up, down] = HOURS[rhythm]; return `up at ${up}, in bed at ${down % HOURS_A_DAY}`; };
const temperName = (voice: Voice) => (voice === "showoff" ? "Show-off" : capital(voice));

export const LifeTab = ({ draft: { job, want, voice, rhythm }, onChange }: { draft: Draft; onChange: (by: Partial<Draft>) => void }) => (
  <>
    <Typed label="Job" value={job} most={LONGEST_JOB} ideas={JOBS} placeholder="Snail racer" onChange={(next) => onChange({ job: next })} />
    <Typed label="Wants most" value={want} most={LONGEST_WANT} ideas={WANTS} placeholder="To see the sea" onChange={(next) => onChange({ want: next })} />
    <Group title="Temper">
      <Chips options={VOICES} value={voice} nameOf={temperName} onChoose={(next) => onChange({ voice: next })} />
      <p className="lv-quote">{TALK[voice].disagreement[0]}</p>
    </Group>
    <Group title="Hours" chosen={capital(hoursOf(rhythm))}><Chips options={RHYTHMS} value={rhythm} onChoose={(next) => onChange({ rhythm: next })} /></Group>
  </>
);
