/// <reference types="vite/client" />
import rateLimiter from "@convex-dev/rate-limiter/test";
import type { FunctionArgs } from "convex/server";
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { realTime, townTime } from "../town/src/clock.ts";
import { CHATS } from "../town/src/chats.ts";
import { eventsFrom } from "../town/src/stored.ts";
import { COUNTING, onTheHour, taskNow } from "../town/src/story.ts";
import { everybodyIn, openTown, readTown, runTown } from "../town/src/town.ts";
import { DEEDS } from "../town/src/deeds.ts";
import { FIRST_ROOM } from "../town/src/room.ts";
import { lifeOf } from "../town/src/lives.ts";
import { occasionNumber, OCCASIONS } from "../town/src/occasions.ts";
import { ODD_JOBS, PAYS_A_JOB, stepsOf } from "../town/src/odd-jobs.ts";
import { FINALE, SAGAS } from "../town/src/sagas/index.ts";
import { api, internal } from "./_generated/api";
import schema from "./schema";
import { accountFor } from "./spending";
import { GONE_AFTER, HEARD_WITHIN } from "../town/src/footing.ts";
import { pack, READ_AT_ONCE, unpack } from "./town/record";
import { CALLS_A_MONTH } from "./town/viewers";
import { passProof } from "../lib/pass-proof";
import type { Making } from "./town/shapes";
import { PUT_UP_BEFORE } from "./town/story";
import { modelSaid } from "./town/model.fixture";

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

const putUpSign = (site: Caller, sign: string, visitor = ada) => site.action(api.town.characters.putUpSign, { visitor, sign });

beforeEach(() => {
  vi.useFakeTimers(); vi.setSystemTime(realTime(NOON));
  vi.stubEnv("AWS_BEARER_TOKEN_BEDROCK", "none"); vi.stubEnv("WORKOS_CLIENT_ID", "client_test");
  vi.stubEnv("NETWORK_HASH_KEY", "network-secret"); vi.stubEnv("TOWN_PASS_SECRET", "pass-secret");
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
const proofOf = (visitor: string, subject = "user_ada") => passProof("pass-secret", subject, visitor);
const claim = async (site: Caller, visitor = ada) => site.mutation(api.town.characters.claim, { visitor, proof: await proofOf(visitor) });
const keepOne = async (site: Caller, visitor: string, id: string) => site.mutation(api.town.characters.keep, { visitor, id, proof: await proofOf(visitor) });
const mine = (site: Caller, visitor = ada) => site.query(api.town.characters.mine, { visitor });
const spend = (site: Site, dollars: number) => site.run((ctx) => accountFor(ctx).pay(dollars));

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
  const newcomer = await site.mutation(internal.town.characters.admit, { visitor: ada });
  await site.mutation(internal.town.characters.moveIn, { ...newcomer, making: PIP, home: "plot-1-0" });
  await expect(site.mutation(internal.town.characters.moveIn, { ...newcomer, making: { ...PIP, name: "Milo" }, home: "plot-1-1" })).rejects.toThrow("one character");
});

test("whoever finds the plot they were given taken gets another, unless they picked it", async () => {
  const site = setUp();
  const { home } = await create(site);
  const newcomer = await site.mutation(internal.town.characters.admit, { visitor: bo });
  expect(await site.mutation(internal.town.characters.moveIn, { ...newcomer, making: { ...PIP, name: "Milo" }, home })).toBeNull();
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
  await expect(putUpSign(site, "SOUP", bo)).rejects.toThrow("Make your character first");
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
  await expect(tell(site, { do: "deed", deed: "hug", other: "Buy my stuff" })).rejects.toThrow("goes by that name");
});

test("a character goes along when somebody signs in, unless their account has one", async () => {
  const site = setUp();
  const account = signedIn(site);
  await expect(site.mutation(api.town.characters.claim, { visitor: ada, proof: await proofOf(ada) })).rejects.toThrow("Sign in");
  const { id } = await create(site);
  await claim(account);
  expect(await mine(account)).toMatchObject({ id });
  expect(await mine(site)).toBeNull();
  const { id: second } = await create(site, { name: "Milo", visitor: bo });
  await claim(account, bo);
  expect(await mine(account, bo)).toMatchObject({ id });
  expect(await mine(site, bo)).toMatchObject({ id: second });
});

test("signing out does not make room for a second character", async () => {
  const site = setUp();
  const account = signedIn(site);
  const { id } = await create(site);
  expect(await site.query(api.town.characters.other, { visitor: ada })).toBeNull();
  await claim(account);
  expect(await site.query(api.town.characters.other, { visitor: ada })).toMatchObject({ id });
  await expect(create(site, { name: "Milo" })).rejects.toThrow("Sign in to be yourself again");
  await expect(create(account, { name: "Milo" })).rejects.toThrow("one character");
});

