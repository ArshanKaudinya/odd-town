import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sign-in only works on the address it returns to, so visitors to Vercel's own address are sent there.
  redirects: async () => [{
    source: "/:path*",
    has: [{ type: "host", value: "oddtown.vercel.app" }],
    destination: "https://oddtown.arshankaudinya.com/:path*",
    permanent: false,
  }],
  // The build script runs TypeScript 7 before Next.js. Next still needs the
  // older TypeScript compiler API for configuration and editor tooling.
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
