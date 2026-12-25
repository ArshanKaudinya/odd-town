import { expect, test } from "vitest";
import { hasPicture } from "../components/town/deed-pictures";
import { DEEDS } from "../town/src/deeds";
import { NEW_LIFE } from "../town/src/lives";
import type { Thing } from "../render/src/story-spec";
import { dealingsWith, suggestionsFor, type Now } from "./town-suggestions";
import { deedWith, lineIn, talkIn } from "./town-words";

const [KEVIN, NELL] = [{ id: "kevin", name: "Kevin" }, { id: "nell", name: "Nell" }];
const quiet: Now = { life: { ...NEW_LIFE, bonds: [] }, around: [KEVIN, NELL], wanted: [], time: 5000, turn: 0 };
const labels = (now: Partial<Now>) => suggestionsFor({ ...quiet, ...now }).map(({ label }) => label);
const letter: Thing = { id: "letter", base: "letter", color: "natural", text: "", pieces: [] };

test("offers something with whoever is near, somebody to talk to, something new and something to type", () => {
  const offered = suggestionsFor(quiet);
  expect(offered[0]!.label).toBe("Throw hands with Kevin");
  expect(offered.map(({ kind }) => kind)).toEqual(expect.arrayContaining(["deed", "talk", "idea"]));
  expect(offered).toEqual(suggestionsFor(quiet));
});

test("sends whoever has no money to the bank, unless it has just paid", () => {
  const broke = { ...quiet.life, coins: 0 };
  expect(labels({ life: broke })[0]).toBe("Go to the bank");
  expect(labels({ life: { ...broke, done: { withdraw: 1 }, paid: { withdraw: 4000 } } })).not.toContain("Go to the bank");
});

test("puts the wedding first once two are engaged, wherever the other one is", () => {
  const life = { ...quiet.life, bonds: [{ id: "mabel", name: "Mabel", kind: "engaged", since: "9:00" } as const] };
  expect(labels({ life })[0]).toBe("Marry Mabel");
  expect(dealingsWith({ life, time: 0, them: NELL }).map(({ label }) => label)).not.toContain("Propose to Nell");
});

test("offers what the story asks for before anything else", () => { expect(labels({ wanted: ["twist"], life: { ...quiet.life, coins: 0 } }).slice(0, 2)).toEqual(["Dance", "Go to the bank"]); });

test("knows what is in somebody's hand", () => {
  const life = { ...quiet.life, holds: letter };
  expect(labels({ life })[0]).toBe("Give Kevin the letter");
  expect(deedWith(DEEDS.find(({ id }) => id === "give")!, "Nell")).toBe("Give Nell flowers");
});

test("never repeats itself, never offers what cannot be paid, and has something with nobody about", () => {
  for (let turn = 0; turn < 60; turn++) for (const around of [[], [KEVIN], [KEVIN, NELL]]) {
    const offered = suggestionsFor({ ...quiet, around, turn, life: { ...quiet.life, coins: 1 } });
    expect(new Set(offered.map(({ id }) => id)).size).toBe(offered.length);
    expect(offered.length).toBeGreaterThan(2);
    for (const one of offered) if (one.kind === "deed") expect(one.deed.price ?? 0).toBeLessThan(2);
  }
});

test("goes from strangers to friends to more, and always leaves three things to do with somebody", () => {
  const first = (kind?: "friends" | "engaged" | "married") => { const all = dealingsWith({ life: { ...quiet.life, bonds: kind ? [{ ...NELL, kind }] : [] }, time: 0, them: NELL }); expect(all).toHaveLength(3); return all[0]!.label; };
  expect([first(), first("friends"), first("engaged"), first("married")]).toEqual(["Befriend Nell", "Propose to Nell", "Marry Nell", "Dance with Nell"]);
});

test("tells words to be said from things to be done", () => {
  expect(lineIn("say good morning", [KEVIN])).toBe("good morning");
  expect(lineIn("“Nice hat, Kevin.”", [KEVIN])).toBe("Nice hat, Kevin.");
  expect(lineIn("say good morning to Kevin", [KEVIN])).toBeUndefined();
  expect(lineIn("dance on the table", [KEVIN])).toBeUndefined();
  expect(talkIn("talk to Kevin", [NELL, KEVIN])).toEqual(KEVIN);
  expect(talkIn("talk to Kevin", [{ id: "x1", name: "Lord Kevin" }, KEVIN])).toEqual(KEVIN);
  expect(talkIn("talk to Kevin about the giant snail he hides", [KEVIN])).toBeUndefined();
});

test("has a picture of every deed", () => { expect(DEEDS.filter(({ id }) => !hasPicture(id)).map(({ id }) => id)).toEqual([]); });
