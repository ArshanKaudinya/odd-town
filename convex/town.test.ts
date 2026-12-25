/// <reference types="vite/client" />
import rateLimiter from "@convex-dev/rate-limiter/test";
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { realTime, townTime } from "../town/src/clock.ts";
import { eventsFrom } from "../town/src/stored.ts";
import { everybodyIn, openTown, runTown } from "../town/src/town.ts";
import { api, internal } from "./_generated/api";
import schema from "./schema";
import { accountFor } from "./spending";
import type { Making } from "./town/shapes";
import { modelSaid } from "./writer/model.fixture";

const [ada, bo] = ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222"];
const NOON = 14 * 3600;
const setUp = () => {
  const site = convexTest(schema, import.meta.glob("./**/*.ts"));
  rateLimiter.register(site);
  return site;
};
const PIP: Making = { name: "Pip", species: "frog", skin: "green", top: "red", legs: "navy", hair: "none", hairColor: "black", hat: "crown", face: "none", outfit: "plain", accent: "yellow", height: 9, job: "beekeeper", want: "a rival", voice: "optimist", rhythm: "ordinary", wall: "yellow", roof: "brown", sign: "BEES" };

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(realTime(NOON)); vi.stubEnv("AWS_BEARER_TOKEN_BEDROCK", "none"); vi.stubGlobal("fetch", () => Promise.reject(new Error("no network"))); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
const later = (seconds: number) => vi.setSystemTime(Date.now() + seconds * 1000);

test("somebody makes a resident, and every page can work out where they are", async () => {
  const site = setUp();
  const { id, home } = await site.mutation(api.town.residents.moveIn, { visitor: ada, making: PIP });
  expect(home).toBe("plot-1-0");
  expect(await site.query(api.town.residents.mine, { visitor: ada })).toEqual([{ id, name: "Pip", home }]);
  const town = runTown(openTown(), NOON + 60, eventsFrom(await site.query(api.town.record.latest, {})));
  const pip = everybodyIn(town).find((one) => one.id === id);
  expect(pip).toMatchObject({ name: "Pip", job: "beekeeper", look: { hat: "crown", height: 1.2 } });
});

test("names, signs, plots and numbers are checked", async () => {
  const site = setUp();
  const moveIn = (change: Partial<Making>, home?: string, visitor = ada) => site.mutation(api.town.residents.moveIn, { visitor, making: { ...PIP, ...change }, home });
  await expect(moveIn({ name: "Hitler" })).rejects.toThrow("from the list");
  await expect(moveIn({ name: "Pip Pip Teacup" })).rejects.toThrow("from the list");
  await expect(moveIn({ sign: "CALL 555" })).rejects.toThrow("from the list");
  await expect(moveIn({}, "plot-9-1")).rejects.toThrow("build there");
  await moveIn({}, "plot-1-5");
  await expect(moveIn({}, undefined, bo)).rejects.toThrow("that name already");
  await expect(moveIn({ name: "Bo" }, "plot-1-5", bo)).rejects.toThrow("just took");
  await moveIn({ name: "Ada" }); await moveIn({ name: "Olive Teacup" });
  await expect(moveIn({ name: "Milo" })).rejects.toThrow("move out first");
});

test("only the owner decides what a resident does, and only out of what there is to choose from", async () => {
  const site = setUp();
  const { id } = await site.mutation(api.town.residents.moveIn, { visitor: ada, making: PIP });
  await expect(site.mutation(api.town.residents.tell, { visitor: bo, id, order: { do: "rest" } })).rejects.toThrow("somebody else");
  await expect(site.mutation(api.town.residents.moveOut, { visitor: bo, id })).rejects.toThrow("somebody else");
  await expect(site.mutation(api.town.residents.tell, { visitor: ada, id, order: { do: "say", text: "Buy my stuff", mood: "happy" } })).rejects.toThrow("one of the lines");
  await expect(site.mutation(api.town.residents.tell, { visitor: ada, id: "gus", order: { do: "rest" } })).rejects.toThrow("somebody else");
  await site.mutation(api.town.residents.tell, { visitor: ada, id, order: { do: "say", text: "I live here now.", mood: "happy" } });
  await site.mutation(api.town.residents.moveOut, { visitor: ada, id });
  expect(await site.query(api.town.residents.mine, { visitor: ada })).toEqual([]);
  const town = runTown(openTown(), NOON + 60, eventsFrom(await site.query(api.town.record.latest, {})));
  expect(everybodyIn(town).some((one) => one.id === id)).toBe(false);
});

