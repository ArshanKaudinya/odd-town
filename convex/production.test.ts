import type { Sandbox } from "@daytona/sdk/v0";
import { beforeEach, expect, test, vi } from "vitest";
import { VOICE_RATE } from "../render/src/narration.ts";
import type { Move } from "../render/src/storage.ts";
import { wordsOf, type Story } from "../render/src/story-spec.ts";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { ADA, chunksIn, drawRound, failed, intoTheStudio, readReel, runOf, setUp, stageOf, story, workId, type FullSite } from "./site.fixture";
import { narrate } from "./voice";
import { UnreadableError } from "./voice/unreadable";
import { videos } from "./videos";

const daytona = vi.hoisted(() => ({ create: vi.fn() }));
vi.mock("@daytona/sdk", () => ({ Daytona: class { v0 = daytona; close = async () => {}; } }));
vi.mock("./voice", () => ({ narrate: vi.fn() }));

/** Everything in storage, by name. */
const shelf = new Map<string, Uint8Array<ArrayBuffer>>();
const putAway = vi.spyOn(videos, "store");
const linkTo = (key: string) => `https://storage.test/${key}`;
const keyIn = (link: string) => link.split("/").at(-1)!;
vi.spyOn(videos, "getUrl").mockImplementation(async (key) => linkTo(key));
vi.spyOn(videos, "generateUploadUrl").mockImplementation(async (key) => ({ key: key!, url: linkTo(key!) }));
const noted = vi.spyOn(videos, "syncMetadata");
const FIRST_STRETCH = ".json 0 ";
/** The first stretch is the one that brings the cover. */
const lastLineOf = (command: string) => JSON.stringify({ frame: 0, framesDone: 1, preview: "", ...(command.includes(FIRST_STRETCH) && { cover: "/drawn-cover.jpg" }) });

interface Machine { readonly command: string; readonly exitCode: number }
/** What `move-files.ts` does. A file sent from a machine holds its own name there. */
const moveFiles = (moves: readonly Move[]) => {
  for (const { file, link, storedAs } of moves) {
    if (storedAs) shelf.set(keyIn(link), new Uint8Array(Buffer.from(file)));
    else if (!shelf.has(keyIn(link))) return 1;
  }
  return 0;
};
/** Machines that run whatever `answer` makes of the command, and count how many are rented at once. Moving files is up to them. */
const machines = { rented: 0, most: 0, commands: [] as string[] };
const hire = (answer: (command: string) => Promise<Machine["exitCode"]>) => daytona.create.mockImplementation(async () => {
  machines.most = Math.max(machines.most, ++machines.rented);
  let running = Promise.resolve(0);
  let command = "";
  let uploaded = "";
  return {
    delete: async () => { machines.rented--; },
    fs: { uploadFile: async (data: Buffer) => { uploaded = data.toString(); } },
    process: {
      createSession: async () => {}, deleteSession: async () => {},
      executeSessionCommand: async (_: string, asked: { command: string }) => {
        command = asked.command;
        if (command.includes("move-files")) running = Promise.resolve(moveFiles(JSON.parse(uploaded)));
        else {
          machines.commands.push(command);
          running = answer(command);
        }
        return { cmdId: "c" };
      },
      getSessionCommandLogs: async (_: string, __: string, onOutput: (text: string) => void) => { await running; if (command.includes("render-chunk")) onOutput(`${lastLineOf(command)}\n`); },
      getSessionCommand: async () => ({ exitCode: await running }),
    },
  } as unknown as Sandbox;
});

beforeEach(() => {
  shelf.clear();
  Object.assign(machines, { rented: 0, most: 0, commands: [] });
  putAway.mockReset().mockImplementation(async (_, data, options) => {
    const { key } = options as { key: string };
    shelf.set(key, new Uint8Array(data as Buffer));
    return key;
  });
  noted.mockReset().mockResolvedValue();
  vi.mocked(videos.deleteObject).mockImplementation(async (_, key) => { shelf.delete(key); });
  vi.stubGlobal("fetch", async (url: string) => {
    const file = shelf.get(keyIn(url));
    return file ? new Response(file) : new Response(null, { status: 404 });
  });
  for (const name of ["DAYTONA_API_KEY", "RENDER_IMAGE", "DEEPGRAM_API_KEY", "ASSEMBLYAI_API_KEY"]) vi.stubEnv(name, "test");
  vi.mocked(narrate).mockReset().mockImplementation(async (lines) => lines.map((text) => {
    const words = wordsOf(text).map((_, i) => ({ start: i * 0.4, end: (i + 1) * 0.4 }));
    return { samples: new Int16Array(Math.ceil(words.length * 0.4 * VOICE_RATE)), words };
  }));
});

