"use client";
import { useState } from "react";
import { awaitReel, canNotify, stopAwaiting, useAwaitedReels } from "@/lib/finish-notice";

export const NotifyButton = ({ reelId }: { reelId: string }) => {
  const awaited = useAwaitedReels().includes(reelId);
  const [refused, setRefused] = useState(false);
  if (!canNotify()) return null;
  const toggle = async () => { if (awaited) stopAwaiting(reelId); else setRefused(!(await awaitReel(reelId))); };
  return (
    <button type="button" className="ot-link" aria-pressed={awaited} onClick={toggle}>
      {refused ? "Notifications are off in this browser" : awaited ? "We’ll notify you. Keep this tab open" : "Notify me when it’s done"}
    </button>
  );
};
