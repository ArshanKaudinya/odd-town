import assert from "node:assert/strict";
import { test } from "node:test";
import { landingsIn } from "./landings.ts";
import { layOut, VOICE_RATE } from "./narration.ts";
import { SAMPLES } from "./samples.ts";
import { scoreFor } from "./score.ts";
import { tidied, wordsOf } from "./story-spec.ts";

test("a reel ends soon after its last word, with a closing chord that is over when it is", () => {
  for (const story of Object.values(SAMPLES)) {
    const { timing } = layOut(story, story.lines.map(({ text }) => {
      const words = wordsOf(text).map((_, i) => ({ start: i * 0.3, end: i * 0.3 + 0.25 }));
      return { samples: new Int16Array(Math.ceil((words.at(-1)!.end + 0.3) * VOICE_RATE)), words };
    }));
    const { end } = timing.lines.at(-1)!;
    assert.ok(timing.duration - end >= 0.7 && timing.duration - end <= 0.9);
    const closing = scoreFor({ story, timing }).filter(({ at }) => at > end);
    assert.ok(closing.length >= 4);
    for (const { at, seconds } of closing) assert.ok(seconds > 0.4 && at + seconds <= timing.duration + 1e-9);
  }
});

test("what is pushed on the very last word still lands, and is seen lying there", () => {
  const [sample, text] = [SAMPLES["cats-and-tables"], "So he pushed it."];
  const kitchen = sample.lines[3]!.shots[0]!;
  const last = { text, highlight: "", shots: [{ ...kitchen, startWord: 0, hitWord: 3, sticker: "", exhibits: [], acts: [{ at: 3, who: "cat", does: "push-off" as const, thing: "mug", to: "" }] }] };
  const story = tidied({ ...sample, lines: [sample.lines[0]!, last] });
  const spoken = story.lines.map((line) => ({ samples: new Int16Array(VOICE_RATE * 10), words: wordsOf(line.text).map((_, i) => ({ start: i * 0.2, end: i * 0.2 + 0.2 })) }));
  const { timing, voice } = layOut(story, spoken);
  const landing = landingsIn({ story, timing }).at(-1)!;
  assert.ok(landing.at > timing.lines.at(-1)!.end + 0.4);
  assert.ok(Math.abs(timing.duration - landing.at - 0.5) < 1e-9);
  assert.equal(voice.length, Math.ceil(timing.duration * VOICE_RATE));
});
