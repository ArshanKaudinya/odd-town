import type { NextConfig } from "next";
import { PRODUCT } from "./lib/product";

/** The policy leaves scripts, styles and connections alone: sign-in, the backend and the videos each live on other addresses. */
const SECURITY = Object.entries({
  "Content-Security-Policy": "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
}).map(([key, value]) => ({ key, value }));

/** A file here can be replaced under the same name, so browsers look again after a day. */
const SAMPLES = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];

const nextConfig: NextConfig = {
  // Sign-in only works on the address it returns to, so visitors to Vercel's own address are sent there.
  redirects: async () => [{
    source: "/:path*",
    has: [{ type: "host", value: "oddtown.vercel.app" }],
    destination: `${PRODUCT.address}/:path*`,
    permanent: false,
  }],
  headers: async () => [
    { source: "/:path*", headers: SECURITY },
    { source: "/:folder(examples|voices|live)/:file*.:kind(avif|jpg|mp3|mp4)", headers: SAMPLES },
  ],
  // The build script runs TypeScript 7 before Next.js. Next still needs the
  // older TypeScript compiler API for configuration and editor tooling.
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
