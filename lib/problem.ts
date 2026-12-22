import { ConvexError } from "convex/values";

/** What to tell the visitor when a request is refused. */
export const problemOf = (error: unknown) =>
  error instanceof ConvexError && typeof error.data === "string" ? error.data : "That didn’t go through. Check your connection and try again.";
