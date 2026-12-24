import { ConvexError } from "convex/values";

/** What to tell the visitor when a request is refused. Without a connection a request waits instead, so anything unexplained went wrong on our side. */
export const problemOf = (error: unknown) =>
  error instanceof ConvexError && typeof error.data === "string" ? error.data : "Something went wrong on our side. Try again in a moment.";
