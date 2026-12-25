import type { MetadataRoute } from "next";
import { PRODUCT } from "@/lib/product";

/** The settings stay open to crawlers, because a crawler has to read them to learn that they must not be listed. */
const robots = (): MetadataRoute.Robots => ({
  rules: { userAgent: "*", allow: "/", disallow: ["/callback", "/sign-in", "/town/"] },
  sitemap: `${PRODUCT.address}/sitemap.xml`,
});
export default robots;