test("whoever has one in their account and one in this browser says who stays, and the other moves out", async () => {
  for (const staysOne of ["account", "browser"] as const) {
    const site = setUp();
    const account = signedIn(site);
    const first = await create(site);
    await claim(account);
    const second = await create(site, { name: "Milo", visitor: bo });
    expect(await account.query(api.town.characters.other, { visitor: bo })).toMatchObject({ id: second.id });
    const [stays, leaves] = staysOne === "account" ? [first, second] : [second, first];
    await expect(site.mutation(api.town.characters.keep, { visitor: bo, id: stays.id, proof: await proofOf(bo) })).rejects.toThrow("Sign in");
    await expect(keepOne(account, bo, "r-nobody")).rejects.toThrow("Only one");
    later(1);
    await keepOne(account, bo, stays.id);
    expect(await mine(account, bo)).toMatchObject({ id: stays.id });
    expect(await account.query(api.town.characters.other, { visitor: bo })).toBeNull();
    expect(await personIn(site, leaves.id)).toBeUndefined();
    await expect(keepOne(account, bo, stays.id)).rejects.toThrow("Only one");
    await expect(create(site, { name: "Third", visitor: bo })).rejects.toThrow("Sign in to be yourself again");
  }
});

test("words on the lists need no judge, and any others are let through only if one finds them fit", async () => {
  const site = setUp();
  const asked = modelsAnswer(FINE, UNFIT);
  const { id } = await create(site);
  await putUpSign(site, "SOUP");
  expect(asked).toHaveLength(0);
  later(1);
  await putUpSign(site, "NINE BEES");
  expect(asked[0]).toContain("NINE BEES");
  later(1);
  await putUpSign(site, "nine  bees");
  expect(asked).toHaveLength(1);
  expect((await personIn(site, id))!.house!.sign).toMatch(/nine bees/i);
  await expect(putUpSign(site, "UNKIND")).rejects.toThrow("not for the street");
  later(60);
  await expect(putUpSign(site, "unkind")).rejects.toThrow("not for the street");
  await expect(putUpSign(site, "b o m b")).rejects.toThrow("not for the street");
  expect(asked).toHaveLength(2);
  expect((await personIn(site, id))!.house!.sign).toMatch(/nine bees/i);
  const verdicts = await site.run((ctx) => ctx.db.query("townVerdicts").collect());
  expect(JSON.stringify(verdicts)).not.toMatch(/bees|browser:/i);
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
  await putUpSign(site, "SOUP"); await putUpSign(site, "");
  await expect(putUpSign(site, "MY OWN")).rejects.toThrow(unjudged);
  const asked = modelsAnswer(FINE);
  await spend(site, 0.3);
  await expect(putUpSign(site, "MY OWN")).rejects.toThrow(unjudged);
  expect(asked).toHaveLength(0);
});

test("the judge does not wait for a model that takes too long", async () => {
  const site = setUp();
  await create(site);
  vi.stubGlobal("fetch", () => { later(7); throw new DOMException("too slow", "TimeoutError"); });
  await expect(putUpSign(site, "MY OWN")).rejects.toThrow("Nobody can look over");
});

