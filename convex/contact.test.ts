/// <reference types="vite/client" />
import rateLimiter from "@convex-dev/rate-limiter/test";
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const visitor = "11111111-1111-4111-8111-111111111111";
const setUp = () => {
  const site = convexTest(schema, import.meta.glob("./**/*.ts"));
  rateLimiter.register(site);
  return site;
};
beforeEach(() => { vi.stubEnv("NETWORK_HASH_KEY", "network-secret"); vi.stubEnv("WORKOS_CLIENT_ID", "client_test"); vi.stubEnv("AWS_BEARER_TOKEN_BEDROCK", "none"); });
afterEach(() => { vi.unstubAllEnvs(); });

test("a message is kept, tidied", async () => {
  const site = setUp();
  await site.mutation(api.contact.send, { visitor, email: " ada@example.com ", text: "  Hello  " });
  expect(await site.run((ctx) => ctx.db.query("messages").collect())).toMatchObject([{ owner: `browser:${visitor}`, email: "ada@example.com", text: "Hello" }]);
});

test("a message nobody could answer or read is refused", async () => {
  const site = setUp();
  await expect(site.mutation(api.contact.send, { visitor, email: "ada", text: "Hello" })).rejects.toThrow("Check your email address");
  await expect(site.mutation(api.contact.send, { visitor, email: "ada@example.com", text: "  " })).rejects.toThrow("Write a message first");
  await expect(site.mutation(api.contact.send, { visitor, email: "ada@example.com", text: "a".repeat(2001) })).rejects.toThrow("2000 characters");
});

test("one person can send only so many messages a day", async () => {
  const site = setUp();
  const send = () => site.mutation(api.contact.send, { visitor, email: "ada@example.com", text: "Hello" });
  for (let i = 0; i < 5; i++) await send();
  await expect(send()).rejects.toThrow("Try again tomorrow");
});
