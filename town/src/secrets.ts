/** What only happens to those who try: an ordinary deed at the right moment, in the right place or with the right thing in hand. Each has a hint, and goes into a book once it has been found. */
import { CRITTERS } from "./critters.ts";
import type { Around, Deed, Enacted } from "./deeds/deed.ts";
import type { Life } from "./lives.ts";
import type { Resident } from "./residents.ts";
import { SECRET_DEEDS } from "./secrets/index.ts";
import { isMet, type Need, type Seeker } from "./secrets/needs.ts";

/** Everything a secret can depend on. */
export interface Moment extends Around, Seeker { readonly deed: Deed; readonly life: Life; readonly them?: Resident }
/** What the book has a page for. */
export interface Find { readonly id: string; readonly title: string; /** What the book says as long as nobody has found it. */ readonly hint: string }
export interface Secret extends Find {
  /** The deeds that can turn into it. The first is the one to suggest. */ readonly deeds: readonly [string, ...string[]]; readonly needs: readonly Need[];
  /** Instead of what the deed would have been. Its price is paid in any case. */ readonly enact: (moment: Moment) => Enacted;
}
export const SECRETS: readonly Secret[] = SECRET_DEEDS;
/** The first one that fits the moment is played. */
export const secretFor = ({ deed: { id: deed }, them, ...seeker }: Seeker & { readonly deed: Pick<Deed, "id">; readonly them?: string }): Secret | undefined => SECRETS.find(({ id, deeds, needs }) => deeds.includes(deed) && needs.every((need) => isMet(need, seeker, { find: id, deed, them })));
/** The whole book, with those who pass by. */
export const FINDS: readonly Find[] = [...SECRETS, ...CRITTERS];
export const foundBy = ({ done }: Pick<Life, "done">) => FINDS.filter(({ id }) => done[id]);
