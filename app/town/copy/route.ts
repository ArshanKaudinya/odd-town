import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";

/** The last copy of the town. It is half a megabyte, so the site's cache hands it out and the database is asked once a minute, however many people arrive. */
export const GET = async () => Response.json(await fetchQuery(api.town.copies.latest, {}), { headers: { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=60" } });
