import { formOf, type Arc } from "./arc.ts";
import { FEUDS } from "./arcs/feuds.ts";
import { FIRST_STREET } from "./arcs/first-street.ts";
import { ODDITIES } from "./arcs/oddities.ts";
import { SCHEMES } from "./arcs/schemes.ts";
import { SECRETS } from "./arcs/secrets.ts";
import { echoes } from "./echoes.ts";
import type { Form, Occasion, Sketch } from "./form.ts";

export type { Occasion, Sketch } from "./form.ts";
export const ARCS: readonly Arc[] = [...FIRST_STREET, ...FEUDS, ...SCHEMES, ...SECRETS, ...ODDITIES];
const FORMS: readonly Form[] = [...echoes, ...ARCS.map(formOf)];

/** Picks what happens next among everything that could, by weight. Nothing is used again before it has rested. */
/** `now` is for when somebody asked for it. */
export const writeScene = (occasion: Occasion, now = false): Sketch | undefined => {
  const { town: { log }, time, chance } = occasion;
  const rested = FORMS.filter(({ id, rests }) => { const last = log.findLast(({ form }) => form === id); return now || !last || time - last.until > rests; });
  const inOrder = rested.map((form) => ({ form, at: chance.roll() ** (1 / form.weight) })).sort((a, b) => b.at - a.at);
  for (const { form } of inOrder) {
    const sketch = form.write(occasion);
    if (sketch) return { ...sketch, form: form.id };
  }
  return undefined;
};
