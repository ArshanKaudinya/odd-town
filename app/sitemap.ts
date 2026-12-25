import type { MetadataRoute } from "next";
import { PRODUCT } from "@/lib/product";

const sitemap = (): MetadataRoute.Sitemap => ["/", "/live", "/live/things-to-do", "/contact"].map((path) => ({ url: new URL(path, PRODUCT.address).href }));
export default sitemap;
