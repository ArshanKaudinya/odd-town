import assert from "node:assert/strict";
import { test } from "node:test";
import { chanceFor } from "./chance.ts";
import { ANSWERS, chatCalled, CHATS, chatted, saidBetween, type Chat } from "./chats.ts";
import { HOUR } from "./clock.ts";
import { MOST } from "./happening.ts";
import { NEW_LIFE, type Life } from "./lives.ts";
import { VOICES as MADE_VOICES, WANTS } from "./making.ts";
import { RESIDENTS, type Resident } from "./residents.ts";
import { isSafe } from "./safety.ts";
import { VOICES, type VoiceId } from "./scenes/voices.ts";
import { FINDS } from "./secrets.ts";
import { openTown, runTown } from "./town.ts";

const person = (id: string, home: string, voice: string, want = "the recipe"): Resident => ({ ...RESIDENTS[1]!, id, name: id, home, work: home, voice, want, look: { ...RESIDENTS[1]!.look, id } });
const BEA = person("bea", "plot-2-3", "optimist");
const SPEAKERS: readonly (readonly [VoiceId, Resident])[] = [...RESIDENTS.map((one) => [one.id as VoiceId, one] as const), ...MADE_VOICES.map((voice, i) => [voice, person(`the-${voice}`, `plot-1-${i}`, voice)] as const)];
const spoken = (chat: Chat, them: Resident, { life = NEW_LIFE, feelings, seed = 0, said = [] }: { readonly life?: Life; readonly feelings?: number; readonly seed?: number; readonly said?: readonly string[] } = {}) =>
  chatted(chat, { me: BEA, them, life, feelings, chance: chanceFor(chat.id, them.id, seed) }, new Set(said)).steps.flatMap((step) => (step.kind === "say" ? [step] : []));
const fitsABubble = (line: string) => line.split(" ").length <= MOST.words && line.length <= 90;

test("there is a button for everything one can say, and each says what it does", () => {
  assert.equal(new Set(CHATS.map(({ id }) => id)).size, CHATS.length);
  for (const { id, label, says, comebacks = [] } of CHATS) {
    assert.equal(chatCalled(id)?.label, label);
    assert.ok(label.length <= 22, label);
    assert.ok(says.length >= 2);
    for (const line of [label, ...says, ...comebacks]) assert.ok(isSafe(line) && fitsABubble(line), line);
  }
});

test("each of the 24 voices has two lines or more of its own for everything, and none says what another says", () => {
  assert.deepEqual(Object.keys(ANSWERS).sort(), Object.keys(VOICES).sort());
  const elsewhere = Object.values(VOICES).flatMap((voice) => Object.entries(voice).flatMap(([topic, lines]) => (topic === "temper" ? [] : lines)));
  const all = Object.values(ANSWERS).flatMap((answers) => Object.values(answers).flat());
  /** What somebody wants comes before the rest, so those are only compared as they stand. */
  assert.equal(new Set([...all, ...elsewhere]).size, all.length + new Set(elsewhere).size);
  for (const [voice, answers] of Object.entries(ANSWERS)) for (const [topic, lines] of Object.entries(answers)) {
    assert.ok(lines.length >= 2, `${voice}: ${topic}`);
    for (const line of lines) assert.ok(isSafe(line) && fitsABubble(line), `${voice}, ${line.split(" ").length} words, ${line.length} characters: ${line}`);
  }
});

test("everybody answers everything, in at most three lines, and says something else the next time", () => {
  for (const [voice, them] of SPEAKERS) for (const chat of CHATS) for (let seed = 0; seed < 6; seed++) {
    const lines = spoken(chat, them, { seed });
    assert.deepEqual(lines.slice(0, 2).map(({ who }) => who), ["bea", them.id], `${voice}: ${chat.id}`);
    assert.ok(lines.length <= 3 && lines.every(({ text }) => isSafe(text) && !text.includes("{")));
    const again = spoken(chat, them, { seed: seed + 100, said: lines.map(({ text }) => text) });
    if (chat.id !== "want") assert.notEqual(again[1]!.text, lines[1]!.text, `${voice}: ${chat.id}`);
    assert.notEqual(again[0]!.text, lines[0]!.text);
  }
});

test("whatever somebody wants fits into a bubble, however much it is", () => {
  const long = "to have a very large number of small things that nobody asks";
  for (const voice of MADE_VOICES) for (const want of [...WANTS, long]) {
    const [, { text } = { text: "" }] = spoken(chatCalled("want")!, person("x", "plot-1-1", voice, want));
    assert.ok(text.toLowerCase().startsWith(want.toLowerCase()) && fitsABubble(text), text);
  }
});

test("a secret that somebody passes on is one that the other one has yet to find", () => {
  const secret = chatCalled("secret")!;
  const [last, ...others] = FINDS;
  const life = (finds: readonly { readonly id: string }[]): Life => ({ ...NEW_LIFE, done: Object.fromEntries(finds.map(({ id }) => [id, 1])) });
  assert.equal(spoken(secret, RESIDENTS[0]!, { life: life(others) })[1]!.text, last!.hint);
  assert.ok(!FINDS.some(({ hint }) => hint === spoken(secret, RESIDENTS[0]!, { life: life(FINDS) })[1]!.text));
});

test("what they think of somebody depends on how they were treated", () => {
  const opinion = chatCalled("opinion")!;
  for (const [voice, them] of SPEAKERS) {
    const { fond, undecided, cool } = ANSWERS[voice];
    for (const [feelings, lines] of [[4, fond], [0, undecided], [-2, cool]] as const) assert.ok(lines.includes(spoken(opinion, them, { feelings })[1]!.text), `${voice} at ${feelings}`);
    assert.ok(undecided.includes(spoken(opinion, them)[1]!.text));
  }
});

test("a chat is played on the street, and does what it does to how somebody feels", () => {
  const start = runTown(openTown(), 13.5 * HOUR, [{ id: "in", at: 13.2 * HOUR, kind: "arrival", resident: BEA }]);
  const town = ["hello", "compliment", "tease"].reduce((now, chat, i) => runTown(now, now.time + 60, [{ id: `c${i}`, at: now.time + 1, kind: "order", who: "bea", order: { do: "chat", other: "gus", chat } }]), start);
  const said = saidBetween(town, "gus", "bea");
  assert.ok(said.length >= 6 && said.length <= 9);
  assert.equal(new Set(said.map(({ text }) => text)).size, said.length);
  assert.equal(town.feelings["gus>bea"], 1);
});
