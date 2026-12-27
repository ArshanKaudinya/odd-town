import type { CSSProperties, ReactNode } from "react";
import type { Next, tipFor } from "@/lib/town-guidance";
import type { SecretNow } from "@/lib/town-secrets";
import type { Snapshot } from "@/town/live/engine";
import type { Look } from "@/town/src/look";
import type { OddJob } from "@/town/src/odd-jobs";
import { placeCalled } from "@/town/src/places";
import { belongingCalled } from "@/town/src/shop";
import { CloseIcon, HandIcon, SecretIcon } from "./icons";
import { BelongingPicture } from "./pictures";
import type { Pace } from "./use-odd-job";

/** The one obvious thing to press. */
export interface Act { readonly label: string; readonly onPress: () => void }
type Tip = NonNullable<ReturnType<typeof tipFor>>;
interface CardProps { readonly picture?: ReactNode; readonly over?: ReactNode; readonly title: string; /** How many of them they have. */ readonly count?: string; readonly children?: ReactNode; readonly act?: Act; /** Instead of that, if there is something to choose. */ readonly choices?: readonly Act[]; /** They have been at a loss for a while. */ readonly beckons?: boolean; /** Puts it away. */ readonly quiet?: Act & { readonly name: string }; readonly isFestive?: boolean }
/** They fly every way at once, by turns of the golden angle. */
const PAPERS = Array.from({ length: 18 }, (_, i) => ({ "--way": `${Math.round(Math.cos(i * 2.4) * (70 + i * 9))}px`, "--rise": `${Math.round(Math.sin(i * 2.4) * (40 + i * 4) - 30)}px` }) as CSSProperties);
const Card = ({ picture = <HandIcon />, over, title, count, children, act, choices = [], beckons, quiet, isFestive }: CardProps) => (
  <section className={`lv-card lv-next${isFestive ? " is-festive" : ""}`} aria-label="What comes next">
    {isFestive && <span className="lv-papers" aria-hidden>{PAPERS.map((style, i) => <i key={i} style={style} />)}</span>}
    <span className="lv-next__picture">{picture}</span>
    <div className="lv-next__text" role="status">{over && <span className="lv-next__over">{over}</span>}<b key={title}>{title}{count && <i>{count}</i>}</b>{children}</div>
    {quiet && (quiet.label ? <button type="button" className="lv-link" aria-label={quiet.name} onClick={quiet.onPress}>{quiet.label}</button> : <button type="button" className="lv-ico" aria-label={quiet.name} onClick={quiet.onPress}><CloseIcon /></button>)}
    {choices.length > 0 && <div className="lv-next__choices">{choices.map(({ label, onPress }) => <button key={label} type="button" className="lv-btn is-pop" onClick={onPress}>{label}</button>)}</div>}
    {act && <button type="button" className={`lv-btn is-pop${beckons ? " is-beckoning" : ""}`} onClick={act.onPress}>{act.label}</button>}
  </section>
);
/** With a keyboard, or with a thumb. */
const HowTo = ({ text, touch }: { readonly text: string; readonly touch?: string }) => (touch ? <><span className="lv-keys">{text}</span><span className="lv-touch">{touch}</span></> : <span>{text}</span>);

interface Props {
  readonly next: Next | undefined; readonly look?: Look;
  readonly following?: Snapshot["following"]; readonly pace?: Pace; /** Unless they have walked before, they are told how. */ readonly walking?: Pick<Tip, "text"> & { readonly touch?: string }; readonly onGo: () => void; /** Which one of the answers, counted from 0. */ readonly onAnswer: (chose: number) => void; readonly onLeave: () => void;
  readonly reward?: OddJob; /** Tries out what they were given, right there. */ readonly onUse?: Act; readonly onThanks: () => void;
  readonly offered?: OddJob; readonly onHelp: () => void;
  readonly tip?: Tip; readonly tipAct?: Act; readonly onSkip: () => void;
  readonly hunting?: SecretNow; readonly onStop: () => void;
}
/** The one thing to do next, always in the same place. */
export const NextCard = ({ next, look, following, pace, walking, onGo, onAnswer, onLeave, reward, onUse, onThanks, offered, onHelp, tip, tipAct, onSkip, hunting, onStop }: Props) => {
  switch (next) {
    case "secret": {
      if (!hunting) return null;
      const { steps, stepsDone } = hunting;
      const at = Math.min(stepsDone, steps.length - 1);
      return <Card picture={<SecretIcon />} over={steps.length > 1 ? `A secret, step ${at + 1} of ${steps.length}` : "A secret"} title={steps[at]!.label} quiet={{ label: "Stop", name: "Stop looking for the secret", onPress: onStop }} />;
    }
    case "reward": {
      if (!reward) return null;
      const { called, about } = belongingCalled(reward.gives);
      return <Card key={reward.id} isFestive picture={look ? <BelongingPicture id={reward.gives} look={look} /> : undefined} over={`“${reward.thanks}”`} title={`You have ${called}.`} act={onUse} quiet={{ label: "", name: "Close", onPress: onThanks }}><span>{about}</span></Card>;
    }
    case "step": {
      if (!following) return null;
      const { job, told, hint, found, wanted, answers, goal } = following;
      const says = { asks: `“${job.asks}”`, hint, arrows: "Follow the gold arrows at your feet.", carried: "Lost? One press, and you walk there by yourself." }[pace?.hint ?? "hint"];
      return (
        <Card over={<>For {placeCalled(job.giver)!.name}{pace && pace.away >= 1 && <span aria-hidden> · {Math.round(pace.away)} m</span>}</>} title={told} count={wanted > 1 ? `${found} of ${wanted}` : undefined}
          act={goal && { label: "Take me there", onPress: onGo }} choices={answers.map((label, i) => ({ label, onPress: () => onAnswer(i) }))} beckons={pace?.hint === "arrows" || pace?.hint === "carried"} quiet={{ label: "Leave it", name: `Leave it: ${job.title}`, onPress: onLeave }}>
          <span>{says}</span>{walking && <HowTo {...walking} />}
        </Card>
      );
    }
    case "offer": return offered ? <Card over={placeCalled(offered.giver)!.name} title={offered.title} act={{ label: "Help", onPress: onHelp }}><span>“{offered.asks}”</span></Card> : null;
    case "left": return <Card title="As you like."><span>A waving glove shows who else needs a hand, here and on the map.</span></Card>;
    case "tip": return tip ? <Card key={tip.id} picture={<SecretIcon />} title={tip.title} act={tipAct} quiet={{ label: "Skip", name: `Skip: ${tip.title}`, onPress: onSkip }}><HowTo {...tip} /></Card> : null;
    case undefined: return null;
  }
};
