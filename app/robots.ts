import type { MetadataRoute } from "next";
import { PRODUCT } from "@/lib/product";

/** Reel and account pages stay open to crawlers, because a crawler has to read a page to learn that it must not be listed. */
const robots = (): MetadataRoute.Robots => ({
  rules: { userAgent: "*", allow: "/", disallow: ["/mcp", "/callback", "/sign-in"] },
  sitemap: `${PRODUCT.address}/sitemap.xml`,
});
export default robots;
