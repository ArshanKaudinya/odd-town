import type { AuthConfig } from "convex/server";
import { env } from "./_generated/server";

const clientId = env.WORKOS_CLIENT_ID;
const accessTokens = { type: "customJwt", algorithm: "RS256", jwks: `https://api.workos.com/sso/jwks/${clientId}` } as const;

export default {
  providers: [
    { ...accessTokens, issuer: "https://api.workos.com/", applicationID: clientId },
    { ...accessTokens, issuer: `https://api.workos.com/user_management/${clientId}` },
  ],
} satisfies AuthConfig;
