import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";
import { PRODUCT } from "./lib/product";

/** The policy leaves scripts, styles and connections alone: sign-in, and the backend each live on other addresses. */
const SECURITY = Object.entries({
  "Content-Security-Policy": "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
}).map(([key, value]) => ({ key, value }));

/** A picture can be replaced under the same name, so browsers look again after a day. */
const PICTURES = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];

const nextConfig: NextConfig = {
  redirects: async () => [
    // Sign-in only works on the address it returns to, so visitors to Vercel's own address are sent there.
    { source: "/:path*", has: [{ type: "host", value: "oddtown.vercel.app" }], destination: `${PRODUCT.address}/:path*`, permanent: true },
    // The town lived at /live before it had the front page, and people have passed that link on.
    { source: "/live", destination: "/", permanent: true },
    { source: "/live/pass", destination: "/town/pass", permanent: true },
    { source: "/live/things-to-do", destination: "/things-to-do", permanent: true },
  ],
  headers: async () => [
    { source: "/:path*", headers: SECURITY },
    { source: "/posters/:file*.avif", headers: PICTURES },
  ],
  // On a slow line the styles would otherwise wait their turn among the scripts, and the first poster with them.
  // Whoever comes back does not fetch them again, because the whole page is answered with "not changed".
  experimental: { inlineCss: true },
  // The build script runs TypeScript 7 before Next.js. Next still needs the
  // older TypeScript compiler API for configuration and editor tooling.
  typescript: {
    ignoreBuildErrors: true,
  },
};

/** The build hands Sentry its source maps, so that a report names real lines, and leaves them out of the site. It needs SENTRY_ORG, SENTRY_PROJECT and SENTRY_AUTH_TOKEN. */
export default withSentryConfig(nextConfig, {
  silent: !process.env.CI,
  telemetry: false,
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN, deleteSourcemapsAfterUpload: true },
  bundleSizeOptimizations: { excludeDebugStatements: true, excludeTracing: true },
});
