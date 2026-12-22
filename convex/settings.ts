import { v } from "convex/values";
import { STYLES } from "../render/src/style-names.ts";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { NARRATORS } from "./narrators";
import { currentOwner, signedInOwner } from "./owners";
import { narratorValidator, styleValidator } from "./validators";

const savedBy = (ctx: QueryCtx, owner: string) => ctx.db.query("settings").withIndex("by_owner", (q) => q.eq("owner", owner)).unique();

/** The style and narrator a new reel starts with. */
export const startingChoices = async (ctx: QueryCtx, owner: string) => {
  const saved = await savedBy(ctx, owner);
  return { style: saved?.style ?? STYLES[0], narrator: saved?.narrator ?? NARRATORS[0].id };
};

export const mine = query({
  args: { visitor: v.string() },
  handler: async (ctx, { visitor }) => startingChoices(ctx, await currentOwner(ctx, visitor)),
});

export const save = mutation({
  args: { style: v.optional(styleValidator), narrator: v.optional(narratorValidator) },
  handler: async (ctx, { style, narrator }) => {
    const owner = await signedInOwner(ctx, "Sign in to change your settings.");
    const before = await startingChoices(ctx, owner);
    const choices = { style: style ?? before.style, narrator: narrator ?? before.narrator };
    const saved = await savedBy(ctx, owner);
    if (saved) await ctx.db.patch("settings", saved._id, choices);
    else await ctx.db.insert("settings", { owner, ...choices });
  },
});
