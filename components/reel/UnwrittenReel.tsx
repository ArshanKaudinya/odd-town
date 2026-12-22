"use client";
import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import { useAttempt } from "@/lib/attempt";
import { STAGE_NAMES } from "@/lib/stages";
import { BlurredScenes } from "../BlurredScenes";
import { MoreOptions } from "../MoreOptions";
import { ActionBar, ReelLayout } from "./ReelLayout";
import type { Reel } from "./ReelView";

/** The writer gave up on this idea. */
export const UnwrittenReel = ({ reel, visitor }: { reel: Reel; visitor: string }) => {
  const rewrite = useMutation(api.reels.rewrite);
  const { attempt, problem, busy } = useAttempt();
  const { forOwner } = reel;
  const [idea, setIdea] = useState(forOwner?.idea ?? "");
  const [options, setOptions] = useState(reel.options);
  return (
    <>
      <ReelLayout screen={<BlurredScenes still />} title={reel.title} status={STAGE_NAMES.failed} alert={problem || forOwner?.problem}>
        {reel.mine && (
          <div className="ot-idea">
            <label htmlFor="idea">Your idea</label>
            <textarea id="idea" className="ot-field" rows={2} value={idea} onChange={(event) => setIdea(event.target.value)} />
            <MoreOptions options={options} onChange={setOptions} />
          </div>
        )}
      </ReelLayout>
      {reel.mine && (
        <ActionBar>
          <button type="button" className="ot-btn ot-btn--pop" disabled={busy} onClick={() => attempt(() => rewrite({ visitor, reelId: reel.id, idea, options }))}>Try writing it again</button>
        </ActionBar>
      )}
    </>
  );
};
