"use client";
import { useRecentReels } from "@/lib/my-reels";
import { ReelShelf } from "./ReelShelf";

export const RecentReels = () => {
  const reels = useRecentReels();
  if (!reels?.length) return null;
  return (
    <section className="ot-wrap ot-mine" aria-labelledby="mine">
      <h2 id="mine" className="ot-head">Your reels</h2>
      <ReelShelf reels={reels} />
    </section>
  );
};
