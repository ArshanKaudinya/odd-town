/// <reference types="vite/client" />
import rateLimiter from "@convex-dev/rate-limiter/test";
import workpool from "@convex-dev/workpool/test";
import { convexTest } from "convex-test";
import { beforeEach, expect, test, vi } from "vitest";
import { SAMPLES } from "../render/src/samples.ts";
import { wordsOf } from "../render/src/story-spec.ts";
import { api, internal } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const ADA = "11111111-1111-4111-8111-111111111111";
const BOB = "22222222-2222-4222-8222-222222222222";
const story = SAMPLES["cats-and-tables"];
const asWritten = story.lines.map(({ text }, from) => ({ text, from }));

const setUp = async () => {
  const site = convexTest(schema, modules);
  rateLimiter.register(site);
  workpool.register(site, "studio");
  const ada = site.withIdentity({ subject: "user_ada", tokenIdentifier: "https://api.workos.com/|user_ada" });
  const bob = site.withIdentity({ subject: "user_bob", tokenIdentifier: "https://api.workos.com/|user_bob" });
  const scripted = async (who: typeof site | typeof ada, visitor: string) => {
    const reelId = await who.mutation(api.reels.create, { visitor, idea: "Why cats knock things over", style: "blocky-toon" });
    await site.mutation(internal.reels.storyWritten, { reelId, story });
    return reelId;
  };
  return { site, ada, bob, scripted };
};
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("CONVEX_SITE_URL", "https://example.test");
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
  expect(await ada.query(api.reels.watch, { visitor: ADA, address: hers })).toMatchObject({ stage: "queued" });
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
  expect(saved.at(-1)!.shots[0]!.place).toBe(story.lines.at(-2)!.shots[0]!.place);
});

test("a script that cannot be filmed is refused and the old one stays", async () => {
  const { site, scripted } = await setUp();
  const reelId = await scripted(site, ADA);
  const save = (lines: { text: string; from: number }[]) => site.mutation(api.reels.saveScript, { visitor: ADA, reelId, lines });
  await expect(save(asWritten.slice(0, 2))).rejects.toThrow();
  await expect(save([{ text: "", from: 0 }, ...asWritten.slice(1)])).rejects.toThrow();
  await expect(save([...asWritten, { text: "From nowhere.", from: 99 }])).rejects.toThrow("Reload the page");
  expect((await site.query(api.reels.watch, { visitor: ADA, address: reelId }))!.story).toEqual(story);
});

test("a script that failed can be tried again with new wording", async () => {
  const { site } = await setUp();
  const reelId = await site.mutation(api.reels.create, { visitor: ADA, idea: "Something odd", style: "blocky-toon" });
  await site.mutation(internal.reels.fail, { reelId, problem: "stuck" });
  await site.mutation(api.reels.rewrite, { visitor: ADA, reelId, idea: "Something clearer" });
  expect(await site.query(api.reels.watch, { visitor: ADA, address: reelId })).toMatchObject({ idea: "Something clearer", stage: "writing" });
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
