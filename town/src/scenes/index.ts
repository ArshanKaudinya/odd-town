import { formOf, type Arc } from "./arc.ts";
import { FIRST_STREET } from "./arcs/first-street.ts";
import { echoes } from "./echoes.ts";
import type { Form, Occasion, Sketch } from "./form.ts";

export type { Occasion, Sketch } from "./form.ts";
export const ARCS: readonly Arc[] = [...FIRST_STREET];
const FORMS: readonly Form[] = [...echoes, ...ARCS.map(formOf)];

/** Picks what happens next among everything that could, by weight. Nothing is used again before it has rested. */
export const writeScene = (occasion: Occasion): Sketch | undefined => {
  const { town: { log }, time, chance } = occasion;
  const rested = FORMS.filter(({ id, rests }) => { const last = log.findLast(({ form }) => form === id); return !last || time - last.until > rests; });
  const inOrder = rested.map((form) => ({ form, at: chance.roll() ** (1 / form.weight) })).sort((a, b) => b.at - a.at);
  for (const { form } of inOrder) {
    const sketch = form.write(occasion);
    if (sketch) return { ...sketch, form: form.id };
  }
  return undefined;
};
