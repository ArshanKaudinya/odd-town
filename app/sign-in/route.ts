import { getSignInUrl } from "@workos-inc/authkit-nextjs";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

/** A path on this site, other than the sign-in pages themselves. */
const WORTH_RETURNING_TO = /^\/(?![/\\]|sign-in)/;

export const GET = async ({ nextUrl }: NextRequest) => {
  const returnTo = nextUrl.searchParams.get("returnTo") ?? "/";
  redirect(await getSignInUrl({ returnTo: WORTH_RETURNING_TO.test(returnTo) ? returnTo : "/" }));
};
