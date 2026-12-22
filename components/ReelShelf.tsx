import Link from "next/link";
import type { ReelSummary } from "@/lib/my-reels";
import { stageNote } from "@/lib/stages";
import { BlurredScenes } from "./BlurredScenes";
import { ReelFrame } from "./ReelFrame";

export const ReelShelf = ({ reels }: { reels: readonly ReelSummary[] }) => (
  <ul className="ot-shelf">
    {reels.map((reel, i) => (
      <li key={reel.id}>
        <Link href={`/reels/${reel.id}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a signed link that changes, already the right size */}
          {reel.cover ? <ReelFrame><img src={reel.cover} alt="" /></ReelFrame> : <BlurredScenes still={reel.stage === "script" || reel.stage === "failed"} first={i} />}
          <b>{reel.title}</b>
          <span className="ot-small ot-soft">{stageNote(reel)}</span>
        </Link>
      </li>
    ))}
  </ul>
);
