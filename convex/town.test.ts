/// <reference types="vite/client" />
import rateLimiter from "@convex-dev/rate-limiter/test";
import type { FunctionArgs } from "convex/server";
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { realTime, townTime } from "../town/src/clock.ts";
import { eventsFrom } from "../town/src/stored.ts";
import { everybodyIn, openTown, readTown, runTown } from "../town/src/town.ts";
import { SAGAS } from "../town/src/sagas/index.ts";
import { api, internal } from "./_generated/api";
import schema from "./schema";
import { accountFor, type Purse } from "./spending";
import { READ_AT_ONCE } from "./town/record";
import type { Making } from "./town/shapes";
import { modelSaid } from "./writer/model.fixture";

const [ada, bo] = ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222"];
const NOON = 14 * 3600;
const setUp = () => {
  const site = convexTest(schema, import.meta.glob("./**/*.ts"));
  rateLimiter.register(site);
  return site;
};
type Site = ReturnType<typeof setUp>;
type Caller = Pick<Site, "action" | "mutation" | "query">;
const PIP: Making = {
  name: "Pip", job: "beekeeper", want: "a rival", voice: "optimist", rhythm: "ordinary",
  look: {
    species: "frog", height: 1.2, build: { girth: 0.5, head: 0, legs: 0, arms: 0, ears: 0 }, eyes: "round", hair: "none", hat: "crown", face: "none", garments: [{ kind: "tie", color: "#ffee00" }], pattern: { kind: "none", color: "#ffffff" },
    paint: { skin: "#4f9d4a", belly: "#ffffff", hair: "#000000", eyes: "#000000", top: "#cf3f34", sleeves: "#cf3f34", legs: "#22336b", shoes: "#000000", hat: "#f4c62f", face: "#000000" },
  },
  house: { style: "teapot", wall: "#f4c62f", roof: "#8a5a36", door: "#cf3f34", trim: "#ffffff", yard: "pond", sign: "BEES" },
};
const create = (site: Caller, { visitor = ada, home, ...change }: Partial<Making> & { visitor?: string; home?: string } = {}) => site.action(api.town.characters.create, { visitor, making: { ...PIP, ...change }, home });
const tell = (site: Caller, order: FunctionArgs<typeof api.town.characters.tell>["order"], visitor = ada) => site.mutation(api.town.characters.tell, { visitor, order });

