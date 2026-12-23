import { createMcpHandler } from "@modelcontextprotocol/server";
import { ConvexError } from "convex/values";
import { fetchMutation, fetchQuery } from "convex/nextjs";
import { beforeEach, expect, test, vi } from "vitest";
import { TONES } from "../../convex/options";
import { STAGING_RULES } from "../../convex/writer/staging";
import { TONE_BRIEFS } from "../../convex/writer/tones";
import { DIRECTING } from "../../render/src/directing.ts";
import { buildConnector } from "./tools";

vi.mock("convex/nextjs", () => ({ fetchMutation: vi.fn(), fetchQuery: vi.fn() }));
beforeEach(() => vi.stubEnv("CONNECTOR_ADDRESS", "https://oddtown.test/mcp"));

const connector = createMcpHandler(() => buildConnector("ada's pass"));
const ask = async (method: string, params: object = {}) => {
  const response = await connector.fetch(new Request("https://oddtown.test/mcp", {
    method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  }));
  const body = await response.text();
  return JSON.parse(body.startsWith("{") ? body : body.split("\n").find((line) => line.startsWith("data: "))!.slice(6)).result;
};
const use = (name: string, given: object) => ask("tools/call", { name, arguments: given });
const script = { style: "blocky-toon", idea: "cats", title: "Cats", lines: [{ text: "Your cat is running an experiment.", picture: "A cat pushes a mug." }] };

test("nothing of how we write and direct is told to anybody's Claude", async () => {
  const hello = await ask("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } });
  const { tools } = await ask("tools/list");
  const told = JSON.stringify([hello, tools]);
  expect(tools.map(({ name }: { name: string }) => name)).toEqual(["save_script", "make_reel", "check_reel", "list_reels"]);
  /** Printed on the website for everybody. */
  const captions = new Set<string>(TONES.map(({ does }) => does));
  const playbook = [STAGING_RULES, ...Object.values(DIRECTING), ...Object.values(TONE_BRIEFS).flatMap(({ script, staging }) => [script, staging])].join("\n").split(/\n|(?<=[.!?:]) /);
  const secrets = playbook.map((sentence) => sentence.trim()).filter((sentence) => sentence.length > 25 && !captions.has(sentence));
  expect(secrets.length).toBeGreaterThan(100);
  expect(secrets.filter((secret) => told.includes(JSON.stringify(secret).slice(1, -1)))).toEqual([]);
});

test("Claude is not asked to keep listening for new tools", async () => {
  const { capabilities } = await ask("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } });
  expect(capabilities.tools).toEqual({ listChanged: false });
});

test("a saved script leads to its page, and problems come back as something to fix", async () => {
  vi.mocked(fetchMutation).mockResolvedValueOnce({ saved: "reel1", problems: [] });
  expect((await use("save_script", script)).content[0].text).toContain("https://oddtown.test/reels/reel1");
  expect(vi.mocked(fetchMutation).mock.lastCall?.[2]).toEqual({ token: "ada's pass" });
  vi.mocked(fetchMutation).mockResolvedValueOnce({ saved: null, problems: ["The title is missing."] });
  expect(await use("save_script", script)).toMatchObject({ isError: true, content: [{ text: expect.stringContaining("The title is missing.") }] });
});

test("a reel whose shots are planned is not made without asking", async () => {
  vi.mocked(fetchQuery).mockResolvedValueOnce({ stage: "script", title: "Cats" });
  expect((await use("check_reel", { reel_id: "reel1" })).content[0].text).toContain("Ask the person");
});

test("refusals meant for people are passed on, and anything else is not", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(fetchMutation).mockRejectedValueOnce(new ConvexError("You’ve used today’s reels."));
  expect(await use("make_reel", { reel_id: "reel1" })).toMatchObject({ isError: true, content: [{ text: "You’ve used today’s reels." }] });
  vi.mocked(fetchMutation).mockRejectedValueOnce(new Error("secret internals"));
  expect(JSON.stringify(await use("make_reel", { reel_id: "reel1" }))).not.toContain("secret");
});

test("a finished reel comes with its video link", async () => {
  vi.mocked(fetchQuery).mockResolvedValueOnce({ stage: "done", title: "Cats", video: "https://files.test/video", download: "https://files.test/download" });
  expect((await use("check_reel", { reel_id: "reel1" })).content[0].text).toContain("https://files.test/video");
});