test("an idea still happens when no model can be reached, and its words are forgotten", async () => {
  const site = setUp();
  await site.mutation(api.town.wishes.send, { visitor: ada, text: "a dragon brings a piano", x: 30 });
  await site.finishAllScheduledFunctions(vi.runAllTimers);
  const wish = await site.query(api.town.wishes.mine, { visitor: ada });
  expect(wish).toMatchObject({ stage: "ready", plain: true });
  expect(await site.query(api.town.wishes.mine, { visitor: bo })).toBeNull();
  expect((await site.run((ctx) => ctx.db.query("townWishes").collect()))[0]!.text).toBeUndefined();
  const town = runTown(openTown(), wish!.startsAt! + 60, eventsFrom(await site.query(api.town.record.latest, {})));
  expect(town.log.find(({ id }) => id === wish!.eventId)?.title).toBe("The dragon");
});

test("an idea on a street with one person on it is played by them", async () => {
  const site = setUp();
  const { id } = await site.mutation(api.town.residents.moveIn, { visitor: ada, making: PIP });
  later(20);
  await site.mutation(api.town.wishes.send, { visitor: ada, text: "a giant penguin brings a piano", x: 78 });
  await site.finishAllScheduledFunctions(vi.runAllTimers);
  const wish = await site.query(api.town.wishes.mine, { visitor: ada });
  expect(wish).toMatchObject({ stage: "ready" });
  const town = runTown(openTown(), wish!.startsAt! + 1, eventsFrom(await site.query(api.town.record.latest, {})));
  expect(town.log.find((scene) => scene.id === wish!.eventId)?.script.cast).toContain(id);
});

/** Stands in for the model: first it writes, then it judges. */
const modelAnswers = (scene: object, fine: boolean) => {
  const answers: object[] = [scene, { reason: "because", fine }];
  const asked: string[] = [];
  vi.stubGlobal("fetch", async (_: unknown, { body }: { body: string }) => { asked.push(body); return modelSaid(answers.shift()); });
  return asked;
};
const SCENE = { title: "Soup day", told: "a cloud of soup came by", whispers: ["it was only stew"], cast: ["gus", "nell"], newcomers: [{ id: "the-chef", species: "bear" }], things: [], steps: [{ kind: "arrive", who: "the-chef" }, { kind: "say", who: "gus", text: "That is a lot of soup.", mood: "shocked" }] };
const sendAndSettle = async (site: ReturnType<typeof setUp>) => {
  await site.mutation(api.town.wishes.send, { visitor: ada, text: "it rains soup and a dragon comes", x: 30 });
  await site.finishAllScheduledFunctions(vi.runAllTimers);
  const wish = (await site.query(api.town.wishes.mine, { visitor: ada }))!;
  return { wish, drafts: (await site.query(api.town.record.latest, {})).flatMap(({ done }) => (done.kind === "idea" ? [done.draft] : [])) };
};

test("a model writes the idea, and a second look at what would be played lets it through", async () => {
  const site = setUp();
  const asked = modelAnswers(SCENE, true);
  const { wish, drafts } = await sendAndSettle(site);
  expect(wish).toMatchObject({ stage: "ready", plain: false });
  expect(drafts[0]).toContain("Soup day");
  expect(asked).toHaveLength(2);
  expect(asked[1]).toContain("That is a lot of soup.");
});

test("what the second look turns down never reaches the town", async () => {
  const site = setUp();
  modelAnswers(SCENE, false);
  const { wish, drafts } = await sendAndSettle(site);
  expect(wish.stage).toBe("refused");
  expect(drafts).toEqual([]);
});

test("nobody new can pose as somebody's resident", async () => {
  const site = setUp();
  await site.mutation(api.town.residents.moveIn, { visitor: bo, making: { ...PIP, name: "Pip Teacup" } });
  later(20);
  modelAnswers({ ...SCENE, newcomers: [{ id: "pip-teacup", species: "bear" }], steps: [{ kind: "arrive", who: "pip-teacup" }, ...SCENE.steps.slice(1)] }, true);
  const { wish, drafts } = await sendAndSettle(site);
  expect(wish.plain).toBe(true);
  expect(drafts.join()).not.toContain("pip-teacup");
});

