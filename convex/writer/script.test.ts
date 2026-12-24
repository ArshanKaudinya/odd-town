import { expect, test } from "vitest";
import { LIMITS, wordsOf } from "../../render/src/story-spec.ts";
import { fitted, scriptProblems, settled, type Script } from "./script";

const pasted = "NARRATOR: The bus was late. (rain) It was always late. Today, it brought cake.";
const kept: Script = {
  source: "script", leftOut: false, title: "Late bus",
  lines: ["The bus was late.", "It was always late.", "Today, it brought cake."].map((text) => ({ text, picture: "" })),
};

test("a pasted script keeps its words and their order", () => {
  expect(scriptProblems(kept, pasted)).toEqual([]);
  expect(scriptProblems({ ...kept, lines: kept.lines.with(1, { text: "It was never on time.", picture: "" }) }, pasted)).toHaveLength(1);
  expect(scriptProblems({ ...kept, lines: kept.lines.toReversed() }, pasted)).not.toEqual([]);
});

test("a pasted script that is too long loses the lines it would miss least, and still says the rest word for word", () => {
  const lines = Array.from({ length: 30 }, (_, i) => ({ text: `Line ${i} says exactly nine words before it stops.`, picture: "", missed: i % 10 }));
  const script = fitted({ source: "script", title: "Long", lines });
  expect(script).toMatchObject({ leftOut: true, lines: { 0: { text: lines[0]!.text }, [script.lines.length - 1]: { text: lines[29]!.text } } });
  expect(script.lines.map(({ text }) => text)).not.toContain(lines[10]!.text);
  expect(scriptProblems(script, lines.map(({ text }) => text).join(" "))).toEqual([]);
  expect(fitted({ source: "script", title: "Short", lines: lines.slice(0, 5) }).leftOut).toBe(false);
});

test("a long sentence is split where a speaker would pause", () => {
  const text = "So I hid behind the flour sacks with a kitchen scale and a notebook, like a spy with a very small budget.";
  const { lines, leftOut } = fitted({ source: "script", title: "Spy", lines: [{ text, picture: "", missed: 5 }] });
  expect(lines.map((line) => line.text)).toEqual(["So I hid behind the flour sacks with a kitchen scale and a notebook,", "like a spy with a very small budget."]);
  expect(lines.every((line) => wordsOf(line.text).length <= LIMITS.wordsPerLine) && !leftOut).toBe(true);
});

test("a line of very long words is split as well, and one endless word is sent back", () => {
  const long = "extraordinarily".repeat(3);
  const { lines } = fitted({ source: "script", title: "Long", lines: [{ text: Array(5).fill(long).join(" "), picture: "", missed: 5 }] });
  expect(lines.every(({ text }) => text.length <= LIMITS.charactersPerLine)).toBe(true);
  const endless = fitted({ source: "script", title: "Long", lines: [{ text: "a".repeat(300), picture: "", missed: 5 }, ...kept.lines.map((line) => ({ ...line, missed: 5 }))] });
  expect(scriptProblems(endless, endless.lines.map(({ text }) => text).join(" "))).toEqual(["Line 1 is longer than 160 characters. Split it."]);
});

test("a table read changes only the lines it mends or cuts", () => {
  const line = { text: "The bus was late.", picture: "A wet bus stop." };
  expect(settled(line, { verdict: "keep", trouble: "", text: "ignored", picture: "ignored" })).toEqual([line]);
  expect(settled(line, { verdict: "cut", trouble: "dull", text: "", picture: "" })).toEqual([]);
  expect(settled(line, { verdict: "mend", trouble: "vague", text: "The bus came on Thursday.", picture: "" })).toEqual([{ text: "The bus came on Thursday.", picture: line.picture }]);
});
