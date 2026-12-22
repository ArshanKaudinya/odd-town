import { ReelFrame } from "../ReelFrame";
import { StyleStill } from "../StyleExample";
import { ReelLayout } from "./ReelLayout";
import type { Reel } from "./ReelView";

const LINE_WIDTHS = [46, 38, 50, 47, 36, 54, 49, 38, 41];

export const WritingReel = ({ reel }: { reel: Reel }) => (
  <ReelLayout screen={<ReelFrame dim><StyleStill style={reel.style} /></ReelFrame>} title={reel.idea} status="Writing the script. This takes about 45 seconds.">
    <ol className="ot-wait" aria-hidden>{LINE_WIDTHS.map((width, i) => <li key={i}><span>{i + 1}</span><i style={{ width: `${width}%` }} /></li>)}</ol>
  </ReelLayout>
);
