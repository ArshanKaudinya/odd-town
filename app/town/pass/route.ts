import { NextResponse, type NextRequest } from "next/server";
import { isVisitorToken, PASS, PASS_MARK } from "../../../lib/town-pass";

/** The longest that browsers keep a cookie. Every visit to the town starts it again. */
const LASTS = 400 * 24 * 60 * 60;
const answer = (body: { token: string | null } | { problem: string }, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const handedOut = (token: string) => {
  const response = answer({ token });
  const both = { path: "/", maxAge: LASTS, sameSite: "lax", secure: process.env.NODE_ENV === "production" } as const;
  response.cookies.set(PASS, token, { ...both, httpOnly: true });
  response.cookies.set(PASS_MARK, "yes", both);
  return response;
};
const isFromHere = ({ headers }: NextRequest) => {
  const origin = headers.get("origin");
  return origin !== null && URL.canParse(origin) && new URL(origin).host === headers.get("host");
};

export const GET = (request: NextRequest) => {
  const token = request.cookies.get(PASS)?.value;
  if (isVisitorToken(token)) return handedOut(token);
  const response = answer({ token: null });
  if (request.cookies.has(PASS_MARK)) response.cookies.delete(PASS_MARK);
  return response;
};

export const POST = async (request: NextRequest) => {
  if (!isFromHere(request)) return answer({ problem: "Only the town hands out its passes." }, 403);
  const { token } = await request.json().catch(() => null) as { token?: unknown } | null ?? {};
  return isVisitorToken(token) ? handedOut(token) : answer({ problem: "That is not a pass." }, 400);
};
