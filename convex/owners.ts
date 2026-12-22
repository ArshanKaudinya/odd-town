/**
 * Who a reel belongs to: an account, or until someone signs in, the browser it was made in.
 * The prefix keeps the two apart, so a browser can never pass itself off as an account.
 */
import { ConvexError } from "convex/values";
import type { QueryCtx } from "./_generated/server";

const VISITOR = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export const browserOwner = (visitor: string) => {
  if (!VISITOR.test(visitor)) throw new ConvexError("This browser has no visitor token.");
  return `browser:${visitor}`;
};

const accountOwner = async (ctx: QueryCtx) => {
  const identity = await ctx.auth.getUserIdentity();
  return identity && `account:${identity.tokenIdentifier}`;
};

export const signedInOwner = async (ctx: QueryCtx, refusal: string) => {
  const owner = await accountOwner(ctx);
  if (!owner) throw new ConvexError(refusal);
  return owner;
};

export const currentOwner = async (ctx: QueryCtx, visitor: string) => (await accountOwner(ctx)) ?? browserOwner(visitor);
