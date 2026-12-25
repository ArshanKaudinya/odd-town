import type { Sandbox } from "@daytona/sdk/v0";
import { beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import { ADA, asReviewed, readReel, runOf, setUp, stageOf, story, type FullSite } from "./site.fixture";
import { GaveUpError } from "./writer/ask";
import { reviewShots } from "./writer/review";

const daytona = vi.hoisted(() => ({ create: vi.fn() }));
vi.mock("@daytona/sdk", () => ({ Daytona: class { v0 = daytona; close = async () => {}; } }));
vi.mock("./writer/review", () => ({ reviewShots: vi.fn() }));

const shots = story.lines.reduce((sum, line) => sum + line.shots.length, 0);
const picturesIn = (site: FullSite) => site.run(async (ctx) => (await ctx.db.system.query("_storage").collect()).length);
let failsAt = Infinity;
beforeEach(() => {
  failsAt = Infinity;
  for (const name of ["DAYTONA_API_KEY", "RENDER_IMAGE", "AWS_BEARER_TOKEN_BEDROCK"]) vi.stubEnv(name, "test");
  vi.mocked(reviewShots).mockReset().mockResolvedValue({ story, changes: ["The mug is closer."] });
  let fetched = 0;
  daytona.create.mockReset().mockImplementation(async () => ({
    delete: async () => {},
    fs: { uploadFile: async () => {}, downloadFile: async () => {
      if (++fetched === failsAt) throw new Error("the machine is gone");
      return Buffer.from("picture");
    } },
    process: {
      createSession: async () => {}, deleteSession: async () => {}, executeSessionCommand: async () => ({ cmdId: "c" }), getSessionCommandLogs: async () => {}, getSessionCommand: async () => ({ exitCode: 0 }),
    },
  }) as unknown as Sandbox);
});

const inReview = async () => {
  const it = await setUp();
  const reelId = await it.scripted(it.ada, ADA);
  await it.ada.mutation(api.reels.make, { visitor: ADA, reelId });
  return { ...it, reelId, review: { reelId, run: await runOf(it.site, reelId), round: 1 } };
};

test("asking the reviewer again does not draw the pictures again", async () => {
  const { site, reelId, review } = await inReview();
  await site.action(internal.rehearsing.pictureShots, review);
  expect(await picturesIn(site)).toBe(shots);
  const until = Date.now() + 60_000;
  vi.mocked(reviewShots).mockRejectedValueOnce(new Error("overloaded"));
  await expect(site.action(internal.editing.mendShots, { ...review, until })).rejects.toThrow("overloaded");
  await site.action(internal.editing.mendShots, { ...review, until });
  expect(vi.mocked(reviewShots).mock.lastCall![3]).toHaveLength(shots);
  expect(daytona.create).toHaveBeenCalledOnce();
  expect(await picturesIn(site)).toBe(0);
  expect(await readReel(site, reelId)).toMatchObject({ stage: "recording", review: { state: "done", changes: ["The mug is closer."] } });
});

test("a reviewer who has given up is not asked again", async () => {
  const { site, review } = await inReview();
  await site.action(internal.rehearsing.pictureShots, review);
  vi.mocked(reviewShots).mockRejectedValue(new GaveUpError("no model answered in time"));
  await expect(site.action(internal.editing.mendShots, { ...review, until: 0 })).rejects.toMatchObject({ name: "NonRetryableError" });
});

test("a machine that breaks halfway leaves no pictures", async () => {
  const { site, review } = await inReview();
  failsAt = 2;
  await expect(site.action(internal.rehearsing.pictureShots, review)).rejects.toThrow("the machine is gone");
  expect(await picturesIn(site)).toBe(0);
});

test("nothing is drawn or asked for a review that is over", async () => {
  const { site, reelId, review } = await inReview();
  await asReviewed(site, reelId, []);
  await site.action(internal.rehearsing.pictureShots, review);
  await site.action(internal.editing.mendShots, { ...review, until: Date.now() + 60_000 });
  expect(daytona.create).not.toHaveBeenCalled();
  expect(reviewShots).not.toHaveBeenCalled();
  expect(await stageOf(site, reelId)).toBe("recording");
});
