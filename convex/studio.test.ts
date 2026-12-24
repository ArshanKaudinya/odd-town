import { expect, test, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  ADA, asReviewed, asWritten, chunksIn, drawRound, failed, failWriting, finish, hasPicture, intoTheStudio, pictureIn, readReel, record, runOf, script, setUp, stageOf, story, thrownAway, workId, type FullSite,
} from "./site.fixture";

const broke = async (site: FullSite, reelId: Id<"reels">, stage: "recording" | "finishing", run?: number) =>
  site.mutation(internal.studio.stepBroke, { workId, context: { reelId, run: run ?? (await runOf(site, reelId)), stage }, result: failed });
const inTheStudio = async () => {
  const it = await setUp();
  const reelId = await it.scripted(it.ada, ADA);
  await intoTheStudio(it.site, it.ada, reelId);
  return { ...it, reelId, makeAgain: () => it.ada.mutation(api.reels.make, { visitor: ADA, reelId }) };
};

test("a reel is joined once every stretch is drawn, and then the next one starts", async () => {
  const { site, ada, scripted } = await setUp();
  const [first, second] = [await scripted(ada, ADA), await scripted(ada, ADA)];
  await intoTheStudio(site, ada, first);
  await intoTheStudio(site, ada, second);
  expect(await stageOf(site, second)).toBe("queued");
  await record(site, first, { frames: 1900 });
  const chunks = await chunksIn(site);
  expect(chunks.reduce((sum, { from, frames }) => (expect(from).toBe(sum), sum + frames), 0)).toBe(1900);
  for (let round = 1; round <= chunks.length / 8; round++) {
    expect(await readReel(site, first)).toMatchObject({ stage: "drawing", drawingRound: round });
    await drawRound(site, first);
  }
  expect(await stageOf(site, first)).toBe("finishing");
  expect((await site.query(internal.studio.piecesOf, { reelId: first, run: await runOf(site, first) }))!.chunks).toEqual(chunks.map(({ _id }) => `${_id}.mp4`));
  await finish(site, first);
  expect([await stageOf(site, first), await stageOf(site, second)]).toEqual(["done", "recording"]);
  expect(await chunksIn(site)).toEqual([]);
});

test("a report about writing that comes late leaves a newer stage alone", async () => {
  const { site, reelId } = await inTheStudio();
  const run = await runOf(site, reelId);
  for (const wrong of [{ run }, { run: 1 }, {}]) {
    await site.mutation(internal.writing.writeStepEnded, { workId, context: { reelId, ...wrong, step: "staging", notes: {} }, result: failed });
    await site.mutation(internal.writing.writersUsedUp, { reelId, ...wrong, step: "staging", notes: {} });
    await site.mutation(internal.writing.stepWritten, { reelId, ...wrong, step: "staging", notes: { script }, story });
  }
  expect(await stageOf(site, reelId)).toBe("recording");
});

test("a draft for an idea that was changed since never lands in the new script", async () => {
  const { site } = await setUp();
  const reelId = await site.mutation(api.reels.create, { visitor: ADA, idea: "The old idea", style: "blocky-toon", options: { care: "quick", review: "none", length: "short", tone: "warm" } });
  const old = await runOf(site, reelId);
  await failWriting(site, reelId);
  await site.mutation(api.reels.rewrite, { visitor: ADA, reelId, idea: "The new idea" });
  await site.mutation(internal.writing.stepWritten, { reelId, run: old, step: "draft", notes: { script } });
  await site.mutation(internal.writing.writeStepEnded, { workId, context: { reelId, run: old, step: "draft", notes: {} }, result: failed });
  expect(await readReel(site, reelId)).toMatchObject({ stage: "writing", writing: { step: "draft" } });
});

test("a voice or a finished reel that is reported twice counts once, and the second set of files goes", async () => {
  const { site, reelId } = await inTheStudio();
  await record(site, reelId, { take: "first" });
  await record(site, reelId, { take: "second" });
  expect(await chunksIn(site)).toHaveLength(8);
  expect(thrownAway()).toEqual(["second.json", "second.pcm"]);
  await drawRound(site, reelId);
  const run = await runOf(site, reelId);
  await finish(site, reelId);
  thrownAway();
  await site.mutation(internal.studio.finished, { reelId, run, videoKey: "again.mp4", posterKey: "again.jpg" });
  await finish(site, reelId);
  expect(thrownAway()).toEqual(["again.jpg", "again.mp4"]);
  await broke(site, reelId, "finishing", run);
  expect(await readReel(site, reelId)).toMatchObject({ stage: "done", videoKey: `${reelId}.mp4` });
  expect(await site.query(internal.studio.piecesOf, { reelId, run })).toBeNull();
});

