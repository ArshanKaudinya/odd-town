"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Stage } from "@/lib/stages";
import { storyboard } from "@/lib/storyboard";
import { minutesToDraw, minutesToReview } from "@/lib/waits";
import { BlurredScenes } from "../BlurredScenes";
import { ReelFrame } from "../ReelFrame";
import { ActionBar, ReelLayout } from "./ReelLayout";
import type { Reel, Story } from "./ReelView";
import { ScriptLines } from "./ScriptLines";
import { Steps } from "./Steps";

const FLIP_MS = 500;
interface StudioStep { readonly stage: Stage; readonly name: string; readonly usually: string; readonly width?: string }
const STEPS: readonly StudioStep[] = [
  { stage: "recording", name: "Recording the voice", usually: "About 30 seconds" },
  { stage: "drawing", name: "Drawing", usually: "", width: "2.2fr" },
  { stage: "finishing", name: "Adding sound", usually: "About 20 seconds" },
];

const stepsOf = ({ options, review, frames }: Reel): readonly StudioStep[] => {
  const steps = STEPS.map((step) => (step.stage === "drawing" ? { ...step, usually: minutesToDraw(options, frames) } : step));
  return review ? [{ stage: "reviewing", name: "Reviewing the shots", usually: minutesToReview(options), width: "2.2fr" }, ...steps] : steps;
};

const REVIEW_STATUS: Record<NonNullable<Reel["review"]>["state"], string> = {
  waiting: "Waiting for a reviewer.",
  picturing: "Drawing a test picture of every shot.",
  mending: "Looking at every shot and fixing the weak ones.",
  done: "The shots are reviewed.",
  failed: "The review broke off, so the first plan is being filmed.",
};
const statusOf = ({ stage, ahead, review }: Reel) => {
  if (stage === "reviewing" && review) return `${review.round > 1 ? "Second look. " : ""}${REVIEW_STATUS[review.state]}`;
  if (stage === "recording") return "Recording the voice. Pictures come next.";
  if (stage === "drawing") return "Drawing your reel. Frames appear here as they finish.";
  if (stage === "finishing") return "Adding sound. Every frame is drawn.";
  if (!ahead) return "Waiting its turn. Yours is next.";
  return `Waiting its turn. ${ahead} ${ahead === 1 ? "reel is" : "reels are"} ahead of yours.`;
};

/** Flips through the frames drawn so far. */
const Rushes = ({ previews }: { previews: Reel["previews"] }) => {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setTick((t) => t + 1), FLIP_MS);
    return () => clearInterval(timer);
  }, []);
  const shown = tick % previews.length;
  // eslint-disable-next-line @next/next/no-img-element -- short-lived pictures from the render machines, already small
  return previews.map(({ frame, url }, i) => url && <img key={frame} src={url} alt="" hidden={i !== shown} />);
};

const Progress = ({ reel }: { reel: Reel }) => {
  const { stage, frames = 0, chunks } = reel;
  const steps = stepsOf(reel);
  const waiting = stage === "queued";
  const at = steps.findIndex((step) => step.stage === (waiting ? "recording" : stage));
  const framesDone = stage === "finishing" ? frames : chunks.reduce((sum, chunk) => sum + chunk.framesDone, 0);
  return (
    <section className="ot-making">
      <Steps steps={steps} at={at} waiting={waiting} />
      {(stage === "drawing" || stage === "finishing") && (
        <div>
          <p className="ot-count">Frame {framesDone} of {frames}</p>
          <div className="ot-bar" role="progressbar" aria-label="Frames drawn" aria-valuemin={0} aria-valuemax={frames} aria-valuenow={framesDone}>
            {chunks.map((chunk, i) => <i key={i}><span style={{ width: `${(chunk.framesDone / chunk.frames) * 100}%` }} /></i>)}
          </div>
          <p className="ot-small ot-soft">{stage === "finishing" ? "Every scene is in." : "Several machines each draw a stretch of the reel, so scenes land out of order."}</p>
        </div>
      )}
    </section>
  );
};

const Storyboard = ({ reel: { frames = 0, lineStarts = [], chunks, previews }, story }: { reel: Reel; story: Story }) => {
  const pictures = storyboard(lineStarts, frames, chunks, previews);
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
export const ReelInStudio = ({ reel, story }: { reel: Reel; story: Story }) => {
  const { stage, previews, mine, review, forOwner } = reel;
  const pictured = stage === "drawing" || stage === "finishing";
  const screen = pictured && previews.length ? <ReelFrame><Rushes previews={previews} /></ReelFrame> : <BlurredScenes />;
  return (
    <>
      <ReelLayout shape={pictured ? "wide" : undefined} screen={screen} title={story.title} status={statusOf(reel)}>
        {(stage !== "queued" || review) && <Progress reel={reel} />}
        {pictured ? <Storyboard reel={reel} story={story} /> : <ScriptLines reel={reel} story={story} />}
        {forOwner && (review?.state === "done" || review?.state === "failed") && <ReviewChanges state={review.state} changes={forOwner.reviewChanges} />}
      </ReelLayout>
      <ActionBar hint={mine ? "You can leave this page. The reel waits under Your reels." : undefined}>
        <Link href="/" className="ot-btn">Start another reel</Link>
      </ActionBar>
    </>
  );
};