test("an unsafe idea never gets in, and one the town cannot read says so", async () => {
  const site = setUp();
  await expect(site.mutation(api.town.wishes.send, { visitor: ada, text: "b o m b the bakery", x: 30 })).rejects.toThrow("not for the street");
  await site.mutation(api.town.wishes.send, { visitor: ada, text: "qwerty zxcv", x: 30 });
  await site.finishAllScheduledFunctions(vi.runAllTimers);
  expect(await site.query(api.town.wishes.mine, { visitor: ada })).toMatchObject({ stage: "failed" });
});

test("a copy gives the same town as the whole record, and the log is written once", async () => {
  const site = setUp();
  const { id } = await site.mutation(api.town.residents.moveIn, { visitor: ada, making: PIP });
  later(1200);
  await site.mutation(internal.town.copies.save, {});
  await site.finishAllScheduledFunctions(vi.runAllTimers);
  await site.mutation(api.town.residents.tell, { visitor: ada, id, order: { do: "meet", other: "gus" } });
  later(1200);
  const now = townTime(Date.now());
  const copy = (await site.query(api.town.copies.latest, {}))!;
  const { events } = await site.query(api.town.record.after, { at: copy.at });
  expect(events).toHaveLength(1);
  const whole = runTown(openTown(), now, eventsFrom((await site.query(api.town.record.after, { at: 0 })).events));
  expect(runTown(JSON.parse(copy.state), now, eventsFrom(events, [id])).log).toEqual(whole.log);
  await site.mutation(internal.town.copies.save, {});
  await site.finishAllScheduledFunctions(vi.runAllTimers);
  const { page } = await site.query(api.town.log.all, { paginationOpts: { numItems: 500, cursor: null } });
  expect(new Set(page.flatMap(({ scene }) => scene ?? [])).size).toBe(page.filter(({ scene }) => scene).length);
  const own = await site.query(api.town.log.of, { who: id, paginationOpts: { numItems: 50, cursor: null } });
  expect(own.page.map(({ told }) => told)).toContain("Pip moved to Kettle Lane");
});

test("what is taken down leaves the record, the copies and the log", async () => {
  const site = setUp();
  await site.mutation(api.town.wishes.send, { visitor: ada, text: "a dragon brings a piano", x: 30 });
  await site.finishAllScheduledFunctions(vi.runAllTimers);
  const { eventId } = (await site.query(api.town.wishes.mine, { visitor: ada }))!;
  later(1200);
  await site.mutation(internal.town.copies.save, {});
  await site.finishAllScheduledFunctions(vi.runAllTimers);
  const everything = () => site.run(async (ctx) => JSON.stringify([await ctx.db.query("townCopies").collect(), await ctx.db.query("townLog").collect(), (await ctx.db.query("townEvents").collect()).map(({ done }) => done)]));
  expect(await everything()).toContain("The dragon");
  await site.mutation(internal.town.copies.takeDown, { eventId: eventId! });
  expect(await everything()).not.toContain("The dragon");
});

test("minutes count only while somebody is there", async () => {
  const site = setUp();
  const beat = () => site.mutation(api.town.viewers.watching, { visitor: ada });
  await beat(); later(60); await beat(); later(3600); await beat(); later(60); await beat();
  await site.mutation(internal.town.viewers.count, {});
  expect(await site.query(api.town.viewers.pulse, {})).toMatchObject({ watching: 1 });
  const [visit] = await site.query(internal.town.viewers.visitsOn, { day: 0 });
  expect(visit!.seconds).toBeCloseTo(120);
});

test("once the town's money for the day is spent, ideas are read without a model, and tomorrow they are written again", async () => {
  const site = setUp();
  const asked = modelAnswers(SCENE, true);
  await site.run((ctx) => accountFor(ctx, "town").pay(1));
  expect((await sendAndSettle(site)).wish).toMatchObject({ stage: "ready", plain: true });
  expect(asked).toHaveLength(0);
  later(24 * 3600);
  expect((await sendAndSettle(site)).wish).toMatchObject({ stage: "ready", plain: false });
});

test("a scene in which nothing happens is written again by the next model", async () => {
  const site = setUp();
  const answers = [{ title: "Nothing", steps: [] }, SCENE, { reason: "because", fine: true }];
  vi.stubGlobal("fetch", async () => modelSaid(answers.shift()));
  expect((await sendAndSettle(site)).wish).toMatchObject({ stage: "ready", plain: false });
  expect(answers).toHaveLength(0);
});
