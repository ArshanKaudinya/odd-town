import { expect, test, vi } from "vitest";
import { wordsOf } from "../render/src/story-spec.ts";
import { api, internal } from "./_generated/api";
import { USUAL_OPTIONS } from "./options";
import { ADA, asReviewed, asWritten, BOB, chunksIn, drawRound, failWriting, finish, intoTheStudio, pictureIn, record, runOf, script, setUp, story, write } from "./site.fixture";

/** The storage reads its settings as soon as it is loaded, which is before any test starts. */
vi.hoisted(() => {
  for (const name of ["R2_BUCKET", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY"]) process.env[name] = "test";
  process.env.R2_ENDPOINT = "https://storage.test";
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

test("edits made on a script that another tab has changed since are refused", async () => {
  const { site, scripted } = await setUp();
  const reelId = await scripted(site, ADA);
  const opened = asWritten.map(({ text }) => text);
  const save = (texts: readonly string[], editedFrom?: string[]) => site.mutation(api.reels.saveScript, { visitor: ADA, reelId, lines: texts.map((text, from) => ({ text, from })), editedFrom });
  const stored = async () => (await site.query(api.reels.watch, { visitor: ADA, address: reelId }))!.story!.lines.map(({ text }) => text);
  const theirs = opened.with(0, "The other tab was here.");
  await save(theirs, opened.with(1, `  ${opened[1]!.replaceAll(" ", "  ")}`));
  const mine = opened.with(1, "This tab was here.");
  await expect(save(mine, opened)).rejects.toThrow("changed somewhere else");
  expect(await stored()).toEqual(theirs);
  await save(theirs, opened);
  await save(mine, theirs);
  expect(await stored()).toEqual(mine);
  await save(opened);
  expect(await stored()).toEqual(opened);
});

test("a script that cannot be filmed is refused and the old one stays", async () => {
  const { site, scripted } = await setUp();
  const reelId = await scripted(site, ADA);
  const save = (lines: { text: string; from: number }[]) => site.mutation(api.reels.saveScript, { visitor: ADA, reelId, lines });
  await expect(save([])).rejects.toThrow();
  await expect(save([{ text: "", from: 0 }, ...asWritten.slice(1)])).rejects.toThrow();
  await expect(save([...asWritten, { text: "From nowhere.", from: 99 }])).rejects.toThrow("reload the page");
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
  await site.mutation(internal.writing.writersUsedUp, { reelId, run: await runOf(site, reelId), step: writing!.step, notes: {} });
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
  for (let i = 0; i < 2; i++) await site.mutation(internal.writing.stepWritten, { reelId, run: 1, step: "angles", notes: { angle: "A cat with a clipboard." } });
  expect((await site.query(api.reels.watch, { visitor: ADA, address: reelId }))!.writing!.step).toBe("draft");
});

test("a reel is drawn once its shots are reviewed, and is not reviewed again after a failed drawing", async () => {
  const { site, ada, scripted } = await setUp();
  const reelId = await scripted(ada, ADA);
  const watch = () => ada.query(api.reels.watch, { visitor: ADA, address: reelId });
  await ada.mutation(api.reels.make, { visitor: ADA, reelId });
  await asReviewed(site, reelId, ["The mug is closer."]);
  expect(await watch()).toMatchObject({ stage: "recording", review: { state: "done" }, forOwner: { reviewChanges: ["The mug is closer."] } });
  await site.mutation(internal.studio.stepBroke, { workId: "work" as never, context: { reelId, run: await runOf(site, reelId), stage: "recording" }, result: { kind: "failed", error: "broken" } });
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
  await site.mutation(internal.studio.reviewEnded, { workId: "work" as never, context: { reelId, run: await runOf(site, reelId), round: 1, step: "picturing" }, result: { kind: "failed", error: "no machine" } });
  expect(await ada.query(api.reels.watch, { visitor: ADA, address: reelId })).toMatchObject({ stage: "recording", review: { state: "failed" } });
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

test("a link preview says what a finished reel is, and nothing about one that is not", async () => {
  const { site, ada, scripted } = await setUp();
  const reelId = await scripted(ada, ADA);
  const card = (address: string) => site.query(api.reels.card, { address });
  expect(await card(reelId)).toEqual({ title: "A reel in the making", stage: "script", seconds: null, style: "blocky-toon", cover: null, video: null });
  await intoTheStudio(site, ada, reelId);
  await record(site, reelId, { frames: 300 });
  await drawRound(site, reelId);
  await finish(site, reelId);
  expect(await card(reelId)).toMatchObject({ title: story.title, stage: "done", seconds: 10, cover: expect.stringContaining("https://"), video: expect.stringContaining("https://") });
  for (const odd of ["", "favicon.ico", "🐈", "a".repeat(5000), reelId.slice(1)]) expect(await card(odd)).toBeNull();
});

test("progress is told on its own, and a page or list that does not ask for it never reads it", async () => {
  const { site, ada, scripted } = await setUp();
  const reelId = await scripted(ada, ADA);
  await intoTheStudio(site, ada, reelId);
  await record(site, reelId, { frames: 800 });
  const [chunk] = await chunksIn(site);
  await site.mutation(internal.studio.framesDrawn, { chunkId: chunk!._id, framesDone: 30, frame: 29, picture: await pictureIn(site) });
  const progress = await site.query(api.reels.progress, { address: reelId });
  expect(progress.chunks).toHaveLength(8);
  expect(progress.chunks[0]).toEqual({ frames: 100, framesDone: 30 });
  expect(progress.previews).toEqual([{ frame: 29, url: expect.any(String) }]);
  expect(await site.query(api.reels.progress, { address: "favicon.ico" })).toEqual({ chunks: [], previews: [] });
  const mine = { visitor: ADA };
  const summary = { id: reelId, title: story.title, stage: "drawing", frames: 800, framesDone: 0, cover: expect.any(String) };
  expect(await ada.query(api.reels.recent, mine)).toEqual([summary]);
  expect((await ada.query(api.reels.all, { ...mine, paginationOpts: { numItems: 5, cursor: null } })).page).toEqual([summary]);
  expect(await ada.query(api.reels.watch, { ...mine, address: reelId })).toMatchObject({ stage: "drawing", frames: 800, chunks: [], previews: [] });
});

test("a reel in the queue knows how many are before it", async () => {
  const { site, ada, bob, scripted } = await setUp();
  const [first, second, third] = [await scripted(ada, ADA), await scripted(ada, ADA), await scripted(bob, ADA)];
  for (const [who, reelId] of [[ada, first], [ada, second], [bob, third]] as const) await intoTheStudio(site, who, reelId);
  const ahead = async (reelId: typeof first) => (await site.query(api.reels.watch, { visitor: BOB, address: reelId }))!.ahead;
  expect([await ahead(first), await ahead(second), await ahead(third)]).toEqual([0, 0, 1]);
  await ada.mutation(api.reels.cancel, { visitor: ADA, reelId: second });
  expect(await ahead(third)).toBe(0);
});

test("the cover of a reel may be kept by a browser for less long than its link lasts, and the video's link never", async () => {
  const { site, ada, scripted } = await setUp();
  const reelId = await scripted(ada, ADA);
  await intoTheStudio(site, ada, reelId);
  await record(site, reelId);
  await drawRound(site, reelId);
  await finish(site, reelId);
  const { cover, video } = (await site.query(api.reels.card, { address: reelId }))!;
  const get = async (link: string) => {
    const { pathname, search } = new URL(link);
    const response = await site.fetch(pathname + search, { redirect: "manual" });
    return { status: response.status, kept: response.headers.get("Cache-Control"), lasts: Number(new URL(response.headers.get("Location")!).searchParams.get("X-Amz-Expires")) };
  };
  const [ofCover, ofVideo] = [await get(cover!), await get(video!)];
  expect(ofCover).toMatchObject({ status: 302, kept: "public, max-age=43200" });
  expect(ofCover.lasts).toBeGreaterThan(43200);
  expect(ofVideo).toMatchObject({ status: 302, kept: "no-store" });
});
