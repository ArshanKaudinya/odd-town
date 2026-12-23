/// <reference types="vite/client" />
import actionRetrier from "@convex-dev/action-retrier/test";
import r2 from "@convex-dev/r2/test";
import rateLimiter from "@convex-dev/rate-limiter/test";
import workpool from "@convex-dev/workpool/test";
import { convexTest } from "convex-test";
import { beforeEach, expect, test, vi } from "vitest";
import { SAMPLES } from "../render/src/samples.ts";
import { wordsOf } from "../render/src/story-spec.ts";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { USUAL_OPTIONS } from "./options";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const ADA = "11111111-1111-4111-8111-111111111111";
const BOB = "22222222-2222-4222-8222-222222222222";
const story = SAMPLES["cats-and-tables"];
const asWritten = story.lines.map(({ text }, from) => ({ text, from }));

const script = { source: "idea" as const, leftOut: false, title: story.title, lines: story.lines.map(({ text }) => ({ text, picture: "A cat, looking on." })) };
type Site = Pick<ReturnType<typeof convexTest<typeof schema.tables>>, "mutation" | "query">;
/** Reports every step of the writing as finished, without asking a model. */
const write = async (site: Site, reelId: Id<"reels">, notes: { script: typeof script | (Omit<typeof script, "source"> & { source: "script" }) } = { script }) => {
  const taken: string[] = [];
  for (let reel = await site.query(internal.reels.read, { reelId }); reel?.writing; reel = await site.query(internal.reels.read, { reelId })) {
    const { step, plan } = reel.writing;
    taken.push(step);
    await site.mutation(internal.writing.stepWritten, { reelId, step, notes, story: step === plan.at(-1) ? story : undefined });
  }
  return taken;
};
const failWriting = (site: Site, reelId: Id<"reels">) =>
  site.mutation(internal.writing.writeStepEnded, { workId: "work" as never, context: { reelId, step: "draft", notes: { angle: "The cat is a scientist." } }, result: { kind: "failed", error: "stuck" } });
const asReviewed = async (site: Site, reelId: Id<"reels">, changes: string[]) => {
  const { review } = (await site.query(internal.reels.read, { reelId }))!;
  await site.mutation(internal.studio.roundReviewed, { reelId, round: review!.round, story, changes });
};

const setUp = async () => {
  const site = convexTest(schema, modules);
  rateLimiter.register(site);
  r2.register(site);
  actionRetrier.register(site, "r2/actionRetrier");
  for (const pool of ["writers", "reviewers", "studio"]) workpool.register(site, pool);
  const ada = site.withIdentity({ subject: "user_ada", tokenIdentifier: "https://api.workos.com/|user_ada" });
  const bob = site.withIdentity({ subject: "user_bob", tokenIdentifier: "https://api.workos.com/|user_bob" });
  const scripted = async (who: typeof site | typeof ada, visitor: string) => {
    const reelId = await who.mutation(api.reels.create, { visitor, idea: "Why cats knock things over", style: "blocky-toon" });
    await write(site, reelId);
    return reelId;
  };
  return { site, ada, bob, scripted };
};
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("CONVEX_SITE_URL", "https://example.test");
  vi.stubEnv("WORKOS_CLIENT_ID", "client_test");
  for (const name of ["R2_BUCKET", "R2_ENDPOINT", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY"]) vi.stubEnv(name, "test");
});

test("anyone can get a script, but only an account can make the reel", async () => {
  const { site, scripted } = await setUp();
  const reelId = await scripted(site, ADA);
  await expect(site.mutation(api.reels.make, { visitor: ADA, reelId })).rejects.toThrow("Sign in to make the reel.");
  expect(await site.query(api.reels.watch, { visitor: ADA, address: reelId })).toMatchObject({ mine: true, stage: "script" });
});

