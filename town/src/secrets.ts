/** What only happens to those who try: an ordinary deed at the right moment, in the right place or with the right thing in hand. Each has a hint, and goes into a book once it has been found. */
import { CRITTERS } from "./critters.ts";
import type { Around, Deed, Enacted } from "./deeds/deed.ts";
import type { Life } from "./lives.ts";
import type { PlaceId } from "./places.ts";
import type { Resident } from "./residents.ts";
import type { Weather } from "./script.ts";
import { SECRET_DEEDS } from "./secrets/index.ts";

/** Everything a secret can depend on. */
export interface Moment extends Around {
  readonly deed: Deed; readonly life: Life; readonly them?: Resident;
  /** By the town's clock, from 0 to 24. */ readonly hour: number;
  /** The deeds they did just before this one, the latest last. */ readonly before: readonly string[];
  /** What they stand at. */ readonly place?: PlaceId; readonly weather?: Weather;
}
/** What the book has a page for. */
export interface Find { readonly id: string; readonly title: string; /** What the book says as long as nobody has found it. */ readonly hint: string }
export interface Secret extends Find {
  /** The deeds that can turn into it. */ readonly deeds: readonly string[]; readonly when: (moment: Moment) => boolean;
  /** Instead of what the deed would have been. Its price is paid in any case. */ readonly enact: (moment: Moment) => Enacted;
}
/** The first one that fits the moment is played. */
export const SECRETS: readonly Secret[] = SECRET_DEEDS;
/** The whole book, with those who pass by. */
export const FINDS: readonly Find[] = [...SECRETS, ...CRITTERS];
export const foundBy = ({ done }: Pick<Life, "done">) => FINDS.filter(({ id }) => done[id]);
