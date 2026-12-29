/** Lets claim and keep run only for the pass Next read from this browser. */
import { ConvexError } from "convex/values";
import { passProof, sameProof } from "../lib/pass-proof.ts";
import { env, type MutationCtx } from "./_generated/server";

const NO_PASS = "This browser has no pass.";

export const assertPass = async (ctx: MutationCtx, visitor: string, proof: string) => {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new ConvexError("Sign in to keep your character.");
  if (!sameProof(proof, await passProof(env.TOWN_PASS_SECRET, identity.subject, visitor))) throw new ConvexError(NO_PASS);
};
