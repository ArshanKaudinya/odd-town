import { expect, test } from "vitest";
import { NEW_LIFE } from "../town/src/lives";
import { SECRETS } from "../town/src/secrets";
import type { Seeker } from "../town/src/secrets/needs";
import { nearestSecret, priceOf, secretNow, wouldFind } from "./town-secrets";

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