test("a stretch reported twice is kept once", async () => {
  const { site, reelId } = await inTheStudio();
  await record(site, reelId);
  const chunkId = (await chunksIn(site))[0]!._id;
  const drawn = (video: string) => site.mutation(internal.studio.chunkDrawn, { chunkId, video });
  expect([await drawn("one.mp4"), await drawn("one.mp4")]).toEqual([true, false]);
  expect(thrownAway()).toEqual([]);
  expect(await drawn("two.mp4")).toBe(false);
  expect(thrownAway()).toEqual(["two.mp4"]);
});

test("a machine still drawing for a failed try cannot touch the next one", async () => {
  const { site, reelId, makeAgain } = await inTheStudio();
  await record(site, reelId);
  const late = (await chunksIn(site)).at(-1)!._id;
  const run = await runOf(site, reelId);
  await drawRound(site, reelId, 3);
  expect(await stageOf(site, reelId)).toBe("failed");
  await makeAgain();
  await record(site, reelId);
  const picture = await pictureIn(site);
  expect(await site.mutation(internal.studio.framesDrawn, { chunkId: late, framesDone: 30, frame: 29, picture })).toBe(false);
  expect(await hasPicture(site, picture)).toBe(false);
  expect(await site.mutation(internal.studio.chunkDrawn, { chunkId: late, video: "late.mp4" })).toBe(false);
  expect(thrownAway()).toContain("late.mp4");
  await site.mutation(internal.studio.roundEnded, { workId, context: { reelId, run, round: 1 }, result: failed });
  await site.mutation(internal.studio.stepBroke, { workId, context: { reelId, chunkId: late }, result: failed });
  expect(await stageOf(site, reelId)).toBe("drawing");
});

test("work from before tries were numbered still ends its reel, and lets the next one in", async () => {
  const { site, ada, scripted } = await setUp();
  const [old, next] = [await scripted(ada, ADA), await scripted(ada, ADA)];
  const chunkId = await site.run(async (ctx) => {
    await ctx.db.patch("reels", old, { stage: "drawing", run: undefined, dueAt: undefined, recording: { production: "a", voice: "b" } });
    return ctx.db.insert("chunks", { reelId: old, index: 0, from: 0, frames: 100, framesDone: 0 });
  });
  await intoTheStudio(site, ada, next);
  expect(await stageOf(site, next)).toBe("queued");
  await site.mutation(internal.studio.stepBroke, { workId, context: { reelId: old, chunkId }, result: failed });
  expect([await stageOf(site, old), await stageOf(site, next)]).toEqual(["failed", "recording"]);
});

test("nothing that is reported about a deleted reel throws", async () => {
  const { site, ada, reelId } = await inTheStudio();
  await record(site, reelId);
  const chunkId = (await chunksIn(site))[0]!._id;
  await ada.mutation(api.reels.remove, { visitor: ADA, reelId });
  thrownAway();
  const [run, round] = [2, 1];
  const pictures = [await pictureIn(site), await pictureIn(site)] as const;
  await site.mutation(internal.studio.voiceRecorded, { reelId, run, recording: { production: "p", voice: "v" }, frames: 10, lineStarts: [] });
  await site.mutation(internal.studio.finished, { reelId, run, videoKey: "r", posterKey: "s" });
  await site.mutation(internal.studio.chunkDrawn, { chunkId, video: "c" });
  await site.mutation(internal.studio.framesDrawn, { chunkId, framesDone: 1, frame: 1, picture: pictures[0] });
  await site.mutation(internal.studio.shotsPictured, { reelId, run, round, pictures: [pictures[1]] });
  await site.mutation(internal.studio.roundReviewed, { reelId, run, round, story, changes: [] });
  await site.mutation(internal.studio.reviewReached, { reelId, run, round, state: "picturing" });
  await site.mutation(internal.studio.reviewEnded, { workId, context: { reelId, run, round }, result: failed });
  await site.mutation(internal.studio.roundEnded, { workId, context: { reelId, run, round }, result: failed });
  await site.mutation(internal.studio.narratorGaveUp, { reelId, run });
  await broke(site, reelId, "recording", run);
  await site.mutation(internal.writing.stepWritten, { reelId, run, step: "draft", notes: {} });
  await site.mutation(internal.writing.writeStepEnded, { workId, context: { reelId, run, step: "draft", notes: {} }, result: failed });
  await site.mutation(internal.upkeep.settle, { reelId });
  expect(thrownAway()).toEqual(["c", "p", "r", "s", "v"]);
  for (const picture of pictures) expect(await hasPicture(site, picture)).toBe(false);
});

