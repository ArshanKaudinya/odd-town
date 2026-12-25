/** People's own characters: one for each person, for good, and only that person says what it does. */
import { ConvexError, v } from "convex/values";
import { HOURS, LONGEST_JOB, LONGEST_LINE, LONGEST_WANT, nameProblem as problemWith, plainName } from "../../town/src/making.ts";
import { LONGEST_SIGN } from "../../town/src/house.ts";
import { deedCalled } from "../../town/src/deeds.ts";
import { onGround, plotId, plotOf, PLOTS, stretchAt } from "../../town/src/street.ts";
import { everybodyIn } from "../../town/src/town.ts";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import { action, internalMutation, internalQuery, mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { browserOwner, currentOwner, signedInOwner } from "../owners";
import { judgeWords } from "./judge";
import { allow, mayBeWritten } from "./limits";
import { removeEntry } from "./log";
import { houseChangeOf, houseOf, lookChangeOf, lookOf } from "./looks";
import { recordDone, timeNow, townAt } from "./record";
import { makingValidator, moodValidator, wordedOrderValidator, wordlessOrderValidator, type Making, type WordlessOrder } from "./shapes";
import { answerTo } from "./talk";

/** Scripts of ideas name people by their id, and models copy short ones better. */
const ID_LENGTH = 12;
/** For a while, people could have up to three. */
const MOST_FROM_BEFORE = 10;
const NAMES_FROM_BEFORE = 1000;
const NAME_TAKEN = "Somebody in town has that name already.";
const PLOT_TAKEN = "Somebody just took that plot. Pick another.";
const MOST_TRIES = 8;
/** Every page works out where everybody is, and a copy of the town has to fit in one document. */
const MOST_CHARACTERS = 400;
export const NO_CHARACTER = "Make your character first.";
const NOBODY_CALLED_THAT = "Nobody here goes by that name.";

const ownedBy = (ctx: QueryCtx, owner: string) => ctx.db.query("townResidents").withIndex("by_owner", (q) => q.eq("owner", owner));
/** Whoever made several when that was possible has the first of them, and the others live on as neighbours. */
export const characterOf = (ctx: QueryCtx, owner: string) => ownedBy(ctx, owner).first();
export const ownCharacter = async (ctx: QueryCtx, visitor: string) => {
  const character = await characterOf(ctx, await currentOwner(ctx, visitor));
  if (!character) throw new ConvexError(NO_CHARACTER);
  return character;
};
export const mine = query({
  args: { visitor: v.string() }, returns: v.union(v.null(), v.object({ id: v.string(), name: v.string(), home: v.string() })),
  handler: async (ctx, { visitor }) => {
    const character = await characterOf(ctx, await currentOwner(ctx, visitor));
    return character && { id: character.resident, name: character.name, home: character.home };
  },
});

const tidy = (text: string) => text.replace(/\s+/g, " ").trim();
const isTaken = async (ctx: QueryCtx, name: string) => {
  const plain = plainName(name);
  if (await ctx.db.query("townResidents").withIndex("by_plainName", (q) => q.eq("plainName", plain)).first()) return true;
  return (await ctx.db.query("townResidents").withIndex("by_plainName", (q) => q.eq("plainName", undefined)).take(NAMES_FROM_BEFORE)).some((one) => plainName(one.name) === plain);
};
/** What is wrong with a name, for a hint while somebody types. */
export const nameProblem = query({
  args: { name: v.string() }, returns: v.union(v.null(), v.string()),
  handler: async (ctx, { name }) => problemWith(tidy(name)) ?? ((await isTaken(ctx, tidy(name))) ? NAME_TAKEN : null),
});

const isBuiltOn = async (ctx: QueryCtx, home: string) => (await ctx.db.query("townResidents").withIndex("by_home", (q) => q.eq("home", home)).first()) !== null;
const furthestStretch = async (ctx: QueryCtx) => (await ctx.db.query("townResidents").withIndex("by_stretch").order("desc").first())?.stretch ?? 1;
/** The town is filled from its start, so that nobody lives alone at the far end. Which plot of a stretch it is, is luck, so that people who come together do not all want the same one. */
const freePlot = async (ctx: QueryCtx) => {
  for (let stretch = Math.max(1, (await furthestStretch(ctx)) - 1); ; stretch++) {
    const first = Math.floor(Math.random() * PLOTS);
    for (let i = 0; i < PLOTS; i++) { const home = plotId({ stretch, number: (first + i) % PLOTS }); if (!(await isBuiltOn(ctx, home))) return home; }
  }
};
const mayLiveHere = async (ctx: QueryCtx, owner: string, name: string) => {
  if (await characterOf(ctx, owner)) throw new ConvexError("You live here already. Everybody has one character, for good.");
  if (await isTaken(ctx, name)) throw new ConvexError(NAME_TAKEN);
};
/** Where a new character will live, if there can be one. */
export const findRoom = internalQuery({
  args: { owner: v.string(), name: v.string(), wanted: v.optional(v.string()) }, returns: v.string(),
  handler: async (ctx, { owner, name, wanted }) => {
    const problem = problemWith(name);
    if (problem) throw new ConvexError(problem);
    await mayLiveHere(ctx, owner, name);
    /** An idea may have given somebody on Main Street that name. */
    const town = await townAt(ctx, timeNow());
    if (town.settlers.length >= MOST_CHARACTERS) throw new ConvexError("Every house in town is taken. You can still watch.");
    if (everybodyIn(town).some((one) => plainName(one.name) === plainName(name))) throw new ConvexError(NAME_TAKEN);
    const free = await freePlot(ctx);
    if (!wanted) return free;
    const plot = plotOf(wanted);
    if (!plot || plot.stretch > plotOf(free)!.stretch + 1) throw new ConvexError("Nobody can build there yet.");
    if (await isBuiltOn(ctx, wanted)) throw new ConvexError(PLOT_TAKEN);
    return plotId(plot);
  },
});

export const wordsOf = (what: string, text: string, longest: number) => {
  const words = tidy(text);
  if (!words) throw new ConvexError(`${what} is missing.`);
  if (words.length > longest) throw new ConvexError(`${what} is too long. ${longest} letters at most.`);
  return words;
};
const signOf = (text: string) => (tidy(text) ? wordsOf("The sign", text, LONGEST_SIGN) : "");

export const create = action({
  args: { visitor: v.string(), making: makingValidator, /** A plot somebody picked, or none. */ home: v.optional(v.string()) },
  returns: v.object({ id: v.string(), home: v.string() }),
  handler: async (ctx, { visitor, making, home: wanted }): Promise<{ id: string; home: string }> => {
    const read: Making = { ...making, name: tidy(making.name), job: wordsOf("The job", making.job, LONGEST_JOB), want: wordsOf("What they want", making.want, LONGEST_WANT), house: { ...making.house, sign: signOf(making.house.sign) } };
    const owner = await ctx.runMutation(internal.town.characters.admit, { visitor });
    const findRoom = () => ctx.runQuery(internal.town.characters.findRoom, { owner, name: read.name, wanted });
    let home = await findRoom();
    await judgeWords(ctx, owner, [{ use: "name", text: read.name }, { use: "job", text: read.job }, { use: "want", text: read.want }, { use: "sign", text: read.house.sign }]);
    /** The judge takes seconds, and somebody else may have built there meanwhile. */
    for (let tries = 0; tries < MOST_TRIES; tries++) {
      const id = await ctx.runMutation(internal.town.characters.moveIn, { owner, making: read, home });
      if (id) return { id, home };
      home = await findRoom();
    }
    throw new ConvexError("So many people are moving in right now. Try again in a moment.");
  },
});
export const admit = internalMutation({
  args: { visitor: v.string() }, returns: v.string(),
  handler: async (ctx, { visitor }) => {
    const owner = await currentOwner(ctx, visitor);
    await allow(ctx, owner, "create");
    return owner;
  },
});
/** Returns nothing if the plot has just been taken. It reads as little as it can, because many may move in at once. */
export const moveIn = internalMutation({
  args: { owner: v.string(), making: makingValidator, home: v.string() }, returns: v.union(v.string(), v.null()),
  handler: async (ctx, { owner, making: { name, job, want, voice, rhythm, look, house }, home }) => {
    await mayLiveHere(ctx, owner, name);
    if (await isBuiltOn(ctx, home)) return null;
    const id = `r-${crypto.randomUUID().replaceAll("-", "").slice(0, ID_LENGTH)}`;
    await ctx.db.insert("townResidents", { owner, resident: id, name, plainName: plainName(name), home, stretch: plotOf(home)!.stretch });
    const [wakes, sleeps] = HOURS[rhythm];
    await recordDone(ctx, { kind: "arrival", resident: { id, name, job, voice, want, known: `They are new and they are the ${job}.`, house: houseOf(house), home, work: home, wakes, sleeps, look: lookOf(id, look) } });
    return id;
  },
});

const looksLikeAnId = (other: string) => /^[a-z0-9-]{1,24}$/.test(other);
const settled = async (ctx: QueryCtx, order: WordlessOrder): Promise<WordlessOrder> => {
  switch (order.do) {
    case "go": {
      if (!Number.isFinite(order.x) || !Number.isFinite(order.z) || stretchAt(order.x) > (await furthestStretch(ctx)) + 1) throw new ConvexError("Nobody can go there.");
      const { x, z } = onGround(order.x, order.z);
      return { do: "go", x, z };
    }
    case "meet": case "answer": if (!looksLikeAnId(order.other)) throw new ConvexError(NOBODY_CALLED_THAT); return order;
    case "deed":
      if (!deedCalled(order.deed)) throw new ConvexError("Nobody in town knows how to do that.");
      if (order.other !== undefined && !looksLikeAnId(order.other)) throw new ConvexError(NOBODY_CALLED_THAT);
      return order;
    case "wear": return { do: "wear", change: lookChangeOf(order.change) };
    case "build": return { do: "build", change: houseChangeOf(order.change) };
    case "vote": {
      const voting = (await ctx.db.query("townStory").first())?.voting;
      const time = timeNow();
      if (!voting || time < voting.from || time + 2 > voting.until) throw new ConvexError("There is nothing to decide right now.");
      if (!Number.isInteger(order.choice) || order.choice < 0 || order.choice >= voting.choices) throw new ConvexError("There is no such sign.");
      return order;
    }
    case "act": case "rest": return order;
  }
};
const recordedAt = v.object({ at: v.number() });
export const tell = mutation({
  args: { visitor: v.string(), order: wordlessOrderValidator }, returns: recordedAt,
  handler: async (ctx, { visitor, order }) => {
    const { owner, resident } = await ownCharacter(ctx, visitor);
    await allow(ctx, owner, order.do === "vote" ? "vote" : "order");
    const { at } = await recordDone(ctx, { kind: "order", who: resident, order: await settled(ctx, order) });
    return { at };
  },
});

export const say = action({
  args: { visitor: v.string(), text: v.string(), mood: moodValidator }, returns: recordedAt,
  handler: async (ctx, { visitor, text, mood }): Promise<{ at: number }> => {
    const line = wordsOf("The line", text, LONGEST_LINE);
    const { owner, who } = await ctx.runMutation(internal.town.characters.askToSpeak, { visitor });
    await judgeWords(ctx, owner, [{ use: "line", text: line }]);
    return ctx.runMutation(internal.town.characters.speak, { who, order: { do: "say", text: line, mood } });
  },
});
/** Somebody says something to somebody, who always has an answer. Both are heard in one scene. */
export const talk = action({
  args: { visitor: v.string(), other: v.string(), text: v.string(), mood: moodValidator }, returns: v.object({ at: v.number(), reply: v.string() }),
  handler: async (ctx, { visitor, other, text, mood }): Promise<{ at: number; reply: string }> => {
    const line = wordsOf("The line", text, LONGEST_LINE);
    const { owner, who, isWritten } = await ctx.runMutation(internal.town.characters.askToTalk, { visitor });
    /** Nobody waits for the judge first, and what the model costs is paid for either way. */
    const refusal = judgeWords(ctx, owner, [{ use: "line", text: line }]).then(() => undefined, (error: unknown) => error);
    const answer = await answerTo(ctx, { who, other, text: line, mood }, isWritten);
    const refused = await refusal;
    if (refused) throw refused;
    if (!answer) throw new ConvexError(NOBODY_CALLED_THAT);
    const { at } = await ctx.runMutation(internal.town.characters.speak, { who, order: { do: "talk", other, text: line, mood, ...answer } });
    return { at, reply: answer.reply };
  },
});
export const askToTalk = internalMutation({
  args: { visitor: v.string() }, returns: v.object({ owner: v.string(), who: v.string(), /** Whether a model may write the answer. */ isWritten: v.boolean() }),
  handler: async (ctx, { visitor }) => {
    const { owner, resident } = await ownCharacter(ctx, visitor);
    await allow(ctx, owner, "talk");
    return { owner, who: resident, isWritten: await mayBeWritten(ctx, owner) };
  },
});
/** An empty one takes the sign down. */
export const putUpSign = action({
  args: { visitor: v.string(), sign: v.string() }, returns: recordedAt,
  handler: async (ctx, { visitor, sign: typed }): Promise<{ at: number }> => {
    const sign = signOf(typed);
    const { owner, who } = await ctx.runMutation(internal.town.characters.askToSpeak, { visitor });
    await judgeWords(ctx, owner, [{ use: "sign", text: sign }]);
    return ctx.runMutation(internal.town.characters.speak, { who, order: { do: "build", change: { sign } } });
  },
});
export const askToSpeak = internalMutation({
  args: { visitor: v.string() }, returns: v.object({ owner: v.string(), who: v.string() }),
  handler: async (ctx, { visitor }) => {
    const { owner, resident } = await ownCharacter(ctx, visitor);
    await allow(ctx, owner, "say");
    return { owner, who: resident };
  },
});
export const rowOf = (ctx: QueryCtx, id: string) => ctx.db.query("townResidents").withIndex("by_resident", (q) => q.eq("resident", id)).unique();
export const speak = internalMutation({
  args: { who: v.string(), order: wordedOrderValidator }, returns: recordedAt,
  handler: async (ctx, { who, order }) => {
    if (!(await rowOf(ctx, who))) throw new ConvexError(NO_CHARACTER);
    const { at } = await recordDone(ctx, { kind: "order", who, order });
    return { at };
  },
});

/** The character made in this browser goes along when somebody signs in, unless their account has one. Then this browser keeps its own. */
export const claim = mutation({
  args: { visitor: v.string() }, returns: v.null(),
  handler: async (ctx, { visitor }) => {
    const owner = await signedInOwner(ctx, "Sign in to keep your character.");
    if (await characterOf(ctx, owner)) return null;
    for (const { _id } of await ownedBy(ctx, browserOwner(visitor)).take(MOST_FROM_BEFORE)) await ctx.db.patch("townResidents", _id, { owner });
    return null;
  },
});

/** By then, a copy has been made in which they are gone. */
const FORGOTTEN_AFTER_MS = 40 * 60_000;
const FORGOTTEN_AT_ONCE = 100;
export const removeCharacter = async (ctx: MutationCtx, { _id, resident }: Doc<"townResidents">) => {
  await ctx.db.delete("townResidents", _id);
  const suggestion = await ctx.db.query("townSuggestions").withIndex("by_by", (q) => q.eq("by", resident)).unique();
  if (suggestion) await ctx.db.delete("townSuggestions", suggestion._id);
  const { at } = await recordDone(ctx, { kind: "departure", who: resident });
  await ctx.scheduler.runAfter(FORGOTTEN_AFTER_MS, internal.town.characters.forget, { who: resident, left: at });
};
/** Takes what somebody said and did out of the record and the log, once the town no longer has to be worked out from it. */
export const forget = internalMutation({
  args: { who: v.string(), left: v.number() }, returns: v.null(),
  handler: async (ctx, { who, left }) => {
    const again = (after: number) => ctx.scheduler.runAfter(after, internal.town.characters.forget, { who, left });
    const copy = await ctx.db.query("townCopies").withIndex("by_at").order("desc").first();
    if (!copy || copy.at < left) { await again(FORGOTTEN_AFTER_MS); return null; }
    const events = await ctx.db.query("townEvents").withIndex("by_who", (q) => q.eq("who", who)).take(FORGOTTEN_AT_ONCE);
    for (const { _id } of events) await ctx.db.delete("townEvents", _id);
    const entries = await ctx.db.query("townLogPeople").withIndex("by_who_and_at", (q) => q.eq("who", who)).take(FORGOTTEN_AT_ONCE);
    for (const { logId } of entries) await removeEntry(ctx, logId);
    if (events.length === FORGOTTEN_AT_ONCE || entries.length === FORGOTTEN_AT_ONCE) await again(0);
    return null;
  },
});
/** For whoever runs the town, from the dashboard. */
export const evict = internalMutation({
  args: { id: v.string() }, returns: v.null(),
  handler: async (ctx, { id }) => { const row = await rowOf(ctx, id); if (row) await removeCharacter(ctx, row); return null; },
});
