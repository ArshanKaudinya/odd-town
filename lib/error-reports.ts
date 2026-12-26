import type { BrowserOptions } from "@sentry/browser";

const ADDRESS = process.env.NEXT_PUBLIC_SENTRY_DSN;
export const IS_REPORTING = process.env.NODE_ENV === "production" && Boolean(ADDRESS);

/** What a page and the server both tell Sentry: errors, and not who ran into them. Sentry would work out a rough place from the connection; a rule in the Sentry project removes it. */
export const ERROR_REPORTS = {
  dsn: ADDRESS,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: { request: { allow: ["User-Agent"] }, response: false },
    httpBodies: [],
    urlQueryParams: false,
    stackFrameVariables: false,
    genAI: { inputs: false, outputs: false },
  },
  // Neither is a fault: Convex answers "not so fast" and the like with the first, and a sign-in left open for too long ends in the second.
  ignoreErrors: [/ConvexError/, /Sign-in session could not be verified/],
} satisfies BrowserOptions;

/** Errors that are caught and only written to the console are told as well. */
export const FROM_CONSOLE = { levels: ["error" as const] };

/** The town draws sixty times a second, so one fault could use up the month's reports from a single page. */
export const atMost = <T>(most: number) => {
  let sent = 0;
  return (report: T) => (++sent <= most ? report : null);
};
