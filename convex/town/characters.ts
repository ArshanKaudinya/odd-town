/** People's own characters: one for each person, for good, and only that person says what it does. */
import { ConvexError, v, type Infer } from "convex/values";
import { HOURS, LONGEST_JOB, LONGEST_WANT, nameProblem as problemWith, plainName } from "../../town/src/making.ts";
import { LONGEST_SIGN } from "../../town/src/house.ts";
import { chatCalled } from "../../town/src/chats.ts";
import { deedCalled } from "../../town/src/deeds.ts";
import { dayOf } from "../../town/src/clock.ts";
import { jobCalled, stepsOf } from "../../town/src/odd-jobs.ts";
import { isCounted } from "../../town/src/occasions.ts";
import { readRoom } from "../../town/src/room.ts";
import { socksOn } from "../../town/src/socks.ts";
import { isPossible } from "../../town/src/sprint.ts";
import { believed, plotId, plotOf, PLOTS, stretchAt, type Ground } from "../../town/src/street.ts";
import { everybodyIn } from "../../town/src/town.ts";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import { action, internalMutation, internalQuery, mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { browserOwner, currentOwner, isBrowser, signedInOwner } from "../owners";
import { assertPass } from "../pass";
import { judgeWords } from "./judge";
import { allow } from "./limits";
import { removeEntry } from "./log";
import { houseChangeOf, houseOf, lookChangeOf, lookOf } from "./looks";
import { characterOf, madeIn, NO_CHARACTER, ownCharacter, ownedBy } from "./own";
import { NOTICE, recordDone, timeNow, townAt } from "./record";
import { makingValidator, orderValidator, spotValidator, type Making, type SentOrder } from "./shapes";
import { forgetWalker, stoodOf } from "./walkers";

const ID_LENGTH = 12;
/** For a while, people could have up to three. */
const MOST_FROM_BEFORE = 10;
const NAMES_FROM_BEFORE = 1000;
const NAME_TAKEN = "Somebody in town has that name already.";
const PLOT_TAKEN = "Somebody just took that plot. Pick another.";
const MOST_TRIES = 8;
/** Every page works out where everybody is, and a copy of the town has to fit in one document. */
const MOST_CHARACTERS = 400;
const NOBODY_CALLED_THAT = "Nobody here goes by that name.";

const cardValidator = v.object({ id: v.string(), name: v.string(), home: v.string() });
export const mine = query({
  args: { visitor: v.string() }, returns: v.union(v.null(), cardValidator),
  handler: async (ctx, { visitor }) => {
    const character = await characterOf(ctx, await currentOwner(ctx, visitor));
    return character && cardOf(character);
  },
});

const cardOf = ({ resident, name, home }: Doc<"townResidents">) => ({ id: resident, name, home });
/** The character of this browser that they do not play just now: it went into an account that is signed out, or their account has one as well. */
const otherOne = async (ctx: QueryCtx, visitor: string) => {
  const [owner, browser] = [await currentOwner(ctx, visitor), browserOwner(visitor)];
  if (!isBrowser(owner)) return (await characterOf(ctx, owner)) && characterOf(ctx, browser);
  return (await characterOf(ctx, browser)) ? null : madeIn(ctx, browser);
};
export const other = query({
  args: { visitor: v.string() }, returns: v.union(v.null(), cardValidator),
  handler: async (ctx, { visitor }) => { const found = await otherOne(ctx, visitor); return found && cardOf(found); },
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
const mayLiveHere = async (ctx: QueryCtx, { owner, browser }: Newcomer, name: string) => {
  if (await characterOf(ctx, owner)) throw new ConvexError("You live here already. Everybody has one character, for good.");
  if (isBrowser(owner) && (await madeIn(ctx, browser))) throw new ConvexError("You live here already. Sign in to be yourself again.");
  if (await isTaken(ctx, name)) throw new ConvexError(NAME_TAKEN);
};
/** Whoever makes a character, and in which browser. Without an account the two are the same. */
const newcomerFields = { owner: v.string(), browser: v.string() };
type Newcomer = Infer<typeof newcomerValidator>;
const newcomerValidator = v.object(newcomerFields);
/** Where a new character will live, if there can be one. */
export const findRoom = internalQuery({
  args: { ...newcomerFields, name: v.string(), wanted: v.optional(v.string()) }, returns: v.string(),
  handler: async (ctx, { owner, browser, name, wanted }) => {
    const problem = problemWith(name);
    if (problem) throw new ConvexError(problem);
    await mayLiveHere(ctx, { owner, browser }, name);
    /** Somebody on Main Street may go by that name by now. */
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

const wordsOf = (what: string, text: string, longest: number) => {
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
    const newcomer = await ctx.runMutation(internal.town.characters.admit, { visitor });
    const findRoom = () => ctx.runQuery(internal.town.characters.findRoom, { ...newcomer, name: read.name, wanted });
    let home = await findRoom();
    await judgeWords(ctx, newcomer.owner, [{ use: "name", text: read.name }, { use: "job", text: read.job }, { use: "want", text: read.want }, { use: "sign", text: read.house.sign }]);
    /** The judge takes seconds, and somebody else may have built there meanwhile. */
    for (let tries = 0; tries < MOST_TRIES; tries++) {
      const id = await ctx.runMutation(internal.town.characters.moveIn, { ...newcomer, making: read, home });
      if (id) return { id, home };
      home = await findRoom();
    }
    throw new ConvexError("So many people are moving in right now. Try again in a moment.");
  },
});
export const admit = internalMutation({
  args: { visitor: v.string() }, returns: newcomerValidator,
  handler: async (ctx, { visitor }) => {
    const owner = await currentOwner(ctx, visitor);
    await allow(ctx, owner, "create");
    return { owner, browser: browserOwner(visitor) };
  },
});
/** Returns nothing if the plot has just been taken. It reads as little as it can, because many may move in at once. */
export const moveIn = internalMutation({
  args: { ...newcomerFields, making: makingValidator, home: v.string() }, returns: v.union(v.string(), v.null()),
  handler: async (ctx, { owner, browser, making: { name, job, want, voice, rhythm, look, house }, home }) => {
    await mayLiveHere(ctx, { owner, browser }, name);
    if (await isBuiltOn(ctx, home)) return null;
    const id = `r-${crypto.randomUUID().replaceAll("-", "").slice(0, ID_LENGTH)}`;
    await ctx.db.insert("townResidents", { owner, browser, resident: id, name, plainName: plainName(name), home, stretch: plotOf(home)!.stretch });
    const [wakes, sleeps] = HOURS[rhythm];
    await recordDone(ctx, { kind: "arrival", resident: { id, name, job, voice, want, known: `They are new and they are the ${job}.`, house: houseOf(house), home, work: home, wakes, sleeps, look: lookOf(id, look) } });
    return id;
  },
});

const looksLikeAnId = (other: string) => /^[a-z0-9-]{1,24}$/.test(other);
const standable = async (ctx: QueryCtx, { x: along, z: out, beside: stretch }: Ground): Promise<Ground> => {
  if (!Number.isFinite(along) || !Number.isFinite(out) || (stretch ?? stretchAt(along)) > (await furthestStretch(ctx)) + 1) throw new ConvexError("Nobody can go there.");
  const { x, z, beside } = believed({ x: along, z: out, beside: stretch });
  return { x, z, ...(beside !== undefined && { beside }) };
};
const settled = async (ctx: QueryCtx, order: SentOrder): Promise<SentOrder> => {
  switch (order.do) {
    case "go": return { do: "go", ...(await standable(ctx, order)) };
    case "answer": if (!looksLikeAnId(order.other)) throw new ConvexError(NOBODY_CALLED_THAT); return order;
    case "deed":
      if (!deedCalled(order.deed)) throw new ConvexError("Nobody in town knows how to do that.");
      if (order.other !== undefined && !looksLikeAnId(order.other)) throw new ConvexError(NOBODY_CALLED_THAT);
      return order;
    case "chat": if (!chatCalled(order.chat)) throw new ConvexError("Nobody in town would know what to say to that."); if (!looksLikeAnId(order.other)) throw new ConvexError(NOBODY_CALLED_THAT); return order;
    case "wear": return { do: "wear", change: lookChangeOf(order.change) };
    case "build": return { do: "build", change: houseChangeOf(order.change) };
    case "vote": {
      const voting = (await ctx.db.query("townStory").first())?.voting;
      const time = timeNow();
      if (!voting || time < voting.from || time + 2 > voting.until) throw new ConvexError("There is nothing to decide right now.");
      if (!Number.isInteger(order.choice) || order.choice < 0 || order.choice >= voting.choices) throw new ConvexError("There is no such sign.");
      return order;
    }
    case "sprint": if (!isPossible(order.seconds)) throw new ConvexError("Nobody has ever been that fast."); return order;
    case "sock": if (order.day !== dayOf(timeNow()) || !socksOn(order.day).some(({ nth }) => nth === order.nth)) throw new ConvexError("That sock has gone. There are new ones every day."); return order;
    case "job": { const job = jobCalled(order.job); if (!job || !Number.isInteger(order.step) || order.step < 0 || order.step >= stepsOf(job).length) throw new ConvexError("Nobody has asked for that."); return order; }
    case "caught": if (!isCounted(order, timeNow())) throw new ConvexError("That is over."); return order;
    case "furnish": { const room = readRoom(order.room); return { do: "furnish", room: { ...room, pieces: [...room.pieces] } }; }
    case "buy": case "acquire": case "rest": return order;
  }
};
const recordedAt = v.object({ at: v.number() });
/** Walks, deeds, chats and the rest cost nothing, so they share one limit. */
export const tell = mutation({
  args: { visitor: v.string(), order: orderValidator, /** Where their page has them. */ from: v.optional(spotValidator) }, returns: recordedAt,
  handler: async (ctx, { visitor, order, from }) => {
    const { owner, resident } = await ownCharacter(ctx, visitor);
    await allow(ctx, owner, order.do === "vote" ? "vote" : "order");
    const own = from && { who: resident, ...(await standable(ctx, from)), left: timeNow() + NOTICE };
    const other = own && "other" in order && order.other !== undefined && order.other !== resident ? await stoodOf(ctx, order.other) : undefined;
    const { at } = await recordDone(ctx, { kind: "order", who: resident, order: await settled(ctx, order), ...(own && { stood: [own, ...(other ? [other] : [])] }) });
    return { at };
  },
});

/** An empty one takes the sign down. */
export const putUpSign = action({
  args: { visitor: v.string(), sign: v.string() }, returns: recordedAt,
  handler: async (ctx, { visitor, sign: typed }): Promise<{ at: number }> => {
    const sign = signOf(typed);
    const { owner, who } = await ctx.runMutation(internal.town.characters.askForSign, { visitor });
    await judgeWords(ctx, owner, [{ use: "sign", text: sign }]);
    return ctx.runMutation(internal.town.characters.changeSign, { who, sign });
  },
});
export const askForSign = internalMutation({
  args: { visitor: v.string() }, returns: v.object({ owner: v.string(), who: v.string() }),
  handler: async (ctx, { visitor }) => {
    const { owner, resident } = await ownCharacter(ctx, visitor);
    await allow(ctx, owner, "sign");
    return { owner, who: resident };
  },
});
const rowOf = (ctx: QueryCtx, id: string) => ctx.db.query("townResidents").withIndex("by_resident", (q) => q.eq("resident", id)).unique();
export const changeSign = internalMutation({
  args: { who: v.string(), sign: v.string() }, returns: recordedAt,
  handler: async (ctx, { who, sign }) => {
    if (!(await rowOf(ctx, who))) throw new ConvexError(NO_CHARACTER);
    const { at } = await recordDone(ctx, { kind: "order", who, order: { do: "build", change: { sign } } });
    return { at };
  },
});

/** The character made in this browser goes along when somebody signs in, unless their account has one. Then they say who stays, with `keep`. */
export const claim = mutation({
  args: { visitor: v.string(), proof: v.string() }, returns: v.null(),
  handler: async (ctx, { visitor, proof }) => {
    const owner = await signedInOwner(ctx, "Sign in to keep your character.");
    await assertPass(ctx, visitor, proof);
    const [own, browser] = [await characterOf(ctx, owner), browserOwner(visitor)];
    if (own) { if (!own.browser) await ctx.db.patch("townResidents", own._id, { browser }); return null; }
    for (const { _id } of await ownedBy(ctx, browser).take(MOST_FROM_BEFORE)) await ctx.db.patch("townResidents", _id, { owner, browser });
    return null;
  },
});
/** Nobody has two houses: of the one in their account and the one of this browser, the other moves out for good. */
export const keep = mutation({
  args: { visitor: v.string(), id: v.string(), proof: v.string() }, returns: v.null(),
  handler: async (ctx, { visitor, id, proof }) => {
    const owner = await signedInOwner(ctx, "Sign in to choose who stays.");
    await assertPass(ctx, visitor, proof);
    const both = [await characterOf(ctx, owner), await characterOf(ctx, browserOwner(visitor))];
    const [stays, leaves] = both[0]?.resident === id ? both : both.toReversed();
    if (!stays || !leaves || stays.resident !== id) throw new ConvexError("Only one of them lives here.");
    await removeCharacter(ctx, leaves);
    await ctx.db.patch("townResidents", stays._id, { owner, browser: browserOwner(visitor) });
    return null;
  },
});

/** By then, a copy has been made in which they are gone. */
const FORGOTTEN_AFTER_MS = 40 * 60_000;
/** By then, every page that is still open has heard that somebody left. */
const HEARD_BY_ALL_AFTER_MS = 24 * 3600 * 1000;
const FORGOTTEN_AT_ONCE = 100;
export const removeCharacter = async (ctx: MutationCtx, { _id, resident }: Doc<"townResidents">) => {
  await ctx.db.delete("townResidents", _id);
  await forgetWalker(ctx, resident);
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
    /** Pages that open with an older copy, or that nobody has looked at for hours, have yet to hear that they left. */
    for (const { _id, done } of events) if (done.kind !== "departure") await ctx.db.delete("townEvents", _id);
    const entries = await ctx.db.query("townLogPeople").withIndex("by_who_and_at", (q) => q.eq("who", who)).take(FORGOTTEN_AT_ONCE);
    for (const { logId } of entries) await removeEntry(ctx, logId);
    if (events.length === FORGOTTEN_AT_ONCE || entries.length === FORGOTTEN_AT_ONCE) await again(0);
    else await ctx.scheduler.runAfter(HEARD_BY_ALL_AFTER_MS, internal.town.characters.forgetDeparture, { who });
    return null;
  },
});
export const forgetDeparture = internalMutation({
  args: { who: v.string() }, returns: v.null(),
  handler: async (ctx, { who }) => { for (const { _id } of await ctx.db.query("townEvents").withIndex("by_who", (q) => q.eq("who", who)).collect()) await ctx.db.delete("townEvents", _id); return null; },
});
/** For whoever runs the town, from the dashboard. */
export const evict = internalMutation({
  args: { id: v.string() }, returns: v.null(),
  handler: async (ctx, { id }) => { const row = await rowOf(ctx, id); if (row) await removeCharacter(ctx, row); return null; },
});
