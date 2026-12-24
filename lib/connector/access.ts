/** Who may use the connector: people signed in through AuthKit, with a pass made out to this address. */
import { OAuthError, OAuthErrorCode, type AuthInfo, type OAuthMetadata, type OAuthTokenVerifier } from "@modelcontextprotocol/server";
import { createRemoteJWKSet, errors, jwtVerify, type JWTVerifyGetKey } from "jose";

const required = (name: "CONNECTOR_ADDRESS" | "CONNECTOR_ISSUER") => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
};

export const connectorAddress = () => new URL(required("CONNECTOR_ADDRESS"));
const signInAddress = () => required("CONNECTOR_ISSUER");

const HOUR = 60 * 60;
export const signInMetadata = async (): Promise<OAuthMetadata> => {
  const response = await fetch(`${signInAddress()}/.well-known/oauth-authorization-server`, { next: { revalidate: HOUR } });
  if (!response.ok) throw new Error(`AuthKit's metadata answered ${response.status}`);
  return response.json();
};

/** Claude introduces itself with an address instead of a registration, which AuthKit only allows once its setting for that is on. */
export const claudeCanSignIn = async () => {
  try {
    return (await signInMetadata()).client_id_metadata_document_supported === true;
  } catch (error) {
    console.error(error);
    return false;
  }
};

/** Everything that can be wrong with a pass itself. Any other failure is ours or AuthKit's, and a person should not be asked to sign in again for it. */
const PASS_FAULTS = [
  errors.JWTClaimValidationFailed, errors.JWTExpired, errors.JWTInvalid, errors.JWSInvalid, errors.JWSSignatureVerificationFailed,
  errors.JOSEAlgNotAllowed, errors.JOSENotSupported, errors.JWKSNoMatchingKey, errors.JWKSMultipleMatchingKeys,
];

export const verifierUsing = (keys: JWTVerifyGetKey): OAuthTokenVerifier => ({
  verifyAccessToken: async (token): Promise<AuthInfo> => {
    const resource = connectorAddress();
    const { payload } = await jwtVerify(token, keys, { issuer: signInAddress(), audience: resource.href, requiredClaims: ["sub", "exp"] }).catch((error) => {
      if (PASS_FAULTS.some((Fault) => error instanceof Fault)) throw new OAuthError(OAuthErrorCode.InvalidToken, `This pass was not accepted: ${error.message}`);
      console.error("a pass could not be checked:", error);
      throw error;
    });
    if (payload.sub_profile === "ai_agent") throw new OAuthError(OAuthErrorCode.InvalidToken, "This pass belongs to a program, not to a person.");
    return { token, clientId: String(payload.client_id ?? payload.sub), scopes: String(payload.scope ?? "").split(" ").filter(Boolean), expiresAt: payload.exp, resource };
  },
});

let keys: JWTVerifyGetKey | undefined;
/** The key set is kept between requests, so that it is not fetched for each of them. */
export const authKitVerifier = () => verifierUsing((keys ??= createRemoteJWKSet(new URL(`${signInAddress()}/oauth2/jwks`))));
