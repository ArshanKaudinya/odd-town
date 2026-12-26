import type { Article, Topic, Written } from "../guide.ts";
import { CHARACTER } from "./character.ts";
import { DOING } from "./doing.ts";
import { MONEY } from "./money.ts";
import { MOVING } from "./moving.ts";
import { ODD } from "./odd.ts";
import { PEOPLE } from "./people.ts";
import { PLACES_IN_TOWN } from "./places.ts";
import { SAFETY } from "./safety.ts";
import { SCREEN } from "./screen.ts";
import { SECRETS_AND_VISITORS } from "./secrets.ts";
import { START } from "./start.ts";
import { STORY } from "./story.ts";
import { TOWN } from "./town.ts";

const WRITTEN: Readonly<Record<Topic, readonly Written[]>> = { start: START, moving: MOVING, character: CHARACTER, people: PEOPLE, doing: DOING, places: PLACES_IN_TOWN, money: MONEY, odd: ODD, secrets: SECRETS_AND_VISITORS, story: STORY, town: TOWN, screen: SCREEN, safety: SAFETY };
export const ARTICLES: readonly Article[] = (Object.keys(WRITTEN) as Topic[]).flatMap((topic) => WRITTEN[topic].map((one) => ({ ...one, topic })));
const BY_ID: ReadonlyMap<string, Article> = new Map(ARTICLES.map((one) => [one.id, one]));
export const articleCalled = (id: string): Article | undefined => BY_ID.get(id);
