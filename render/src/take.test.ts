import assert from "node:assert/strict";
import { test } from "node:test";
import { VOICE_RATE } from "./narration.ts";
import { matchWords, splitIntoLines } from "./take.ts";

const heard = (...texts: string[]) => texts.map((text, i) => ({ text, start: i, end: i + 0.8 }));

test("punctuation and capitals do not count as misreadings", () => {
  const { words, agreement } = matchWords(["Break", "a", "promise,", "wear", "it."], heard("break", "a", "promise", "wear", "it"));
  assert.equal(agreement, 1);
  assert.deepEqual(words[4], { start: 4, end: 4.8 });
});

test("a word heard differently still takes the time of what was heard", () => {
  const { words, agreement } = matchWords(["Say", "five", "more", "minutes"], heard("say", "5", "more", "minutes"));
  assert.equal(agreement, 0.75);
  assert.deepEqual(words[1], { start: 1, end: 1.8 });
});

test("a skipped word sits between its neighbours", () => {
  const { words } = matchWords(["I", "really", "whispered"], [{ text: "i", start: 0, end: 0.5 }, { text: "whispered", start: 0.9, end: 1.4 }]);
  assert.deepEqual(words, [{ start: 0, end: 0.5 }, { start: 0.5, end: 0.9 }, { start: 0.9, end: 1.4 }]);
});

test("an invented word does not shift the words after it", () => {
  const { words } = matchWords(["Look", "up"], heard("look", "um", "up"));
  assert.deepEqual(words[1], { start: 2, end: 2.8 });
});

test("silence gives no agreement", () => {
  const { words, agreement } = matchWords(["Hello", "there"], []);
  assert.equal(agreement, 0);
  assert.equal(words.length, 2);
});

test("one take is cut into lines at the quiet between them", () => {
  const samples = new Int16Array(VOICE_RATE * 2).fill(8000);
  samples.fill(0, VOICE_RATE * 0.95, VOICE_RATE * 1.05);
  const lines = splitIntoLines(["One two", "three"], { samples, words: [{ start: 0, end: 0.4 }, { start: 0.5, end: 0.95 }, { start: 1.05, end: 2 }] });
  const cut = lines[0]!.samples.length / VOICE_RATE;
  assert.ok(cut >= 0.95 && cut <= 1.05, `cut at ${cut}`);
  assert.equal(lines[0]!.samples.length + lines[1]!.samples.length, samples.length);
  assert.ok(Math.abs(lines[1]!.words[0]!.start - (1.05 - cut)) < 1e-9);
});
