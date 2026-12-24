import { DAY, HOUR } from "@convex-dev/rate-limiter";
import { expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { ADA, chunksIn, drawRound, intoTheStudio, readReel, record, setUp, stageOf, thrownAway, type FullSite } from "./site.fixture";

/** Looks around, and then settles every reel that was found, as the scheduler would. */
const lookAroundAfter = async (site: FullSite, time: number) => {
  vi.setSystemTime(Date.now() + time);
  await site.mutation(internal.upkeep.lookAround, {});
  const due = await site.run((ctx) => ctx.db.query("reels").withIndex("by_dueAt", (q) => q.gt("dueAt", 0).lte("dueAt", Date.now())).collect());
  for (const { _id } of due) await site.mutation(internal.upkeep.settle, { reelId: _id });
  return due.length;
};

test("a reel whose work got lost fails after a while, for free, and the next one starts", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { site, ada, scripted } = await setUp();
  const [stuck, next] = [await scripted(ada, ADA), await scripted(ada, ADA)];
  await intoTheStudio(site, ada, stuck);
  await intoTheStudio(site, ada, next);
  await lookAroundAfter(site, HOUR / 4);
  expect(await stageOf(site, stuck)).toBe("recording");
  await lookAroundAfter(site, HOUR / 2);
  expect(await readReel(site, stuck)).toMatchObject({ stage: "failed", charges: { reel: "owed" } });
  expect(await stageOf(site, next)).toBe("recording");
});

test("a script or a review nobody hears from does not wait for ever", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { site, ada, scripted } = await setUp();
  const reviewed = await scripted(ada, ADA);
  await ada.mutation(api.reels.make, { visitor: ADA, reelId: reviewed });
  const written = await ada.mutation(api.reels.create, { visitor: ADA, idea: "Something odd", style: "blocky-toon" });
  await lookAroundAfter(site, 2 * HOUR);
  expect(await readReel(site, written)).toMatchObject({ stage: "failed", problem: expect.stringContaining("got stuck") });
  expect(await readReel(site, reviewed)).toMatchObject({ stage: "recording", review: { state: "failed" } });
});

test("a reel from before there were deadlines gets one", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { site, ada, scripted } = await setUp();
  const reelId = await scripted(ada, ADA);
  await site.run((ctx) => ctx.db.patch("reels", reelId, { stage: "drawing", run: undefined, dueAt: undefined }));
  expect(await lookAroundAfter(site, 0)).toBe(0);
  await lookAroundAfter(site, HOUR);
  expect(await stageOf(site, reelId)).toBe("failed");
});

test("a reel that is drawn, but never moved on, is finished instead of failed", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { site, ada, scripted } = await setUp();
  const reelId = await scripted(ada, ADA);
  await intoTheStudio(site, ada, reelId);
  await record(site, reelId);
  for (const { _id } of await chunksIn(site)) await site.mutation(internal.studio.chunkDrawn, { chunkId: _id, video: `${_id}.mp4` });
  await site.run((ctx) => ctx.db.patch("reels", reelId, { drawingRound: undefined, dueAt: undefined }));
  await lookAroundAfter(site, 0);
  await lookAroundAfter(site, HOUR);
  expect(await stageOf(site, reelId)).toBe("finishing");
});

test("a studio that stands still with reels waiting gets going again", async () => {
  const { site, ada, scripted } = await setUp();
  const reelId = await scripted(ada, ADA);
  await site.run(async (ctx) => {
    await ctx.db.patch("reels", reelId, { stage: "queued", queuedAt: Date.now(), dueAt: undefined });
    await ctx.db.insert("waiting", { reelId });
  });
  await lookAroundAfter(site, 0);
  expect(await stageOf(site, reelId)).toBe("recording");
  expect(await site.run((ctx) => ctx.db.query("waiting").collect())).toEqual([]);
});

test("the work of a failed reel is kept for a week, and its script for good", async () => {
  const { site, ada, scripted } = await setUp();
  const reelId = await scripted(ada, ADA);
  await intoTheStudio(site, ada, reelId);
  await record(site, reelId);
  await drawRound(site, reelId, 2);
  await lookAroundAfter(site, 6 * DAY);
  expect(await chunksIn(site)).toHaveLength(8);
  await lookAroundAfter(site, 2 * DAY);
  expect(await chunksIn(site)).toEqual([]);
  expect(thrownAway()).toHaveLength(4);
  await lookAroundAfter(site, 400 * DAY);
  expect((await readReel(site, reelId))!.story).toBeDefined();
});

test("a script in a browser goes after three quiet months, unless somebody signs in to keep it", async () => {
  const { site, ada, scripted } = await setUp();
  const claimed = await scripted(site, ADA);
  await ada.mutation(api.reels.claim, { visitor: ADA });
  const [left, touched]: Id<"reels">[] = [await scripted(site, ADA), await scripted(site, ADA)];
  await lookAroundAfter(site, 60 * DAY);
  await site.mutation(api.reels.choose, { visitor: ADA, reelId: touched, style: "cartoon-3d" });
  await lookAroundAfter(site, 31 * DAY);
  expect([await readReel(site, left), await readReel(site, touched), await readReel(site, claimed)]).toEqual([null, expect.anything(), expect.anything()]);
});
