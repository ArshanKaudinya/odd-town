import { NextRequest } from "next/server";
import { expect, test } from "vitest";
import { GET, POST } from "../app/town/pass/route";

const TOKEN = "0b6c1c1e-7a52-4d0e-9a51-2f3f6f6a1c11";
const HERE = "https://oddtown.example";
const request = (init: { readonly method?: string; readonly body?: string; readonly headers?: Record<string, string> } = {}) =>
  new NextRequest(`${HERE}/town/pass`, { ...init, headers: { host: "oddtown.example", ...init.headers } });
const cookiesOf = (response: Response) => response.headers.getSetCookie();

test("a pass is kept out of the reach of scripts, with a mark beside it that says it is there", async () => {
  const response = await POST(request({ method: "POST", body: JSON.stringify({ token: TOKEN }), headers: { origin: HERE } }));
  const [pass, mark] = cookiesOf(response);
  expect(response.status).toBe(200);
  expect(pass).toContain(`town-pass=${TOKEN}`);
  expect(pass).toMatch(/HttpOnly/i);
  expect(pass).toMatch(/SameSite=lax/i);
  expect(pass).toContain("Max-Age=34560000");
  expect(mark).toContain("has-town-pass=yes");
  expect(mark).not.toContain(TOKEN);
  expect(mark).not.toMatch(/HttpOnly/i);
});
test("another site cannot hand somebody a pass", async () => {
  for (const headers of [{ origin: "https://elsewhere.example" }, { origin: "null" }, {}] as Record<string, string>[]) {
    const response = await POST(request({ method: "POST", body: JSON.stringify({ token: TOKEN }), headers }));
    expect(response.status).toBe(403);
    expect(cookiesOf(response)).toEqual([]);
  }
});
test("what is not a pass is not kept", async () => {
  for (const body of ["", "null", "[]", '{"token":"me"}', `{"token":"${TOKEN.toUpperCase()}"}`]) expect((await POST(request({ method: "POST", body, headers: { origin: HERE } }))).status).toBe(400);
});
test("a pass that is already kept is not swapped for another", async () => {
  const other = "1c7d2d2f-8b63-4e1f-8b62-3a4a7a7b2d22";
  const response = await POST(request({ method: "POST", body: JSON.stringify({ token: other }), headers: { origin: HERE, cookie: `town-pass=${TOKEN}` } }));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ token: TOKEN });
  expect(cookiesOf(response)[0]).toContain(`town-pass=${TOKEN}`);
  expect(cookiesOf(response)[0]).not.toContain(other);
});
test("asking for it answers with it and renews it", async () => {
  const response = GET(request({ headers: { cookie: `town-pass=${TOKEN}` } }));
  expect(await response.json()).toEqual({ token: TOKEN });
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(cookiesOf(response)).toHaveLength(2);
});
test("a mark without a pass is taken away, so that nobody asks again", async () => {
  const response = GET(request({ headers: { cookie: "has-town-pass=yes" } }));
  expect(await response.json()).toEqual({ token: null });
  expect(cookiesOf(response)[0]).toMatch(/^has-town-pass=;/);
  expect(cookiesOf(GET(request()))).toEqual([]);
});
