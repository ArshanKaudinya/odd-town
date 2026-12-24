"use client";
import { useQuery_experimental as useQueryState } from "convex/react";
import type { FunctionArgs, FunctionReference, FunctionReturnType } from "convex/server";

/** For an answer the page can do without: `instead` stands in for it if the query fails, where `useQuery` would take the page down. */
export const useQueryOr = <Query extends FunctionReference<"query">, Instead>(query: Query, args: FunctionArgs<Query> | "skip", instead: Instead): FunctionReturnType<Query> | Instead | undefined => {
  const state = useQueryState({ query, args });
  if (state.status === "error") return instead;
  return state.status === "success" ? state.data : undefined;
};