beforeEach(() => {
  vi.useFakeTimers(); vi.setSystemTime(realTime(NOON));
  vi.stubEnv("AWS_BEARER_TOKEN_BEDROCK", "none"); vi.stubEnv("WORKOS_CLIENT_ID", "client_test"); vi.stubEnv("R2_SECRET_ACCESS_KEY", "test");
  vi.stubGlobal("fetch", () => Promise.reject(new Error("no network")));
  for (const level of ["info", "warn"] as const) vi.spyOn(console, level).mockImplementation(() => {});
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const later = (seconds: number) => vi.setSystemTime(Date.now() + seconds * 1000);
const settled = (site: Site) => site.finishAllScheduledFunctions(vi.runAllTimers);
const eventsIn = async (site: Caller) => (await site.query(api.town.record.after, { at: 0 })).events;
/** The town as a page works it out, from the first day on. */
const townIn = async (site: Caller, ahead = 60) => runTown(openTown(), townTime(Date.now()) + ahead, eventsFrom(await eventsIn(site)));
const personIn = async (site: Caller, id: string) => everybodyIn(await townIn(site)).find((one) => one.id === id);
/** Stands in for the models, which give these answers one after another. Says what they were asked. */
const modelsAnswer = (...answers: object[]) => {
  const asked: string[] = [];
  vi.stubGlobal("fetch", async (_: unknown, { body }: { body: string }) => { asked.push(body); return answers.length ? modelSaid(answers.shift()) : Response.json({ error: { message: "nothing left to say" } }, { status: 500 }); });
  return asked;
};
const [FINE, UNFIT] = [{ reason: "because", fine: true }, { reason: "because", fine: false }];
const signedIn = (site: Site, subject = "user_ada") => site.withIdentity({ subject, tokenIdentifier: `https://api.workos.com/|${subject}` });
const mine = (site: Caller, visitor = ada) => site.query(api.town.characters.mine, { visitor });
const spend = (site: Site, purse: Purse, dollars: number) => site.run((ctx) => accountFor(ctx, purse).pay(dollars));

test("somebody makes their character, and every page can work out where it is and what it looks like", async () => {
  const site = setUp();
  const { id, home } = await create(site);
  expect(home).toMatch(/^plot-1-/);
  expect(await mine(site)).toEqual({ id, name: "Pip", home });
  expect(await mine(site, bo)).toBeNull();
  expect(await personIn(site, id)).toMatchObject({ name: "Pip", job: "beekeeper", house: PIP.house, look: { ...PIP.look, trinkets: [] } });
});

test("everybody has one character, for good", async () => {
  const site = setUp();
  await create(site);
  await expect(create(site, { name: "Milo" })).rejects.toThrow("one character");
  expect(Object.keys(api.town.characters)).not.toContain("moveOut");
});

test("two answers from the judge at once still make one character", async () => {
  const site = setUp();
  const owner = await site.mutation(internal.town.characters.admit, { visitor: ada });
  await site.mutation(internal.town.characters.moveIn, { owner, making: PIP, home: "plot-1-0" });
  await expect(site.mutation(internal.town.characters.moveIn, { owner, making: { ...PIP, name: "Milo" }, home: "plot-1-1" })).rejects.toThrow("one character");
});

test("whoever finds the plot they were given taken gets another, unless they picked it", async () => {
  const site = setUp();
  const { home } = await create(site);
  const owner = await site.mutation(internal.town.characters.admit, { visitor: bo });
  expect(await site.mutation(internal.town.characters.moveIn, { owner, making: { ...PIP, name: "Milo" }, home })).toBeNull();
  await expect(create(site, { visitor: bo, name: "Milo", home })).rejects.toThrow("took that plot");
  expect((await create(site, { visitor: bo, name: "Milo" })).home).not.toBe(home);
});

test("names are told apart however they are typed, also from those on Main Street and what they are called by now", async () => {
  const site = setUp();
  await create(site, { name: "Olive Teacup" });
  const problem = (name: string) => site.query(api.town.characters.nameProblem, { name });
  expect(await problem("ólive  TEACUP")).toContain("that name already");
  expect(await problem("kevin")).toContain("that name already");
  expect(await problem("P")).toContain("two letters");
  expect(await problem("Milo")).toBeNull();
  await expect(create(site, { visitor: bo, name: "OLIVE teacup" })).rejects.toThrow("that name already");
  await site.run((ctx) => ctx.db.insert("townEvents", { at: NOON - 600, done: { kind: "idea", x: 30, by: "r-1", draft: JSON.stringify({ title: "A new name", told: "Kevin got a new name", cast: ["kevin"], steps: [{ kind: "become", who: "kevin", name: "Waldo" }, { kind: "all", action: "cheer", mood: "happy" }] }) } }));
  modelsAnswer(FINE);
  await expect(create(site, { visitor: bo, name: "Waldo" })).rejects.toThrow("that name already");
});

test("looks, houses and plots that no page offers are refused", async () => {
  const site = setUp();
  const { look, house } = PIP;
  const somebody = () => crypto.randomUUID();
  for (const wrong of [
    { look: { ...look, height: 9 } }, { look: { ...look, build: { ...look.build, head: 7 } } }, { look: { ...look, paint: { ...look.paint, skin: "red; url(evil)" } } }, { house: { ...house, wall: "yellow" } },
    { look: { ...look, garments: [{ kind: "tie" as const, color: "#ffffff" }, { kind: "tie" as const, color: "#000000" }] } },
    { look: { ...look, garments: (["tie", "cape", "belt", "sash", "scarf", "medal", "boots"] as const).map((kind) => ({ kind, color: "#ffffff" })) } },
  ]) await expect(create(site, { ...wrong, visitor: somebody() })).rejects.toThrow("cannot be made here");
  await expect(create(site, { look: { ...look, species: "thing" as never } })).rejects.toThrow();
  await expect(create(site, { look: { ...look, trinkets: [] } as never })).rejects.toThrow();
  await expect(create(site, { home: "plot-9-1" })).rejects.toThrow("build there");
  await create(site, { home: "plot-1-5" });
  await expect(create(site, { visitor: bo, name: "Bo", home: "plot-1-5" })).rejects.toThrow("just took");
});

test("only its own person says what a character does", async () => {
  const site = setUp();
  const { id } = await create(site);
  await expect(tell(site, { do: "rest" }, bo)).rejects.toThrow("Make your character first");
  await expect(site.action(api.town.characters.say, { visitor: bo, text: "Nice hat.", mood: "happy" })).rejects.toThrow("Make your character first");
  const { id: other } = await create(site, { visitor: bo, name: "Milo" });
  await tell(site, { do: "go", x: 90, z: 3 }, bo);
  expect((await eventsIn(site)).flatMap(({ done }) => (done.kind === "order" ? [done.who] : []))).toEqual([other]);
  expect(other).not.toBe(id);
});

test("clothes and houses change, but never a name, a kind of creature or into something that no page offers", async () => {
  const site = setUp();
  const { id } = await create(site);
  await tell(site, { do: "wear", change: { hat: "beret", paint: { top: "#123456" }, on: [{ kind: "tie", color: "#0000ff" }] } });
  await tell(site, { do: "build", change: { style: "igloo" } });
  expect(await personIn(site, id)).toMatchObject({ name: "Pip", house: { style: "igloo", sign: "BEES" }, look: { hat: "beret", paint: { top: "#123456" }, garments: [{ kind: "tie", color: "#0000ff" }] } });
  for (const change of [{ species: "cat" }, { pin: [] }, { name: "Bob" }]) await expect(tell(site, { do: "wear", change: change as never })).rejects.toThrow();
  await expect(tell(site, { do: "build", change: { sign: "ANYTHING" } as never })).rejects.toThrow();
  await expect(tell(site, { do: "wear", change: { height: 40 } })).rejects.toThrow("cannot be made here");
  await expect(tell(site, { do: "wear", change: {} })).rejects.toThrow("cannot be made here");
  await expect(tell(site, { do: "go", x: 1e5, z: 0 })).rejects.toThrow("Nobody can go there");
  await expect(tell(site, { do: "meet", other: "Buy my stuff" })).rejects.toThrow("goes by that name");
});

test("a character goes along when somebody signs in, unless their account has one", async () => {
  const site = setUp();
  const account = signedIn(site);
  await expect(site.mutation(api.town.characters.claim, { visitor: ada })).rejects.toThrow("Sign in");
  const { id } = await create(site);
  await account.mutation(api.town.characters.claim, { visitor: ada });
  expect(await mine(account)).toMatchObject({ id });
  expect(await mine(site)).toBeNull();
  const { id: second } = await create(site, { name: "Milo", visitor: bo });
  await account.mutation(api.town.characters.claim, { visitor: bo });
  expect(await mine(account, bo)).toMatchObject({ id });
  expect(await mine(site, bo)).toMatchObject({ id: second });
});

test("words on the lists need no judge, and any others are let through only if one finds them fit", async () => {
  const site = setUp();
  const asked = modelsAnswer(FINE, UNFIT);
  const { id } = await create(site);
  const say = (text: string) => site.action(api.town.characters.say, { visitor: ada, text, mood: "happy" });
  await say("Nice hat.");
  expect(asked).toHaveLength(0);
  await say("My bees can count to nine");
  expect(asked[0]).toContain("My bees can count to nine");
  await say("my  bees can count to NINE");
  expect(asked).toHaveLength(1);
  await expect(say("Something unkind in kind words")).rejects.toThrow("not for the street");
  later(60);
  await expect(say("something unkind in kind words")).rejects.toThrow("not for the street");
  await expect(say("b o m b the bakery")).rejects.toThrow("not for the street");
  expect(asked).toHaveLength(2);
  expect((await townIn(site)).notes.filter(({ who }) => who.includes(id)).map(({ told }) => told)).toContain("Pip said: My bees can count to nine");
  const verdicts = await site.run((ctx) => ctx.db.query("townVerdicts").collect());
  expect(JSON.stringify(verdicts)).not.toMatch(/bees|browser:/);
});

test("all words of a new character are judged in one question", async () => {
  const site = setUp();
  const asked = modelsAnswer(FINE);
  await create(site, { name: "Zorblax", job: "cloud thief", house: { ...PIP.house, sign: "CLOUDS" } });
  expect(asked).toHaveLength(1);
  for (const word of ["Zorblax", "cloud thief", "CLOUDS"]) expect(asked[0]).toContain(word);
  expect(asked[0]).not.toContain("a rival");
});

test("without a judge, only words on the lists are let through", async () => {
  const site = setUp();
  const unjudged = "Nobody can look over words of your own";
  await expect(create(site, { name: "Zorblax" })).rejects.toThrow(unjudged);
  expect(await mine(site)).toBeNull();
  await create(site);
  const sign = (text: string) => site.action(api.town.characters.putUpSign, { visitor: ada, sign: text });
  await sign("SOUP"); await sign("");
  await expect(sign("MY OWN")).rejects.toThrow(unjudged);
  const asked = modelsAnswer(FINE);
  await spend(site, "words", 0.1);
  await expect(sign("MY OWN")).rejects.toThrow(unjudged);
  expect(asked).toHaveLength(0);
});

test("the judge does not wait for a model that takes too long", async () => {
  const site = setUp();
  await create(site);
  vi.stubGlobal("fetch", () => { later(7); throw new DOMException("too slow", "TimeoutError"); });
  await expect(site.action(api.town.characters.say, { visitor: ada, text: "Is anybody there at all", mood: "happy" })).rejects.toThrow("Nobody can look over");
});

test("nobody can walk without end, and it says when they can go on", async () => {
  const site = setUp();
  await create(site);
  for (let i = 0; i < 15; i++) await tell(site, { do: "go", x: 90 + i, z: 0 });
  await expect(tell(site, { do: "rest" })).rejects.toMatchObject({ data: { problem: expect.stringContaining("catch their breath"), waitMs: expect.any(Number) } });
  later(60);
  await tell(site, { do: "rest" });
});

test("one network cannot make characters without end by changing its token", async () => {
  const site = setUp();
  const home = site.withRequestMetadata({ ip: "203.0.113.7" }) as unknown as Caller;
  const admit = () => (home as Site).mutation(internal.town.characters.admit, { visitor: crypto.randomUUID() });
  for (let i = 0; i < 40; i++) await admit();
  await expect(admit()).rejects.toMatchObject({ data: { problem: expect.stringContaining("new faces") } });
});

const send = async (site: Site, text: string, x = 30) => {
  await site.mutation(api.town.wishes.send, { visitor: ada, text, x });
  await settled(site);
  const wish = (await site.query(api.town.wishes.mine, { visitor: ada }))!;
  return { wish, drafts: (await eventsIn(site)).flatMap(({ done }) => (done.kind === "idea" ? [done.draft] : [])) };
};

test("only somebody with a character makes things happen, and an idea says whose it was", async () => {
  const site = setUp();
  await expect(send(site, "a dragon brings a piano")).rejects.toThrow("Make your character first");
  const { id } = await create(site);
  const { wish } = await send(site, "a dragon brings a piano");
  const [idea] = (await eventsIn(site)).filter(({ done }) => done.kind === "idea");
  expect(idea).toMatchObject({ id: wish.eventId, done: { by: id } });
  expect((await townIn(site, 120)).log.find((scene) => scene.id === wish.eventId)).toMatchObject({ by: id, from: wish.startsAt, x: wish.x });
});

test("an idea still happens when no model can be reached, and its words are forgotten", async () => {
  const site = setUp();
  await create(site);
  const { wish } = await send(site, "a dragon brings a piano");
  expect(wish).toMatchObject({ stage: "ready", plain: true });
  expect(await site.query(api.town.wishes.mine, { visitor: bo })).toBeNull();
  expect((await site.run((ctx) => ctx.db.query("townWishes").collect()))[0]!.text).toBeUndefined();
  expect((await townIn(site, 120)).log.find(({ id }) => id === wish.eventId)?.title).toBe("The dragon");
});

const SCENE = { title: "Soup day", told: "a cloud of soup came by", whispers: ["it was only stew"], cast: ["gus", "nell"], newcomers: [{ id: "the-chef", species: "bear" }], things: [], steps: [{ kind: "arrive", who: "the-chef" }, { kind: "say", who: "gus", text: "That is a lot of soup.", mood: "shocked" }] };
const SOUP = "it rains soup and a dragon comes";

test("a model writes the idea, and a second look at what would be played lets it through", async () => {
  const site = setUp();
  await create(site);
  const asked = modelsAnswer(SCENE, FINE);
  const { wish, drafts } = await send(site, SOUP);
  expect(wish).toMatchObject({ stage: "ready", plain: false });
  expect(drafts[0]).toContain("Soup day");
  expect(asked).toHaveLength(2);
  expect(asked[1]).toContain("That is a lot of soup.");
});

test("what was plainly asked for happens and is judged, also when the model forgot about it", async () => {
  const site = setUp();
  await create(site);
  const asked = modelsAnswer(SCENE, FINE);
  await send(site, "make Kevin's tie yellow");
  expect(asked[1]).toMatch(/wear.*kevin/);
  const kevin = everybodyIn(await townIn(site, 180)).find(({ id }) => id === "kevin")!;
  expect(kevin.look.garments.find(({ kind }) => kind === "tie")?.color).toBe("#f4c62f");
});

test("what the second look turns down never reaches the town", async () => {
  const site = setUp();
  await create(site);
  modelsAnswer(SCENE, UNFIT);
  const { wish, drafts } = await send(site, SOUP);
  expect(wish.stage).toBe("refused");
  expect(drafts).toEqual([]);
});

test("nobody new and nobody renamed can pose as somebody's character", async () => {
  const site = setUp();
  await create(site, { name: "Pip Teacup" });
  later(5);
  for (const steps of [[{ kind: "arrive", who: "pip-teacup" }, ...SCENE.steps.slice(1)], [{ kind: "become", who: "gus", name: "Píp Teacup" }, ...SCENE.steps.slice(1)]]) {
    modelsAnswer({ ...SCENE, newcomers: [{ id: "pip-teacup", species: "bear" }], steps }, FINE);
    const { wish, drafts } = await send(site, SOUP);
    expect(wish.plain).toBe(true);
    expect(drafts.join()).not.toMatch(/teacup/i);
    later(300);
  }
});

test("an unsafe idea never gets in, and one the town cannot read says so", async () => {
  const site = setUp();
  await create(site);
  await expect(send(site, "b o m b the bakery")).rejects.toThrow("not for the street");
  expect((await send(site, "qwerty zxcv")).wish).toMatchObject({ stage: "failed" });
});

test("when a dozen ideas are waiting, the town takes no more", async () => {
  const site = setUp();
  await create(site);
  await site.run(async (ctx) => { for (let i = 0; i < 40; i++) await ctx.db.insert("townEvents", { at: NOON - 1 + i / 1000, done: { kind: "idea", x: 30, by: "r-1", draft: JSON.stringify({ ...SCENE, newcomers: [], steps: [{ kind: "act", who: "gus", action: "dance", mood: "happy" }, ...SCENE.steps.slice(1)] }) } }); });
  later(5);
  await expect(send(site, SOUP)).rejects.toThrow("booked up");
});

test("once the town's money for the day is spent, ideas are read without a model, and tomorrow they are written again", async () => {
  const site = setUp();
  await create(site);
  const asked = modelsAnswer(SCENE, FINE);
  await spend(site, "town", 0.9);
  expect((await send(site, SOUP)).wish).toMatchObject({ stage: "ready", plain: true });
  expect(asked).toHaveLength(0);
  later(24 * 3600);
  expect((await send(site, SOUP)).wish).toMatchObject({ stage: "ready", plain: false });
});

test("once the money for all time is spent, no model is ever asked again", async () => {
  const site = setUp();
  await create(site);
  const asked = modelsAnswer(SCENE, FINE);
  await spend(site, "reels", 40); await spend(site, "story", 35);
  expect((await site.query(internal.spending.leftToday, {})).ever).toBeCloseTo(0);
  later(400 * 24 * 3600);
  expect(await site.run((ctx) => Promise.all((["town", "story", "words", "reels"] as const).map((purse) => accountFor(ctx, purse).hasMoneyLeft())))).toEqual([false, false, false, false]);
  await expect(site.action(api.town.characters.say, { visitor: ada, text: "Is anybody there at all", mood: "happy" })).rejects.toThrow("Nobody can look over");
  expect(asked).toHaveLength(0);
});

test("a day costs two and a half dollars at the most", async () => {
  const { town, story, words, reels } = await setUp().query(internal.spending.leftToday, {});
  expect(town + story + words + reels).toBeCloseTo(2.5);
});

test("a scene in which nothing happens is written again by the next model", async () => {
  const site = setUp();
  await create(site);
  const asked = modelsAnswer({ title: "Nothing", steps: [] }, SCENE, FINE);
  expect((await send(site, SOUP)).wish).toMatchObject({ stage: "ready", plain: false });
  expect(asked).toHaveLength(3);
});

const OLD_PERSON = {
  id: "r-old", name: "Percy", job: "dentist", voice: "worrier", house: { wall: "yellow", roof: "brown", sign: "TEA" }, home: "plot-1-3", work: "plot-1-3", want: "an apology", known: "They are new.", wakes: 7, sleeps: 23,
  look: { id: "r-old", species: "cat", madeOf: "", skin: "orange", top: "red", legs: "navy", hair: "none", hairColor: "black", hat: "crown", face: "none", outfit: "tie", accent: "yellow", height: 1 },
} as const;
const withOldRows = async (site: Site) => site.run(async (ctx) => {
  const draft = JSON.stringify(SCENE);
  await ctx.db.insert("townEvents", { at: NOON - 900, done: { kind: "arrival", resident: OLD_PERSON } });
  await ctx.db.insert("townEvents", { at: NOON - 800, done: { kind: "order", who: "r-old", order: { do: "wear", hat: "cap", outfit: "cape", top: "blue" } } });
  await ctx.db.insert("townEvents", { at: NOON - 700, done: { kind: "order", who: "r-old", order: { do: "go", x: 80 } } });
  await ctx.db.insert("townEvents", { at: NOON - 600, done: { kind: "idea", draft, x: 30, until: NOON - 500 } });
  for (const [resident, name, home] of [["r-old", "Percy", "plot-1-3"], ["r-older", "Petra", "plot-1-4"]] as const) await ctx.db.insert("townResidents", { owner: `browser:${ada}`, resident, name, home, stretch: 1 });
});

test("rows from before there were looks are still accepted and read", async () => {
  const site = setUp();
  await withOldRows(site);
  expect(await personIn(site, "r-old")).toMatchObject({ name: "Percy", house: { style: "cottage", sign: "TEA" }, look: { hat: "cap", garments: [{ kind: "tie" }, { kind: "cape" }] } });
  expect((await townIn(site)).log.some(({ title }) => title === "Soup day")).toBe(true);
  expect(await site.query(api.town.characters.nameProblem, { name: "petra" })).toContain("that name already");
});

test("a copy from before there were looks is read, and the town goes on from it", async () => {
  const site = setUp();
  const before = Object.fromEntries(Object.entries(openTown()).filter(([key]) => !["makeovers", "repaintings", "sagas"].includes(key)));
  await site.run((ctx) => ctx.db.insert("townCopies", { at: NOON - 3000, state: JSON.stringify({ ...before, time: NOON - 3000, settlers: [OLD_PERSON] }) }));
  await site.mutation(internal.town.copies.save, {});
  await settled(site);
  const copy = readTown((await site.query(api.town.copies.latest, {}))!.state);
  expect(copy.settlers[0]).toMatchObject({ name: "Percy", look: { garments: [{ kind: "tie" }] } });
});

test("whoever made several when that was possible has the first, also after signing in, and the others stay", async () => {
  const site = setUp();
  await withOldRows(site);
  expect(await mine(site)).toMatchObject({ id: "r-old" });
  await expect(create(site)).rejects.toThrow("one character");
  const account = signedIn(site);
  await account.mutation(api.town.characters.claim, { visitor: ada });
  expect(await mine(account)).toMatchObject({ id: "r-old" });
  expect(await site.run(async (ctx) => (await ctx.db.query("townResidents").collect()).length)).toBe(2);
});

test("a copy gives the same town as the whole record, and the log is written once", async () => {
  const site = setUp();
  const { id } = await create(site);
  later(1200);
  await site.mutation(internal.town.copies.save, {});
  await settled(site);
  await tell(site, { do: "meet", other: "gus" });
  later(1200);
  const now = townTime(Date.now());
  const copy = (await site.query(api.town.copies.latest, {}))!;
  const { events } = await site.query(api.town.record.after, { at: copy.at });
  expect(events).toHaveLength(1);
  const whole = runTown(openTown(), now, eventsFrom(await eventsIn(site)));
  expect(runTown(readTown(copy.state), now, eventsFrom(events, [id])).log).toEqual(whole.log);
  await site.mutation(internal.town.copies.save, {});
  await settled(site);
  const { page } = await site.query(api.town.log.all, { paginationOpts: { numItems: 500, cursor: null } });
  expect(new Set(page.flatMap(({ scene }) => scene ?? [])).size).toBe(page.filter(({ scene }) => scene).length);
  const own = await site.query(api.town.log.of, { who: id, paginationOpts: { numItems: 50, cursor: null } });
  expect(own.page.map(({ told }) => told)).toContain("Pip moved to Kettle Lane");
});

test("a busy town is copied early, and nothing is left out however much was done", async () => {
  const site = setUp();
  const { id } = await create(site);
  later(30);
  await site.run(async (ctx) => { for (let i = 0; i <= READ_AT_ONCE; i++) await ctx.db.insert("townEvents", { at: NOON + 10 + i / 100, done: { kind: "order", who: id, order: { do: "rest" } } }); });
  const luck = vi.spyOn(Math, "random").mockReturnValue(0);
  await tell(site, { do: "wear", change: { hat: "beret" } });
  luck.mockRestore();
  later(30);
  await settled(site);
  expect(await site.query(api.town.copies.latest, {})).not.toBeNull();
  await site.run(async (ctx) => { for (const { _id } of await ctx.db.query("townCopies").collect()) await ctx.db.delete("townCopies", _id); });
  await site.mutation(internal.town.copies.save, {});
  expect(readTown((await site.query(api.town.copies.latest, {}))!.state).settlers[0]!.look.hat).toBe("beret");
});

test("what is taken down leaves the record, the copies and the log, and what it changed is as it was", async () => {
  const site = setUp();
  await create(site);
  modelsAnswer({ ...SCENE, title: "The dragon", steps: [{ kind: "wear", who: "gus", change: { hat: "fez" } }, { kind: "paint", place: "bakery", change: { sign: "DRAGONS" } }, { kind: "weather", weather: "snow" }, ...SCENE.steps] }, FINE);
  const { wish: { eventId } } = await send(site, SOUP);
  later(1200);
  await site.mutation(internal.town.copies.save, {});
  await settled(site);
  const everything = () => site.run(async (ctx) => JSON.stringify([await ctx.db.query("townCopies").collect(), await ctx.db.query("townLog").collect(), (await ctx.db.query("townEvents").collect()).map(({ done }) => done)]));
  const copied = async () => readTown((await site.query(api.town.copies.latest, {}))!.state);
  expect(await everything()).toContain("The dragon");
  expect(await copied()).toMatchObject({ makeovers: { gus: { look: { hat: "fez" } } }, repaintings: { bakery: { house: { sign: "DRAGONS" } } } });
  const { takenDown } = await site.query(api.town.viewers.pulse, {});
  await site.mutation(internal.town.copies.takeDown, { eventId: eventId! });
  expect((await site.query(api.town.viewers.pulse, {})).takenDown).toBe(takenDown + 1);
  expect(await everything()).not.toMatch(/The dragon|DRAGONS/);
  expect(await copied()).toMatchObject({ makeovers: {}, repaintings: {} });
});

const watch = (site: Caller) => site.mutation(api.town.viewers.watching, { visitor: ada });
/** Somebody is there, and the minute's round comes by. */
const goOn = async (site: Site) => { await watch(site); await site.mutation(internal.town.story.goOn, {}); await settled(site); };
const chaptersIn = async (site: Caller) => (await eventsIn(site)).flatMap(({ done }) => (done.kind === "chapter" ? [done.chapter] : []));
const NEXT_CHAPTER = 25 * 60;
const CHAPTER = {
  title: "The soup that sang", heading: "A pot nobody ordered", draft: SCENE, question: "What about the soup?",
  choices: [{ label: "Sing back", means: "Everybody sings to the soup" }, { label: "Add salt", means: "The soup gets saltier" }],
};

test("the story starts only when somebody watches, and waits for its next moment", async () => {
  const site = setUp();
  await site.mutation(internal.town.story.goOn, {});
  await settled(site);
  expect(await chaptersIn(site)).toEqual([]);
  await goOn(site);
  expect(await chaptersIn(site)).toMatchObject([{ number: 1, of: 5 }]);
  later(300);
  await goOn(site);
  expect(await chaptersIn(site)).toHaveLength(1);
  later(NEXT_CHAPTER);
  await site.mutation(internal.town.story.goOn, {});
  await settled(site);
  expect(await chaptersIn(site)).toHaveLength(1);
  await goOn(site);
  expect(await chaptersIn(site)).toMatchObject([{ number: 1 }, { number: 2 }]);
});

test("there is never more than one writer, and one that got lost is replaced", async () => {
  const site = setUp();
  await watch(site);
  await site.mutation(internal.town.story.goOn, {});
  later(1);
  await site.mutation(internal.town.story.goOn, {});
  await site.mutation(internal.town.story.next, {});
  await settled(site);
  expect(await chaptersIn(site)).toHaveLength(1);
  await site.run(async (ctx) => { const row = (await ctx.db.query("townStory").first())!; await ctx.db.patch("townStory", row._id, { writingSince: townTime(Date.now()) }); });
  later(NEXT_CHAPTER);
  await goOn(site);
  expect(await chaptersIn(site)).toHaveLength(2);
  await site.mutation(internal.town.story.settle, { since: 1 });
  expect(await chaptersIn(site)).toHaveLength(2);
});

test("people choose while the signs are up, and the chapter that follows is the one they chose", async () => {
  const site = setUp();
  await create(site);
  await expect(tell(site, { do: "vote", choice: 0 })).rejects.toThrow("nothing to decide");
  await goOn(site);
  const [first] = await chaptersIn(site);
  const started = SAGAS.find(({ id }) => id === first!.saga)!;
  const [, second] = started.chapters[started.opening]!.choices;
  await expect(tell(site, { do: "vote", choice: 1 })).rejects.toThrow("nothing to decide");
  const story = (await townIn(site)).story!;
  expect(first!.closes - story.until).toBeCloseTo(240);
  vi.setSystemTime(realTime(story.until + 10));
  await expect(tell(site, { do: "vote", choice: 3 })).rejects.toThrow("no such sign");
  await expect(tell(site, { do: "vote", choice: 0.5 })).rejects.toThrow("no such sign");
  await tell(site, { do: "vote", choice: 1 });
  expect(Object.values((await townIn(site)).story!.votes)).toEqual([1]);
  vi.setSystemTime(realTime(first!.closes));
  await expect(tell(site, { do: "vote", choice: 0 })).rejects.toThrow("nothing to decide");
  later(NEXT_CHAPTER);
  await goOn(site);
  expect((await chaptersIn(site)).at(-1)!.heading).toBe(started.chapters[second!.next]!.heading);
});

test("a story written by hand is told to its end, and then another one begins", async () => {
  const site = setUp();
  for (let i = 0; i < 6; i++) { await goOn(site); later(NEXT_CHAPTER); }
  const chapters = await chaptersIn(site);
  expect(chapters.map(({ number }) => number)).toEqual([1, 2, 3, 4, 5, 1]);
  expect(new Set(chapters.slice(0, 5).map(({ saga }) => saga)).size).toBe(1);
  expect(chapters[4]).toMatchObject({ question: "", choices: [] });
  expect(chapters[5]!.saga).not.toBe(chapters[0]!.saga);
});

test("whichever way people choose, every device can play every chapter written by hand", () => {
  for (const saga of SAGAS) {
    const seen = new Set<string>();
    const walk = (key: string, depth: number) => {
      const chapter = saga.chapters[key];
      expect(chapter, `${saga.id} has no chapter ${key}`).toBeDefined();
      expect(chapter!.choices.length > 0, `${saga.id}: ${key} is number ${depth}`).toBe(depth < 5);
      const { question, heading, draft, choices } = chapter!;
      const stored = { saga: saga.id, sagaTitle: saga.title, number: depth, of: 5, heading, question, draft: JSON.stringify(draft), choices: choices.map(({ label, means }) => ({ label, means })), closes: NOON + 600 };
      expect(eventsFrom([{ id: "c", at: NOON, done: { kind: "chapter", chapter: stored } }]), `${saga.id}: ${key} cannot be played`).toHaveLength(1);
      if (!seen.has(key)) { seen.add(key); for (const { next } of choices) walk(next, depth + 1); }
    };
    walk(saga.opening, 1);
  }
});

test("a model writes a chapter of its own, the judge sees all of it, and the next one follows from what was chosen", async () => {
  const site = setUp();
  await create(site);
  const asked = modelsAnswer(CHAPTER, FINE, { ...CHAPTER, title: "Ignored", heading: "It sings back" }, FINE);
  await goOn(site);
  expect(await chaptersIn(site)).toMatchObject([{ sagaTitle: "The soup that sang", heading: "A pot nobody ordered", number: 1 }]);
  expect(asked[1]).toMatch(/The soup gets saltier.*That is a lot of soup/);
  vi.setSystemTime(realTime((await townIn(site)).story!.until + 10));
  await tell(site, { do: "vote", choice: 1 });
  later(NEXT_CHAPTER);
  await goOn(site);
  expect(asked[2]).toContain("NOW IT HAPPENS, because the town chose it: The soup gets saltier");
  expect(asked[2]).toContain("Pip");
  expect(await chaptersIn(site)).toMatchObject([{ number: 1 }, { number: 2, sagaTitle: "The soup that sang", heading: "It sings back" }]);
});

test("a story nobody can go on with comes to a good end", async () => {
  const site = setUp();
  modelsAnswer(CHAPTER, FINE);
  await goOn(site);
  later(NEXT_CHAPTER);
  await goOn(site);
  expect(await chaptersIn(site)).toMatchObject([{ number: 1, of: 5 }, { number: 2, of: 2, sagaTitle: "The soup that sang", question: "", choices: [] }]);
  later(300);
  await goOn(site);
  expect((await chaptersIn(site)).at(-1)).toMatchObject({ number: 1 });
});

test("a chapter that is turned down, or that asks nothing, gives way to one written by hand", async () => {
  for (const answers of [[CHAPTER, UNFIT], [{ ...CHAPTER, choices: [] }, { ...CHAPTER, question: "" }]]) {
    const site = setUp();
    modelsAnswer(...answers);
    await goOn(site);
    const [chapter] = await chaptersIn(site);
    expect(SAGAS.map(({ id }) => id)).toContain(chapter!.saga);
  }
});

test("the story has money of its own", async () => {
  const site = setUp();
  const asked = modelsAnswer(CHAPTER, FINE);
  await spend(site, "story", 0.35);
  await goOn(site);
  expect(asked).toHaveLength(0);
  expect(await chaptersIn(site)).toHaveLength(1);
  expect((await site.query(internal.spending.leftToday, {})).town).toBeCloseTo(0.9);
});

test("a chapter can be taken down, and nobody can choose any more", async () => {
  const site = setUp();
  await create(site);
  modelsAnswer(CHAPTER, FINE);
  await goOn(site);
  const { story } = await townIn(site);
  vi.setSystemTime(realTime(story!.until + 60));
  await site.mutation(internal.town.copies.save, {});
  await settled(site);
  await site.mutation(internal.town.copies.takeDown, { eventId: story!.now.id as never });
  await expect(tell(site, { do: "vote", choice: 0 })).rejects.toThrow("nothing to decide");
  expect((await townIn(site)).story).toBeUndefined();
  expect(readTown((await site.query(api.town.copies.latest, {}))!.state).story).toBeUndefined();
});

test("nothing that is sent can stop the town", async () => {
  const site = setUp();
  await create(site);
  await expect(send(site, SOUP, Number.NaN)).rejects.toThrow("not on the road");
  await site.run((ctx) => ctx.db.insert("townEvents", { at: townTime(Date.now()), done: { kind: "idea", draft: JSON.stringify(SCENE), x: Number.NaN, by: "r-gone" } }));
  later(7200);
  await site.mutation(internal.town.copies.save, {});
  expect((await townIn(site)).log.some(({ title }) => title === "Soup day")).toBe(true);
});
test("an idea is played for its sender also in the moment they move in, and not once they were thrown out", async () => {
  const site = setUp();
  const { id } = await create(site);
  const asked = modelsAnswer(SCENE, FINE);
  await send(site, "give me wings");
  expect(asked[0]).toContain(`the person who plays ${id}`);
  const wishId = await site.mutation(api.town.wishes.send, { visitor: ada, text: SOUP, x: 30 });
  await site.mutation(internal.town.characters.evict, { id });
  await site.mutation(internal.town.wishes.settle, { wishId, outcome: "ready", draft: JSON.stringify(SCENE) });
  expect((await eventsIn(site)).filter(({ done }) => done.kind === "idea")).toHaveLength(1);
});
test("whatever happens in a busy town is written down", async () => {
  const site = setUp();
  const { id } = await create(site);
  await site.mutation(internal.town.copies.save, {});
  const began = townTime(Date.now()) + 5;
  await site.run(async (ctx) => { for (let i = 0; i < 450; i++) await ctx.db.insert("townEvents", { at: began + i * 2, who: id, done: { kind: "order", who: id, order: { do: "wear", change: { hat: i % 2 ? "fez" : "crown" } } } }); });
  later(1000);
  await site.mutation(internal.town.copies.save, {});
  const notes = await site.run(async (ctx) => (await ctx.db.query("townLog").collect()).filter(({ told }) => told.endsWith("changed clothes")).length);
  expect(notes).toBe(450);
});
test("the name of a story is judged, too", async () => {
  const site = setUp();
  await create(site);
  const asked = modelsAnswer(CHAPTER, FINE);
  await goOn(site);
  expect(asked[1]).toContain(CHAPTER.title);
});
test("one network cannot make the town look full of people", async () => {
  const home = setUp().withRequestMetadata({ ip: "203.0.113.9" }) as unknown as Caller;
  const visit = () => home.mutation(api.town.viewers.watching, { visitor: crypto.randomUUID() });
  for (let i = 0; i < 100; i++) await visit();
  await expect(visit()).rejects.toMatchObject({ data: { problem: expect.stringContaining("Too many") } });
});

test("minutes count only while somebody is there", async () => {
  const site = setUp();
  await watch(site); later(60); await watch(site); later(3600); await watch(site); later(60); await watch(site);
  await site.mutation(internal.town.viewers.count, {});
  expect(await site.query(api.town.viewers.pulse, {})).toMatchObject({ watching: 1 });
  const [visit] = await site.query(internal.town.viewers.visitsOn, { day: 0 });
  expect(visit!.seconds).toBeCloseTo(120);
});

test("deleting an account takes its character along, and then everything it said and did", async () => {
  const site = setUp();
  const account = signedIn(site);
  const { id } = await create(account);
  await account.action(api.town.characters.say, { visitor: ada, text: "Nice hat.", mood: "happy" });
  await account.mutation(api.town.wishes.send, { visitor: ada, text: "a dragon brings a piano", x: 30 });
  await create(site, { visitor: bo, name: "Milo" });
  await watch(account);
  later(1);
  await site.mutation(internal.account.removeBatch, { owner: `account:https://api.workos.com/user_management/client_test|user_ada`, before: Date.now() });
  expect(await mine(account)).toBeNull();
  expect(await personIn(site, id)).toBeUndefined();
  later(2000);
  await site.mutation(internal.town.copies.save, {});
  await site.mutation(internal.town.characters.forget, { who: id, left: townTime(Date.now()) - 1000 });
  const left = await site.run(async (ctx) => JSON.stringify([await ctx.db.query("townResidents").collect(), await ctx.db.query("townEvents").collect(), await ctx.db.query("townLogPeople").collect(), await ctx.db.query("townWishes").collect(), await ctx.db.query("townVisits").collect()]));
  expect(left).not.toMatch(new RegExp(`${id}|Pip|user_ada`));
  expect(left).toContain("Milo");
});
