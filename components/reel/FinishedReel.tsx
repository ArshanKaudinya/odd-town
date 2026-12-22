"use client";
import { useMutation } from "convex/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import { useAttempt } from "@/lib/attempt";
import { lineAt } from "@/lib/storyboard";
import { STYLE_CARDS } from "@/lib/styles";
import { usePlayback } from "@/lib/use-playback";
import { FPS } from "../../render/src/timing.ts";
import { Player } from "./Player";
import { ActionBar, ReelLayout } from "./ReelLayout";
import type { Reel, Story } from "./ReelView";
import { narratorName, ScriptLines } from "./ScriptLines";

const OUTCOME_SHOWN_MS = 2000;

const CopyLink = () => {
  const [label, setLabel] = useState("Copy link");
  const copy = async () => {
    const outcome = await navigator.clipboard.writeText(window.location.href).then(() => "Link copied", () => "Couldn’t copy the link");
    setLabel(outcome);
    setTimeout(() => setLabel("Copy link"), OUTCOME_SHOWN_MS);
  };
  return <button type="button" className="ot-link" onClick={copy}>{label}</button>;
};

export const FinishedReel = ({ reel, story, visitor }: { reel: Reel; story: Story; visitor: string }) => {
  const router = useRouter();
  const copy = useMutation(api.reels.copy);
  const { attempt, problem, busy } = useAttempt();
  const playback = usePlayback();
  const { mine, lineStarts } = reel;
  const seconds = reel.frames! / FPS;
  const length = `${Math.round(seconds)} seconds, ${STYLE_CARDS[reel.style].name}`;
  const reading = lineStarts && (playback.playing || playback.time > 0) ? lineAt(lineStarts, playback.time) : -1;
  return (
    <>
      <ReelLayout
        shape="player" screen={<Player src={reel.video!} poster={reel.poster!} seconds={seconds} playback={playback} />}
        title={story.title} status={mine ? `Finished. ${length}, read by ${narratorName(reel)}.` : length} alert={problem}
      >
        {mine && lineStarts ? (
          <section aria-labelledby="script">
            <div className="ot-meta"><h2 id="script" className="ot-head">Script</h2><span className="ot-small ot-soft">Pick a line to jump to it</span></div>
            <ol className="ot-lines is-seek">
              {story.lines.map(({ text }, i) => (
                <li key={i} className={i === reading ? "is-on" : undefined}><button type="button" className="ot-seek" onClick={() => playback.playFrom(lineStarts[i]!)}>{text}</button></li>
              ))}
            </ol>
          </section>
        ) : <ScriptLines reel={reel} story={story} />}
      </ReelLayout>
      <ActionBar links={
        <>
          <CopyLink />
          {mine && <button type="button" className="ot-link" disabled={busy} onClick={() => attempt(async () => router.push(`/reels/${await copy({ visitor, reelId: reel.id })}`))}>Reuse this script</button>}
          <Link href="/" className="ot-link">Start another reel</Link>
        </>
      }>
        <a className="ot-btn ot-btn--pop" href={reel.download!}>Download the reel</a>
      </ActionBar>
    </>
  );
};
