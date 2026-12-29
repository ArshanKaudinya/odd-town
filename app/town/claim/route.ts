import { withAuth } from "@workos-inc/authkit-nextjs";
import { fetchMutation } from "convex/nextjs";
import type { NextRequest } from "next/server";
import { api } from "@/convex/_generated/api";
import { passProof } from "@/lib/pass-proof";
import { isFromHere, townAnswer } from "@/lib/town-here";
import { isVisitorToken, PASS } from "@/lib/town-pass";

export const POST = async (request: NextRequest) => {
  if (!isFromHere(request)) return townAnswer({ problem: "Only the town can do that." }, 403);
  const visitor = request.cookies.get(PASS)?.value;
  if (!isVisitorToken(visitor)) return townAnswer({ problem: "This browser has no pass." }, 400);
  const secret = process.env.TOWN_PASS_SECRET;
  if (!secret) return townAnswer({ problem: "The town cannot take a character in just now." }, 503);
  const { user, accessToken } = await withAuth({ ensureSignedIn: true });
  try {
    await fetchMutation(api.town.characters.claim, { visitor, proof: await passProof(secret, user.id, visitor) }, { token: accessToken });
    return townAnswer({});
  } catch (error) {
    return townAnswer({ problem: error instanceof Error ? error.message : "The character could not be taken in." }, 400);
  }
};
