import r2 from "@convex-dev/r2/convex.config.js";
import rateLimiter from "@convex-dev/rate-limiter/convex.config.js";
import workpool from "@convex-dev/workpool/convex.config.js";
import { defineApp } from "convex/server";
import { v } from "convex/values";

const app = defineApp({
  env: {
    ASSEMBLYAI_API_KEY: v.string(),
    DEEPGRAM_API_KEY: v.string(),
    DAYTONA_API_KEY: v.string(),
    /** Every model is asked through Amazon Bedrock. */
    AWS_BEARER_TOKEN_BEDROCK: v.string(),
    /** Name of the published render machine image. Set by `npm run machines`. */
    RENDER_IMAGE: v.string(),
    WORKOS_CLIENT_ID: v.string(),
    /** Where people sign in to use Oddtown from their own Claude, and the address their passes are made out to. */
    CONNECTOR_ISSUER: v.string(),
    CONNECTOR_ADDRESS: v.string(),
    R2_BUCKET: v.string(),
    R2_ENDPOINT: v.string(),
    R2_ACCESS_KEY_ID: v.string(),
    R2_SECRET_ACCESS_KEY: v.string(),
  },
});
app.use(rateLimiter);
app.use(workpool, { name: "writers" });
app.use(workpool, { name: "reviewers" });
app.use(workpool, { name: "studio" });
app.use(r2, {
  env: {
    R2_BUCKET: app.env.R2_BUCKET,
    R2_ENDPOINT: app.env.R2_ENDPOINT,
    R2_ACCESS_KEY_ID: app.env.R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY: app.env.R2_SECRET_ACCESS_KEY,
  },
});
export default app;
