import { z } from "zod";
import { ask, type ModelKeys } from "./ask.ts";
import { ideaIn, type Brief, type Fact } from "./brief.ts";

/** Finding and copying facts is careful work, not clever work. */
const RESEARCHER = "openai/gpt-5-mini";
const FACTS_AT_MOST = 10;

const findingsSchema = z.object({ facts: z.array(z.object({ text: z.string(), url: z.string() })) });
const RESEARCH_BRIEF = `You research short cartoon reels. Search the web two or three times about what the visitor gave you, each time from a different side: how it really works or happened, the oddest documented case or record, and what people who deal with it every day complain about.

Then return 5 to ${FACTS_AT_MOST} facts a comedy writer could build on:
- Specific and checkable: a place, a year, a number, a rule, a name for the thing, an exact behaviour. Nothing a viewer already knows.
- One plain sentence each, in your own words, true without the page beside it.
- url is the page you read it on, copied exactly from the search results. If the results do not say it, leave it out.
- Leave out anything cruel, medical advice, and private people.
- For something made up or purely personal, research the real thing underneath it: for a dragon with an allergy, how allergies work.`;

const pagesIn = (results: readonly { readonly output?: unknown }[]) => new Set(results.flatMap(({ output }) => {
  const found = (output as { results?: { url?: string }[] } | undefined)?.results ?? [];
  return found.flatMap(({ url }) => (url ? [url] : []));
}));

/** Only facts from pages the search really returned are kept. */
export const lookUp = async (brief: Brief, keys: ModelKeys): Promise<Fact[]> => {
  const { answer, toolResults } = await ask(keys, {
    model: RESEARCHER, system: RESEARCH_BRIEF, content: ideaIn(brief), answer: findingsSchema,
    tools: ({ tools }) => ({ search: tools.perplexitySearch({ maxResults: 6 }) }),
  });
  const pages = pagesIn(toolResults);
  return answer.facts.filter(({ url }) => pages.has(url)).slice(0, FACTS_AT_MOST);
};
