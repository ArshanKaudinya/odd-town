import { handleAuth } from "@workos-inc/authkit-nextjs";
import { NextResponse } from "next/server";

/** A sign-in expires after ten minutes, so a slow one ends here. The library has already logged the cause. */
export const GET = handleAuth({ onError: ({ request }) => NextResponse.redirect(new URL("/sign-in/unfinished", request.url)) });
