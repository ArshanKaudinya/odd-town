/** What people want to happen. A model writes it for the street and another look decides whether it may be shown; when no model can be asked, the town makes do with the words it knows. */
import { ConvexError, v, type Infer } from "convex/values";
import { z } from "zod";
import { HURRY } from "../../town/src/events.ts";
import { readDraft, readWritten, writtenDown } from "../../town/src/happening.ts";
import { intentIn } from "../../town/src/intent.ts";
import { LONGEST_WISH, plainName } from "../../town/src/making.ts";
import { nameFrom } from "../../town/src/residents.ts";
import { isSafe } from "../../town/src/safety.ts";
import { stretchAt } from "../../town/src/street.ts";
import { everybodyIn, ideasWaiting, MOST_IDEAS_AT_ONCE, readTown, type TownState } from "../../town/src/town.ts";
import { ensured, isRefused, plainReading, questionFor } from "../../town/src/wish.ts";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import { internalAction, internalMutation, internalQuery, mutation, query, type MutationCtx } from "../_generated/server";
import { currentOwner } from "../owners";
import { accountFor } from "../spending";
import { ask } from "../writer/ask";
import { ownCharacter, rowOf } from "./characters";
import { areFit, judgeScene, NOT_FOR_THE_STREET } from "./judge";
import { allow } from "./limits";
import { NOTICE, recordDone, timeNow, townAt, withDone } from "./record";
import { wishStageValidator, type Done } from "./shapes";

const PATIENCE_MS = 45_000;
/** Several times what a model usually writes. Every page has to fetch the latest of them. */
const LONGEST_DRAFT = 12_000;
/** Two rounds of everything that fits on the street, so that nobody waits much longer than two minutes. */
const MOST_IDEAS_WAITING = 2 * MOST_IDEAS_AT_ONCE;
const NO_WORDS_FOR_IT = "Nobody could work out how to act that. Say who is there and what happens to them.";

export const idsIn = (town: TownState) => everybodyIn(town).map(({ id }) => id);
/** Whether something is left of a draft once it is read, and nobody in it goes by the name of somebody else who lives here. */
export const isPlayable = (draft: string, town: TownState) => {
  try {
    const { newcomers, steps } = readWritten(draft, idsIn(town)).script;
    const [everybodys, peoples] = [everybodyIn(town), town.settlers].map((some) => new Set(some.map(({ name }) => plainName(name)))) as [Set<string>, Set<string>];
    return draft.length < LONGEST_DRAFT && !newcomers.some(({ id }) => everybodys.has(plainName(nameFrom(id)))) && !steps.some((step) => step.kind === "become" && step.name && peoples.has(plainName(step.name)));
  } catch { return false; }
};

const turnDown = (ctx: MutationCtx, { _id }: Doc<"townWishes">, stage: "refused" | "failed") => ctx.db.patch("townWishes", _id, { stage, text: undefined });
/** The town finds it a free spot and a free moment, so only the town knows where and when it starts. */
const putInLine = async (ctx: MutationCtx, { wishId, x }: { readonly wishId: Id<"townWishes">; readonly x: number }, done: Extract<Done, { kind: "idea" | "order" }>, town: TownState, plain?: boolean) => {
  const { eventId, at } = await recordDone(ctx, done);
  const scene = withDone(town, eventId, at, done).log.find(({ id }) => id === eventId);
  await ctx.db.patch("townWishes", wishId, { stage: "ready", text: undefined, eventId, startsAt: scene?.from ?? at + HURRY, x: scene?.x ?? x, plain });
};

export const send = mutation({
  args: { visitor: v.string(), text: v.string(), /** Where along the road the sender is looking. */ x: v.number() }, returns: v.id("townWishes"),
  handler: async (ctx, { visitor, text: typed, x }) => {
    const text = typed.trim().slice(0, LONGEST_WISH);
    if (!text) throw new ConvexError("Write what should happen first.");
    if (!Number.isFinite(x)) throw new ConvexError("That is not on the road.");
    if (!isSafe(text)) throw new ConvexError(NOT_FOR_THE_STREET);
    const { owner, resident: by } = await ownCharacter(ctx, visitor);
    const time = timeNow();
    const town = await townAt(ctx, time);
    const intent = intentIn(text, everybodyIn(town), by);
    /** What the town can play by itself costs nothing, so it is no more than an order. */
    if (intent) {
      await allow(ctx, owner, "order");
      const { deed, other, always } = intent;
      const wishId = await ctx.db.insert("townWishes", { owner, by, x, stage: "writing" });
      await putInLine(ctx, { wishId, x }, { kind: "order", who: by, order: { do: "deed", deed: deed.id, ...(other !== undefined && { other }), ...(always && { always }) } }, town);
      return wishId;
    }
    await allow(ctx, owner, "wish");
    if (ideasWaiting(town, time) >= MOST_IDEAS_WAITING) throw new ConvexError("The town is booked up for the next few minutes. Try again soon.");
    /** Somewhere without people, nobody could play it. */
    const place = town.settlers.some((one) => stretchAt(x) > 0 && one.home.startsWith(`plot-${stretchAt(x)}-`)) ? x : Math.min(60, Math.max(5, stretchAt(x) ? 30 : x));
    const wishId = await ctx.db.insert("townWishes", { owner, by, text, x: place, stage: "writing" });
    await ctx.scheduler.runAfter(0, internal.town.wishes.write, { wishId });
    return wishId;
  },
});

