import assert from "node:assert/strict";
import { test } from "node:test";
import { readDraft, type Draft } from "../happening.ts";
import { hexFrom } from "../paint.ts";
import { list, record } from "../reading.ts";
import { RESIDENTS } from "../residents.ts";
import { asPlayed } from "../makeovers.ts";
import { isSafe } from "../safety.ts";
import { lengthOf } from "../script.ts";
import { HELPFUL, LONGEST_LABEL, MOST_CHOICES, taskFor } from "../story.ts";
import { CHAPTERS_IN_A_SAGA, FINALE, SAGAS, type Saga, type SagaChapter } from "./index.ts";

const LOCALS = RESIDENTS.map(({ id }) => id);
const CHAPTERS: readonly { readonly where: string; readonly chapter: SagaChapter }[] = [...SAGAS.flatMap(({ id, chapters }) => Object.entries(chapters).map(([key, chapter]) => ({ where: `${id}/${key}`, chapter }))), { where: "finale", chapter: FINALE }];
const read = ({ draft }: SagaChapter): Draft => readDraft(draft, LOCALS);
const idsOf = (value: unknown) => list(value).map((one) => String(record(one).id)).sort();

const pathsThrough = ({ chapters, opening }: Saga): string[][] => {
  const from = (key: string, before: readonly string[]): string[][] => {
    const path = [...before, key];
    const chapter = chapters[key];
    assert.ok(chapter, `${path.join(" > ")} leads nowhere`);
    assert.ok(path.length <= CHAPTERS_IN_A_SAGA, `${path.join(" > ")} goes on too long`);
    return chapter.choices.length ? chapter.choices.flatMap(({ next }) => from(next, path)) : [path];
  };
  return from(opening, []);
};

/** Every part of what was written is there in what was read. Colours come back as hex, and what was left out is filled in. */
const assertKept = (written: unknown, kept: unknown, where: string): void => {
  if (Array.isArray(written)) {
    assert.equal(list(kept).length, written.length, `${where} lost some of its list`);
    written.forEach((one, i) => assertKept(one, list(kept)[i], `${where}[${i}]`));
  } else if (written && typeof written === "object") {
    for (const [key, value] of Object.entries(written)) assertKept(value, record(kept)[key], `${where}.${key}`);
  } else if (written !== kept) assert.equal(kept, hexFrom(written), where);
};

test("there are eight stories, and whichever way people choose, each is five chapters long and has no chapter nobody can get to", () => {
  assert.equal(SAGAS.length, 8);
  assert.equal(new Set(SAGAS.map(({ id }) => id)).size, SAGAS.length);
  for (const saga of SAGAS) {
    const paths = pathsThrough(saga);
    for (const path of paths) assert.equal(path.length, CHAPTERS_IN_A_SAGA, `${saga.id}: ${path.join(" > ")}`);
    assert.deepEqual([...new Set(paths.flat())].sort(), Object.keys(saga.chapters).sort(), saga.id);
  }
});

test("nothing in a chapter is lost when it is read", () => {
  for (const { where, chapter } of CHAPTERS) {
    const { draft } = chapter;
    const kept = read(chapter);
    assertKept(draft.steps, kept.script.steps, `${where} steps`);
    assertKept(draft.newcomers ?? [], kept.script.newcomers, `${where} newcomers`);
    assert.deepEqual([...kept.script.cast].sort(), [...list(draft.cast)].sort(), `${where} cast`);
    assert.deepEqual(idsOf(kept.script.things), idsOf(draft.things), `${where} things`);
    for (const written of list(draft.things)) {
      const [{ id, text, pieces }, thing] = [record(written), kept.script.things.find((one) => one.id === record(written).id)!];
      assert.deepEqual([thing.text, ...thing.pieces.map((piece) => piece.text)], [text, ...list(pieces).map((piece) => record(piece).text)], `${where} ${id}`);
    }
    assertKept(draft.feelings ?? [], kept.feelings, `${where} feelings`);
    assert.deepEqual(kept.keeps.map(({ id }) => id), draft.keeps ?? [], `${where} keeps`);
    assert.deepEqual(kept.settles.map(({ id }) => id), draft.settles ?? [], `${where} settles`);
    assert.deepEqual([kept.title, kept.told, kept.whispers], [draft.title, draft.told, draft.whispers], where);
  }
});

test("a story can be told again to a town where its newcomers have stayed", () => {
  for (const { where, chapter } of CHAPTERS) {
    const settled = list(chapter.draft.newcomers).map((one) => String(record(one).id));
    assertKept(chapter.draft.steps, readDraft(chapter.draft, [...LOCALS, ...settled]).script.steps, where);
  }
});

test("a chapter is short, busy, and shows what it is about at once", () => {
  for (const { where, chapter } of CHAPTERS) {
    const { script: { steps, cast, things, newcomers } } = read(chapter);
    const spoken = steps.filter(({ kind }) => kind === "say").length;
    assert.ok(steps.length >= 8 && steps.length <= 14, `${where} has ${steps.length} steps`);
    assert.ok(spoken <= 6, `${where} has ${spoken} lines`);
    assert.ok(lengthOf(steps) < 55, `${where} takes ${lengthOf(steps)} seconds`);
    assert.ok(cast.length <= 4 && newcomers.length <= 2 && things.length <= 4, where);
    assert.ok(steps.slice(0, 3).some(({ kind }) => !["say", "act", "all"].includes(kind)), `${where} starts with nothing to see`);
    assert.ok(steps.some(({ kind }) => kind === "all"), `${where} leaves the street out of it`);
    assert.ok(cast.every((who) => steps.some((step) => "who" in step && step.who === who)), `${where} has somebody with nothing to do`);
  }
});

