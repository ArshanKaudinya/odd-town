import { afterEach, expect, test, vi } from "vitest";
import { USUAL_OPTIONS } from "../options";
import { lookUp } from "./research";

afterEach(() => { vi.unstubAllGlobals(); });

test("a fact is kept with the address of the page it came from, and dropped when no such page was read", async () => {
  const fromModel = [{ searches: ["cat", "gravity", "tables"] }, { facts: [{ text: "Cats hunt with their paws.", page: 1 }, { text: "Made up.", page: 9 }] }];
  vi.stubGlobal("fetch", async (address: string | URL) => {
    const url = new URL(String(address));
    if (url.hostname !== "en.wikipedia.org") return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(fromModel.shift()) }] }, finishReason: "STOP" }] });
    if (url.searchParams.get("list")) return Response.json({ query: { search: [{ pageid: 6678 }] } });
    return Response.json({ query: { pages: [{ title: "Cat", fullurl: "https://en.wikipedia.org/wiki/Cat", extract: "The cat is a small animal." }] } });
  });
  expect(await lookUp({ idea: "cats", style: "cartoon-3d", options: USUAL_OPTIONS }, "key")).toEqual([{ text: "Cats hunt with their paws.", url: "https://en.wikipedia.org/wiki/Cat" }]);
});
