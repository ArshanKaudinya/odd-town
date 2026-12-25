import assert from "node:assert/strict";
import { test } from "node:test";
import { MOODS } from "../../render/src/story-spec.ts";
import { HOUR } from "./clock.ts";
import { inTurn } from "./events.ts";
import { MOST } from "./happening.ts";
import { VOICES as MADE_VOICES } from "./making.ts";
import { RESIDENTS, type Resident } from "./residents.ts";
import { isSafe } from "./safety.ts";
import { VOICES } from "./scenes/voices.ts";
import { readyAnswer, saidBetween } from "./talk.ts";
import { openTown, runTown } from "./town.ts";

const person = (id: string, home: string, voice: string): Resident => ({ ...RESIDENTS[1]!, id, name: id, home, work: home, voice, look: { ...RESIDENTS[1]!.look, id } });
const NOON = 13.2 * HOUR;
const town = { ...runTown(openTown(), NOON, []), settlers: MADE_VOICES.map((voice, i) => person(`the-${voice}`, `plot-1-${i}`, voice)) };
const EVERYBODY = [...RESIDENTS.map(({ id }) => id), ...town.settlers.map(({ id }) => id)];
const REMARKS = ["Hello there", "Good morning, everyone.", "Where is the soup?", "I like your hat.", "Something has happened."];

test("everybody has something of their own to say to every kind of remark, and all of it is fit for the street", () => {
  assert.equal(EVERYBODY.length, Object.keys(VOICES).length);
  const heard = new Map<string, Set<string>>();
  for (const other of EVERYBODY) for (const text of REMARKS) for (const mood of MOODS) for (let time = 0; time < 12; time++) {
    const { reply, feels, warmth } = readyAnswer(town, NOON + time, { who: "bea", other, text, mood })!;
    assert.ok(isSafe(reply) && reply.split(" ").length <= MOST.words && !reply.includes("{"), `${other}: ${reply}`);
    assert.ok(MOODS.includes(feels) && [-1, 0, 1].includes(warmth));
    heard.set(other, (heard.get(other) ?? new Set()).add(reply));
  }
  const all = [...heard.values()].flatMap((lines) => [...lines]);
  assert.equal(new Set(all).size, all.length, "two of them say the same");
  for (const [other, lines] of heard) assert.ok(lines.size >= 18, `${other} knows only ${lines.size} lines`);
});

test("nobody answers with what they have just said to the same person", () => {
  const bea = person("bea", "plot-2-3", "optimist");
  const before = { ...town, settlers: [bea] };
  const said = [0, 1].reduce<{ readonly town: typeof before; readonly replies: readonly string[] }>((so, i) => {
    const { reply, feels, warmth } = readyAnswer(so.town, NOON, { who: "bea", other: "gus", text: "Hello", mood: "happy" })!;
    const next = runTown(so.town, so.town.time + 60, inTurn([{ id: `t${i}`, at: so.town.time + 1, kind: "order", who: "bea", order: { do: "talk", other: "gus", text: "Hello", mood: "happy", reply, feels, warmth } }]));
    return { town: { ...before, ...next, settlers: [bea] }, replies: [...so.replies, reply] };
  }, { town: before, replies: [] });
  assert.equal(new Set(said.replies).size, 2);
  assert.deepEqual(saidBetween(said.town, "gus", "bea").map(({ who }) => who), ["bea", "gus", "bea", "gus"]);
});

test("there is no answer from somebody who does not live here", () => assert.equal(readyAnswer(town, NOON, { who: "bea", other: "nobody", text: "Hello", mood: "happy" }), undefined));