/** A wish and the town it is for, as text. */
export const toWrite = internalQuery({
  args: { wishId: v.id("townWishes"), at: v.number() }, returns: v.union(v.null(), v.object({ text: v.string(), x: v.number(), by: v.optional(v.string()), town: v.string() })),
  handler: async (ctx, { wishId, at }) => {
    const wish = await ctx.db.get("townWishes", wishId);
    return wish?.text ? { text: wish.text, x: wish.x, by: wish.by, town: JSON.stringify(await townAt(ctx, at)) } : null;
  },
});

/** The question describes the scene, and `readDraft` takes out whatever does not fit. One of which nothing is left counts as no answer. */
const sceneFor = (residents: readonly string[]) => z.record(z.string(), z.unknown()).refine((answer) => {
  if (isRefused(answer)) return true;
  try { return Boolean(readDraft(answer, residents)); } catch { return false; }
}, "nothing would happen on the street");
export const peopleOf = (town: TownState, ids: readonly string[]) => everybodyIn(town).filter(({ id }) => ids.includes(id)).map(({ id, name }) => ({ id, name, isSomebodys: town.settlers.some((one) => one.id === id) }));

/** `unwritten` ones are played as well as the town can by itself, and `failed` ones not at all, because nobody can say whether they are fit. */
const outcomeValidator = v.union(v.literal("ready"), v.literal("refused"), v.literal("unwritten"), v.literal("failed"));
export const write = internalAction({
  args: { wishId: v.id("townWishes") }, returns: v.null(),
  handler: async (ctx, { wishId }): Promise<null> => {
    /** Whoever has just moved in counts, too. */
    const at = timeNow() + NOTICE;
    const wish = await ctx.runQuery(internal.town.wishes.toWrite, { wishId, at });
    if (!wish) return null;
    const { text, x, by } = wish;
    const until = Date.now() + PATIENCE_MS;
    const settle = async (outcome: Infer<typeof outcomeValidator>, draft?: string) => { await ctx.runMutation(internal.town.wishes.settle, { wishId, outcome, draft }); return null; };
    /** Writers and scenes go wrong more often than people do, so only a wish that is unfit itself is refused. */
    const doubt = async (reason: string) => {
      const outcome = await areFit(ctx, [{ use: "wish", text }]).then((isFit) => (isFit ? "unwritten" as const : "refused" as const), () => "failed" as const);
      console.info(`a wish was ${outcome}:`, reason);
      return await settle(outcome);
    };
    try {
      const town = readTown(wish.town);
      const account = accountFor(ctx, "town");
      const residents = idsIn(town);
      const written = await ask(account, { system: "You write short scenes for a live cartoon street that is suitable for all ages.", content: questionFor(text, town, at, x, by), answer: sceneFor(residents), isDescribed: true, until });
      if (isRefused(written)) return await doubt("a writer would not write this one");
      const draft = writtenDown(ensured(written, text, town, by), residents);
      const scene = readWritten(draft, residents);
      const { fine, reason } = await judgeScene(account, { wish: text, by, people: peopleOf(town, scene.script.cast), scene }, until);
      return await (fine ? settle("ready", draft) : doubt(reason));
    } catch (error) {
      console.warn(wishId, "no model wrote this one:", error instanceof Error ? error.message : error);
      return await settle("unwritten");
    }
  },
});
export const settle = internalMutation({
  args: { wishId: v.id("townWishes"), outcome: outcomeValidator, draft: v.optional(v.string()) }, returns: v.null(),
  handler: async (ctx, { wishId, outcome, draft }) => {
    const wish = await ctx.db.get("townWishes", wishId);
    if (wish?.stage !== "writing" || !wish.text) return null;
    const { text, x, by } = wish;
    if (outcome === "refused" || outcome === "failed") { await turnDown(ctx, wish, outcome); return null; }
    /** Those sent just before ideas needed a character are nobody's, and somebody may have been thrown out since. */
    if (!by || !(await rowOf(ctx, by))) { await turnDown(ctx, wish, "failed"); return null; }
    const town = await townAt(ctx, timeNow());
    const isWritten = outcome === "ready" && draft !== undefined && isPlayable(draft, town);
    const played = isWritten ? draft : writtenDown(plainReading(text, town, town.time, x, by), idsIn(town));
    if (isWritten || isPlayable(played, town)) await putInLine(ctx, { wishId, x }, { kind: "idea", draft: played, x, by }, town, !isWritten);
    else await turnDown(ctx, wish, "failed");
    return null;
  },
});

/** How the sender's last idea is doing. */
export const mine = query({
  args: { visitor: v.string() },
  returns: v.union(v.null(), v.object({ id: v.id("townWishes"), stage: wishStageValidator, problem: v.optional(v.string()), eventId: v.optional(v.id("townEvents")), startsAt: v.optional(v.number()), plain: v.optional(v.boolean()), x: v.number() })),
  handler: async (ctx, { visitor }) => {
    const owner = await currentOwner(ctx, visitor);
    const wish = await ctx.db.query("townWishes").withIndex("by_owner", (q) => q.eq("owner", owner)).order("desc").first();
    if (!wish) return null;
    const { _id: id, stage, eventId, startsAt, plain, x } = wish;
    return { id, stage, eventId, startsAt, plain, x, ...(stage === "refused" && { problem: NOT_FOR_THE_STREET }), ...(stage === "failed" && { problem: NO_WORDS_FOR_IT }) };
  },
});