const recorded = async () => {
  const it = await setUp();
  const reelId = await it.scripted(it.ada, ADA);
  await intoTheStudio(it.site, it.ada, reelId);
  await it.site.action(internal.production.recordVoice, { reelId, run: await runOf(it.site, reelId) });
  return { ...it, reelId };
};
const draw = async (site: FullSite, reelId: Id<"reels">) => {
  const { run, drawingRound } = (await readReel(site, reelId))!;
  return site.action(internal.production.drawRound, { reelId, run, round: drawingRound! });
};
const drawn = async (site: FullSite) => (await chunksIn(site)).filter(({ video }) => video);

test("a round draws eight stretches at once, and a second try only the one that failed", async () => {
  const { site, reelId } = await recorded();
  let fails = true;
  hire(async (command) => (fails && command.includes(FIRST_STRETCH) ? 1 : 0));
  await expect(draw(site, reelId)).rejects.toThrow("ended with 1");
  expect(machines).toMatchObject({ rented: 0, most: 8 });
  expect(await drawn(site)).toHaveLength(7);
  fails = false;
  await draw(site, reelId);
  expect(machines.commands).toHaveLength(9);
  const finishedOnes = await drawn(site);
  expect(finishedOnes).toHaveLength(8);
  expect(finishedOnes.every(({ video }) => shelf.has(video!))).toBe(true);
});

test("the cover is kept with its stretch until the reel is joined, however many tries that takes", async () => {
  const { site, ada, reelId } = await recorded();
  hire(async (command) => (command.includes(FIRST_STRETCH) ? 0 : 1));
  await expect(draw(site, reelId)).rejects.toThrow("ended with 1");
  const { run, drawingRound } = (await readReel(site, reelId))!;
  await site.mutation(internal.studio.roundEnded, { workId, context: { reelId, run, round: drawingRound! }, result: failed });
  const cover = (await drawn(site))[0]!.cover!;
  expect(new TextDecoder().decode(shelf.get(cover))).toBe("/drawn-cover.jpg");
  hire(async () => 0);
  await ada.mutation(api.reels.make, { visitor: ADA, reelId });
  await site.action(internal.production.recordVoice, { reelId, run: await runOf(site, reelId) });
  await draw(site, reelId);
  await drawRound(site, reelId);
  await site.action(internal.production.finishReel, { reelId, run: await runOf(site, reelId) });
  expect(await stageOf(site, reelId)).toBe("done");
  expect(machines.commands.find((command) => command.includes("finish-reel"))).toContain("--cover");
  expect(shelf.has(cover)).toBe(false);
});

test("a reel that is stopped sends every machine back and leaves nothing behind", async () => {
  const { site, ada, reelId } = await recorded();
  const before = [...shelf.keys()];
  hire(async () => {
    if ((await stageOf(site, reelId)) === "drawing") await ada.mutation(api.reels.cancel, { visitor: ADA, reelId });
    return 0;
  });
  await draw(site, reelId);
  expect(machines.rented).toBe(0);
  expect([...shelf.keys()]).toEqual(before);
  expect(await drawn(site)).toEqual([]);
  expect(await site.run((ctx) => ctx.db.system.query("_storage").collect())).toEqual([]);
});

