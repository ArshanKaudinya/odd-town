"use client";
import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import { useAttempt } from "@/lib/attempt";
import { BlurredScenes } from "../BlurredScenes";
import { MoreOptions } from "../MoreOptions";
import { Actions } from "./Actions";
import { removing } from "./endings";
import { ActionBar, ReelLayout } from "./ReelLayout";
import type { AtStage } from "./ReelView";
import { statusOf } from "./status";

/** The writer gave up on this idea. */
export const UnwrittenReel = ({ reel, visitor, onRemove }: AtStage) => {
  const rewrite = useMutation(api.reels.rewrite);
  const { attempt, problem, busy } = useAttempt();
  const { forOwner } = reel;
  const [idea, setIdea] = useState(forOwner?.idea ?? "");
  const [options, setOptions] = useState(reel.options);
  return (
    <>
      <ReelLayout screen={<BlurredScenes still />} title={reel.title} status={statusOf(reel)} alert={problem || forOwner?.problem}>
        {reel.mine && (
          <div className="ot-idea">
            <label htmlFor="idea">Your idea</label>
            <textarea id="idea" className="ot-field" rows={2} value={idea} onChange={(event) => setIdea(event.target.value)} />
            <MoreOptions style={reel.style} options={options} onChange={setOptions} />
          </div>
        )}
      </ReelLayout>
      {reel.mine && (
        <ActionBar links={<Actions disabled={busy} more={[removing(reel.stage, () => attempt(onRemove))]} />}>
          <button type="button" className="ot-btn ot-btn--pop" disabled={busy} onClick={() => attempt(() => rewrite({ visitor, reelId: reel.id, idea, options }))}>Try writing it again</button>
        </ActionBar>
      )}
    </>
  );
};