test("trying again goes on from the voice and the stretches that were finished", async () => {
  const { site, reelId, makeAgain } = await inTheStudio();
  await record(site, reelId);
  await drawRound(site, reelId, 5);
  expect(await readReel(site, reelId)).toMatchObject({ stage: "failed", recording: { voice: "take.pcm" } });
  await makeAgain();
  await record(site, reelId);
  const { run, drawingRound } = (await readReel(site, reelId))!;
  expect((await site.query(internal.studio.stretchesToDraw, { reelId, run, round: drawingRound! }))!.stretches).toHaveLength(3);
  expect(thrownAway()).toEqual([]);
  await drawRound(site, reelId);
  expect(await stageOf(site, reelId)).toBe("finishing");
});

test("a round that broke after its last stretch still counts, and one stretch short does not", async () => {
  const { site, reelId } = await inTheStudio();
  await record(site, reelId);
  for (const { _id } of await chunksIn(site)) await site.mutation(internal.studio.chunkDrawn, { chunkId: _id, video: `${_id}.mp4` });
  await site.mutation(internal.studio.roundEnded, { workId, context: { reelId, run: await runOf(site, reelId), round: 1 }, result: failed });
  expect(await stageOf(site, reelId)).toBe("finishing");
});

test("kept stretches that cannot be joined are not kept a second time", async () => {
  const { site, reelId, makeAgain } = await inTheStudio();
  await record(site, reelId);
  await drawRound(site, reelId);
  await broke(site, reelId, "finishing");
  expect(await chunksIn(site)).toHaveLength(8);
  await makeAgain();
  await record(site, reelId);
  expect(await stageOf(site, reelId)).toBe("finishing");
  await broke(site, reelId, "finishing");
  expect(await chunksIn(site)).toEqual([]);
  expect((await readReel(site, reelId))!.recording).toBeUndefined();
});

test("a new renderer draws every stretch itself", async () => {
  const { site, reelId, makeAgain } = await inTheStudio();
  await record(site, reelId);
  await drawRound(site, reelId, 5);
  await makeAgain();
  await record(site, reelId, { image: "v2" });
  expect((await chunksIn(site)).filter(({ video }) => video)).toEqual([]);
  expect(thrownAway()).toHaveLength(5);
});

test("a change throws away exactly the work it makes useless", async () => {
  const { site, ada, reelId, makeAgain } = await inTheStudio();
  await record(site, reelId);
  await drawRound(site, reelId, 5);
  const change = async (work: () => Promise<unknown>) => {
    await work();
    const { recording } = (await readReel(site, reelId))!;
    return { voice: recording !== undefined, stretches: (await chunksIn(site)).length };
  };
  expect(await change(() => ada.mutation(api.reels.choose, { visitor: ADA, reelId, narrator: "flux-jordan-en", style: "blocky-toon" }))).toEqual({ voice: true, stretches: 8 });
  expect(await change(() => ada.mutation(api.reels.choose, { visitor: ADA, reelId, style: "cartoon-3d" }))).toEqual({ voice: true, stretches: 0 });
  expect(await change(() => ada.mutation(api.reels.choose, { visitor: ADA, reelId, narrator: "aai-hoyt" }))).toEqual({ voice: false, stretches: 0 });
  for (const work of [
    () => ada.mutation(api.reels.saveScript, { visitor: ADA, reelId, lines: asWritten.slice(1) }),
    () => ada.mutation(api.reels.rewrite, { visitor: ADA, reelId }),
  ]) {
    await makeAgain();
    if ((await stageOf(site, reelId)) === "reviewing") await asReviewed(site, reelId, []);
    await record(site, reelId);
    await drawRound(site, reelId, 5);
    expect(await change(work)).toEqual({ voice: false, stretches: 0 });
  }
});

