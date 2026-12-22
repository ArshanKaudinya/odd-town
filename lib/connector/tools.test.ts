import { createMcpHandler } from "@modelcontextprotocol/server";
import { ConvexError } from "convex/values";
import { fetchMutation, fetchQuery } from "convex/nextjs";
import { beforeEach, expect, test, vi } from "vitest";
import { SAMPLES } from "../../render/src/samples.ts";
import { buildConnector } from "./tools";

vi.mock("convex/nextjs", () => ({ fetchAction: vi.fn(), fetchMutation: vi.fn(), fetchQuery: vi.fn() }));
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
const story = JSON.parse(JSON.stringify(SAMPLES["cats-and-tables"]));

test("the guide holds the rules for writing and for staging in the chosen style", async () => {
  const { content } = await use("get_guide", { style: "paper-blocks" });
  expect(content[0].text).toContain("THE SCRIPT");
  expect(content[0].text).toContain("startWord");
});

test("a saved story leads to its page, and problems come back as something to fix", async () => {
  vi.mocked(fetchMutation).mockResolvedValueOnce({ saved: "reel1", problems: [] });
  expect((await use("save_story", { style: "blocky-toon", idea: "cats", story: complete(story) })).content[0].text).toContain("https://oddtown.test/reels/reel1");
  expect(vi.mocked(fetchMutation).mock.lastCall?.[2]).toEqual({ token: "ada's pass" });
  vi.mocked(fetchMutation).mockResolvedValueOnce({ saved: null, problems: ["The title is missing."] });
  expect(await use("save_story", { style: "blocky-toon", idea: "cats", story: complete(story) })).toMatchObject({ isError: true, content: [{ text: expect.stringContaining("The title is missing.") }] });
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

/** The samples leave out what they do not use; a story from outside spells everything out. */
function complete(sample: typeof story) {
  return { ...sample, lines: sample.lines.map((line: typeof story) => ({ ...line, shots: line.shots.map((shot: typeof story) => ({
    camera: [], ...shot,
    cast: shot.cast.map((member: typeof story) => ({ says: "", moodAfter: member.mood, beats: [], ...member })),
    exhibits: shot.exhibits.map((exhibit: typeof story) => ({ beats: [], ...exhibit })),
  })) })) };
}
