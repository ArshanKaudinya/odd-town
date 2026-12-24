import { expect, test } from "vitest";
import { finishedCard } from "./finished-card";

const card = { title: "Cats", stage: "done", seconds: 30, style: "blocky-toon", cover: "https://site.test/poster", video: "https://site.test/video" } as const;

test("only a finished reel that can be played is shown before the rest of it is known", () => {
  expect(finishedCard(card)).toEqual({ title: "Cats", style: "blocky-toon", seconds: 30, cover: card.cover, video: card.video });
  expect(finishedCard({ ...card, cover: null })).toMatchObject({ video: card.video, cover: undefined });
  for (const unplayable of [{ stage: "finishing" }, { video: null }, { seconds: null }] as const) expect(finishedCard({ ...card, ...unplayable })).toBeNull();
});
