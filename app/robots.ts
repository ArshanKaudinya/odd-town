import type { MetadataRoute } from "next";
import { PRODUCT } from "@/lib/product";

/**
 * The settings stay open to crawlers, because a crawler has to read them to learn that they must not be listed.
 * So does /town/copy: without it the front page tells whoever renders it that the town would not open.
 */
const robots = (): MetadataRoute.Robots => ({
  rules: { userAgent: "*", allow: "/", disallow: ["/callback", "/sign-in", "/town/pass"] },
  sitemap: `${PRODUCT.address}/sitemap.xml`,
});
export default robots;
