import { expect, test } from "vitest";
import { addAfter, packUnsaved, problemWith, rebase, saysTheSame, scriptSaver, unpackUnsaved, type DraftLine, type StagedLine } from "./script-draft";

const draftOf = (...texts: string[]): DraftLine[] => texts.map((text, key) => ({ key, text }));
const six = "one two three four five six";
const good = draftOf(six, six, six, six, six);

test("a draft within the limits has no problem", () => expect(problemWith(good)).toBe(""));

test("each limit says what to change", () => {
  expect(problemWith([...good, { key: 9, text: Array(19).fill("word").join(" ") }])).toBe("Line 6 has 19 words. Keep each line to 18.");
  expect(problemWith(draftOf(...Array(11).fill(Array(17).fill("word").join(" "))))).toBe("The script has 187 words. Cut it to 180 or fewer.");
  expect(problemWith(draftOf("a", "b", " "))).toBe("The script has 2 words. It needs at least 5.");
});

test("saves run in order and count from the save before", async () => {
  const sent: StagedLine[][] = [];
  const bases: string[][] = [];
  const save = scriptSaver(good, async (lines, editedFrom) => {
    sent.push(lines);
    bases.push(editedFrom);
  });
  const first = addAfter(good.slice(1), 1).map((line, i) => (i === 2 ? { ...line, text: "new" } : line));
  const second = first.slice(1);
  await Promise.all([save(first), save(second), save(second)]);
  expect(sent.map((lines) => lines.map(({ from }) => from))).toEqual([[1, 2, 2, 3, 4], [1, 2, 3, 4]]);
  expect(bases).toEqual([good, first].map((lines) => lines.map(({ text }) => text)));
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

test("a draft that was never saved comes back over the script it was typed over", async () => {
  const typed = addAfter(good.slice(1), 1).map((line, i) => (i === 2 ? { ...line, text: "half a " } : line));
  const { saved, draft: restored } = unpackUnsaved(packUnsaved(good, typed));
  expect(saved).toEqual(good);
  expect(restored.map(({ text }) => text)).toEqual(typed.map(({ text }) => text));
  const sent: StagedLine[][] = [];
  await scriptSaver(good, async (lines) => { sent.push(lines); })(restored);
  expect(sent[0]!.map(({ from }) => from)).toEqual([1, 2, 2, 3, 4]);
});

test("blank lines and loose spaces in the last save don't make it look like another script", () => {
  const saved = [{ key: 0, text: "  one   two " }, { key: 7, text: " " }, { key: 1, text: "three" }];
  const unpacked = unpackUnsaved(packUnsaved(saved, [{ key: 1, text: "four" }]));
  expect(unpacked.draft).toEqual([{ key: 1, text: "four" }]);
  for (const lines of [saved, unpacked.saved]) expect(saysTheSame(lines, ["one two", "three"])).toBe(true);
});

test("a draft of a script that has been replaced comes back, and is told apart from the new one", () => {
  const typed = good.with(4, { key: 4, text: "precious" });
  const { saved, draft } = unpackUnsaved(packUnsaved(good, typed));
  expect(draft).toEqual(typed);
  expect(saysTheSame(saved, ["something else"])).toBe(false);
});

test("a draft moved onto another script keeps the staging of the lines it shares with it", async () => {
  const other = ["another opening", "b", "c", "d"];
  const mine = [{ key: 0, text: "a" }, { key: 2, text: "c" }, { key: 1, text: " b" }, { key: 3, text: "my ending" }, { key: 9, text: "and more" }];
  const moved = rebase(mine, other);
  expect(moved.map(({ text }) => text)).toEqual(mine.map(({ text }) => text));
  const sent: StagedLine[][] = [];
  await scriptSaver(draftOf(...other), async (lines) => { sent.push(lines); })(moved);
  expect(sent[0]!.map(({ from }) => from)).toEqual([0, 2, 1, 3, 3]);
});
