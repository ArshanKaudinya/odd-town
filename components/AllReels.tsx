"use client";
import { usePaginatedQuery } from "convex/react";
import Link from "next/link";
import { api } from "@/convex/_generated/api";
import { useFocusAfterChange } from "@/lib/use-focus-after-change";
import { useQueryOr } from "@/lib/use-query-or";
import { useVisitor } from "@/lib/visitor";
import { Notice } from "./Notice";
import { ReelShelf, ShelfSkeleton } from "./ReelShelf";
import { RemoveFromShelf } from "./RemoveFromShelf";

const PAGE = 24;

export const AllReels = () => {
  const visitor = useVisitor();
  const { results, status, loadMore } = usePaginatedQuery(api.reels.all, visitor ? { visitor } : "skip", { initialNumItems: PAGE });
  const recent = useQueryOr(api.reels.recent, visitor ? { visitor } : "skip", undefined);
  const reels = status === "LoadingFirstPage" ? recent : results;
  useFocusAfterChange(reels && String(reels.length));
  if (reels && !reels.length) return <Notice title="Your reels will wait here."><Link href="/" className="ot-btn ot-btn--pop">Make a reel</Link></Notice>;
  return (
    <main className="ot-wrap ot-plain" aria-busy={!reels}>
      <h1 tabIndex={-1}>Your reels</h1>
      {reels ? <ReelShelf reels={reels} beside={(reel) => visitor && <RemoveFromShelf reel={reel} visitor={visitor} />} /> : <ShelfSkeleton />}
      {(status === "CanLoadMore" || status === "LoadingMore") && <button type="button" className="ot-btn" disabled={status === "LoadingMore"} onClick={() => loadMore(PAGE)}>Show older reels</button>}
    </main>
  );
};
