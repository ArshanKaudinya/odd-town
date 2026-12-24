"use client";
import { useRecentReels, type ReelSummary } from "@/lib/my-reels";
import type { Stage } from "@/lib/stages";
import { Bone } from "../Bone";
import { Optional } from "../Optional";
import { ReelFrame } from "../ReelFrame";
import { LineBones } from "./LineBones";
import { ActionBar, ReelLayout, type Shape } from "./ReelLayout";

const SHAPES: Partial<Record<Stage, Shape>> = { script: "editor", failed: "tight", drawing: "wide", finishing: "wide", done: "player" };

interface Known { readonly known?: ReelSummary; readonly stage?: Stage }
const Skeleton = ({ known, stage = known?.stage ?? "done" }: Known) => {
  const shape = SHAPES[stage];
  return (
    <>
      <ReelLayout
        loading shape={shape}
        screen={
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- the cover the shelf has already loaded */}
            <ReelFrame>{known?.cover && <img src={known.cover} alt="" />}</ReelFrame>
            {shape === "player" && <div className="ot-ctrl" />}
          </>
        }
        title={known?.title ?? <><span className="ot-hide">Opening the reel</span><Bone width="min(12em, 80%)" /></>}
        status={<Bone width="min(18em, 60%)" />}
      >
        <section>
          {stage !== "writing" && <div className="ot-meta"><h2 className="ot-head">Script</h2></div>}
          <LineBones />
        </section>
      </ReelLayout>
      <ActionBar />
    </>
  );
};

interface Sought { readonly address: string; readonly stage?: Stage }
const FromShelf = ({ address, stage }: Sought) => <Skeleton stage={stage} known={useRecentReels()?.find(({ id }) => id === address)} />;

/** A reel page before the reel arrives. A reel of one's own is known from the shelf; any other is most likely a finished one somebody shared. */
export const ReelSkeleton = (sought: Sought) => <Optional instead={<Skeleton stage={sought.stage} />}><FromShelf {...sought} /></Optional>;
