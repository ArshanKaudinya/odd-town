"use client";
import { useMutation } from "convex/react";
import Link from "next/link";
import { api } from "@/convex/_generated/api";
import { useAttempt } from "@/lib/attempt";
import { WRITING_STEP_CARDS } from "@/lib/waits";
import { BlurredScenes } from "../BlurredScenes";
import { Actions } from "./Actions";
import { removing, stopping } from "./endings";
import { LineBones } from "./LineBones";
import { ActionBar, ReelLayout } from "./ReelLayout";
import type { AtStage } from "./ReelView";
import { statusOf } from "./status";
import { Steps } from "./Steps";

export const WritingReel = ({ reel, visitor, onRemove }: AtStage) => {
  const cancel = useMutation(api.reels.cancel);
  const { attempt, problem, busy } = useAttempt();
  const { plan, step } = reel.writing ?? { plan: [], step: null };
  return (
    <>
      <ReelLayout screen={<BlurredScenes />} title={reel.title} status={statusOf(reel)} alert={problem}>
        <Steps steps={plan.map((planned) => ({ name: WRITING_STEP_CARDS[planned].name }))} at={plan.findIndex((planned) => planned === step)} />
        <LineBones />
      </ReelLayout>
      {reel.mine && (
        <ActionBar hint="You can leave this page. The script waits under Your reels." links={
          <Actions disabled={busy} more={[...stopping(reel.stage, () => attempt(() => cancel({ visitor, reelId: reel.id }))), removing(reel.stage, () => attempt(onRemove))]} />
        }>
          <Link href="/" className="ot-btn">Start another reel</Link>
        </ActionBar>
      )}
    </>
  );
};
