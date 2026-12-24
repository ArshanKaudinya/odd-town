"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import type { ReelSummary } from "@/lib/my-reels";
import { useFramesDone } from "@/lib/progress";
import { stageNote } from "@/lib/stages";
import { BlurredScenes } from "./BlurredScenes";
import { Bone } from "./Bone";
import { ReelFrame } from "./ReelFrame";

const StageNote = ({ reel }: { reel: ReelSummary }) => stageNote({ ...reel, framesDone: useFramesDone(reel) });

/** `beside` adds something to each reel that is not part of the link to it. */
export const ReelShelf = ({ reels, beside }: { reels: readonly ReelSummary[]; beside?: (reel: ReelSummary) => ReactNode }) => (
  <ul className="ot-shelf">
    {reels.map((reel, i) => (
      <li key={reel.id}>
        <Link href={`/reels/${reel.id}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a signed link that changes, already the right size */}
          {reel.cover ? <ReelFrame><img src={reel.cover} alt="" /></ReelFrame> : <BlurredScenes still={reel.stage === "script" || reel.stage === "failed"} first={i} />}
          <b>{reel.title}</b>
          <span className="ot-small ot-soft"><StageNote reel={reel} /></span>
        </Link>
        {beside?.(reel)}
      </li>
    ))}
  </ul>
);

/** One row on the widest shelf. */
const PLACES = 8;
export const ShelfSkeleton = () => (
  <ul className="ot-shelf is-empty" aria-hidden>
    {Array.from({ length: PLACES }, (_, i) => (
      <li key={i}>
        <ReelFrame />
        <b><Bone width="80%" /></b>
        <span className="ot-small"><Bone width="55%" /></span>
      </li>
    ))}
  </ul>
);