test("things and newcomers are there before anything is done with them", () => {
  for (const { where, chapter } of CHAPTERS) {
    const { script: { steps, newcomers, things } } = read(chapter);
    const here = new Set<string>(LOCALS);
    for (const step of steps) {
      if (step.kind === "arrive") { assert.ok(!here.has(step.who), `${where}: ${step.who} arrives twice`); here.add(step.who); continue; }
      if (step.kind === "thing") {
        if (!here.has(step.thing)) assert.ok(["pop-in", "drop-in", "slide-in"].includes(step.motion), `${where}: ${step.thing} is not brought in`);
        here.add(step.thing);
      }
      const named = [..."who" in step ? [step.who] : [], ...step.kind === "burst" ? [step.at] : [], ...step.kind === "move" && [...newcomers, ...things].some(({ id }) => id === step.to) ? [step.to] : []];
      for (const one of named) assert.ok(here.has(one), `${where}: ${one} is not there yet`);
      if (step.kind === "leave") here.delete(step.who);
    }
  }
});

test("everything that is said or written can be shown to anybody, and fits", () => {
  for (const { id, title } of SAGAS) assert.ok(isSafe(title) && title.length <= 32, id);
  for (const { where, chapter: { heading, draft, question, choices } } of CHAPTERS) {
    const lines = list(draft.steps).flatMap((step) => (record(step).kind === "say" ? [String(record(step).text)] : []));
    for (const line of lines) assert.ok(line.split(/\s+/).length <= 14, `${where}: ${line}`);
    const [told, whispers] = [String(draft.told), list(draft.whispers).map(String)];
    assert.ok(told.length <= 110 && !/[.!?]$/.test(told), `${where}: ${told}`);
    assert.equal(new Set(whispers).size, 3, where);
    for (const text of [heading, told, question, ...whispers, ...lines, ...choices.flatMap(({ label, means }) => [label, means])]) assert.ok(isSafe(text), `${where}: ${text}`);
    assert.equal(Boolean(question), choices.length > 0, where);
    assert.ok(choices.length === 0 || (choices.length >= 2 && choices.length <= MOST_CHOICES), where);
    for (const { label, means } of choices) assert.ok(label.length <= LONGEST_LABEL && /^[A-Z].*\.$/.test(means), `${where}: ${label}`);
    assert.equal(new Set(choices.map(({ label }) => label)).size, choices.length, where);
  }
});

test("everybody has something to do for the story until it goes on, and nothing once it is over", () => {
  const labels = new Set<string>();
  for (const { where, chapter: { task, choices } } of CHAPTERS) {
    assert.equal(Boolean(task), choices.length > 0, where);
    if (!task) continue;
    assert.ok(task.label.startsWith("{goal} ") && task.label.length <= 80 && !labels.has(task.label), where);
    labels.add(task.label);
    assert.ok(task.deeds.length >= 2 && task.deeds.length <= 6 && new Set(task.deeds).size === task.deeds.length, where);
    for (const deed of task.deeds) assert.ok(HELPFUL.some(({ id }) => id === deed), `${where}: ${deed}`);
    assert.ok(/^[A-Z].*\.$/.test(task.done) && isSafe(task.done) && isSafe(taskFor(task, 3).label), where);
  }
});

test("a newcomer is the same person in every chapter", () => {
  for (const { id, chapters } of SAGAS) {
    const known = new Map<string, unknown>();
    for (const newcomer of Object.values(chapters).flatMap(({ draft }) => list(draft.newcomers))) {
      const name = String(record(newcomer).id);
      assert.deepEqual(newcomer, known.get(name) ?? newcomer, `${id}: ${name}`);
      known.set(name, newcomer);
    }
  }
});

test("whatever way the colours go, nobody is left grey", () => {
  const saga = SAGAS.find(({ id }) => id === "colours")!;
  const grey = hexFrom("grey");
  for (const path of pathsThrough(saga)) {
    const scripts = path.map((key) => read(saga.chapters[key]!).script);
    for (const resident of RESIDENTS) {
      const { look } = scripts.reduce((person, script) => asPlayed(script, person).person, resident);
      const worn = [look.paint.top, look.paint.legs, look.paint.hat, ...look.garments.map(({ color }) => color)];
      const before = [resident.look.paint.top, resident.look.paint.legs, resident.look.paint.hat, ...resident.look.garments.map(({ color }) => color)];
      assert.equal(worn.filter((color) => color === grey).length, before.filter((color) => color === grey).length, `${path.join(" > ")}: ${resident.id}`);
    }
    const post = scripts.flatMap(({ steps }) => steps).findLast((step) => step.kind === "paint" && step.place === "post");
    assert.ok(post?.kind === "paint" && post.change.wall !== grey, path.join(" > "));
  }
});
