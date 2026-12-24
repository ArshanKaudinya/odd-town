/**
 * Who a reel belongs to: an account, or until someone signs in, the browser it was made in.
 * The prefix keeps the two apart, so a browser can never pass itself off as an account.
 */
import { ConvexError } from "convex/values";
import { env, type QueryCtx } from "./_generated/server";
import { accountIssuer } from "./issuers";

const BROWSER = "browser:";
const VISITOR = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export const browserOwner = (visitor: string) => {
  if (!VISITOR.test(visitor)) throw new ConvexError("This browser has no visitor token.");
  return `${BROWSER}${visitor}`;
};
export const isBrowser = (owner: string) => owner.startsWith(BROWSER);

/** The website and the connector sign the same people in under different issuers, so an account always goes by the website's. */
export const accountOwner = async (ctx: QueryCtx) => {
  const identity = await ctx.auth.getUserIdentity();
  return identity && `account:${accountIssuer(env.WORKOS_CLIENT_ID)}|${identity.subject}`;
};

export const signedInOwner = async (ctx: QueryCtx, refusal: string) => {
  const owner = await accountOwner(ctx);
  if (!owner) throw new ConvexError(refusal);
  return owner;
};

export const currentOwner = async (ctx: QueryCtx, visitor: string) => (await accountOwner(ctx)) ?? browserOwner(visitor);
