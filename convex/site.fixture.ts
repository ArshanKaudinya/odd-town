/// <reference types="vite/client" />
/** A whole site for tests to play in, with a clock that only moves when told to. Convex leaves files with two dots in their name out of a release. */
import actionRetrier from "@convex-dev/action-retrier/test";
import r2 from "@convex-dev/r2/test";
import rateLimiter from "@convex-dev/rate-limiter/test";
import workpool from "@convex-dev/workpool/test";
import { convexTest } from "convex-test";
import { beforeEach, vi } from "vitest";
import { SAMPLES } from "../render/src/samples.ts";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";
import { videos } from "./videos";

const modules = import.meta.glob("./**/*.ts");
export const ADA = "11111111-1111-4111-8111-111111111111";
export const BOB = "22222222-2222-4222-8222-222222222222";
export const story = SAMPLES["cats-and-tables"];
export const asWritten = story.lines.map(({ text }, from) => ({ text, from }));

export const script = { source: "idea" as const, leftOut: false, title: story.title, lines: story.lines.map(({ text }) => ({ text, picture: "A cat, looking on." })) };
export type Site = Pick<ReturnType<typeof convexTest<typeof schema.tables>>, "mutation" | "query">;
/** Reports every step of the writing as finished, without asking a model. */
export const write = async (site: Site, reelId: Id<"reels">, notes: { script: typeof script | (Omit<typeof script, "source"> & { source: "script" }) } = { script }) => {
  const taken: string[] = [];
  for (let reel = await site.query(internal.reels.read, { reelId }); reel?.writing; reel = await site.query(internal.reels.read, { reelId })) {
    const { step, plan } = reel.writing;
    taken.push(step);
    await site.mutation(internal.writing.stepWritten, { reelId, run: reel.run, step, notes, story: step === plan.at(-1) ? story : undefined });
  }
  return taken;
};
export const runOf = async (site: Site, reelId: Id<"reels">) => (await site.query(internal.reels.read, { reelId }))?.run;
/** Gets a script as far as its draft, and lets that fail. */
export const failWriting = async (site: Site, reelId: Id<"reels">) => {
  const attempt = { reelId, run: await runOf(site, reelId) };
  if ((await site.query(internal.reels.read, { reelId }))!.writing!.step === "angles") await site.mutation(internal.writing.stepWritten, { ...attempt, step: "angles", notes: {} });
  await site.mutation(internal.writing.writeStepEnded, { workId: "work" as never, context: { ...attempt, step: "draft", notes: { angle: "The cat is a scientist." } }, result: { kind: "failed", error: "stuck" } });
};
export const asReviewed = async (site: Site, reelId: Id<"reels">, changes: string[]) => {
  const { run, review } = (await site.query(internal.reels.read, { reelId }))!;
  await site.mutation(internal.studio.roundReviewed, { reelId, run, round: review!.round, story, changes });
};

export const setUp = async () => {
  const site = convexTest(schema, modules);
  rateLimiter.register(site);
  r2.register(site);
  actionRetrier.register(site, "r2/actionRetrier");
  for (const pool of ["writers", "reviewers", "studio"]) workpool.register(site, pool);
  const ada = site.withIdentity({ subject: "user_ada", tokenIdentifier: "https://api.workos.com/|user_ada" });
  const bob = site.withIdentity({ subject: "user_bob", tokenIdentifier: "https://api.workos.com/|user_bob" });
  const scripted = async (who: typeof site | typeof ada, visitor: string) => {
    const reelId = await who.mutation(api.reels.create, { visitor, idea: "Why cats knock things over", style: "blocky-toon" });
    await write(site, reelId);
    return reelId;
  };
  return { site, ada, bob, scripted };
};
const deleting = vi.spyOn(videos, "deleteObject");
/** Names of the videos and recordings thrown away since the last time this was asked. */
export const thrownAway = () => {
  const keys = deleting.mock.calls.map(([, key]) => key);
  deleting.mockClear();
  return keys.sort();
};

/** Each test plays through whole reels, which takes a busy computer more than the usual five seconds. */
vi.setConfig({ testTimeout: 60_000 });

beforeEach(() => {
  deleting.mockReset().mockResolvedValue(undefined);
  vi.useFakeTimers();
  vi.stubEnv("CONVEX_SITE_URL", "https://example.test");
  vi.stubEnv("WORKOS_CLIENT_ID", "client_test");
  for (const name of ["R2_BUCKET", "R2_ENDPOINT", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY"]) vi.stubEnv(name, "test");
});


export const readReel = (site: Site, reelId: Id<"reels">) => site.query(internal.reels.read, { reelId });
export const stageOf = async (site: Site, reelId: Id<"reels">) => (await readReel(site, reelId))?.stage;
export const failed = { kind: "failed" as const, error: "broken" };
export const workId = "work" as never;
export const chunksIn = (site: FullSite) => site.run((ctx) => ctx.db.query("chunks").collect());
export type FullSite = Awaited<ReturnType<typeof setUp>>["site"];

/** Takes a scripted reel into the studio, with nothing left to review. */
export const intoTheStudio = async (site: Site, owner: Site, reelId: Id<"reels">) => {
  await owner.mutation(api.reels.make, { visitor: ADA, reelId });
  if ((await stageOf(site, reelId)) === "reviewing") await asReviewed(site, reelId, []);
};
/** Reports a voice as recorded. `take` names its files. */
export const record = async (site: Site, reelId: Id<"reels">, { take = "take", frames = 300, image = "v1" } = {}) =>
  site.mutation(internal.studio.voiceRecorded, { reelId, run: await runOf(site, reelId), recording: { production: `${take}.json`, voice: `${take}.pcm`, image }, frames, lineStarts: [0] });
/** Reports the round the machines are at as ended, after drawing at most this many of its stretches. */
export const drawRound = async (site: FullSite, reelId: Id<"reels">, atMost = 8) => {
  const { run, drawingRound } = (await readReel(site, reelId))!;
  const { stretches } = (await site.query(internal.studio.stretchesToDraw, { reelId, run, round: drawingRound! }))!;
  for (const { chunkId } of stretches.slice(0, atMost)) await site.mutation(internal.studio.chunkDrawn, { chunkId, video: `${chunkId}.mp4` });
  await site.mutation(internal.studio.roundEnded, { workId, context: { reelId, run, round: drawingRound! }, result: stretches.length > atMost ? failed : { kind: "success", returnValue: null } });
};
export const finish = async (site: Site, reelId: Id<"reels">) =>
  site.mutation(internal.studio.finished, { reelId, run: await runOf(site, reelId), videoKey: `${reelId}.mp4`, posterKey: `${reelId}.jpg` });
export const pictureIn = (site: FullSite) => site.run((ctx) => ctx.storage.store(new Blob(["picture"])));
export const hasPicture = (site: FullSite, id: Id<"_storage">) => site.run(async (ctx) => (await ctx.storage.getUrl(id)) !== null);
