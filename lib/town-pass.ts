/**
 * The cookie that remembers on this device whose character somebody is. Browsers may empty their own storage after a week without a visit, but keep a cookie that a server set.
 * Scripts cannot read it. Next to it goes one that only says it is there, so that nobody without a pass ever has to wait for the server.
 */
export const PASS = "town-pass";
export const PASS_MARK = "has-town-pass";
const ADDRESS = "/live/pass";
const TOKEN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const isVisitorToken = (value: unknown): value is string => typeof value === "string" && TOKEN.test(value);

export const hasPass = () => document.cookie.split("; ").some((cookie) => cookie.startsWith(`${PASS_MARK}=`));
const answered = async (request: Promise<Response>) => {
  const answer = await request;
  if (!answer.ok) throw new Error(`the town pass was not answered: ${answer.status}`);
  const { token } = await answer.json() as { token: string | null };
  return token;
};
/** Also renews it. */
export const askForPass = () => answered(fetch(ADDRESS, { cache: "no-store" }));
/** Answers whether this browser really kept it. */
export const keepPass = async (token: string) => {
  await answered(fetch(ADDRESS, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) }));
  return hasPass();
};
