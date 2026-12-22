"use client";
import { usePaginatedQuery } from "convex/react";
import Link from "next/link";
import { api } from "@/convex/_generated/api";
import { useVisitor } from "@/lib/visitor";
import { Notice } from "./Notice";
import { ReelShelf } from "./ReelShelf";

const PAGE = 24;

export const AllReels = () => {
  const visitor = useVisitor();
  const { results, status, loadMore } = usePaginatedQuery(api.reels.all, visitor ? { visitor } : "skip", { initialNumItems: PAGE });
  if (status === "LoadingFirstPage") return <main aria-busy />;
  if (!results.length) return <Notice title="Your reels will wait here."><Link href="/" className="ot-btn ot-btn--pop">Make a reel</Link></Notice>;
  return (
    <main className="ot-wrap ot-plain">
      <h1>Your reels</h1>
      <ReelShelf reels={results} />
      {status !== "Exhausted" && <button type="button" className="ot-btn" disabled={status === "LoadingMore"} onClick={() => loadMore(PAGE)}>Show older reels</button>}
    </main>
  );
};