test("signing in brings this browser's reels along, and nobody else's", async () => {
  const { site, ada, scripted } = await setUp();
  const [hers, his] = [await scripted(site, ADA), await scripted(site, BOB)];
  expect(await ada.mutation(api.reels.claim, { visitor: ADA })).toBe(false);
  expect((await ada.query(api.reels.recent, { visitor: ADA })).map(({ id }) => id)).toEqual([hers]);
  expect((await site.query(api.reels.recent, { visitor: BOB })).map(({ id }) => id)).toEqual([his]);
  await ada.mutation(api.reels.make, { visitor: ADA, reelId: hers });
  expect(await ada.query(api.reels.watch, { visitor: ADA, address: hers })).toMatchObject({ stage: "reviewing" });
});

test("a reel in an account is out of reach for the browser it came from and for other accounts", async () => {
  const { site, ada, bob, scripted } = await setUp();
  const reelId = await scripted(site, ADA);
  await ada.mutation(api.reels.claim, { visitor: ADA });
  for (const stranger of [site, bob]) {
    expect(await stranger.query(api.reels.watch, { visitor: ADA, address: reelId })).toMatchObject({ mine: false });
    await expect(stranger.mutation(api.reels.saveScript, { visitor: ADA, reelId, lines: asWritten })).rejects.toThrow("belongs to someone else");
    await expect(stranger.mutation(api.reels.rewrite, { visitor: ADA, reelId })).rejects.toThrow("belongs to someone else");
    await expect(stranger.mutation(api.reels.copy, { visitor: ADA, reelId })).rejects.toThrow("belongs to someone else");
  }
  await expect(bob.mutation(api.reels.make, { visitor: ADA, reelId })).rejects.toThrow("belongs to someone else");
});

test("an account's name does not work as a browser token", async () => {
  const { site } = await setUp();
  for (const visitor of ["account:https://api.workos.com/|user_ada", "https://api.workos.com/|user_ada", ""])
    await expect(site.query(api.reels.recent, { visitor })).rejects.toThrow("no visitor token");
});

test("the reel allowance follows the account, not the browser", async () => {
  const { ada, bob, scripted } = await setUp();
  const makeFrom = async (who: typeof ada, visitor: string) => who.mutation(api.reels.make, { visitor, reelId: await scripted(who, visitor) });
  await makeFrom(ada, ADA);
  await makeFrom(ada, ADA);
  await makeFrom(ada, BOB);
  await expect(makeFrom(ada, crypto.randomUUID())).rejects.toThrow("used today’s reels");
  await makeFrom(bob, ADA);
});

test("lines can be reworded, added and removed", async () => {
  const { site, scripted } = await setUp();
  const reelId = await scripted(site, ADA);
  const lines = [{ text: "  Your   cat has a plan. ", from: 0 }, ...asWritten.slice(1, -1), { text: "And it involves you.", from: asWritten.length - 2 }];
  await site.mutation(api.reels.saveScript, { visitor: ADA, reelId, lines });
  const saved = (await site.query(api.reels.watch, { visitor: ADA, address: reelId }))!.story!.lines;
  expect(saved.map(({ text }) => text)).toEqual(lines.map(({ text }) => wordsOf(text).join(" ")));
  const filmed = (await site.run((ctx) => ctx.db.get("reels", reelId)))!.story!.lines;
  expect(filmed.at(-1)!.shots[0]!.place).toBe(story.lines.at(-2)!.shots[0]!.place);
});

test("a script that cannot be filmed is refused and the old one stays", async () => {
  const { site, scripted } = await setUp();
  const reelId = await scripted(site, ADA);
  const save = (lines: { text: string; from: number }[]) => site.mutation(api.reels.saveScript, { visitor: ADA, reelId, lines });
  await expect(save([])).rejects.toThrow();
  await expect(save([{ text: "", from: 0 }, ...asWritten.slice(1)])).rejects.toThrow();
  await expect(save([...asWritten, { text: "From nowhere.", from: 99 }])).rejects.toThrow("Reload the page");
  expect((await site.query(api.reels.watch, { visitor: ADA, address: reelId }))!.story).toEqual({ title: story.title, lines: story.lines.map(({ text }) => ({ text })) });
});

