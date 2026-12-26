import { describe, expect, test } from "vitest";
import { DEEDS, GROUPS, deedCalled } from "../../town/src/deeds.ts";
import { placeCalled } from "../../town/src/places.ts";
import { isSafe } from "../../town/src/safety.ts";
import { ARTICLES, TOPICS, articleCalled, isFor, labelOf, questionsFor } from "./index.ts";
import { DEED_FACTS, FIND_FACTS, JOB_FACTS, PLACE_FACTS, RESIDENT_FACTS } from "./data.ts";

const FACTS = [...DEED_FACTS.map(({ fact }) => fact), ...PLACE_FACTS, ...JOB_FACTS, ...RESIDENT_FACTS.map(({ fact }) => fact), ...FIND_FACTS.flatMap(({ hidden, found }) => [hidden, found])];
const sentencesIn = (text: string) => text.split(/[.?!](?:”)?(?= |$)/).filter((one) => one.trim()).length;

describe.each(ARTICLES.map((one) => [one.id, one] as const))("%s", (id, { question, answer, asks, presses }) => {
  test("is short, plain and fit for everybody", () => {
    expect(sentencesIn(answer)).toBeGreaterThanOrEqual(2);
    expect(sentencesIn(answer)).toBeLessThanOrEqual(5);
    for (const text of [question, answer]) { expect(text).not.toMatch(/[—–!']/); expect(isSafe(text), text).toBe(true); }
    expect(question).toMatch(/^[A-Z].*[.?]$/);
  });
  test("can be asked for in many ways", () => { expect(asks.length).toBeGreaterThanOrEqual(8); expect(new Set(asks).size).toBe(asks.length); });
  test("leads on to things that exist", () => {
    expect(presses.length).toBeLessThanOrEqual(3);
    for (const press of presses) {
      if (press.kind === "deed") expect(deedCalled(press.id), press.id).toBeDefined();
      if (press.kind === "place") expect(placeCalled(press.id), press.id).toBeDefined();
      if (press.kind === "read") { expect(articleCalled(press.id), press.id).toBeDefined(); expect(press.id).not.toBe(id); }
    }
  });
});

describe("the whole guide", () => {
  test("gives every article an address of its own on the page", () => {
    const ids = [...ARTICLES.map(({ id }) => id), ...DEEDS.map(({ id }) => id), ...Object.keys(GROUPS), ...Object.keys(TOPICS).map((topic) => `about-${topic}`)];
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });
  test("covers every topic", () => { for (const topic of Object.keys(TOPICS)) expect(ARTICLES.filter((one) => one.topic === topic).length, topic).toBeGreaterThan(5); });
  test("never asks the same thing in two places", () => {
    const asks = ARTICLES.flatMap(({ id, asks }) => asks.map((ask) => ({ id, ask })));
    const twice = asks.filter(({ id, ask }) => asks.some((one) => one.ask === ask && one.id !== id));
    expect(twice).toEqual([]);
  });
  test("has an answer from the data for everything there is", () => { for (const { question, answer } of FACTS) { expect(question.length).toBeGreaterThan(1); expect(answer).toMatch(/[.?!”]$/); expect(answer).not.toMatch(/undefined|[—–]/); } });
});

describe("what somebody can press", () => {
  test("whoever only watches is offered nothing that takes a character", () => {
    expect(isFor({ kind: "deed", id: "wave" }, false)).toBe(false);
    expect(isFor({ kind: "open", part: "clothes" }, false)).toBe(false);
    expect(isFor({ kind: "open", part: "map" }, false)).toBe(true);
  });
  test("says who it is done with", () => { expect(labelOf({ kind: "deed", id: "fight", other: { id: "kevin", name: "Kevin" } }, true)).toBe("Throw hands with Kevin"); });
  test("shows a place to those who cannot go there", () => {
    expect(labelOf({ kind: "place", id: "fountain" }, true)).toBe("Go to the fountain");
    expect(labelOf({ kind: "place", id: "fountain" }, false)).toBe("Show the fountain");
  });
});

describe("before anything is typed", () => {
  const ids = (...args: Parameters<typeof questionsFor>) => questionsFor(...args).map(({ id }) => id);
  test("there are always six questions", () => {
    expect(ids(undefined, { hasCharacter: false, isTouch: false })).toHaveLength(6);
    expect(new Set(ids({ time: 0 }, { hasCharacter: true, isTouch: true })).size).toBe(6);
  });
  test("they fit the moment", () => {
    expect(ids({ time: 23 * 3600 }, { hasCharacter: true, isTouch: false })).toContain("why-is-it-dark");
    expect(ids({ time: 12 * 3600 }, { hasCharacter: true, isTouch: false })).toContain("how-to-walk");
    expect(ids({ time: 12 * 3600 }, { hasCharacter: false, isTouch: false })).toContain("make-character");
  });
});
