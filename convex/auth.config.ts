import type { AuthConfig } from "convex/server";
import { env } from "./_generated/server";
import { accountIssuer } from "./issuers";

const clientId = env.WORKOS_CLIENT_ID;
const accessTokens = { type: "customJwt", algorithm: "RS256", jwks: `https://api.workos.com/sso/jwks/${clientId}` } as const;

export default {
  providers: [
    { ...accessTokens, issuer: "https://api.workos.com/", applicationID: clientId },
    { ...accessTokens, issuer: accountIssuer(clientId) },
  ],
} satisfies AuthConfig;