test("a script that failed can be tried again with new wording", async () => {
  const { site } = await setUp();
  const reelId = await site.mutation(api.reels.create, { visitor: ADA, idea: "Something odd", style: "blocky-toon" });
  await failWriting(site, reelId);
  expect((await site.query(api.reels.watch, { visitor: ADA, address: reelId }))!.forOwner!.problem).toMatch(/got stuck/);
  await site.mutation(api.reels.rewrite, { visitor: ADA, reelId, idea: "Something clearer" });
  expect(await site.query(api.reels.watch, { visitor: ADA, address: reelId })).toMatchObject({ forOwner: { idea: "Something clearer" }, stage: "writing" });
});

test("a script the writers have no requests left for keeps its place and says to come back tomorrow", async () => {
  const { site, ada } = await setUp();
  const reelId = await ada.mutation(api.reels.create, { visitor: ADA, idea: "Why cats knock things over", style: "blocky-toon" });
  const { writing } = (await site.query(internal.reels.read, { reelId }))!;
  await site.mutation(internal.writing.writersUsedUp, { reelId, step: writing!.step, notes: {} });
  expect(await site.query(internal.reels.read, { reelId })).toMatchObject({ stage: "failed", unfinished: { step: writing!.step }, problem: expect.stringContaining("tomorrow") });
});

test("trying again carries on from the step that failed, unless the script should be a different one", async () => {
  const { site } = await setUp();
  const reelId = await site.mutation(api.reels.create, { visitor: ADA, idea: "Something odd", style: "blocky-toon" });
  const stepNow = async () => (await site.query(internal.reels.read, { reelId }))!.writing!.step;
  await failWriting(site, reelId);
  await site.mutation(api.reels.rewrite, { visitor: ADA, reelId, options: { ...USUAL_OPTIONS, review: "none" } });
  expect(await stepNow()).toBe("draft");
  await failWriting(site, reelId);
  await site.mutation(api.reels.rewrite, { visitor: ADA, reelId, options: { ...USUAL_OPTIONS, tone: "warm" } });
  expect(await stepNow()).toBe("angles");
});

test("a link that is cut short finds no reel", async () => {
  const { site, scripted } = await setUp();
  const reelId = await scripted(site, ADA);
  for (const address of [reelId.slice(0, -4), "", "favicon.ico"]) expect(await site.query(api.reels.watch, { visitor: ADA, address })).toBeNull();
});

test("a new reel starts with the narrator chosen in settings", async () => {
  const { site, ada } = await setUp();
  await expect(site.mutation(api.settings.save, { narrator: "aai-hoyt" })).rejects.toThrow("Sign in to change your settings.");
  await ada.mutation(api.settings.save, { narrator: "aai-hoyt" });
  await ada.mutation(api.settings.save, { style: "paper-blocks" });
  expect(await ada.query(api.settings.mine, { visitor: ADA })).toEqual({ style: "paper-blocks", narrator: "aai-hoyt" });
  const address = await ada.mutation(api.reels.create, { visitor: ADA, idea: "Something odd", style: "blocky-toon" });
  expect(await ada.query(api.reels.watch, { visitor: ADA, address })).toMatchObject({ narrator: "aai-hoyt", style: "blocky-toon" });
  expect(await site.query(api.settings.mine, { visitor: ADA })).toMatchObject({ narrator: "flux-jordan-en" });
});

test("every reel can be reached a page at a time", async () => {
  const { site, scripted } = await setUp();
  const made = [await scripted(site, ADA), await scripted(site, ADA), await scripted(site, ADA)];
  await scripted(site, BOB);
  const first = await site.query(api.reels.all, { visitor: ADA, paginationOpts: { numItems: 2, cursor: null } });
  const rest = await site.query(api.reels.all, { visitor: ADA, paginationOpts: { numItems: 2, cursor: first.continueCursor } });
  expect([...first.page, ...rest.page].map(({ id }) => id)).toEqual(made.reverse());
});

