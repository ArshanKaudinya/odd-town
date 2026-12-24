"use client";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAttempt } from "@/lib/attempt";
import { signInLink } from "@/lib/sign-in";
import { unsavedScript } from "@/lib/unsaved-script";
import { BlurredScenes } from "../BlurredScenes";
import { Actions } from "./Actions";
import { removing, rewriting } from "./endings";
import { MakeButton } from "./MakeButton";
import { ActionBar, ReelLayout } from "./ReelLayout";
import type { AtStage, Story } from "./ReelView";
import { ScriptLines } from "./ScriptLines";
import { statusOf } from "./status";

/** A script that has not become a reel: making it failed, or it belongs to someone else who has not started yet. */
export const UnmadeReel = ({ reel, story, visitor, onRemove }: AtStage & { story: Story }) => {
  const make = useMutation(api.reels.make);
  const rewrite = useMutation(api.reels.rewrite);
  const { attempt, problem, busy } = useAttempt();
  const reelId = reel.id;
  /** Only its owner can have typed into this script, so they have been signed out since. */
  const signedOut = !reel.mine && unsavedScript.read(reelId) !== null;
  return (
    <>
      <ReelLayout shape="tight" screen={<BlurredScenes />} title={story.title} status={statusOf(reel)} alert={signedOut ? "You’ve been signed out. Sign in again to get your last changes back." : problem || reel.forOwner?.problem}>
        <ScriptLines reel={reel} story={story} />
      </ReelLayout>
      {reel.mine && (
        <ActionBar links={<Actions disabled={busy} shown={[rewriting(() => attempt(() => rewrite({ visitor, reelId })))]} more={[removing(reel.stage, () => attempt(onRemove))]} />}>
          <MakeButton reelId={reelId} isFree={reel.forOwner!.nextTryIsFree} disabled={busy} onMake={() => attempt(() => make({ visitor, reelId }))} onSignIn={async () => true} />
        </ActionBar>
      )}
      {signedOut && <ActionBar><a className="ot-btn ot-btn--pop" href={signInLink(`/reels/${reelId}`)}>Sign in again</a></ActionBar>}
    </>
  );
};
