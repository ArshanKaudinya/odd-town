"use node";
/** Test pictures: what every shot will look like, before anything is recorded or drawn in full. */
import { v } from "convex/values";
import { layOut, VOICE_RATE } from "../render/src/narration.ts";
import { wordsOf, type Story } from "../render/src/story-spec.ts";
import type { Style } from "../render/src/style-names.ts";
import { internal } from "./_generated/api";
import { action } from "./_generated/server";
import { HOME, runLines, twice, withMachine, withMachines } from "./machines";

const SECONDS_PER_WORD = 0.38;
/** `render-stills.ts` draws two moments of every shot, up to eight pictures a row, so a pair never breaks across rows. */
const PAIRS_PER_ROW = 4;

/** Nothing is recorded yet, so the test pictures are timed to an even, silent reading. */
const rehearsal = (story: Story) => layOut(story, story.lines.map(({ text }) => {
  const words = wordsOf(text).map((_, i) => ({ start: i * SECONDS_PER_WORD, end: (i + 1) * SECONDS_PER_WORD }));
  return { samples: new Int16Array(Math.ceil(words.length * SECONDS_PER_WORD * VOICE_RATE)), words };
})).timing;

/** One picture for every shot: the moment before its hit word beside the moment after. */
export const picturesOf = (story: Story, style: Style) => withMachines((client) => twice(() => withMachine(client, async (machine) => {
  const shots = story.lines.reduce((sum, line) => sum + line.shots.length, 0);
  const columns = Math.min(PAIRS_PER_ROW, shots);
  await machine.fs.uploadFile(Buffer.from(JSON.stringify({ story, timing: rehearsal(story) })), `${HOME}/production.json`);
  await runLines(machine, `node src/render-stills.ts ${style} ${HOME}/production.json ${HOME}/stills.jpg`, async () => {});
  await runLines(machine, `ffmpeg -v error -i ${HOME}/stills.jpg -vf untile=${columns}x${Math.ceil(shots / columns)} -frames:v ${shots} -q:v 3 ${HOME}/shot-%d.jpg`, async () => {});
  const pictures: Buffer[] = [];
  for (let shot = 1; shot <= shots; shot++) pictures.push(await machine.fs.downloadFile(`${HOME}/shot-${shot}.jpg`));
  return pictures;
})));

/** Pictures of a saved story for whoever staged it, named by the line and shot they show. */
export const pictureShots = action({
  args: { reelId: v.id("reels") },
  returns: v.array(v.object({ line: v.number(), shot: v.number(), picture: v.bytes() })),
  handler: async (ctx, { reelId }): Promise<{ line: number; shot: number; picture: ArrayBuffer }[]> => {
    const { story, style } = await ctx.runMutation(internal.connector.bookRehearsal, { reelId });
    const pictures = await picturesOf(story, style);
    const shots = story.lines.flatMap(({ shots }, line) => shots.map((_, shot) => ({ line, shot })));
    return shots.map((place, i) => ({ ...place, picture: new Uint8Array(pictures[i]!).buffer }));
  },
});