test("a narrator who cannot read the script is named, and not asked again", async () => {
  const { site, ada, reelId } = await inTheStudio();
  await site.mutation(internal.studio.narratorGaveUp, { reelId, run: await runOf(site, reelId) });
  const { forOwner, stage } = (await ada.query(api.reels.watch, { visitor: ADA, address: reelId }))!;
  expect(stage).toBe("failed");
  expect(forOwner).toMatchObject({ problem: expect.stringMatching(/^Jordan stumbled over this script. Pick another narrator/), nextTryIsFree: true });
});

const inReview = async () => {
  const it = await setUp();
  const reelId = await it.scripted(it.ada, ADA);
  await it.ada.mutation(api.reels.make, { visitor: ADA, reelId });
  const review = { reelId, run: await runOf(it.site, reelId), round: 1 };
  const picture = async () => {
    const pictures = [await pictureIn(it.site), await pictureIn(it.site)];
    await it.site.mutation(internal.studio.shotsPictured, { ...review, pictures });
    return pictures;
  };
  const anyLeft = async (pictures: Id<"_storage">[]) => (await Promise.all(pictures.map((id) => hasPicture(it.site, id)))).some(Boolean);
  return { ...it, reelId, review, picture, anyLeft };
};

test("test pictures are drawn once, looked at, and then deleted", async () => {
  const { site, reelId, review, picture, anyLeft } = await inReview();
  const pictures = await picture();
  expect(await site.query(internal.studio.shotsToMend, review)).toMatchObject({ pictures, style: "blocky-toon" });
  const again = await picture();
  expect([await anyLeft(pictures), await anyLeft(again)]).toEqual([true, false]);
  await site.mutation(internal.studio.reviewEnded, { workId, context: { ...review, step: "picturing" }, result: failed });
  expect(await stageOf(site, reelId)).toBe("reviewing");
  await asReviewed(site, reelId, []);
  expect(await anyLeft(pictures)).toBe(false);
  expect(await stageOf(site, reelId)).toBe("recording");
  await site.mutation(internal.studio.reviewEnded, { workId, context: { ...review, step: "mending" }, result: failed });
  expect(await stageOf(site, reelId)).toBe("recording");
});

test("however a review ends, its pictures go", async () => {
  const endings: ((it: Awaited<ReturnType<typeof inReview>>) => Promise<unknown>)[] = [
    ({ site, review }) => site.mutation(internal.studio.reviewEnded, { workId, context: { ...review, step: "mending" }, result: failed }),
    ({ ada, reelId }) => ada.mutation(api.reels.cancel, { visitor: ADA, reelId }),
    ({ ada, reelId }) => ada.mutation(api.reels.remove, { visitor: ADA, reelId }),
    ({ site, reelId }) => {
      vi.setSystemTime(Date.now() + 24 * 60 * 60 * 1000);
      return site.mutation(internal.upkeep.settle, { reelId });
    },
  ];
  for (const end of endings) {
    const it = await inReview();
    const pictures = await it.picture();
    await end(it);
    expect(await it.anyLeft(pictures)).toBe(false);
    expect(await stageOf(it.site, it.reelId)).not.toBe("reviewing");
  }
});

test("a try that fails on our side is made good once", async () => {
  const { site, ada, bob, scripted } = await setUp();
  const reelId = await scripted(ada, ADA);
  const left = async () => (await ada.query(api.allowance.reelsLeft, { now: Date.now() }))!.left;
  const failOnce = async () => {
    await intoTheStudio(site, ada, reelId);
    await broke(site, reelId, "recording");
  };
  expect(await left()).toBe(3);
  await failOnce();
  expect(await left()).toBe(2);
  await failOnce();
  expect(await left()).toBe(2);
  await failOnce();
  expect(await left()).toBe(1);
  expect((await bob.query(api.reels.watch, { visitor: "", address: reelId }))!.forOwner).toBeNull();
});
