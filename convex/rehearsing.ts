"use node";
/** Test pictures: what every shot will look like, before anything is recorded or drawn in full. */
import { v } from "convex/values";
import { layOut, VOICE_RATE } from "../render/src/narration.ts";
import { wordsOf, type Story } from "../render/src/story-spec.ts";
import type { Style } from "../render/src/style-names.ts";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { internalAction } from "./_generated/server";
import { DRAWING_SECONDS } from "./drawing";
import { HOME, runLines, TRANSFER_SECONDS, whileWanted, withMachine, withMachines } from "./machines";
import { tryFields } from "./tries";

const SECONDS_PER_WORD = 0.38;
/** `render-stills.ts` draws two moments of every shot, up to eight pictures a row, so a pair never breaks across rows. */
const PAIRS_PER_ROW = 4;
const CUTTING_SECONDS = 60;

/** Nothing is recorded yet, so the test pictures are timed to an even, silent reading. */
const rehearsal = (story: Story) => layOut(story, story.lines.map(({ text }) => {
  const words = wordsOf(text).map((_, i) => ({ start: i * SECONDS_PER_WORD, end: (i + 1) * SECONDS_PER_WORD }));
  return { samples: new Int16Array(Math.ceil(words.length * SECONDS_PER_WORD * VOICE_RATE)), words };
})).timing;

/** One picture for every shot: the moment before its hit word beside the moment after. */
const picturesOf = (story: Story, style: Style, signal: AbortSignal) => withMachines((client) => withMachine(client, async (machine) => {
  const shots = story.lines.reduce((sum, line) => sum + line.shots.length, 0);
  const columns = Math.min(PAIRS_PER_ROW, shots);
  await machine.fs.uploadFile(Buffer.from(JSON.stringify({ story, timing: rehearsal(story) })), `${HOME}/production.json`, TRANSFER_SECONDS);
  await runLines(machine, `node src/render-stills.ts ${style} ${HOME}/production.json ${HOME}/stills.jpg`, { seconds: DRAWING_SECONDS, signal });
  await runLines(machine, `ffmpeg -v error -i ${HOME}/stills.jpg -vf untile=${columns}x${Math.ceil(shots / columns)} -frames:v ${shots} -q:v 3 ${HOME}/shot-%d.jpg`, { seconds: CUTTING_SECONDS, signal });
  const pictures: Buffer[] = [];
  for (let shot = 1; shot <= shots; shot++) pictures.push(await machine.fs.downloadFile(`${HOME}/shot-${shot}.jpg`, TRANSFER_SECONDS));
  return pictures;
}));

export const pictureShots = internalAction({
  args: { ...tryFields, round: v.number() },
  handler: async (ctx, args) => {
    const { reelId, run } = args;
    if (!(await ctx.runMutation(internal.studio.reviewReached, { ...args, state: "picturing" }))) return;
    const reel = await ctx.runQuery(internal.reels.read, { reelId });
    if (!reel?.story) return;
    const { story, style } = reel;
    const drawn = await whileWanted(ctx, { reelId, run }, "reviewing", (signal) => picturesOf(story, style, signal));
    if (!drawn) return;
    const pictures: Id<"_storage">[] = [];
    try {
      for (const picture of drawn) pictures.push(await ctx.storage.store(new Blob([new Uint8Array(picture)], { type: "image/jpeg" })));
      await ctx.runMutation(internal.studio.shotsPictured, { ...args, pictures });
    } catch (error) {
      await ctx.runMutation(internal.kept.handedOverInVain, { reelId, pictures });
      throw error;
    }
  },
});
