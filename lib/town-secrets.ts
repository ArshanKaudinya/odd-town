/** What the page knows about secrets: what there is to do for each, how far somebody has got with it, and which one is nearest. */
import { deedCalled } from "../town/src/deeds.ts";
import { placeCalled } from "../town/src/places.ts";
import { RESIDENTS, shortName } from "../town/src/residents.ts";
import { secretFor, SECRETS, type Secret } from "../town/src/secrets.ts";
import { recipeOf, stepsDone, type Seeker, type Step } from "../town/src/secrets/needs.ts";
import { deedWith } from "./town-words.ts";

export interface SecretNow { readonly secret: Secret; readonly steps: readonly { readonly step: Step; readonly label: string }[]; readonly stepsDone: number }

const PICKS_UP = "hold-";
const nameOf = (id: string) => shortName(RESIDENTS.find((one) => one.id === id)!.name);
const labelsOf = (steps: readonly Step[]) => steps.map((step, i) => {
  if (step.kind === "go") return `Go to ${placeCalled(step.place)!.name}`;
  const deed = deedCalled(step.deed)!;
  if (!step.other) return step.deed.startsWith(PICKS_UP) ? `Pick up: ${deed.label.toLowerCase()}` : deed.label;
  const before = steps[i - 1];
  return deedWith(deed, nameOf(step.other), before?.kind === "deed" && before.deed.startsWith(PICKS_UP) ? { id: before.deed.slice(PICKS_UP.length) } : undefined);
});
export const secretNow = (secret: Secret, seeking: Seeker): SecretNow => {
  const [steps, done] = [recipeOf(secret), stepsDone(secret, seeking)];
  return { secret, steps: steps.map((step, i) => ({ step, label: labelsOf(steps)[i]! })), stepsDone: done };
};
export const priceOf = ({ steps, stepsDone: done }: SecretNow) => steps.slice(done).reduce((sum, { step }) => sum + (step.kind === "deed" ? (deedCalled(step.deed)!.price ?? 0) : 0), 0);
/** The one with the least left to do, or another one of those with every `turn`. */
export const nearestSecret = (seeking: Seeker, turn = 0): SecretNow | undefined => {
  const all = SECRETS.filter(({ id }) => !seeking.life.done[id]).map((one) => secretNow(one, seeking)).filter((one) => priceOf(one) <= seeking.life.coins);
  const leftOf = ({ steps, stepsDone: done }: SecretNow) => steps.length - done - (done > 0 ? 0.5 : 0);
  const sorted = all.toSorted((a, b) => leftOf(a) - leftOf(b));
  return sorted[turn % sorted.length];
};
/** Whether doing this right now would turn into a secret that they have yet to find. */
export const wouldFind = (seeking: Seeker, id: string, other?: string): boolean => {
  const deed = deedCalled(id)!;
  const found = secretFor({ ...seeking, deed, place: deed.place ?? seeking.place, them: other });
  return found !== undefined && !seeking.life.done[found.id];
};
