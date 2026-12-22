"use client";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import { useVisitor } from "@/lib/visitor";
import { Missing } from "../Missing";
import { FinishedReel } from "./FinishedReel";
import { ReelInStudio } from "./ReelInStudio";
import { ScriptEditor } from "./ScriptEditor";
import { UnmadeReel } from "./UnmadeReel";
import { UnwrittenReel } from "./UnwrittenReel";
import { WritingReel } from "./WritingReel";

export type Reel = NonNullable<FunctionReturnType<typeof api.reels.watch>>;
export type Story = NonNullable<Reel["story"]>;

export const ReelView = ({ address }: { address: string }) => {
  const visitor = useVisitor();
  const reel = useQuery(api.reels.watch, visitor ? { visitor, address } : "skip");
  if (reel === undefined || !visitor) return <main className="ot-page" aria-busy />;
  if (reel === null) return <Missing />;

  const { stage, story, mine } = reel;
  if (!story) return stage === "failed" ? <UnwrittenReel reel={reel} visitor={visitor} /> : <WritingReel reel={reel} />;
  if (stage === "script" && mine) return <ScriptEditor reel={reel} story={story} visitor={visitor} />;
  if (stage === "script" || stage === "failed") return <UnmadeReel reel={reel} story={story} visitor={visitor} />;
  if (stage === "done") return <FinishedReel reel={reel} story={story} visitor={visitor} />;
  return <ReelInStudio reel={reel} story={story} />;
};
