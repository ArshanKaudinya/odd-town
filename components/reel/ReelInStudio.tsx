"use client";
import { useMutation } from "convex/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/convex/_generated/api";
import { useAttempt } from "@/lib/attempt";
import { useCalmMotion } from "@/lib/calm-motion";
import { useProgress, type Progress } from "@/lib/progress";
import type { Stage } from "@/lib/stages";
import { framesDrawn, storyboard } from "@/lib/storyboard";
import { minutesToDraw, minutesToReview } from "@/lib/waits";
import { BlurredScenes } from "../BlurredScenes";
import { Bone } from "../Bone";
import { ReelFrame } from "../ReelFrame";
import { Actions } from "./Actions";
import { removing, stopping } from "./endings";
import { NotifyButton } from "./NotifyButton";
import { ActionBar, ReelLayout } from "./ReelLayout";
import type { AtStage, Reel, Story } from "./ReelView";
import { ScriptLines } from "./ScriptLines";
import { statusOf } from "./status";
import { Steps } from "./Steps";

const FLIP_MS = 500;
interface StudioStep { readonly stage: Stage; readonly name: string; readonly usually: string; readonly width?: string }
const STEPS: readonly StudioStep[] = [
  { stage: "recording", name: "Recording the voice", usually: "About 30 seconds" },
  { stage: "drawing", name: "Drawing", usually: "", width: "2.2fr" },
  { stage: "finishing", name: "Adding sound", usually: "About 20 seconds" },
];

const stepsOf = ({ options, style, review, frames }: Reel): readonly StudioStep[] => {
  const steps = STEPS.map((step) => (step.stage === "drawing" ? { ...step, usually: minutesToDraw(options, style, frames) } : step));
  return review ? [{ stage: "reviewing", name: "Reviewing the shots", usually: minutesToReview(options), width: "2.2fr" }, ...steps] : steps;
};

/** Flips through the frames drawn so far. */
const Rushes = ({ previews }: { previews: Progress["previews"] }) => {
  const [tick, setTick] = useState(0);
  const calm = useCalmMotion();
  useEffect(() => {
    if (calm) return;
    const timer = setInterval(() => setTick((t) => t + 1), FLIP_MS);
    return () => clearInterval(timer);
  }, [calm]);
  const shown = tick % previews.length;
  // eslint-disable-next-line @next/next/no-img-element -- short-lived pictures from the render machines, already small
  return previews.map(({ frame, url }, i) => url && <img key={frame} src={url} alt="" hidden={i !== shown} />);
};

const StudioSteps = ({ reel, progress }: { reel: Reel; progress?: Progress | null }) => {
  const { stage, frames = 0 } = reel;
  const steps = stepsOf(reel);
  const waiting = stage === "queued";
  const at = steps.findIndex((step) => step.stage === (waiting ? "recording" : stage));
  const framesDone = stage === "finishing" ? frames : progress ? framesDrawn(progress.chunks) : undefined;
  return (
    <section className="ot-making">
      <Steps steps={steps} at={at} waiting={waiting} />
      {(stage === "drawing" || stage === "finishing") && (
        <div>
          {progress !== null && (
            <>
              <p className="ot-count">{framesDone === undefined ? <Bone width="6em" /> : `Frame ${framesDone} of ${frames}`}</p>
              <div className="ot-bar" role="progressbar" aria-label="Frames drawn" aria-valuemin={0} aria-valuemax={frames} aria-valuenow={framesDone}>
                {progress?.chunks.map((chunk, i) => <i key={i}><span style={{ width: `${(chunk.framesDone / chunk.frames) * 100}%` }} /></i>)}
              </div>
            </>
          )}
          <p className="ot-small ot-soft">{stage === "finishing" ? "Every scene is in." : "Several machines each draw a stretch of the reel, so scenes land out of order."}</p>
        </div>
      )}
    </section>
  );
};

const Storyboard = ({ reel: { frames = 0, lineStarts = [] }, story, progress }: { reel: Reel; story: Story; progress?: Progress | null }) => {
  const pictures = progress ? storyboard(lineStarts, frames, progress.chunks, progress.previews) : [];
  return (
    <section aria-labelledby="script">
      <h2 id="script" className="ot-head">Script</h2>
      <ol className="ot-board">
        {story.lines.map(({ text }, i) => (
          <li key={i}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a short-lived picture from a render machine, already small */}
            {pictures[i] ? <ReelFrame><img src={pictures[i]} alt="" /></ReelFrame> : <div className="ot-board__slot" />}
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
};

const ReviewChanges = ({ state, changes }: { state: "done" | "failed"; changes: readonly string[] }) => (
  <section aria-labelledby="review">
    <h2 id="review" className="ot-head">What the review changed</h2>
    {changes.length ? <ul className="ot-notes">{changes.map((change) => <li key={change}>{change}</li>)}</ul> : <p className="ot-soft">{state === "done" ? "Nothing. Every shot was fine." : "Nothing. It broke off, so the first plan is being filmed."}</p>}
  </section>
);

/** A reel on its way, from waiting its turn to the last sound going in. */
export const ReelInStudio = ({ reel, story, visitor, onRemove }: AtStage & { story: Story }) => {
  const { id: reelId, stage, mine, review, forOwner } = reel;
  const cancel = useMutation(api.reels.cancel);
  const { attempt, problem, busy } = useAttempt();
  const pictured = stage === "drawing" || stage === "finishing";
  const progress = useProgress(reelId, pictured);
  const screen = progress?.previews.length ? <ReelFrame><Rushes previews={progress.previews} /></ReelFrame> : <BlurredScenes />;
  return (
    <>
      <ReelLayout shape={pictured ? "wide" : undefined} screen={screen} title={story.title} status={statusOf(reel)} alert={problem}>
        {(stage !== "queued" || review) && <StudioSteps reel={reel} progress={progress} />}
        {pictured ? <Storyboard reel={reel} story={story} progress={progress} /> : <ScriptLines reel={reel} story={story} />}
        {forOwner && (review?.state === "done" || review?.state === "failed") && <ReviewChanges state={review.state} changes={forOwner.reviewChanges} />}
      </ReelLayout>
      <ActionBar hint={mine ? "You can leave this page. The reel waits under Your reels." : undefined} links={mine && (
        <Actions disabled={busy} more={[...stopping(stage, () => attempt(() => cancel({ visitor, reelId }))), removing(stage, () => attempt(onRemove))]}>
          <NotifyButton reelId={reelId} />
        </Actions>
      )}>
        <Link href="/" className="ot-btn">Start another reel</Link>
      </ActionBar>
    </>
  );
};
