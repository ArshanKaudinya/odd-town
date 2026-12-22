"use client";
import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import { useAttempt } from "@/lib/attempt";
import { STAGE_NAMES } from "@/lib/stages";
import { ReelFrame } from "../ReelFrame";
import { StyleStill } from "../StyleExample";
import { ActionBar, ReelLayout } from "./ReelLayout";
import type { Reel } from "./ReelView";

/** The writer gave up on this idea. */
export const UnwrittenReel = ({ reel, visitor }: { reel: Reel; visitor: string }) => {
  const rewrite = useMutation(api.reels.rewrite);
  const { attempt, problem, busy } = useAttempt();
  const [idea, setIdea] = useState(reel.idea);
  return (
    <>
      <ReelLayout screen={<ReelFrame dim><StyleStill style={reel.style} /></ReelFrame>} title={reel.idea} status={STAGE_NAMES.failed} alert={problem || reel.problem}>
        {reel.mine && (
          <div className="ot-idea">
            <label htmlFor="idea">Your idea</label>
            <textarea id="idea" className="ot-field" rows={2} maxLength={400} value={idea} onChange={(event) => setIdea(event.target.value)} />
          </div>
        )}
      </ReelLayout>
      {reel.mine && (
        <ActionBar>
          <button type="button" className="ot-btn ot-btn--pop" disabled={busy} onClick={() => attempt(() => rewrite({ visitor, reelId: reel.id, idea }))}>Try writing it again</button>
        </ActionBar>
      )}
    </>
  );
};
