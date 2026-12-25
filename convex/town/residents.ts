/** Pages of the release of 2026-12-25 ask this while they draw, and would break without an answer before they can reload. Delete it with the next release. */
import { v } from "convex/values";
import { query } from "../_generated/server";

export const mine = query({ args: { visitor: v.string() }, returns: v.array(v.object({ id: v.string(), name: v.string(), home: v.string() })), handler: async () => [] });
