const ATTEMPTS = 3;
/** Anything slower has been lost on the way. */
const PATIENCE_MS = 120_000;
/** Upload timed out, or too many requests. */
const WORTH_REPEATING = [408, 429];

/** Sends a request again when the connection drops or the service is busy. Anything else is a real error. */
export const requestWithRetries = async (service: string, url: string, init: RequestInit): Promise<Response> => {
  for (let attempt = 1; ; attempt++) {
    const outcome = await fetch(url, { ...init, signal: AbortSignal.timeout(PATIENCE_MS) }).catch((error: Error) => error);
    if (outcome instanceof Response && outcome.ok) return outcome;
    const busy = outcome instanceof Error || WORTH_REPEATING.includes(outcome.status) || outcome.status >= 500;
    if (attempt === ATTEMPTS || !busy) throw new Error(`${service}: ${outcome instanceof Error ? outcome.message : `${outcome.status} ${(await outcome.text()).slice(0, 300)}`}`);
    const wait = outcome instanceof Response ? Number(outcome.headers.get("Retry-After")) : 0;
    await new Promise((resolve) => setTimeout(resolve, (wait || attempt * 2) * 1000));
  }
};
