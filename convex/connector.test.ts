/// <reference types="vite/client" />
import rateLimiter from "@convex-dev/rate-limiter/test";
import workpool from "@convex-dev/workpool/test";
import { convexTest } from "convex-test";
import { beforeEach, expect, test, vi } from "vitest";
import { SAMPLES } from "../render/src/samples.ts";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const story = SAMPLES["cats-and-tables"];
const handedIn = { idea: "Why cats knock things over", style: "paper-blocks" as const, story };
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

test("a story handed in through Claude is waiting for the same person on the website, and is drawn without our own reviewer", async () => {
  const { ada, adaOnTheWebsite } = await setUp();
  const { saved } = await ada.mutation(api.connector.saveStory, handedIn);
  expect(await adaOnTheWebsite.query(api.reels.watch, { ...NO_BROWSER, address: saved! })).toMatchObject({ mine: true, stage: "script", title: story.title });
  await ada.mutation(api.reels.make, { ...NO_BROWSER, reelId: saved! });
  expect(await ada.query(api.reels.watch, { ...NO_BROWSER, address: saved! })).toMatchObject({ stage: "recording" });
});

test("a story that cannot be filmed is not saved, and comes back with what to fix", async () => {
  const { ada } = await setUp();
  const { saved, problems } = await ada.mutation(api.connector.saveStory, { ...handedIn, story: { ...story, title: "" } });
  expect(saved).toBeNull();
  expect(problems.join()).toContain("title");
  expect(await ada.query(api.reels.recent, NO_BROWSER)).toEqual([]);
});

test("only its owner can replace a story, and only before it is made", async () => {
  const { site, ada, bob } = await setUp();
  const { saved } = await ada.mutation(api.connector.saveStory, handedIn);
  const again = { ...handedIn, story: { ...story, title: "Take two" }, replaces: saved! };
  await expect(bob.mutation(api.connector.saveStory, again)).rejects.toThrow("belongs to someone else");
  await expect(site.mutation(api.connector.saveStory, handedIn)).rejects.toThrow("Sign in");
  expect(await ada.mutation(api.connector.saveStory, again)).toMatchObject({ saved });
  expect(await ada.query(api.reels.recent, NO_BROWSER)).toMatchObject([{ id: saved, title: "Take two" }]);
  await ada.mutation(api.reels.make, { ...NO_BROWSER, reelId: saved! });
  await expect(ada.mutation(api.connector.saveStory, again)).rejects.toThrow("can’t be changed right now");
});
