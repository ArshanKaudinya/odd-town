"use client";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAttempt } from "@/lib/attempt";
import { STAGE_NAMES } from "@/lib/stages";
import { BlurredScenes } from "../BlurredScenes";
import { MakeButton } from "./MakeButton";
import { ActionBar, ReelLayout } from "./ReelLayout";
import type { Reel, Story } from "./ReelView";
import { ScriptLines } from "./ScriptLines";

/** A script that has not become a reel: making it failed, or it belongs to someone else who has not started yet. */
export const UnmadeReel = ({ reel, story, visitor }: { reel: Reel; story: Story; visitor: string }) => {
  const make = useMutation(api.reels.make);
  const rewrite = useMutation(api.reels.rewrite);
  const { attempt, problem, busy } = useAttempt();
  const reelId = reel.id;
  return (
    <>
      <ReelLayout shape="tight" screen={<BlurredScenes />} title={story.title} status={STAGE_NAMES[reel.stage]} alert={problem || reel.forOwner?.problem}>
        <ScriptLines reel={reel} story={story} />
      </ReelLayout>
      {reel.mine && (
        <ActionBar links={<button type="button" className="ot-link" disabled={busy} onClick={() => attempt(() => rewrite({ visitor, reelId }))}>Write a different script</button>}>
          <MakeButton reelId={reelId} disabled={busy} onMake={() => attempt(() => make({ visitor, reelId }))} onSignIn={async () => true} />
        </ActionBar>
      )}
    </>
  );
};