test("a voice is recorded once, however often the drawing fails", async () => {
  const { site, ada, reelId } = await recorded();
  const { recording, frames } = (await readReel(site, reelId))!;
  await drawRound(site, reelId, 2);
  await ada.mutation(api.reels.make, { visitor: ADA, reelId });
  await site.action(internal.production.recordVoice, { reelId, run: await runOf(site, reelId) });
  expect(narrate).toHaveBeenCalledOnce();
  expect(await readReel(site, reelId)).toMatchObject({ stage: "drawing", recording, frames });
  await drawRound(site, reelId, 2);
  shelf.clear();
  await ada.mutation(api.reels.make, { visitor: ADA, reelId });
  vi.spyOn(console, "warn").mockImplementation(() => {});
  await site.action(internal.production.recordVoice, { reelId, run: await runOf(site, reelId) });
  expect(narrate).toHaveBeenCalledTimes(2);
});

test("saving a script that has not changed keeps its voice, and changing it does not", async () => {
  const { site, ada, reelId } = await recorded();
  await drawRound(site, reelId, 2);
  const { recording } = (await readReel(site, reelId))!;
  const save = (texts: readonly string[]) => ada.mutation(api.reels.saveScript, { visitor: ADA, reelId, lines: texts.map((text, from) => ({ text, from })) });
  const written = story.lines.map(({ text }) => text);
  await save(written);
  expect(await readReel(site, reelId)).toMatchObject({ recording });
  await save([`Well, ${written[0]}`, ...written.slice(1)]);
  expect((await readReel(site, reelId))!.recording).toBeUndefined();
  expect(shelf.size).toBe(0);
});

test("storage that is only busy costs neither the voice nor what is drawn", async () => {
  const { site, ada, reelId } = await recorded();
  await drawRound(site, reelId, 7);
  await ada.mutation(api.reels.make, { visitor: ADA, reelId });
  vi.stubGlobal("fetch", async () => new Response("busy", { status: 503 }));
  await expect(site.action(internal.production.recordVoice, { reelId, run: await runOf(site, reelId) })).rejects.toThrow("answered 503");
  expect(narrate).toHaveBeenCalledOnce();
  expect(await drawn(site)).toHaveLength(7);
});

test("a reel stays with the machines it was begun on, and stops them when it is deleted while it is joined", async () => {
  const { site, ada, reelId } = await recorded();
  vi.stubEnv("RENDER_IMAGE", "newer");
  hire(async () => 0);
  await draw(site, reelId);
  await drawRound(site, reelId);
  const run = await runOf(site, reelId);
  hire(async () => {
    await ada.mutation(api.reels.remove, { visitor: ADA, reelId });
    await vi.advanceTimersByTimeAsync(20_000);
    /** It would go on for ever, so only being stopped can end it. */
    return new Promise<number>(() => {});
  });
  await site.action(internal.production.finishReel, { reelId, run });
  expect(new Set(daytona.create.mock.calls.map(([{ snapshot }]) => snapshot))).toEqual(new Set(["test"]));
  expect(machines.commands.some((command) => command.includes("check-reel"))).toBe(false);
  expect([machines.rented, shelf.size]).toEqual([0, 0]);
});

test("new shots keep the old voice", async () => {
  const { site, ada, reelId } = await recorded();
  const before = (await readReel(site, reelId))!.recording!;
  await drawRound(site, reelId, 2);
  await ada.mutation(api.reels.choose, { visitor: ADA, reelId, style: "cartoon-3d" });
  await ada.mutation(api.reels.make, { visitor: ADA, reelId });
  const mended = { ...story, title: `${story.title}!` };
  const run = await runOf(site, reelId);
  await site.mutation(internal.studio.roundReviewed, { reelId, run, round: 1, story: mended, changes: [] });
  await site.action(internal.production.recordVoice, { reelId, run });
  const after = (await readReel(site, reelId))!.recording!;
  expect(after.voice).toBe(before.voice);
  expect(after.production).not.toBe(before.production);
  expect([shelf.has(before.production), shelf.has(before.voice), shelf.has(after.production)]).toEqual([false, true, true]);
  expect(narrate).toHaveBeenCalledOnce();
});

