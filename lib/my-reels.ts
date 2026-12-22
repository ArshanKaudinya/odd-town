"use client";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import { useVisitor } from "./visitor";

export type ReelSummary = FunctionReturnType<typeof api.reels.recent>[number];

export const useRecentReels = () => {
  const visitor = useVisitor();
  return useQuery(api.reels.recent, visitor ? { visitor } : "skip");
};
