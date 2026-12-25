import { DAY, HOUR, MINUTE } from "@convex-dev/rate-limiter";
import { convexTest } from "convex-test";
import { expect, test, vi } from "vitest";
import { networkOf } from "./addresses";
import { api, internal } from "./_generated/api";
import { untilNextModelRequest } from "./pacing";
import { ADA, asWritten, failWriting, intoTheStudio, readReel, setUp, type FullSite } from "./site.fixture";

type From = ReturnType<ReturnType<typeof convexTest>["withRequestMetadata"]>;
const from = (site: FullSite, ip: string) => site.withRequestMetadata({ ip }) as unknown as From & FullSite;
const writeAs = (site: Pick<FullSite, "mutation">) => site.mutation(api.reels.create, { visitor: crypto.randomUUID(), idea: "Something odd", style: "blocky-toon" });
/** Keeps asking until refused, always with time for the writers to catch up, and says how often it worked and why it stopped. */
const until = async (ask: () => Promise<unknown>, pause = 5 * MINUTE) => {
  for (let made = 0; made < 1000; made++) {
    try {
      await ask();
    } catch (error) {
      return { made, refusal: String((error as { data?: unknown }).data ?? error) };
    }
    vi.setSystemTime(Date.now() + pause);
  }
  throw new Error("never refused");
};

test("one network cannot take every visitor's scripts by changing its token, and signing in helps", async () => {
  vi.setSystemTime(Date.UTC(2026, 0, 5, 9));
  const { site, ada } = await setUp();
  const { made, refusal } = await until(() => writeAs(from(site, "203.0.113.7")));
  expect(made).toBeLessThan(9);
  expect(refusal).toContain("from one place");
  await writeAs(from(site, "203.0.113.8"));
  await from(ada as unknown as FullSite, "203.0.113.7").mutation(api.reels.create, { visitor: ADA, idea: "Something odd", style: "blocky-toon" });
});

test("visitors together leave some of the day's scripts to people with an account", async () => {
  vi.setSystemTime(Date.UTC(2026, 0, 5, 9));
  const { site, ada } = await setUp();
  let host = 0;
  const { made, refusal } = await until(() => writeAs(from(site, `203.0.113.${host++}`)));
  expect(made).toBeLessThan(24);
  expect(refusal).toContain("Sign in to write one");
  await writeAs(ada as unknown as FullSite);
  vi.setSystemTime(Date.now() + DAY);
  await writeAs(from(site, "203.0.113.200"));
});

test("new scripts are turned away while the line for the writers is long, and work under way is not", async () => {
  const { site } = await setUp();
  const reelId = await writeAs(site);
  const waitFor = (requests: number) => site.run(async (ctx) => {
    let wait = 0;
    for (let i = 0; i < requests; i++) wait = await untilNextModelRequest(ctx);
    return wait / MINUTE;
  });
  expect(await waitFor(230)).toBeGreaterThan(10);
  await expect(writeAs(site)).rejects.toThrow("long line for the writers");
  expect(await waitFor(400)).toBe(20);
  await site.mutation(internal.writing.stepWritten, { reelId, run: 1, step: "angles", notes: {} });
  expect(await readReel(site, reelId)).toMatchObject({ stage: "writing", writing: { step: "draft" } });
});

test("an address is never stored, and a household's addresses count as one", async () => {
  const { site } = await setUp();
  await writeAs(from(site, "203.0.113.7"));
  const kept = await site.run(async (ctx) => JSON.stringify([await ctx.db.query("reels").collect(), await ctx.db.system.query("_scheduled_functions").collect()]));
  expect(kept).not.toContain("203.0.113.7");
  expect(networkOf("2001:db8:1:2:aaaa::1")).toBe(networkOf("2001:0DB8:0001:0002:bbbb:cccc:dddd:eeee"));
  expect(networkOf("2001:db8:1:2::1")).not.toBe(networkOf("2001:db8:1:3::1"));
  expect(networkOf("2001:db8::1")).toBe("2001:db8:0:0");
  expect(networkOf("::ffff:203.0.113.7")).toBe("203.0.113.7");
});

test("a try that is owed covers one like it, and a bigger one costs the difference", async () => {
  vi.setSystemTime(Date.UTC(2026, 0, 5, 9));
  const { site } = await setUp();
  const small = { care: "quick", review: "none", length: "short", tone: "warm" } as const;
  const big = { ...small, care: "researched", review: "twice" } as const;
  const { made } = await until(async () => {
    const visitor = crypto.randomUUID();
    const visiting = from(site, "203.0.113.7");
    const reelId = await visiting.mutation(api.reels.create, { visitor, idea: "Something odd", style: "blocky-toon", options: small });
    await failWriting(site, reelId);
    await visiting.mutation(api.reels.rewrite, { visitor, reelId, options: big });
  });
  expect(made).toBe(4);
  await from(site, "203.0.113.8").mutation(api.reels.create, { visitor: crypto.randomUUID(), idea: "Something odd", style: "blocky-toon", options: big });
});

test("a free try given up in the queue is still there afterwards", async () => {
  const { site, ada, scripted } = await setUp();
  const [busy, reelId] = [await scripted(ada, ADA), await scripted(ada, ADA)];
  await intoTheStudio(site, ada, busy);
  await site.run((ctx) => ctx.db.patch("reels", reelId, { charges: { reel: "owed" }, review: { round: 1, state: "done", changes: [] } }));
  await ada.mutation(api.reels.make, { visitor: ADA, reelId });
  expect(await readReel(site, reelId)).toMatchObject({ stage: "queued", charges: { reel: "free" } });
  await ada.mutation(api.reels.cancel, { visitor: ADA, reelId });
  expect(await readReel(site, reelId)).toMatchObject({ stage: "script", charges: { reel: "owed" } });
});

test("copying has an end", async () => {
  const { ada, scripted } = await setUp();
  const reelId = await scripted(ada, ADA);
  expect(await until(() => ada.mutation(api.reels.copy, { visitor: ADA, reelId }), 0)).toEqual({ made: 10, refusal: expect.stringContaining("copies") });
});

test("one endless word is refused", async () => {
  const { ada, scripted } = await setUp();
  const reelId = await scripted(ada, ADA);
  const lines = [{ text: "a".repeat(300_000), from: 0 }, ...asWritten.slice(1)];
  await expect(ada.mutation(api.reels.saveScript, { visitor: ADA, reelId, lines })).rejects.toThrow("Line 1 is longer than 160 characters");
});

test("a person is told how many reels are left, and when the next one opens up", async () => {
  const { site, ada, bob, scripted } = await setUp();
  const left = (who: Pick<FullSite, "query">) => who.query(api.allowance.reelsLeft, { now: Date.now() });
  expect(await left(site)).toBeNull();
  expect(await left(ada)).toEqual({ left: 3, most: 3, nextAt: null });
  for (let i = 0; i < 3; i++) await intoTheStudio(site, ada, await scripted(ada, ADA));
  const { nextAt, ...rest } = (await left(ada))!;
  expect(rest).toEqual({ left: 0, most: 3 });
  expect((nextAt! - Date.now()) / HOUR).toBeCloseTo(4, 1);
  vi.setSystemTime(nextAt!);
  expect(await left(ada)).toMatchObject({ left: 1 });
  expect(await left(bob)).toMatchObject({ left: 3 });
});
