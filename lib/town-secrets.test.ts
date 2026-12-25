import { expect, test } from "vitest";
import { HOUR } from "../town/src/clock";
import { CRITTERS } from "../town/src/critters";
import { lifeOf, NEW_LIFE } from "../town/src/lives";
import { RESIDENTS, type Resident } from "../town/src/residents";
import { SECRETS } from "../town/src/secrets";
import type { Seeker } from "../town/src/secrets/needs";
import { openTown, runTown, type TownState } from "../town/src/town";
import { nearestSecret, paidFor, priceOf, secretNow, wouldFind } from "./town-secrets";

const nobody: Seeker = { life: { ...NEW_LIFE, coins: 0 }, before: [], place: undefined, weather: undefined };

test("somebody new always has a secret at hand that costs nothing they do not have", () => {
  for (let turn = 0; turn < 30; turn++) expect(priceOf(nearestSecret(nobody, turn)!)).toBe(0);
});
test("the nearest secret takes the fewest steps", () => {
  const fewest = Math.min(...SECRETS.map((one) => secretNow(one, nobody)).filter((one) => priceOf(one) === 0).map(({ steps }) => steps.length));
  expect(nearestSecret(nobody)!.steps).toHaveLength(fewest);
});
test("what has been found is not looked for again", () => {
  const all = Object.fromEntries(SECRETS.map(({ id }) => [id, 1]));
  expect(nearestSecret({ ...nobody, life: { ...nobody.life, done: all } })).toBeUndefined();
});
test("the last step of a secret is known to find it", () => {
  const alone = SECRETS.map((one) => secretNow(one, nobody)).find(({ steps }) => steps.length === 1 && steps[0]!.step.kind === "deed")!;
  const step = alone.steps[0]!.step;
  expect(step.kind === "deed" && wouldFind(nobody, step.deed, step.other)).toBe(true);
});
test("what a secret is said to pay is what the town pays", () => {
  const bea: Resident = { ...RESIDENTS[1]!, id: "bea", name: "Bea", look: { ...RESIDENTS[1]!.look, id: "bea" }, home: "plot-1-3", work: "plot-1-3" };
  const does = (town: TownState, id: string, deed: string): TownState => { const under = runTown(town, town.time + 1.5, [{ id, at: town.time + 1, kind: "order", who: "bea", order: { do: "deed", deed } }]); return runTown(under, under.log.find((scene) => scene.id === id)!.until + 0.2, []); };
  const once = does(runTown(openTown(), 13.5 * HOUR, [{ id: "in", at: 13.2 * HOUR, kind: "arrival", resident: bea }]), "first", "sing");
  const twice = does(once, "second", "sing");
  expect([lifeOf(once, "bea"), lifeOf(twice, "bea")].map(({ done }) => done["the-high-note"])).toEqual([undefined, 1]);
  expect(lifeOf(twice, "bea").coins - lifeOf(once, "bea").coins).toBe(paidFor("the-high-note"));
});
test("every secret has its coins, one of them takes some, and nobody who passes by pays", () => {
  expect(SECRETS.filter(({ id }) => paidFor(id) === 0)).toEqual([]);
  expect(SECRETS.filter(({ id }) => paidFor(id) < 0)).toHaveLength(1);
  expect(CRITTERS.filter(({ id }) => paidFor(id) !== 0)).toEqual([]);
});