test("nobody can walk without end, and it says when they can go on", async () => {
  const site = setUp();
  await create(site);
  for (let i = 0; i < 20; i++) await tell(site, { do: "go", x: 90 + i, z: 0 });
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

/** An idea that somebody typed when that was possible. It stays in the record for good. */
const oldIdea = (site: Site, scene: object, by = "r-1") => site.run((ctx) => ctx.db.insert("townEvents", { at: townTime(Date.now()), who: by, done: { kind: "idea", draft: JSON.stringify(scene), x: 30, by } }));
const SCENE = { title: "Soup day", told: "a cloud of soup came by", whispers: ["it was only stew"], cast: ["gus", "nell"], newcomers: [{ id: "the-chef", species: "bear" }], things: [], steps: [{ kind: "arrive", who: "the-chef" }, { kind: "say", who: "gus", text: "That is a lot of soup.", mood: "shocked" }] };
const STANDING = { x: 30, z: 2, vx: 0, vz: 0, heading: 0, left: 0 };
const walk = (site: Caller, change: Partial<typeof STANDING> & { gesture?: { id: string; nth: number } } = {}, visitor = ada, page = "one") => site.mutation(api.town.walkers.walk, { visitor, page, ...STANDING, ...change });
const walkersIn = (site: Caller) => site.query(api.town.walkers.all, {});
test("everybody sees where a character is walked, but not whose it is, until its page is closed or not heard of any more", async () => {
  const site = setUp();
  const { id } = await create(site);
  await walk(site, { vx: 3, gesture: { id: "hello", nth: 1 } });
  const [row] = await walkersIn(site);
  expect(row).toMatchObject({ who: id, x: 30, vx: 3, page: "one", gesture: { id: "hello", nth: 1 } });
  expect(JSON.stringify(row)).not.toContain(ada);
  later(1);
  await walk(site, { x: 33 }, ada, "two");
  expect(await walkersIn(site)).toHaveLength(1);
  await site.mutation(api.town.walkers.leave, { visitor: ada, page: "one" });
  expect(await walkersIn(site)).toHaveLength(1);
  await site.mutation(api.town.walkers.leave, { visitor: ada, page: "two" });
  expect(await walkersIn(site)).toEqual([]);
  await walk(site);
  later(GONE_AFTER + 1);
  await site.mutation(internal.town.viewers.count, {});
  expect(await walkersIn(site)).toEqual([]);
});
test("a page that listens to one part of town hears of nobody elsewhere", async () => {
  const site = setUp();
  const [a, b] = [await create(site), await create(site, { visitor: bo, name: "Milo" })];
  await walk(site, { x: 20 });
  await walk(site, { x: 20 + 2 * HEARD_WITHIN }, bo);
  const near = async (x: number) => (await site.query(api.town.walkers.near, { x })).map(({ who }) => who);
  expect(await near(15)).toEqual([a.id]);
  expect(await near(25 + 2 * HEARD_WITHIN)).toEqual([b.id]);
  expect((await walkersIn(site)).length).toBe(2);
});
test("once pages have used up the calls of a month they are told to be sparing, until the next one", async () => {
  const site = setUp();
  const isSparing = async () => { await site.mutation(internal.town.viewers.count, {}); return (await site.query(api.town.viewers.pulse, {})).isSparing; };
  await site.mutation(api.town.viewers.watching, { visitor: ada, calls: 10 });
  expect(await isSparing()).toBe(false);
  const month = new Date().toISOString().slice(0, 7);
  await site.run(async (ctx) => {
    const row = await ctx.db.query("townCalls").withIndex("by_month", (q) => q.eq("month", month)).unique();
    if (row) await ctx.db.patch("townCalls", row._id, { calls: CALLS_A_MONTH });
    else await ctx.db.insert("townCalls", { month, calls: CALLS_A_MONTH });
  });
  expect(await isSparing()).toBe(true);
  later(32 * 24 * 3600);
  expect(await isSparing()).toBe(false);
});
test("nobody walks somebody else, faster than anybody can, or into nowhere", async () => {
  const site = setUp();
  await expect(walk(site)).rejects.toThrow("Make your character first.");
  await create(site);
  for (const wrong of [{ vx: 40 }, { x: NaN }, { z: Infinity }, { x: 1e6 }, { gesture: { id: "toString", nth: 1 } }]) await expect(walk(site, wrong)).rejects.toThrow("Nobody can walk like that.");
  await expect(walk(site, {}, bo)).rejects.toThrow("Make your character first.");
  expect(await walkersIn(site)).toEqual([]);
});
test("what two people do together happens where both of them really are", async () => {
  const site = setUp();
  const [a, b] = [await create(site), await create(site, { visitor: bo, name: "Milo" })];
  later(5);
  await walk(site, { x: 41, z: 3 }, bo);
  await site.mutation(api.town.characters.tell, { visitor: ada, order: { do: "deed", deed: "hug", other: b.id }, from: { x: 40, z: 3 } });
  const scene = (await townIn(site, 4)).log.find(({ by }) => by === a.id)!;
  expect(scene.script.cast).toEqual([a.id, b.id]);
  expect(Math.abs(scene.x - 41)).toBeLessThan(3);
  expect(scene.from - townTime(Date.now())).toBeLessThan(4);
  await expect(site.mutation(api.town.characters.tell, { visitor: ada, order: { do: "rest" }, from: { x: 9e5, z: 0 } })).rejects.toThrow("Nobody can go there.");
});
test("a deed starts at once, and one that nobody knows or with somebody who cannot exist is refused", async () => {
  const site = setUp();
  const { id } = await create(site);
  later(60);
  const { at } = await tell(site, { do: "deed", deed: "fight", other: "gus" });
  const scene = (await townIn(site)).log.find(({ deed }) => deed === "fight")!;
  expect(scene).toMatchObject({ by: id });
  expect(scene.from - at).toBeLessThan(20);
  await tell(site, { do: "deed", deed: "twist", always: true });
  await expect(tell(site, { do: "deed", deed: "fly to the moon" })).rejects.toThrow("knows how to do that");
  await expect(tell(site, { do: "deed", deed: "hug", other: "Gus!" })).rejects.toThrow("goes by that name");
  await expect(tell(site, { do: "answer", other: "", yes: true })).rejects.toThrow("goes by that name");
  await tell(site, { do: "answer", other: "gus", yes: true });
});

test("whoever is talked to has an answer, without a model, and both are heard in one scene", async () => {
  const site = setUp();
  const asked = modelsAnswer();
  const { id } = await create(site);
  later(60);
  const [chat] = CHATS as [(typeof CHATS)[number]];
  await tell(site, { do: "chat", other: "gus", chat: chat.id });
  const { script } = (await townIn(site)).log.find(({ form }) => form === "talk")!;
  expect(script.cast).toEqual([id, "gus"]);
  const said = script.steps.flatMap((step) => (step.kind === "say" ? [step] : []));
  expect(said.map(({ who }) => who)).toEqual([id, "gus"]);
  expect(chat.says).toContain(said[0]!.text);
  expect(asked).toEqual([]);
});

test("a chat that nobody wrote is refused, and so is one with somebody who cannot exist", async () => {
  const site = setUp();
  await create(site);
  await expect(tell(site, { do: "chat", other: "gus", chat: "words of my own" })).rejects.toThrow("know what to say to that");
  await expect(tell(site, { do: "chat", other: "Buy my stuff", chat: CHATS[0]!.id })).rejects.toThrow("goes by that name");
  await expect(tell(site, { do: "chat", other: "gus", chat: CHATS[0]!.id }, bo)).rejects.toThrow("Make your character first");
  expect((await eventsIn(site)).filter(({ done }) => done.kind === "order")).toEqual([]);
});

test("once the money for all time is spent, no model is ever asked again, and what purses that are gone have spent still counts", async () => {
  const site = setUp();
  await create(site);
  const asked = modelsAnswer(FINE);
  await site.run(async (ctx) => { for (const [purse, dollars] of [["town", 20], ["story", 15], ["reels", 39]] as const) await ctx.db.insert("spent", { purse, dollars }); });
  expect((await site.query(internal.spending.left, {})).ever).toBeCloseTo(1);
  await spend(site, 1);
  expect((await site.query(internal.spending.left, {})).ever).toBeCloseTo(0);
  later(400 * 24 * 3600);
  expect(await site.run((ctx) => accountFor(ctx).hasMoneyLeft())).toBe(false);
  await expect(putUpSign(site, "MY OWN")).rejects.toThrow("Nobody can look over");
  expect(asked).toHaveLength(0);
});

test("a day costs thirty cents at the most", async () => {
  expect((await setUp().query(internal.spending.left, {})).today).toBeCloseTo(0.3);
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
  await site.run((ctx) => ctx.db.insert("townCopies", { at: NOON - 3000, packed: pack(JSON.stringify({ ...before, time: NOON - 3000, settlers: [OLD_PERSON] })) }));
  await site.mutation(internal.town.copies.save, {});
  await settled(site);
  const copy = readTown(unpack((await site.query(api.town.copies.newest, {}))!.packed));
  expect(copy.settlers[0]).toMatchObject({ name: "Percy", look: { garments: [{ kind: "tie" }] } });
});

test("whoever made several when that was possible has the first, also after signing in, and the others stay", async () => {
  const site = setUp();
  await withOldRows(site);
  expect(await mine(site)).toMatchObject({ id: "r-old" });
  await expect(create(site)).rejects.toThrow("one character");
  const account = signedIn(site);
  await claim(account);
  expect(await mine(account)).toMatchObject({ id: "r-old" });
  expect(await site.run(async (ctx) => (await ctx.db.query("townResidents").collect()).length)).toBe(2);
});

test("a copy gives the same town as the whole record, and the log is written once", async () => {
  const site = setUp();
  const { id } = await create(site);
  later(1200);
  await site.mutation(internal.town.copies.save, {});
  await settled(site);
  await tell(site, { do: "deed", deed: "hug", other: "gus" });
  later(1200);
  const now = townTime(Date.now());
  const copy = (await site.query(api.town.copies.newest, {}))!;
  const { events } = await site.query(api.town.record.after, { at: copy.at });
  expect(events).toHaveLength(1);
  const whole = runTown(openTown(), now, eventsFrom(await eventsIn(site)));
  expect(runTown(readTown(unpack(copy.packed)), now, eventsFrom(events, [id])).log).toEqual(whole.log);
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
  expect(await site.query(api.town.copies.newest, {})).not.toBeNull();
  await site.run(async (ctx) => { for (const { _id } of await ctx.db.query("townCopies").collect()) await ctx.db.delete("townCopies", _id); });
  await site.mutation(internal.town.copies.save, {});
  expect(readTown(unpack((await site.query(api.town.copies.newest, {}))!.packed)).settlers[0]!.look.hat).toBe("beret");
});

test("what is taken down leaves the record, the copies and the log, and what it changed is as it was", async () => {
  const site = setUp();
  await create(site);
  const eventId = await oldIdea(site, { ...SCENE, title: "The dragon", steps: [{ kind: "wear", who: "gus", change: { hat: "fez" } }, { kind: "paint", place: "bakery", change: { sign: "DRAGONS" } }, { kind: "weather", weather: "snow" }, ...SCENE.steps] });
  later(1200);
  await site.mutation(internal.town.copies.save, {});
  await settled(site);
  const everything = () => site.run(async (ctx) => JSON.stringify([(await ctx.db.query("townCopies").collect()).map(({ packed }) => unpack(packed)), await ctx.db.query("townLog").collect(), (await ctx.db.query("townEvents").collect()).map(({ done }) => done)]));
  const copied = async () => readTown(unpack((await site.query(api.town.copies.newest, {}))!.packed));
  expect(await everything()).toContain("The dragon");
  expect(await copied()).toMatchObject({ makeovers: { gus: { look: { hat: "fez" } } }, repaintings: { bakery: { house: { sign: "DRAGONS" } } } });
  const { takenDown } = await site.query(api.town.viewers.pulse, {});
  await site.mutation(internal.town.copies.takeDown, { eventId });
  expect((await site.query(api.town.viewers.pulse, {})).takenDown).toBe(takenDown + 1);
  expect(await everything()).not.toMatch(/The dragon|DRAGONS/);
  expect(await copied()).toMatchObject({ makeovers: {}, repaintings: {} });
});

const watch = (site: Caller) => site.mutation(api.town.viewers.watching, { visitor: ada });
/** Shortly before the next full hour, the next chapter is prepared, and then it is put up. */
const nextHour = async (site: Site, isWatched = true) => {
  const hour = onTheHour(townTime(Date.now()) + 60);
  vi.setSystemTime(Math.max(Date.now(), realTime(hour - 120)));
  if (isWatched) await watch(site);
  await site.mutation(internal.town.story.prepare, {});
  vi.advanceTimersByTime(Math.max(0, realTime(hour - PUT_UP_BEFORE) - Date.now()));
  await site.finishInProgressScheduledFunctions();
};
const chaptersIn = async (site: Caller) => (await eventsIn(site)).flatMap(({ done }) => (done.kind === "chapter" ? [done.chapter] : []));
/** A story that a model began when models wrote them. */
const begunByAModel = (site: Site, at: number, closes: number, heading = "A plinth for nobody") => site.run(async (ctx) => {
  const choices = [{ label: "Add a hat", means: "The monument gets a hat" }, { label: "Dig deeper", means: "Everybody digs" }];
  await ctx.db.insert("townEvents", { at, done: { kind: "chapter", chapter: { saga: "story-1", sagaTitle: "The Unfinishable Monument", number: 1, of: 5, heading, draft: JSON.stringify(SCENE), question: "What now?", choices, closes, thanks: ["r-1"] } } });
  await ctx.db.insert("townStory", { voting: { from: at + 60, until: closes, choices: choices.length } });
});

const storyOf = async (site: Caller) => (await townIn(site)).story!;
test("a chapter begins on every full hour, whether or not anybody saw the last one", async () => {
  const site = setUp();
  for (const hour of [1, 2, 3]) {
    await nextHour(site);
    const { from, now } = await storyOf(site);
    expect(now.number).toBe(hour);
    expect(Math.abs(from - (NOON + hour * 3600))).toBeLessThan(0.1);
    expect(now.closes).toBe(NOON + (hour + 1) * 3600 - COUNTING);
  }
});

test("the story goes on for three hours after somebody looked, and then the town is left alone", async () => {
  const site = setUp();
  await nextHour(site, false);
  expect(await chaptersIn(site)).toEqual([]);
  later(60);
  await watch(site);
  for (let i = 0; i < 5; i++) await nextHour(site, false);
  expect(await chaptersIn(site)).toMatchObject([{ number: 1 }, { number: 2 }, { number: 3 }]);
});

test("a story that a model began comes to an end by hand at the next hour, and then a written one begins", async () => {
  const site = setUp();
  const asked = modelsAnswer();
  await begunByAModel(site, NOON + 60, NOON + 3600 - COUNTING);
  await nextHour(site);
  expect((await chaptersIn(site)).at(-1)).toMatchObject({ saga: "story-1", sagaTitle: "The Unfinishable Monument", number: 2, of: 2, heading: FINALE.heading, question: "", choices: [] });
  await nextHour(site);
  const chapters = await chaptersIn(site);
  expect(chapters).toHaveLength(3);
  expect(chapters[2]).toMatchObject({ number: 1, of: 5 });
  expect(SAGAS.map(({ id }) => id)).toContain(chapters[2]!.saga);
  expect((await townIn(site)).sagas.at(-1)).toMatchObject({ title: "The Unfinishable Monument" });
  expect(asked).toEqual([]);
});

test("a chapter starts in time, and only once however often it is prepared", async () => {
  const site = setUp();
  vi.setSystemTime(realTime(NOON + 3600 - 120));
  await watch(site);
  await site.mutation(internal.town.story.prepare, {});
  await site.mutation(internal.town.story.prepare, {});
  vi.setSystemTime(realTime(NOON + 3600 - PUT_UP_BEFORE));
  await site.mutation(internal.town.story.play, { startsAt: NOON + 3600 });
  await settled(site);
  expect(await chaptersIn(site)).toMatchObject([{ number: 1 }]);
  expect(await site.run(async (ctx) => "preparing" in (await ctx.db.query("townStory").first())!)).toBe(false);
});

test("a story from before chapters began on the hour goes on at the next one", async () => {
  const site = setUp();
  await begunByAModel(site, NOON + 3000, NOON + 3300, "Chapter 1: Chapter 1: A pot");
  vi.setSystemTime(realTime(NOON + 3100));
  expect((await storyOf(site)).now.heading).toBe("A pot");
  await nextHour(site);
  expect(await chaptersIn(site)).toMatchObject([{ number: 1 }, { number: 2, saga: "story-1" }]);
  expect((await storyOf(site)).from).toBeCloseTo(NOON + 3600, 0);
});

test("people choose while the signs are up, and the chapter that follows is the one they chose", async () => {
  const site = setUp();
  await create(site);
  await expect(tell(site, { do: "vote", choice: 0 })).rejects.toThrow("nothing to decide");
  await nextHour(site);
  const [first] = await chaptersIn(site);
  const started = SAGAS.find(({ id }) => id === first!.saga)!;
  const [, second] = started.chapters[started.opening]!.choices;
  await expect(tell(site, { do: "vote", choice: 1 })).rejects.toThrow("nothing to decide");
  const story = (await townIn(site)).story!;
  vi.setSystemTime(realTime(story.until + 10));
  await expect(tell(site, { do: "vote", choice: 3 })).rejects.toThrow("no such sign");
  await expect(tell(site, { do: "vote", choice: 0.5 })).rejects.toThrow("no such sign");
  await tell(site, { do: "vote", choice: 1 });
  expect(Object.values((await townIn(site)).story!.votes)).toEqual([1]);
  vi.setSystemTime(realTime(first!.closes));
  await expect(tell(site, { do: "vote", choice: 0 })).rejects.toThrow("nothing to decide");
  await nextHour(site);
  expect((await chaptersIn(site)).at(-1)!.heading).toBe(started.chapters[second!.next]!.heading);
});

test("a story written by hand is told to its end, and then another one begins", async () => {
  const site = setUp();
  for (let i = 0; i < 6; i++) await nextHour(site);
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

test("a chapter can be taken down, and nobody can choose any more", async () => {
  const site = setUp();
  await create(site);
  await nextHour(site);
  const { story } = await townIn(site);
  vi.setSystemTime(realTime(story!.until + 60));
  await site.mutation(internal.town.copies.save, {});
  await settled(site);
  await site.mutation(internal.town.copies.takeDown, { eventId: story!.now.id as never });
  await expect(tell(site, { do: "vote", choice: 0 })).rejects.toThrow("nothing to decide");
  expect((await townIn(site)).story).toBeUndefined();
  expect(readTown(unpack((await site.query(api.town.copies.newest, {}))!.packed)).story).toBeUndefined();
});

test("what everybody does for the story is counted once, only if it counts, and the next chapter knows how it went", async () => {
  const site = setUp();
  const { id } = await create(site);
  await nextHour(site);
  const [{ task }] = await chaptersIn(site) as [NonNullable<Awaited<ReturnType<typeof chaptersIn>>[number]>];
  expect(task).toMatchObject({ goal: 5, label: expect.stringContaining("ive ") });
  const [helps] = task!.deeds as [string];
  const other = DEEDS.find((deed) => deed.needs === "nobody" && !deed.price && !task!.deeds.includes(deed.id))!.id;
  vi.setSystemTime(realTime((await storyOf(site)).until + 10));
  for (const deed of [helps, other, helps, helps, helps]) { await tell(site, { do: "deed", deed }); later(60); }
  expect((await storyOf(site)).helped).toEqual({ [id]: 4 });
  await site.mutation(internal.town.copies.save, {});
  await tell(site, { do: "deed", deed: helps });
  later(60);
  const [copy, now] = [(await site.query(api.town.copies.newest, {}))!, townTime(Date.now())];
  const { events } = await site.query(api.town.record.after, { at: copy.at });
  const late = runTown(readTown(unpack(copy.packed)), now, eventsFrom(events, [id]));
  expect(late.story).toEqual(runTown(openTown(), now, eventsFrom(await eventsIn(site))).story);
  expect(taskNow(late.story!)).toMatchObject({ count: 5, isDone: true });
  await nextHour(site);
  expect((await storyOf(site)).before).toMatchObject([{ task: { label: task!.label, isDone: true } }]);
  expect((await storyOf(site)).helped).toBeUndefined();
});

test("orders that no page sends any more are refused, and such rows can still be read", async () => {
  const site = setUp();
  const { id: who } = await create(site);
  const old = [
    { do: "act", action: "wave", mood: "happy", holds: "cup" }, { do: "act", action: "wave", mood: "happy" }, { do: "meet", other: "gus" }, { do: "say", text: "Good morning.", mood: "happy" },
    { do: "talk", other: "gus", text: "Hello.", mood: "happy", reply: "Morning.", feels: "proud", warmth: 1 },
  ] as const;
  for (const order of old) await expect(tell(site, order as never)).rejects.toThrow("Validator");
  await site.run(async (ctx) => { for (const [i, order] of old.entries()) await ctx.db.insert("townEvents", { at: NOON + 60 + i, who, done: { kind: "order", who, order } }); });
  later(120);
  expect(eventsFrom(await eventsIn(site)).flatMap((event) => (event.kind === "order" ? [event.order] : []))).toEqual([old[1], ...old.slice(1)]);
});

test("a task takes more when more people with a character are about", async () => {
  const site = setUp();
  await create(site);
  await create(site, { visitor: bo, name: "Milo" });
  await site.mutation(api.town.viewers.watching, { visitor: crypto.randomUUID() });
  vi.setSystemTime(realTime(NOON + 3000));
  await site.mutation(api.town.viewers.watching, { visitor: bo });
  await nextHour(site);
  expect((await chaptersIn(site))[0]!.task!.goal).toBe(8);
});

test("nothing that is sent can stop the town", async () => {
  const site = setUp();
  await create(site);
  await expect(tell(site, { do: "go", x: Number.NaN, z: 0 })).rejects.toThrow("Nobody can go there");
  await site.run((ctx) => ctx.db.insert("townEvents", { at: townTime(Date.now()), done: { kind: "idea", draft: JSON.stringify(SCENE), x: Number.NaN, by: "r-gone" } }));
  later(7200);
  await site.mutation(internal.town.copies.save, {});
  expect((await townIn(site)).log.some(({ title }) => title === "Soup day")).toBe(true);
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
  await putUpSign(account, "SOUP");
  const owner = "account:https://api.workos.com/user_management/client_test|user_ada";
  await oldIdea(site, SCENE, id);
  await create(site, { visitor: bo, name: "Milo" });
  await watch(account);
  later(1);
  await site.mutation(internal.account.removeBatch, { owner, before: Date.now() });
  expect(await mine(account)).toBeNull();
  expect(await personIn(site, id)).toBeUndefined();
  later(2000);
  await site.mutation(internal.town.copies.save, {});
  await site.mutation(internal.town.characters.forget, { who: id, left: townTime(Date.now()) - 1000 });
  /** Whoever opened the town before that still hears that they left, for a day. */
  const events = await site.run(async (ctx) => await ctx.db.query("townEvents").withIndex("by_who", (q) => q.eq("who", id)).collect());
  expect(events.map(({ done }) => done)).toEqual([{ kind: "departure", who: id }]);
  await site.mutation(internal.town.characters.forgetDeparture, { who: id });
  const left = await site.run(async (ctx) => JSON.stringify([await ctx.db.query("townResidents").collect(), await ctx.db.query("townEvents").collect(), await ctx.db.query("townLogPeople").collect(), await ctx.db.query("townVisits").collect()]));
  expect(left).not.toMatch(new RegExp(`${id}|Pip|user_ada`));
  expect(left).toContain("Milo");
});

test("copies older than some hours are gone", async () => {
  const site = setUp();
  await create(site);
  for (let i = 0; i < 8; i++) { later(3600); await site.mutation(internal.town.copies.save, {}); }
  const [newest, kept] = [(await site.query(api.town.copies.newest, {}))!, await site.run((ctx) => ctx.db.query("townCopies").collect())];
  expect(kept.length).toBeGreaterThan(1);
  expect(kept.every(({ at }) => at >= newest.at - 4 * 3600)).toBe(true);
});

test("a copy is small, whatever happened, and holds the same town", async () => {
  const site = setUp();
  await create(site);
  later(3600);
  await site.mutation(internal.town.copies.save, {});
  await settled(site);
  const { packed } = (await site.query(api.town.copies.newest, {}))!;
  const text = unpack(packed);
  expect(packed.byteLength).toBeLessThan(text.length / 3);
  expect(readTown(text).settlers.map(({ name }) => name)).toEqual(["Pip"]);
});

test("an odd job is done one step after the other, once, and leaves them something odd", async () => {
  const site = setUp();
  const { id } = await create(site);
  const job = ODD_JOBS[0];
  const before = lifeOf(await townIn(site), id).coins;
  await expect(tell(site, { do: "job", job: job.id, step: 99 })).rejects.toThrow("Nobody has asked for that.");
  await expect(tell(site, { do: "job", job: "job-nobody-has", step: 0 })).rejects.toThrow("Nobody has asked for that.");
  for (const step of [1, 0, ...stepsOf(job).keys(), 0]) { later(20); await tell(site, { do: "job", job: job.id, step }); }
  const { owns, coins, jobs } = lifeOf(await townIn(site), id);
  expect({ owns, coins, jobs }).toEqual({ owns: [job.gives], coins: before + PAYS_A_JOB, jobs: { [job.id]: stepsOf(job).length } });
});
test("what somebody answered in an odd job is kept, and an answer that was not offered is not", async () => {
  const site = setUp();
  const { id } = await create(site);
  for (const [step, chose] of [[0, 1], [1, 1], [2, 7]] as const) { later(20); await tell(site, { do: "job", job: "job-door", step, chose }); }
  expect(lifeOf(await townIn(site), id).chose).toBeUndefined();
  for (const [job, asksAt] of [["job-meeting", 2], ["job-cloud", 1]] as const) for (let step = 0; step <= asksAt; step++) { later(20); await tell(site, { do: "job", job, step, chose: 1 }); }
  expect(lifeOf(await townIn(site), id).chose).toEqual({ "job-meeting": 1, "job-cloud": 1 });
});
test("the last odd job is nobody's until all the others are done", async () => {
  const site = setUp();
  const { id } = await create(site);
  const last = { do: "job", job: "job-last", step: 0 } as const;
  await tell(site, last);
  expect(lifeOf(await townIn(site), id).jobs).toBeUndefined();
  for (const job of ODD_JOBS) for (const step of stepsOf(job).keys()) { later(20); await tell(site, { do: "job", job: job.id, step }); }
  later(20);
  await tell(site, last);
  expect(lifeOf(await townIn(site), id).jobs?.["job-last"]).toBe(1);
});
test("catches count while something is on, and up to what it pays", async () => {
  const site = setUp();
  const { id } = await create(site);
  const shower = occasionNumber(Math.ceil(townTime(Date.now()) / 3600) * 2);
  const { pays: { each, most } } = OCCASIONS.shower;
  vi.setSystemTime(realTime(shower.from + 60));
  const before = lifeOf(await townIn(site), id).coins;
  await tell(site, { do: "caught", nth: shower.nth, total: 3 });
  await expect(tell(site, { do: "caught", nth: shower.nth, total: most + 1 })).rejects.toThrow("That is over.");
  later(20);
  await tell(site, { do: "caught", nth: shower.nth, total: 5 });
  expect(lifeOf(await townIn(site), id).coins).toBe(before + 5 * each);
  vi.setSystemTime(realTime(shower.until + 120));
  await expect(tell(site, { do: "caught", nth: shower.nth, total: 9 })).rejects.toThrow("That is over.");
});
test("a room keeps what somebody has, and nothing they have not paid for", async () => {
  const site = setUp();
  const { id } = await create(site);
  const armchair = { kind: "armchair" as const, x: 5, z: 8, turns: 0 };
  const pieces = [...FIRST_ROOM.pieces];
  const room = { ...FIRST_ROOM, pieces: [...pieces, armchair] };
  await tell(site, { do: "furnish", room });
  expect(lifeOf(await townIn(site), id).room?.pieces).toEqual(pieces);
  later(20);
  await tell(site, { do: "acquire", furniture: "armchair" });
  later(20);
  await tell(site, { do: "furnish", room });
  expect(lifeOf(await townIn(site), id).room?.pieces).toEqual([...pieces, armchair]);
});

test("nobody can tell the town where they are without end", async () => {
  const site = setUp();
  await create(site);
  for (let i = 0; i < 20; i++) await walk(site, { x: 30 + i * 0.01 });
  await expect(walk(site, { x: 31 })).rejects.toMatchObject({ data: { problem: expect.stringContaining("catch their breath"), waitMs: expect.any(Number) } });
  later(2);
  await walk(site, { x: 32 });
});

test("a page cannot report that it is watching without end", async () => {
  const site = setUp();
  for (let i = 0; i < 4; i++) await site.mutation(api.town.viewers.watching, { visitor: ada });
  await expect(site.mutation(api.town.viewers.watching, { visitor: ada })).rejects.toMatchObject({ data: { problem: expect.stringContaining("Too many"), waitMs: expect.any(Number) } });
  later(60);
  await site.mutation(api.town.viewers.watching, { visitor: ada });
});

test("a page cannot use up the month by saying it made more calls than it could", async () => {
  const site = setUp();
  await site.mutation(api.town.viewers.watching, { visitor: ada, calls: CALLS_A_MONTH });
  const counted = await site.run(async (ctx) => (await ctx.db.query("townCalls").collect())[0]?.calls ?? 0);
  expect(counted).toBeLessThanOrEqual(80);
  await site.mutation(internal.town.viewers.count, {});
  expect((await site.query(api.town.viewers.pulse, {})).isSparing).toBe(false);
});

test("signing in takes the character of this browser, and not one whose token somebody else knows", async () => {
  const site = setUp();
  const account = signedIn(site);
  await create(site);
  await expect(account.mutation(api.town.characters.claim, { visitor: ada } as never)).rejects.toThrow();
  await expect(account.mutation(api.town.characters.claim, { visitor: ada, proof: "00" })).rejects.toThrow("pass");
});

test("choosing who stays needs the pass of this browser", async () => {
  const site = setUp();
  const account = signedIn(site);
  const first = await create(site);
  await claim(account);
  await create(site, { name: "Milo", visitor: bo });
  await expect(account.mutation(api.town.characters.keep, { visitor: bo, id: first.id } as never)).rejects.toThrow();
  await expect(account.mutation(api.town.characters.keep, { visitor: bo, id: first.id, proof: "00" })).rejects.toThrow("pass");
});
