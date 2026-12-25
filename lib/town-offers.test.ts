import { expect, test } from "vitest";
import { hasPicture } from "../components/town/deed-pictures";
import type { Thing } from "../town/drawing/vocabulary";
import { DEEDS } from "../town/src/deeds";
import { NEW_LIFE } from "../town/src/lives";
import { PLACE_IDS } from "../town/src/places";
import { deedsAt, dealingsWith, hereCalled, offersHere, surpriseFor, type Now } from "./town-offers";
import { deedWith } from "./town-words";

const [KEVIN, NELL] = [{ id: "kevin", name: "Kevin", away: 2 }, { id: "nell", name: "Nell", away: 9 }];
const quiet: Now = { life: { ...NEW_LIFE, coins: 20, bonds: [] }, around: [KEVIN, NELL], wanted: [], time: 5000, turn: 0 };
const labels = (now: Partial<Now>) => offersHere({ ...quiet, ...now }).map(({ label }) => label);
const letter: Thing = { id: "letter", base: "letter", color: "natural", text: "", pieces: [] };

test("nothing is offered twice", () => {
  for (let turn = 0; turn < 60; turn++) for (const at of [undefined, ...PLACE_IDS]) for (const around of [[], [KEVIN], [KEVIN, NELL]]) {
    const offered = offersHere({ ...quiet, around, at, turn }).map(({ id }) => id);
    expect(new Set(offered).size).toBe(offered.length);
  }
});
test("there is as much to do however much of it has been done", () => {
  const alone = { ...quiet, around: [] };
  const all = offersHere(alone).map(({ id }) => id);
  for (let count = 0; count <= all.length; count++) expect(offersHere({ ...alone, life: { ...quiet.life, done: Object.fromEntries(all.slice(0, count).map((id) => [id, 1])) } })).toHaveLength(all.length);
});
test("what they stand at comes first, then whoever they stand with", () => {
  expect(labels({ at: "ices" })[0]).toBe(DEEDS.find(({ place }) => place === "ices")!.label);
  expect(labels({ at: "ices" })).toContain("Talk to Kevin");
  expect(labels({ around: [NELL] })).not.toContain("Talk to Nell");
  expect([hereCalled({ ...quiet, at: "fountain" }), hereCalled(quiet), hereCalled({ around: [NELL] })]).toEqual(["At the fountain", "With Kevin", undefined]);
});
test("what has never been done is offered before what has", () => {
  const untried = offersHere({ ...quiet, around: [] })[0]!;
  expect(offersHere({ ...quiet, around: [], life: { ...quiet.life, done: { [untried.id]: 1 } } }).at(-1)!.id).toBe(untried.id);
});
test("whoever has no money is sent to the bank, unless it has just paid", () => {
  const broke = { ...quiet.life, coins: 0 };
  expect(labels({ around: [], life: broke })[0]).toBe(DEEDS.find(({ id }) => id === "withdraw")!.label);
  expect(labels({ around: [], life: { ...broke, paid: { withdraw: 4000 } } })).not.toContain(DEEDS.find(({ id }) => id === "withdraw")!.label);
});
test("two who are engaged can marry, wherever the other one is, and what the story asks for is there", () => {
  const life = { ...quiet.life, bonds: [{ id: "mabel", name: "Mabel", kind: "engaged", since: "9:00" } as const] };
  expect(labels({ life })[0]).toBe("Marry Mabel");
  expect(labels({ around: [], wanted: ["twist"] })[0]).toBe("Dance");
});
test("knows what is in somebody's hand", () => {
  expect(labels({ life: { ...quiet.life, holds: letter } })).toContain("Give Kevin the letter");
  expect(deedWith(DEEDS.find(({ id }) => id === "give")!, "Nell")).toBe("Give Nell flowers");
});
test("goes from strangers to friends to more, with five things to do with anybody", () => {
  const first = (kind?: "friends" | "engaged" | "married") => { const all = dealingsWith({ life: { ...quiet.life, bonds: kind ? [{ ...NELL, kind }] : [] }, turn: 3, them: NELL }); expect(all).toHaveLength(5); return all[0]!.label; };
  expect([first(), first("friends"), first("engaged"), first("married")]).toEqual(["Befriend Nell", "Propose to Nell", "Marry Nell", "Dance with Nell"]);
});
test("there is something to do at every place, with nobody about as well", () => { for (const id of PLACE_IDS) { expect(deedsAt(id, quiet).length).toBeGreaterThan(0); expect(deedsAt(id, quiet).length).toBeLessThan(7); } });
test("says the Dragon in the middle of a sentence", () => {
  const dragon = { id: "dragon", name: "The Dragon", away: 1 };
  expect(labels({ around: [dragon] })[0]).toBe("Talk to the Dragon");
  expect([hereCalled({ around: [dragon] }), deedWith(DEEDS.find(({ id }) => id === "hug")!, "The Dragon")]).toEqual(["With the Dragon", "Hug the Dragon"]);
});
test("a surprise is something new that can be done right away", () => {
  for (let i = 0; i < 100; i++) for (const around of [[], [KEVIN]]) {
    const life = { ...quiet.life, coins: 0, done: { dance: 1 } };
    const one = surpriseFor({ life, around, time: 5000 }, i / 100)!;
    expect(one.kind === "deed" && one.deed.id !== "dance" && !one.deed.price && (one.deed.needs === "nobody" || one.other === "kevin")).toBe(true);
  }
});
test("has a picture of every deed", () => { expect(DEEDS.filter(({ id }) => !hasPicture(id)).map(({ id }) => id)).toEqual([]); });