test("a careful script takes four steps, a quick one two, and pasted words skip the table read", async () => {
  const { site } = await setUp();
  const start = (care: "quick" | "careful" | "researched") => site.mutation(api.reels.create, { visitor: ADA, idea: "Something odd", style: "blocky-toon", options: { ...USUAL_OPTIONS, care } });
  expect(await write(site, await start("careful"))).toEqual(["angles", "draft", "tableRead", "staging"]);
  expect(await write(site, await start("quick"))).toEqual(["draft", "staging"]);
  expect(await write(site, await start("researched"), { script: { ...script, source: "script" } })).toEqual(["research", "angles", "draft", "staging"]);
});

test("a step that reports twice moves the script on once", async () => {
  const { site } = await setUp();
  const reelId = await site.mutation(api.reels.create, { visitor: ADA, idea: "Something odd", style: "blocky-toon" });
  for (let i = 0; i < 2; i++) await site.mutation(internal.writing.stepWritten, { reelId, step: "angles", notes: { angle: "A cat with a clipboard." } });
  expect((await site.query(api.reels.watch, { visitor: ADA, address: reelId }))!.writing!.step).toBe("draft");
});

test("a reel is drawn once its shots are reviewed, and is not reviewed again after a failed drawing", async () => {
  const { site, ada, scripted } = await setUp();
  const reelId = await scripted(ada, ADA);
  const watch = () => ada.query(api.reels.watch, { visitor: ADA, address: reelId });
  await ada.mutation(api.reels.make, { visitor: ADA, reelId });
  await asReviewed(site, reelId, ["The mug is closer."]);
  expect(await watch()).toMatchObject({ stage: "recording", review: { state: "done" }, forOwner: { reviewChanges: ["The mug is closer."] } });
  await site.mutation(internal.studio.stepBroke, { workId: "work" as never, context: { reelId }, result: { kind: "failed", error: "broken" } });
  expect(await watch()).toMatchObject({ stage: "failed" });
  await ada.mutation(api.reels.make, { visitor: ADA, reelId });
  expect(await watch()).toMatchObject({ stage: "recording" });
});

test("two reviews look twice, unless the first one finds nothing", async () => {
  const { site, ada } = await setUp();
  const stageAfterOneRound = async (changes: string[]) => {
    const reelId = await ada.mutation(api.reels.create, { visitor: ADA, idea: "Something odd", style: "blocky-toon", options: { ...USUAL_OPTIONS, review: "twice" } });
    await write(site, reelId);
    await ada.mutation(api.reels.make, { visitor: ADA, reelId });
    await asReviewed(site, reelId, changes);
    return (await ada.query(api.reels.watch, { visitor: ADA, address: reelId }))!.stage;
  };
  expect(await stageAfterOneRound(["The mug is closer."])).toBe("reviewing");
  expect(await stageAfterOneRound([])).toBe("recording");
});

test("a review that breaks still leads to a reel", async () => {
  const { site, ada, scripted } = await setUp();
  const reelId = await scripted(ada, ADA);
  await ada.mutation(api.reels.make, { visitor: ADA, reelId });
  await site.mutation(internal.studio.reviewEnded, { workId: "work" as never, context: { reelId }, result: { kind: "failed", error: "no machine" } });
  expect(await ada.query(api.reels.watch, { visitor: ADA, address: reelId })).toMatchObject({ stage: "recording", review: { state: "failed" } });
});

/** A reel in the studio, with its voice recorded. */
const inTheStudio = async (site: Site, ada: Site, reelId: Id<"reels">, frames: number) => {
  await ada.mutation(api.reels.make, { visitor: ADA, reelId });
  await asReviewed(site, reelId, []);
  const record = () => site.mutation(internal.studio.voiceRecorded, { reelId, recording: { production: `${reelId}.json`, voice: `${reelId}.pcm` }, frames, lineStarts: [0] });
  return { record };
};
const stageOf = async (site: Site, reelId: Id<"reels">) => (await site.query(internal.reels.read, { reelId }))!.stage;
const broken = { kind: "failed" as const, error: "broken" };

