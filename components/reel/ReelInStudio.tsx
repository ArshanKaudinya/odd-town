"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Stage } from "@/lib/stages";
import { storyboard } from "@/lib/storyboard";
import { ReelFrame } from "../ReelFrame";
import { StyleStill } from "../StyleExample";
import { ActionBar, ReelLayout } from "./ReelLayout";
import type { Reel, Story } from "./ReelView";
import { ScriptLines } from "./ScriptLines";

const FLIP_MS = 500;
const STEPS: readonly { stage: Stage; name: string; usually: string }[] = [
  { stage: "recording", name: "Recording the voice", usually: "About 15 seconds" },
  { stage: "drawing", name: "Drawing", usually: "Just over 2 minutes" },
  { stage: "finishing", name: "Adding sound", usually: "About 15 seconds" },
];

const statusOf = ({ stage, ahead }: Reel) => {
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

const Progress = ({ stage, frames = 0, chunks }: Reel) => {
  const at = STEPS.findIndex((step) => step.stage === stage);
  const framesDone = stage === "finishing" ? frames : chunks.reduce((sum, chunk) => sum + chunk.framesDone, 0);
  return (
    <section className="ot-making" aria-label="Progress">
      <ol className="ot-steps">
        {STEPS.map(({ name, usually }, i) => <li key={name} className={i < at ? "is-done" : i === at ? "is-now" : ""}><b>{name}</b>{i < at ? "Done" : usually}</li>)}
      </ol>
      {at > 0 && (
        <div>
          <p className="ot-count">Frame {framesDone} of {frames}</p>
          <div className="ot-bar" role="progressbar" aria-label="Frames drawn" aria-valuemin={0} aria-valuemax={frames} aria-valuenow={framesDone}>
            {chunks.map((chunk, i) => <i key={i}><span style={{ width: `${(chunk.framesDone / chunk.frames) * 100}%` }} /></i>)}
          </div>
          <p className="ot-small ot-soft">{stage === "finishing" ? "Every scene is in." : `${chunks.length} machines each draw a stretch of the reel, so scenes land out of order.`}</p>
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
      <ol className={story.lines.length > 9 ? "ot-board is-long" : "ot-board"}>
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

/** A reel on its way, from waiting its turn to the last sound going in. */
export const ReelInStudio = ({ reel, story }: { reel: Reel; story: Story }) => {
  const { stage, previews, style, mine } = reel;
  const pictured = stage === "drawing" || stage === "finishing";
  const screen = pictured && previews.length ? <ReelFrame><Rushes previews={previews} /></ReelFrame> : <ReelFrame dim><StyleStill style={style} /></ReelFrame>;
  return (
    <>
      <ReelLayout shape={pictured ? "wide" : undefined} screen={screen} title={story.title} status={statusOf(reel)}>
        {stage !== "queued" && <Progress {...reel} />}
        {pictured ? <Storyboard reel={reel} story={story} /> : <ScriptLines reel={reel} story={story} />}
      </ReelLayout>
      <ActionBar hint={mine ? "You can leave this page. The reel waits under Your reels." : undefined}>
        <Link href="/" className="ot-btn">Start another reel</Link>
      </ActionBar>
    </>
  );
};
