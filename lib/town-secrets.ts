/** What the page knows about secrets: what there is to do for each, how far somebody has got with it, and which one is nearest. */
import { chanceFor } from "../town/src/chance.ts";
import { deedCalled } from "../town/src/deeds.ts";
import { NEW_LIFE } from "../town/src/lives.ts";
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
/** The coins somebody gets for finding it, or loses if there are fewer than none. Those who only pass by pay nothing. It is the same whoever finds it, so two of the neighbours act it out. */
export const paidFor = (find: string): number => {
  const secret = SECRETS.find(({ id }) => id === find);
  if (!secret) return 0;
  const [me, them] = [RESIDENTS[0]!, RESIDENTS[1]!];
  const { leaves = [] } = secret.enact({ me, them, town: { lives: {}, bonds: {}, asked: [], feelings: {} }, chance: chanceFor(find), deed: deedCalled(secret.deeds[0])!, life: NEW_LIFE, before: [] });
  return leaves.reduce((sum, one) => (one.kind === "coins" && one.who === me.id ? sum + one.by : sum), 0);
};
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