test("a reel is joined once every stretch is drawn, and then the next one starts", async () => {
  const { site, ada, scripted } = await setUp();
  const [first, second] = [await scripted(ada, ADA), await scripted(ada, ADA)];
  const { record } = await inTheStudio(site, ada, first, 1900);
  await inTheStudio(site, ada, second, 300);
  expect(await stageOf(site, second)).toBe("queued");
  await record();
  const chunks = await site.run((ctx) => ctx.db.query("chunks").collect());
  expect(chunks.reduce((sum, { from, frames }) => (expect(from).toBe(sum), sum + frames), 0)).toBe(1900);
  expect(Math.max(...chunks.map(({ frames }) => frames))).toBeLessThanOrEqual(150);
  for (const { _id, index } of chunks) {
    expect(await stageOf(site, first)).toBe("drawing");
    await site.mutation(internal.studio.chunkDrawn, { chunkId: _id, video: `${index}.mp4` });
  }
  expect(await stageOf(site, first)).toBe("finishing");
  expect((await site.query(internal.studio.piecesOf, { reelId: first })).chunks).toEqual(chunks.map(({ index }) => `${index}.mp4`));
  await site.mutation(internal.studio.finished, { reelId: first, videoKey: "reel.mp4", posterKey: "poster.jpg" });
  expect([await stageOf(site, first), await stageOf(site, second)]).toEqual(["done", "recording"]);
  expect(await site.run((ctx) => ctx.db.query("chunks").collect())).toEqual([]);
});

test("a machine still drawing for a failed try cannot touch the next one", async () => {
  const { site, ada, scripted } = await setUp();
  const reelId = await scripted(ada, ADA);
  const { record } = await inTheStudio(site, ada, reelId, 300);
  await record();
  const [late, breaking] = await site.run((ctx) => ctx.db.query("chunks").collect());
  await site.mutation(internal.studio.stepBroke, { workId: "work" as never, context: { reelId, chunkId: breaking!._id }, result: broken });
  expect(await stageOf(site, reelId)).toBe("failed");
  await ada.mutation(api.reels.make, { visitor: ADA, reelId });
  await record();
  const picture = await site.run((ctx) => ctx.storage.store(new Blob(["late"])));
  expect(await site.mutation(internal.studio.framesDrawn, { chunkId: late!._id, framesDone: 30, frame: 29, picture })).toBe(false);
  await site.mutation(internal.studio.stepBroke, { workId: "work" as never, context: { reelId, chunkId: late!._id }, result: broken });
  expect(await stageOf(site, reelId)).toBe("drawing");
});

test("a whole script can be pasted, and only its owner ever sees it", async () => {
  const { site, bob } = await setUp();
  const idea = "The secret plan begins at dawn. ".repeat(1500).trim();
  const reelId = await site.mutation(api.reels.create, { visitor: ADA, idea, style: "blocky-toon" });
  const mine = (await site.query(api.reels.watch, { visitor: ADA, address: reelId }))!;
  expect(mine.forOwner!.idea).toBe(idea);
  expect(mine.title.length).toBeLessThan(130);
  expect((await site.query(api.reels.recent, { visitor: ADA }))[0]!.title).toBe(mine.title);
  expect(JSON.stringify(await bob.query(api.reels.watch, { visitor: BOB, address: reelId }))).not.toContain("secret plan");
  await expect(site.mutation(api.reels.create, { visitor: ADA, idea: "a".repeat(50_001), style: "blocky-toon" })).rejects.toThrow("the most that fits is 50,000");
});

test("a reel from before there were options still opens and can be rewritten", async () => {
  const { site } = await setUp();
  const owner = `browser:${ADA}`;
  const reelId = await site.run((ctx) => ctx.db.insert("reels", { owner, idea: "Something odd", style: "blocky-toon", narrator: "aai-hoyt", stage: "script", story }));
  expect(await site.query(api.reels.watch, { visitor: ADA, address: reelId })).toMatchObject({ options: USUAL_OPTIONS, title: story.title });
  await site.mutation(api.reels.rewrite, { visitor: ADA, reelId });
  expect(await site.query(api.reels.watch, { visitor: ADA, address: reelId })).toMatchObject({ stage: "writing", writing: { step: "angles" } });
});
