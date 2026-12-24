"use client";
import { useQuery_experimental as useQueryState } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { api } from "@/convex/_generated/api";
import { finishedCard } from "@/lib/finished-card";
import { useFramesDone } from "@/lib/progress";
import type { ReelCard } from "@/lib/reel-card";
import { tabTitle } from "@/lib/stages";
import { useFocusAfterChange } from "@/lib/use-focus-after-change";
import { useRemoveReel } from "@/lib/use-remove-reel";
import { useVisitor } from "@/lib/visitor";
import { Missing } from "../Missing";
import { cardOf, FinishedReel } from "./FinishedReel";
import { ReelInStudio } from "./ReelInStudio";
import { ReelSkeleton } from "./ReelSkeleton";
import { ScriptEditor } from "./ScriptEditor";
import { announcementOf } from "./status";
import { UnmadeReel } from "./UnmadeReel";
import { UnwrittenReel } from "./UnwrittenReel";
import { WritingReel } from "./WritingReel";

export type Reel = NonNullable<FunctionReturnType<typeof api.reels.watch>>;
export type Story = NonNullable<Reel["story"]>;
export interface AtStage { readonly reel: Reel; readonly visitor: string; readonly onRemove: () => Promise<void> }

const UnfinishedReel = (at: AtStage) => {
  const { stage, story, mine } = at.reel;
  if (!story) return stage === "failed" ? <UnwrittenReel {...at} /> : <WritingReel {...at} />;
  if (stage === "script" && mine) return <ScriptEditor {...at} story={story} />;
  if (stage === "script" || stage === "failed") return <UnmadeReel {...at} story={story} />;
  return <ReelInStudio {...at} story={story} />;
};

/** Next.js puts the title from the server back whenever it renders the route again, and renewing a session makes it do so. */
const TabTitle = ({ reel }: { reel: Reel }) => {
  const title = tabTitle({ ...reel, framesDone: useFramesDone(reel) });
  useLayoutEffect(() => {
    const observer = new MutationObserver(() => show());
    /** Its own change must not set it off again: a title with two spaces in a row never reads back as it was written. */
    const show = () => {
      if (document.title === title) return;
      document.title = title;
      observer.takeRecords();
    };
    show();
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [title]);
  return null;
};

/** The server looks up `card`, so that a finished reel is there with the page itself. Everything else comes with `watch`. */
export const ReelView = ({ address, card }: { address: string; card?: ReelCard | null }) => {
  const visitor = useVisitor();
  const router = useRouter();
  const removeReel = useRemoveReel();
  const playable = card && finishedCard(card);
  const watched = useQueryState({ query: api.reels.watch, args: visitor ? { visitor, address } : "skip", throwOnError: !playable });
  const reel = watched.status === "success" ? watched.data : undefined;
  const [leaving, setLeaving] = useState(false);
  useFocusAfterChange(reel?.stage);

  if (reel === null || (card === null && !reel)) return leaving ? <ReelSkeleton address={address} /> : <Missing />;
  const at = reel && visitor ? {
    reel, visitor,
    onRemove: async () => {
      setLeaving(true);
      try { await removeReel(visitor, reel.id); } catch (error) {
        setLeaving(false);
        throw error;
      }
      router.replace("/reels");
    },
  } : undefined;
  const story = reel?.story;
  const finished = !at ? playable : reel?.stage === "done" && story && cardOf(reel, story);
  return (
    <>
      {/* Outlives every stage below it, because a screen reader only follows a region that was there before. */}
      <p className="ot-hide" role="status">{reel && announcementOf(reel)}</p>
      {reel && <TabTitle reel={reel} />}
      {finished ? <FinishedReel card={finished} arrived={at && story && { ...at, story }} isRestLost={watched.status === "error"} /> : at ? <UnfinishedReel {...at} /> : <ReelSkeleton address={address} stage={card?.stage} />}
    </>
  );
};
