import { requireBearerAuth } from "@modelcontextprotocol/server";
import { exportJWK, generateKeyPair, createLocalJWKSet, createRemoteJWKSet, SignJWT } from "jose";
import { beforeAll, beforeEach, expect, test, vi } from "vitest";
import { claudeCanSignIn, connectorAddress, verifierUsing } from "./access";

const ADDRESS = "https://oddtown.test/mcp";
const SIGN_IN = "https://sign-in.test";
let keys: CryptoKeyPair;
let gate: ReturnType<typeof requireBearerAuth>;

beforeAll(async () => { keys = await generateKeyPair("RS256"); });
beforeEach(async () => {
  vi.stubEnv("CONNECTOR_ADDRESS", ADDRESS);
  vi.stubEnv("CONNECTOR_ISSUER", SIGN_IN);
  gate = requireBearerAuth({ verifier: verifierUsing(createLocalJWKSet({ keys: [await exportJWK(keys.publicKey)] })), expectedResource: connectorAddress() });
});

const pass = ({ issuer = SIGN_IN, audience = ADDRESS, expires = "5m", signedWith = keys.privateKey, claims = {} } = {}) =>
  new SignJWT(claims).setProtectedHeader({ alg: "RS256", typ: "at+jwt" }).setSubject("user_ada").setIssuer(issuer).setAudience(audience).setExpirationTime(expires).sign(signedWith);
const show = (token?: string) => gate(new Request(ADDRESS, { headers: token ? { Authorization: `Bearer ${token}` } : {} }));

test("a person with a pass for this address gets in, with the pass kept for the backend", async () => {
  const token = await pass();
  expect(await show(token)).toMatchObject({ token });
});

test("nobody else gets in", async () => {
  const stranger = await generateKeyPair("RS256");
  const refused = [
    undefined, "nonsense",
    await pass({ audience: "https://elsewhere.test/mcp" }), await pass({ issuer: "https://elsewhere.test" }), await pass({ expires: "-1m" }),
    await pass({ signedWith: stranger.privateKey }), await pass({ claims: { sub_profile: "ai_agent" } }),
  ];
  for (const token of refused) {
    const answer = await show(token);
    expect(answer).toBeInstanceOf(Response);
    expect((answer as Response).status).toBe(401);
  }
});

test("a pass that cannot be checked right now is not called a bad one", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const unreachable = createRemoteJWKSet(new URL(`${SIGN_IN}/oauth2/jwks`));
  gate = requireBearerAuth({ verifier: verifierUsing(unreachable), expectedResource: connectorAddress() });
  for (const answer of [() => { throw new TypeError("fetch failed"); }, () => new Response(null, { status: 503 }), () => new Response("not keys")]) {
    vi.stubGlobal("fetch", async () => answer());
    expect((await show(await pass()) as unknown as Response).status).toBe(500);
  }
});

test("the connector is offered only while sign-in accepts Claude", async () => {
  const signInAnswers = (answer: () => Response) => vi.stubGlobal("fetch", async () => answer());
  signInAnswers(() => Response.json({ issuer: SIGN_IN, client_id_metadata_document_supported: true }));
  expect(await claudeCanSignIn()).toBe(true);
  signInAnswers(() => Response.json({ issuer: SIGN_IN }));
  expect(await claudeCanSignIn()).toBe(false);
  vi.spyOn(console, "error").mockImplementation(() => {});
  signInAnswers(() => new Response(null, { status: 503 }));
  expect(await claudeCanSignIn()).toBe(false);
});
