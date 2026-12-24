"use client";
import { useQuery } from "convex/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { api } from "@/convex/_generated/api";
import { stopAwaiting, useAwaitedReels } from "@/lib/finish-notice";
import type { Stage } from "@/lib/stages";
import { useVisitor } from "@/lib/visitor";

const NEWS: Partial<Record<Stage, (title: string) => string>> = {
  done: (title) => `“${title}” is finished`,
  failed: (title) => `“${title}” needs another go`,
};

const AwaitedReel = ({ reelId }: { reelId: string }) => {
  const visitor = useVisitor();
  const router = useRouter();
  const reel = useQuery(api.reels.watch, visitor ? { visitor, address: reelId } : "skip");
  const news = reel && NEWS[reel.stage]?.(reel.title);
  const gone = reel === null;
  useEffect(() => {
    if (!news && !gone) return;
    stopAwaiting(reelId);
    if (!news) return;
    const notification = new Notification(news, { body: "Open it to see.", icon: "/apple-icon.png", tag: reelId });
    notification.onclick = () => {
      window.focus();
      router.push(`/reels/${reelId}`);
      notification.close();
    };
  }, [news, gone, reelId, router]);
  return null;
};

/** Follows the reels somebody wants to be notified about, whichever page they are on. */
export const FinishNotices = () => useAwaitedReels().map((reelId) => <AwaitedReel key={reelId} reelId={reelId} />);
