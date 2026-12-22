import Link from "next/link";
import { minutesToFinish, WRITING_STEP_CARDS } from "@/lib/waits";
import { BlurredScenes } from "../BlurredScenes";
import { ActionBar, ReelLayout } from "./ReelLayout";
import type { Reel } from "./ReelView";
import { Steps } from "./Steps";

const LINE_WIDTHS = [46, 38, 50, 47, 36, 54, 49];

export const WritingReel = ({ reel: { title, mine, writing } }: { reel: Reel }) => {
  const { plan, step } = writing ?? { plan: [], step: null };
  const at = plan.findIndex((planned) => planned === step);
  return (
    <>
      <ReelLayout screen={<BlurredScenes />} title={title} status={plan.length ? `The script is ready in ${minutesToFinish(plan.slice(at))}.` : "Writing the script."}>
        <Steps steps={plan.map((planned) => ({ name: WRITING_STEP_CARDS[planned].name }))} at={at} />
        <ol className="ot-wait" aria-hidden>{LINE_WIDTHS.map((width, i) => <li key={i}><span>{i + 1}</span><i style={{ width: `${width}%` }} /></li>)}</ol>
      </ReelLayout>
      {mine && (
        <ActionBar hint="You can leave this page. The script waits under Your reels.">
          <Link href="/" className="ot-btn">Start another reel</Link>
        </ActionBar>
      )}
    </>
  );
};
