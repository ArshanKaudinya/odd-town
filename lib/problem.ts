import { ConvexError } from "convex/values";
import type { Refusal } from "@/convex/town/limits";

const isRefusal = (data: unknown): data is Refusal => typeof data === "object" && data !== null && "waitMs" in data;
/** When somebody who did something too often may do it again. */
export const waitOf = (error: unknown) => (error instanceof ConvexError && isRefusal(error.data) ? error.data.waitMs : undefined);
/** What to tell the visitor when a request is refused. Without a connection a request waits instead, so anything unexplained went wrong on our side. */
export const problemOf = (error: unknown) => {
  const data: unknown = error instanceof ConvexError ? error.data : undefined;
  if (isRefusal(data)) return data.problem;
  return typeof data === "string" ? data : "Something went wrong on our side. Try again in a moment.";
};
