"use client";
import { useMutation } from "convex/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/convex/_generated/api";
import { useAttempt } from "@/lib/attempt";
import type { FinishedCard } from "@/lib/finished-card";
import { lineAt } from "@/lib/storyboard";
import { subtitlesOf } from "@/lib/subtitles";
import { usePlayback, type Playback } from "@/lib/use-playback";
import { FPS } from "../../render/src/timing.ts";
import { Actions } from "./Actions";
import { removing } from "./endings";
import { LineBones } from "./LineBones";
import { Player } from "./Player";
import { ActionBar, ReelLayout } from "./ReelLayout";
import type { AtStage, Reel, Story } from "./ReelView";
import { ScriptLines } from "./ScriptLines";
import { ShareButton } from "./ShareButton";
import { finishedStatus, statusOf } from "./status";

export const cardOf = ({ style, video, poster, frames }: Reel, { title }: Story): FinishedCard =>
  ({ title, style, video: video!, cover: poster ?? undefined, seconds: frames! / FPS });

/** Safari starts a download a moment after the click, and fails if the file is gone by then. */
const KEEP_FILE_MS = 10_000;
const saveSubtitles = (title: string, text: string) => {
  const file = URL.createObjectURL(new Blob([text], { type: "application/x-subrip" }));
  Object.assign(document.createElement("a"), { href: file, download: `${title}.srt` }).click();
  setTimeout(() => URL.revokeObjectURL(file), KEEP_FILE_MS);
};

const SeekLines = ({ story, lineStarts, playback }: { story: Story; lineStarts: readonly number[]; playback: Playback }) => {
  const reading = playback.playing || playback.time > 0 ? lineAt(lineStarts, playback.time) : -1;
  return (
    <section aria-labelledby="script">
      <div className="ot-meta"><h2 id="script" className="ot-head">Script</h2><span className="ot-small ot-soft">Pick a line to jump to it</span></div>
      <ol className="ot-lines is-seek">
        {story.lines.map(({ text }, i) => (
          <li key={i} className={i === reading ? "is-on" : undefined}><button type="button" className="ot-seek" onClick={() => playback.playFrom(lineStarts[i]!)}>{text}</button></li>
        ))}
      </ol>
    </section>
  );
};

interface Finished {
  readonly card: FinishedCard;
  readonly arrived?: AtStage & { readonly story: Story };
  /** The rest of the page was asked for, and the answer was an error. */
  readonly isRestLost: boolean;
}

/** Plays from the card alone, so a reel can be watched before the rest of the page has arrived, and goes on playing when it does. */
export const FinishedReel = ({ card, arrived, isRestLost }: Finished) => {
  const router = useRouter();
  const copy = useMutation(api.reels.copy);
  const { attempt, problem, busy } = useAttempt();
  const playback = usePlayback();
  const { title, video, cover, seconds } = card;
  const { reel, story, visitor, onRemove } = arrived ?? {};
  const lineStarts = reel?.lineStarts;
  const openCopy = async () => router.push(`/reels/${await copy({ visitor: visitor!, reelId: reel!.id })}`);
  return (
    <>
      <ReelLayout
        shape="player" screen={<Player src={video} poster={cover} seconds={seconds} playback={playback} />}
        title={title} status={reel ? statusOf(reel) : finishedStatus(card)}
        alert={isRestLost ? "The script and the buttons for this reel didn’t load. You can still watch it. Reload the page to try again." : problem}
      >
        {isRestLost ? null : !reel || !story ? <section><div className="ot-meta"><h2 className="ot-head">Script</h2></div><LineBones /></section>
          : lineStarts ? <SeekLines story={story} lineStarts={lineStarts} playback={playback} />
          : <ScriptLines reel={reel} story={story} />}
      </ReelLayout>
      {!reel || !story ? <ActionBar /> : (
        <ActionBar links={
          <Actions disabled={busy} more={reel.mine ? [
            ...(lineStarts ? [{ name: "Save the subtitles", onChoose: () => saveSubtitles(title, subtitlesOf(story.lines.map(({ text }) => text), lineStarts, seconds)) }] : []),
            { name: "Reuse this script", onChoose: () => attempt(openCopy) },
            removing(reel.stage, () => attempt(onRemove!)),
          ] : []}>
            <ShareButton title={title} />
            <Link href="/" className="ot-link">Start another reel</Link>
          </Actions>
        }>
          <a className="ot-btn ot-btn--pop" href={reel.download!}>Download the reel</a>
        </ActionBar>
      )}
    </>
  );
};
