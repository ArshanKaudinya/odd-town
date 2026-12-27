import assert from "node:assert/strict";
import { test } from "node:test";
import { readDraft } from "./happening.ts";
import { RESIDENTS } from "./residents.ts";
import { SAGAS } from "./sagas/index.ts";
import { showpieceOf, taskFor, type Chapter } from "./story.ts";

const chapterOf = (saga: number, id: string): Chapter => {
  const { draft, question, choices, heading, task } = SAGAS[saga]!.chapters[id]!;
  return { id: `${saga}-${id}`, saga: SAGAS[saga]!.id, sagaTitle: SAGAS[saga]!.title, number: 1, of: 5, heading, draft: readDraft(draft, RESIDENTS.map(({ id }) => id)), question, choices, closes: 3000, ...(task && { task: taskFor(task, 2) }) };
};

test("what a chapter was about stands on the square once it has been played, and grows until its task is done", () => {
  const story = { now: chapterOf(0, "lands"), until: 100 };
  const { goal } = story.now.task!;
  assert.equal(showpieceOf(story, 99), undefined);
  const [before, half, more] = [0, goal / 2, goal + 3].map((count) => showpieceOf({ ...story, helped: { anna: count } }, 100)!);
  assert.equal(before!.thing.id, "moonface");
  assert.deepEqual([before!.share, half!.share, more!.share], [0, 0.5, 1]);
});

test("every chapter leaves something, and the last one leaves all of it", () => {
  for (const [saga, { chapters }] of SAGAS.entries()) for (const [id, { task }] of Object.entries(chapters)) {
    const left = showpieceOf({ now: chapterOf(saga, id), until: 0 }, 1)!;
    assert.ok(left.thing.id, id);
    assert.equal(left.share, task ? 0 : 1, id);
  }
});
