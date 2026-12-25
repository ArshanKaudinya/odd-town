/** Tells apart where anonymous visitors come from, without keeping anybody's address. */
import { env, type MutationCtx } from "./_generated/server";

const inFull = (ip: string) => {
  const [before = [], after = []] = ip.split("::").map((half) => half.split(":").filter(Boolean));
  return [...before, ...Array<string>(Math.max(0, 8 - before.length - after.length)).fill("0"), ...after].map((group) => parseInt(group, 16));
};
/** One household or phone holds a whole block of IPv6 addresses, the first half of which stays the same. */
export const networkOf = (ip: string) => {
  const [version4] = /\d+(\.\d+){3}$/.exec(ip) ?? [];
  return version4 ?? inFull(ip).slice(0, 4).map((group) => group.toString(16)).join(":");
};

/**
 * A name for the visitor's network that nobody can turn back into an address: there are too few addresses for a plain hash to hide one.
 * The key for the models is only borrowed to hash with, so that no other secret has to be set. Null when the request came without an address.
 */
export const networkName = async (ctx: MutationCtx) => {
  const { ip } = await ctx.meta.getRequestMetadata();
  if (!ip) return null;
  const text = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", text.encode(`visitor networks ${env.AWS_BEARER_TOKEN_BEDROCK}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, text.encode(networkOf(ip))));
  return Array.from(signature.slice(0, 16), (byte) => byte.toString(16).padStart(2, "0")).join("");
};