test("a fall that a review adds to the last word is still seen landing, with the old voice", async () => {
  const { site, ada, reelId } = await recorded();
  const before = (await readReel(site, reelId))!;
  await drawRound(site, reelId, 2);
  await ada.mutation(api.reels.choose, { visitor: ADA, reelId, style: "cartoon-3d" });
  await ada.mutation(api.reels.make, { visitor: ADA, reelId });
  const kitchen = story.lines[3]!.shots[0]!;
  const push = { at: 5, who: "cat", does: "push-off" as const, thing: "mug", to: "" };
  /** Only the last line pushes anything, so the mug is still standing when it does. */
  const calm: Story["lines"] = story.lines.map((line) => ({ ...line, shots: line.shots.map((shot) => ({ ...shot, acts: [] })) }));
  const mended = { ...story, lines: calm.with(-1, { ...calm.at(-1)!, shots: [{ ...kitchen, hitWord: 5, acts: [push] }] }) };
  const run = await runOf(site, reelId);
  await site.mutation(internal.studio.roundReviewed, { reelId, run, round: 1, story: mended, changes: [] });
  await site.action(internal.production.recordVoice, { reelId, run });
  const after = (await readReel(site, reelId))!;
  expect(after.recording!.voice).toBe(before.recording!.voice);
  expect(after.frames).toBeGreaterThan(before.frames!);
  const drawn = await chunksIn(site);
  expect(drawn.reduce((sum, { frames }) => sum + frames, 0)).toBe(after.frames);
});

test("a script the narrator cannot read ends the try without a second one", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.mocked(narrate).mockRejectedValue(new UnreadableError("mumbled"));
  const { site, reelId } = await recorded();
  expect(await readReel(site, reelId)).toMatchObject({ stage: "failed", problem: expect.stringContaining("Pick another narrator") });
});

test("files are deleted when their reel cannot be told about them", async () => {
  const it = await setUp();
  const reelId = await it.scripted(it.ada, ADA);
  await intoTheStudio(it.site, it.ada, reelId);
  let stored = 0;
  putAway.mockImplementation(async (_, data, options) => {
    if (++stored > 1) throw new Error("storage is down");
    const { key } = options as { key: string };
    shelf.set(key, new Uint8Array(data as Buffer));
    return key;
  });
  await expect(it.site.action(internal.production.recordVoice, { reelId, run: await runOf(it.site, reelId) })).rejects.toThrow("storage is down");
  expect(shelf.size).toBe(0);
});

test("a stretch that storage never confirms is not kept", async () => {
  const { site, reelId } = await recorded();
  const before = [...shelf.keys()];
  hire(async () => 0);
  noted.mockRejectedValue(new Error("storage is down"));
  await expect(draw(site, reelId)).rejects.toThrow("storage is down");
  expect(machines.rented).toBe(0);
  expect(await drawn(site)).toEqual([]);
  expect([...shelf.keys()]).toEqual(before);
});

test("a reel that cannot be joined keeps its pieces and leaves no half reel", async () => {
  const { site, reelId } = await recorded();
  hire(async () => 0);
  await draw(site, reelId);
  await drawRound(site, reelId);
  const before = [...shelf.keys()];
  hire(async (command) => (command.includes("check-reel") ? 1 : 0));
  await expect(site.action(internal.production.finishReel, { reelId, run: await runOf(site, reelId) })).rejects.toThrow("ended with 1");
  expect([...shelf.keys()]).toEqual(before);
});

test("a finished reel is joined from its pieces, only the reel and its cover stay, and no video passes through Convex", async () => {
  const { site, reelId } = await recorded();
  hire(async () => 0);
  await draw(site, reelId);
  const { run, drawingRound } = (await readReel(site, reelId))!;
  await site.mutation(internal.studio.roundEnded, { workId, context: { reelId, run, round: drawingRound! }, result: failed });
  await site.action(internal.production.finishReel, { reelId, run });
  const { stage, videoKey, posterKey } = (await readReel(site, reelId))!;
  expect(stage).toBe("done");
  expect([...shelf.keys()].sort()).toEqual([videoKey, posterKey].sort());
  expect(putAway.mock.calls.map(([, , options]) => (options as { type: string }).type)).toEqual(["application/json", "application/octet-stream"]);
  await site.action(internal.production.finishReel, { reelId, run });
  expect(shelf.size).toBe(2);
});
