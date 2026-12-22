import { expect, test } from "vitest";
import { addAfter, problemWith, scriptSaver, type DraftLine, type StagedLine } from "./script-draft";

const draftOf = (...texts: string[]): DraftLine[] => texts.map((text, key) => ({ key, text }));
const six = "one two three four five six";
const good = draftOf(six, six, six, six, six);

test("a draft within the limits has no problem", () => expect(problemWith(good)).toBe(""));

test("each limit says what to change", () => {
  expect(problemWith([...good, { key: 9, text: Array(19).fill("word").join(" ") }])).toBe("Line 6 has 19 words. Keep each line to 18.");
  expect(problemWith(draftOf(...Array(6).fill(Array(17).fill("word").join(" "))))).toBe("The script has 102 words. Cut it to 95 or fewer.");
  expect(problemWith(draftOf(six, six, six, six, " "))).toBe("The script needs at least 5 lines.");
  expect(problemWith(draftOf("a", "b", "c", "d", "e"))).toBe("The script has 5 words. It needs at least 30.");
});

test("saves run in order and count from the save before", async () => {
  const sent: StagedLine[][] = [];
  const save = scriptSaver(good, async (lines) => { sent.push(lines); });
  const first = addAfter(good.slice(1), 1).map((line, i) => (i === 2 ? { ...line, text: "new" } : line));
  const second = first.slice(1);
  await Promise.all([save(first), save(second), save(second)]);
  expect(sent.map((lines) => lines.map(({ from }) => from))).toEqual([[1, 2, 2, 3, 4], [1, 2, 3, 4]]);
});

test("blank lines are left out, and a refused save can be tried again", async () => {
  const sent: StagedLine[][] = [];
  let refuse = true;
  const save = scriptSaver(good, async (lines) => {
    if (refuse) throw new Error("no connection");
    sent.push(lines);
  });
  const draft = [...good.slice(0, 4), { key: 4, text: "changed" }, { key: 5, text: "  " }];
  await expect(save(draft)).rejects.toThrow("no connection");
  refuse = false;
  await save(draft);
  expect(sent).toEqual([[0, 1, 2, 3, 4].map((from) => ({ from, text: draft[from]!.text }))]);
});
