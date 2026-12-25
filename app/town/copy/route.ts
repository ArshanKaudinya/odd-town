import { gunzipSync } from "node:zlib";
import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";

/** The last copy of the town. The site's cache hands it out, so the database is hardly ever asked, however many people arrive. Whatever happened since, a page asks for itself. */
export const GET = async () => {
  const copy = await fetchQuery(api.town.copies.newest, {});
  return Response.json(copy && { at: copy.at, state: gunzipSync(new Uint8Array(copy.packed)).toString(), takenDown: copy.takenDown }, { headers: { "Cache-Control": "public, max-age=0, s-maxage=600, stale-while-revalidate=60" } });
};
