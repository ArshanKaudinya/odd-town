import { expect, test } from "vitest";
import type { Thing } from "../town/drawing/vocabulary";
import { DEEDS } from "../town/src/deeds";
import { NEW_LIFE } from "../town/src/lives";
import { PLACE_IDS } from "../town/src/places";
import { dealt, kept, type Quick, type QuickNow } from "./town-quick";

const [KEVIN, NELL] = [{ id: "kevin", name: "Kevin", away: 2 }, { id: "nell", name: "Nell", away: 9 }];
const quiet: QuickNow = { life: { ...NEW_LIFE, coins: 20, bonds: [] }, around: [KEVIN, NELL], wanted: [], time: 5000, turn: 0, hasSecret: true, isOut: () => true };
const alone: QuickNow = { ...quiet, around: [] };
const ids = (row: readonly Quick[]) => row.map(({ id }) => id);
/** The places in the row where something else has turned up. */
const swapped = (before: readonly Quick[], after: readonly Quick[]) => before.flatMap(({ id }, i) => (after[i]!.id === id ? [] : [i]));
const LETTER: Thing = { id: "letter", base: "letter", color: "natural", text: "", pieces: [] };

test("there are always five different buttons, and the secret is the first", () => {
  for (let turn = 0; turn < 30; turn++) for (const at of [undefined, ...PLACE_IDS]) for (const around of [[], [KEVIN]]) for (const coins of [0, 20]) {
    const row = dealt({ ...quiet, life: { ...quiet.life, coins }, turn, at, around });
    expect(new Set(ids(row)).size).toBe(5);
    expect(row[0]!.id).toBe("secret");
  }
});
test("nothing changes while they walk about, meet people and earn coins", () => {
  const row = dealt(alone);
  expect(kept(row, { ...alone, at: "fountain", around: [KEVIN], time: 9000, turn: 0, life: { ...alone.life, coins: 80, holds: LETTER } })).toBe(row);
});
test("only the button that was used is something else afterwards", () => {
  const row = dealt(quiet);
  for (const [i, { id }] of row.entries()) {
    const after = kept(row, quiet, id);
    expect(swapped(row, after)).toEqual(i === 0 ? [] : [i]);
    expect(new Set(ids(after)).size).toBe(5);
  }
});
test("whatever takes its place fits where they are by then", () => {
  const row = dealt(alone);
  expect(kept(row, { ...alone, around: [KEVIN] }, row[3]!.id)[3]!.id).toBe("talk>kevin");
});
test("when somebody goes indoors, only what was to be done with them makes way", () => {
  const row = dealt(quiet);
  const withKevin = row.flatMap((one, i) => ("other" in one && one.other === "kevin" ? [i] : []));
  expect(withKevin.length).toBeGreaterThan(1);
  const after = kept(row, { ...quiet, around: [NELL], isOut: (who) => who !== "kevin" });
  expect(swapped(row, after)).toEqual(withKevin);
  expect(after.some((one) => "other" in one && one.other === "kevin")).toBe(false);
});
test("what they can no longer pay for makes way", () => {
  const row = dealt({ ...alone, at: "ices" });
  const paid = row.flatMap((one, i) => (one.kind === "deed" && one.deed.price ? [i] : []));
  expect(paid.length).toBeGreaterThan(0);
  expect(swapped(row, kept(row, { ...alone, at: "ices", life: { ...alone.life, coins: 0 } }))).toEqual(paid);
});
test("without a secret within reach its button becomes an ordinary one, and nothing else moves", () => {
  const row = dealt(alone);
  const after = kept(row, { ...alone, hasSecret: false });
  expect(swapped(row, after)).toEqual([0]);
  expect(kept(after, alone)).toBe(after);
});
test("a present is no longer what it said once their hand holds something else", () => {
  const giving = { ...quiet, life: { ...quiet.life, holds: LETTER } };
  const row = dealt(giving, dealt(quiet));
  const at = row.findIndex(({ id }) => id === "give>kevin");
  expect(row[at]!.label).toBe("Give Kevin the letter");
  expect(swapped(row, kept(row, { ...giving, life: { ...giving.life, holds: { ...LETTER, id: "banana" } } }))).toEqual([at]);
});
test("something else shows what was not there before", () => {
  const row = dealt(quiet);
  const next = dealt({ ...quiet, turn: 1 }, row);
  expect(swapped(row, next)).toEqual([1, 2, 3, 4]);
  expect(ids(next).slice(1).filter((id) => ids(row).includes(id))).toEqual([]);
});
test("a stop is only there for somebody who keeps doing something, and a wedding for the engaged", () => {
  const engaged = { ...alone, life: { ...alone.life, habit: { told: "is dancing" }, bonds: [{ ...NELL, kind: "engaged" } as const] } };
  const row = dealt(engaged);
  expect(ids(row).slice(1, 3)).toEqual(["stop", "marry>nell"]);
  expect(swapped(row, kept(row, alone))).toEqual([1, 2]);
});
test("keeps its buttons for somebody who has done everything", () => {
  const done = Object.fromEntries(DEEDS.map(({ id }) => [id, 1]));
  expect(new Set(ids(dealt({ ...alone, life: { ...alone.life, done } }))).size).toBe(5);
});
