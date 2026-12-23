/** Finds and reads Wikipedia pages. */
import { z } from "zod";

const ADDRESS = "https://en.wikipedia.org/w/api.php";
const PAGES_PER_SEARCH = 2;
/** Long pages say how something is defined first, and why it happens much later. */
const CHARACTERS_PER_PAGE = 24_000;
const PATIENCE_MS = 20_000;

export interface Page { readonly title: string; readonly url: string; readonly text: string }

const ask = async <Schema extends z.ZodType>(question: Record<string, string>, answer: Schema): Promise<z.infer<Schema>> => {
  const response = await fetch(`${ADDRESS}?${new URLSearchParams({ action: "query", format: "json", formatversion: "2", ...question })}`, { headers: { "User-Agent": "Oddtown/1.0" }, signal: AbortSignal.timeout(PATIENCE_MS) });
  if (!response.ok) throw new Error(`Wikipedia answered ${response.status}`);
  return answer.parse(await response.json());
};

const foundSchema = z.object({ query: z.object({ search: z.array(z.object({ pageid: z.number() })) }) });
const idsFor = async (search: string) => (await ask({ list: "search", srsearch: search, srlimit: String(PAGES_PER_SEARCH) }, foundSchema)).query.search.map(({ pageid }) => pageid);

const readSchema = z.object({ query: z.object({ pages: z.array(z.object({ title: z.string(), fullurl: z.url(), extract: z.string().default("") })).length(1) }) });
const read = async (id: number): Promise<Page> => {
  const { title, fullurl, extract } = (await ask({ pageids: String(id), prop: "extracts|info", inprop: "url", explaintext: "1" }, readSchema)).query.pages[0]!;
  return { title, url: fullurl, text: extract.slice(0, CHARACTERS_PER_PAGE) };
};

export const pagesAbout = async (searches: readonly string[]): Promise<Page[]> => {
  const ids = await Promise.all(searches.map(idsFor));
  return Promise.all([...new Set(ids.flat())].map(read));
};
