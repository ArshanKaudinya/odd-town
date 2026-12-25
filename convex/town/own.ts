/** Whose character is whose. */
import { ConvexError } from "convex/values";
import type { QueryCtx } from "../_generated/server";
import { currentOwner } from "../owners";

export const NO_CHARACTER = "Make your character first.";
export const ownedBy = (ctx: QueryCtx, owner: string) => ctx.db.query("townResidents").withIndex("by_owner", (q) => q.eq("owner", owner));
/** Whoever made several when that was possible has the first of them, and the others live on as neighbours. */
export const characterOf = (ctx: QueryCtx, owner: string) => ownedBy(ctx, owner).first();
/** The character that was made in a browser, whoever it belongs to by now. */
export const madeIn = (ctx: QueryCtx, browser: string) => ctx.db.query("townResidents").withIndex("by_browser", (q) => q.eq("browser", browser)).first();
export const ownCharacter = async (ctx: QueryCtx, visitor: string) => {
  const character = await characterOf(ctx, await currentOwner(ctx, visitor));
  if (!character) throw new ConvexError(NO_CHARACTER);
  return character;
};
