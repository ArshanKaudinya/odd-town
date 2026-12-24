/// <reference types="vite/client" />
import rateLimiter from "@convex-dev/rate-limiter/test";
import workpool from "@convex-dev/workpool/test";
import { convexTest } from "convex-test";
import { beforeEach, expect, test, vi } from "vitest";
import { SAMPLES } from "../render/src/samples.ts";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const story = SAMPLES["cats-and-tables"];
const handedIn = { idea: "Why cats knock things over", style: "paper-blocks" as const, title: story.title, lines: story.lines.map(({ text }) => ({ text, picture: "A cat looks at a mug." })) };
const NO_BROWSER = { visitor: "" };

const setUp = async () => {
  const site = convexTest(schema, modules);
  rateLimiter.register(site);
  for (const pool of ["writers", "reviewers", "studio"]) workpool.register(site, pool);
  const signedIn = (issuer: string, subject: string) => site.withIdentity({ issuer, subject, tokenIdentifier: `${issuer}|${subject}` });
  return {
    site, ada: signedIn("https://sign-in.test", "user_ada"), bob: signedIn("https://sign-in.test", "user_bob"),
    adaOnTheWebsite: signedIn("https://api.workos.com/user_management/client_test", "user_ada"),
  };
};
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("CONVEX_SITE_URL", "https://example.test");
  vi.stubEnv("WORKOS_CLIENT_ID", "client_test");
});

/** Stands in for our own shot planner, which asks a model. */
const plan = async (site: Awaited<ReturnType<typeof setUp>>["site"], reelId: Id<"reels">) =>
  site.mutation(internal.writing.stepWritten, { reelId, run: (await site.query(internal.reels.read, { reelId }))!.run, step: "staging", notes: { script: { source: "script", leftOut: false, title: handedIn.title, lines: handedIn.lines } }, story });

test("a script handed in through Claude only needs its shots planned, and then waits for the same person on the website", async () => {
  const { site, ada, adaOnTheWebsite } = await setUp();
  const { saved } = await ada.mutation(api.connector.saveScript, handedIn);
  const watch = () => adaOnTheWebsite.query(api.reels.watch, { ...NO_BROWSER, address: saved! });
  expect(await watch()).toMatchObject({ mine: true, stage: "writing", writing: { step: "staging" } });
  await plan(site, saved!);
  expect(await watch()).toMatchObject({ stage: "script", title: story.title });
  await ada.mutation(api.reels.make, { ...NO_BROWSER, reelId: saved! });
  expect(await watch()).toMatchObject({ stage: "reviewing" });
});

test("nobody is told how a reel is filmed, not even its owner", async () => {
  const { site, ada } = await setUp();
  const { saved } = await ada.mutation(api.connector.saveScript, handedIn);
  await plan(site, saved!);
  const seen = await ada.query(api.reels.watch, { ...NO_BROWSER, address: saved! });
  expect(seen!.story).toEqual({ title: story.title, lines: story.lines.map(({ text }) => ({ text })) });
});

test("a script that does not fit is not saved, and comes back with what to fix", async () => {
  const { ada } = await setUp();
  const [first, ...rest] = handedIn.lines;
  const { saved, problems } = await ada.mutation(api.connector.saveScript, { ...handedIn, title: " ", lines: [{ ...first!, picture: "far too much ".repeat(100) }, ...rest] });
  expect(saved).toBeNull();
  expect(problems).toEqual([expect.stringContaining("title"), expect.stringContaining("picture of line 1")]);
  expect(await ada.query(api.reels.recent, NO_BROWSER)).toEqual([]);
});

test("only its owner can replace a script, and only before it is made", async () => {
  const { site, ada, bob } = await setUp();
  const { saved } = await ada.mutation(api.connector.saveScript, handedIn);
  await plan(site, saved!);
  const again = { ...handedIn, title: "Take two", replaces: saved! };
  await expect(bob.mutation(api.connector.saveScript, again)).rejects.toThrow("belongs to someone else");
  await expect(site.mutation(api.connector.saveScript, handedIn)).rejects.toThrow("Sign in");
  expect(await ada.mutation(api.connector.saveScript, again)).toMatchObject({ saved });
  expect(await ada.query(api.reels.recent, NO_BROWSER)).toMatchObject([{ id: saved, stage: "writing" }]);
  await plan(site, saved!);
  await ada.mutation(api.reels.make, { ...NO_BROWSER, reelId: saved! });
  await expect(ada.mutation(api.connector.saveScript, again)).rejects.toThrow("can’t be rewritten right now");
});
