/// <reference types="vite/client" />
import rateLimiter from "@convex-dev/rate-limiter/test";
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

beforeEach(() => { vi.useFakeTimers(); vi.stubEnv("WORKOS_CLIENT_ID", "client_test"); vi.stubEnv("AWS_BEARER_TOKEN_BEDROCK", "none"); vi.stubEnv("NETWORK_HASH_KEY", "network-secret"); vi.stubEnv("TOWN_PASS_SECRET", "pass-secret"); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); });

const setUp = () => {
  const site = convexTest(schema, import.meta.glob("./**/*.ts"));
  rateLimiter.register(site);
  const account = (subject: string) => site.withIdentity({ subject, tokenIdentifier: `https://api.workos.com/|${subject}` });
  return { site, ada: account("user_ada"), bob: account("user_bob") };
};
const visitor = "11111111-1111-4111-8111-111111111111";
const ownerOf = (subject: string) => `account:https://api.workos.com/user_management/client_test|${subject}`;

test("deleting everything takes one account's things and nobody else's, however many there are", async () => {
  const { site, ada, bob } = setUp();
  await bob.mutation(api.contact.send, { visitor, email: "bob@example.com", text: "Hello" });
  await site.run(async (ctx) => {
    for (let i = 0; i < 230; i++) await ctx.db.insert("messages", { owner: ownerOf("user_ada"), email: "ada@example.com", text: "Hello" });
    for (let day = 0; day < 120; day++) await ctx.db.insert("townVisits", { owner: ownerOf("user_ada"), day, seconds: 60, seenAt: 0 });
  });
  vi.setSystemTime(Date.now() + 1000);
  await ada.mutation(api.account.removeEverything, {});
  vi.setSystemTime(Date.now() + 1000);
  await ada.mutation(api.contact.send, { visitor, email: "ada@example.com", text: "Sent after asking" });
  await site.finishAllScheduledFunctions(vi.runAllTimers);
  expect(await site.run((ctx) => ctx.db.query("messages").collect())).toMatchObject([{ email: "bob@example.com" }, { text: "Sent after asking" }]);
  expect(await site.run((ctx) => ctx.db.query("townVisits").collect())).toEqual([]);
});

test("nobody deletes anything without signing in", async () => {
  await expect(setUp().site.mutation(api.account.removeEverything, {})).rejects.toThrow("Sign in to delete");
});
