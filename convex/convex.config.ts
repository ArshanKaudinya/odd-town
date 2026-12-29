import rateLimiter from "@convex-dev/rate-limiter/convex.config.js";
import { defineApp } from "convex/server";
import { v } from "convex/values";

const app = defineApp({
  env: {
    /** The judge of the words people type is asked through Amazon Bedrock. */
    AWS_BEARER_TOKEN_BEDROCK: v.string(),
    WORKOS_CLIENT_ID: v.string(),
    /** HMAC key for naming a visitor's network without keeping the address. */
    NETWORK_HASH_KEY: v.string(),
    /** Shared with Next, so claim and keep can trust the pass cookie. */
    TOWN_PASS_SECRET: v.string(),
  },
});
app.use(rateLimiter);
export default app;
