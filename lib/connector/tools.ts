import { McpServer, type CallToolResult } from "@modelcontextprotocol/server";
import { fetchMutation, fetchQuery } from "convex/nextjs";
import { ConvexError } from "convex/values";
import { setTimeout as pause } from "node:timers/promises";
import { z } from "zod";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { NARRATORS } from "../../convex/narrators";
import { PICTURE_LENGTH, TONES } from "../../convex/options";
import { LIMITS } from "../../render/src/story-spec.ts";
import { PRODUCT } from "../product";
import { STAGE_NAMES, stageNote } from "../stages";
import { STYLE_CARDS } from "../styles";
import { WRITING_STEP_CARDS } from "../waits";
import { STYLES } from "../../render/src/style-names.ts";
import { connectorAddress } from "./access";

/** The website names a browser when nobody is signed in. Here somebody always is. */
const NO_BROWSER = { visitor: "" };
/** Long enough to save a round of asking, short enough for any app to wait for. */
const WAIT_SECONDS = 45;
const LOOK_EVERY_SECONDS = 5;

const style = z.enum(STYLES).describe(STYLES.map((id) => `${id}: ${STYLE_CARDS[id].look}`).join(". "));
const reelId = z.string().describe("The reel_id that save_script or list_reels gave you.");
const [LEAST_WORDS, MOST_WORDS] = LIMITS.words;
const lines = z.array(z.object({
  text: z.string().describe(`What the narrator says, at most ${LIMITS.wordsPerLine} words and ${LIMITS.charactersPerLine} characters.`),
  picture: z.string().describe(`What we see meanwhile, in a sentence or two of plain words. At most ${PICTURE_LENGTH} characters.`),
})).describe(`The script, line by line: at most ${LIMITS.lines[1]} lines and ${LEAST_WORDS} to ${MOST_WORDS} words in all. About 75 words last half a minute.`);

const says = (text: string): CallToolResult => ({ content: [{ type: "text", text }] });
const refuses = (text: string): CallToolResult => ({ ...says(text), isError: true });
/** Refusals are written for people and can be passed on. Anything else is ours to look into. */
const orRefusal = async (work: () => Promise<CallToolResult>) => {
  try {
    return await work();
  } catch (error) {
    if (error instanceof ConvexError && typeof error.data === "string") return refuses(error.data);
    console.error(error);
    return refuses(`Something broke at ${PRODUCT.name}. Check that the reel_id is right, then try once more.`);
  }
};
const pageOf = (id: string) => new URL(`/reels/${id}`, connectorAddress()).href;

export const buildConnector = (token: string) => {
  const connector = new McpServer({ name: PRODUCT.name, version: "1.0.0" }, {
    /** The tools never change while Claude is connected, so it need not keep a line open to hear about it. */
    capabilities: { tools: { listChanged: false } },
    instructions: `${PRODUCT.name} turns a script into a cartoon reel: a tall 1080p video with a narrator, characters, music and sound. You write the script with the person. ${PRODUCT.name} plans the shots, records the voice and draws it.`,
  });

  connector.registerTool("save_script", {
    title: "Save a script",
    description: "Saves a script as a new reel and starts planning its shots, which takes one to three minutes; follow it with check_reel. If the person gave you the words to be spoken, keep them exactly. Show them the script first. Returns the reel_id, or everything that has to be fixed. Give a reel_id to replace the script of a reel that has not been made.",
    inputSchema: z.object({
      style, title: z.string().describe(`At most ${LIMITS.title} characters.`), lines,
      idea: z.string().describe("What the person asked for, in their own words."),
      tone: z.enum(TONES.map(({ id }) => id)).optional().describe(TONES.map(({ id, does }) => `${id}: ${does}`).join(" ")),
      narrator: z.enum(NARRATORS.map(({ id }) => id)).optional().describe(`Leave out for the person's usual narrator. ${NARRATORS.map(({ id, name, manner }) => `${id}: ${name}, ${manner}`).join(". ")}`),
      reel_id: reelId.optional(),
    }),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  }, ({ reel_id, ...reel }) => orRefusal(async () => {
    const { saved, problems } = await fetchMutation(api.connector.saveScript, { ...reel, replaces: reel_id as Id<"reels"> | undefined }, { token });
    if (!saved) return refuses(`Not saved. Fix these and send the whole script again:\n${problems.map((problem) => `- ${problem}`).join("\n")}`);
    return says(`Saved. reel_id: ${saved}\nIts shots are being planned. Call check_reel to follow it, or see it at ${pageOf(saved)}`);
  }));

  connector.registerTool("make_reel", {
    title: "Make the reel",
    description: "Films a reel whose shots are planned. This uses one of the person's reels for the day, so ask them first. Takes two to twenty minutes, depending on its length and style; follow it with check_reel.",
    inputSchema: z.object({ reel_id: reelId }), annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  }, ({ reel_id }) => orRefusal(async () => {
    await fetchMutation(api.reels.make, { ...NO_BROWSER, reelId: reel_id as Id<"reels"> }, { token });
    return says(`It is being made. Call check_reel now to follow it, or watch it at ${pageOf(reel_id)}`);
  }));

  connector.registerTool("check_reel", {
    title: "Check on a reel",
    description: `Says how far a reel is, and gives the video link once it is finished. Waits up to ${WAIT_SECONDS} seconds for the current part to finish, so call it again straight away if it has not.`,
    inputSchema: z.object({ reel_id: reelId }), annotations: { readOnlyHint: true, openWorldHint: false },
  }, ({ reel_id }) => orRefusal(async () => {
    const giveUpAt = Date.now() + WAIT_SECONDS * 1000;
    while (true) {
      const reel = await fetchQuery(api.reels.watch, { ...NO_BROWSER, address: reel_id }, { token });
      if (!reel) return refuses("There is no such reel.");
      if (reel.stage === "done") return says(`"${reel.title}" is finished.\nWatch: ${pageOf(reel_id)}\nVideo: ${reel.video}\nDownload: ${reel.download}`);
      if (reel.stage === "failed") return refuses(reel.forOwner?.problem ?? "This reel could not be made.");
      if (reel.stage === "script") return says(`"${reel.title}" is ready to be made. Ask the person, then call make_reel. They can read and edit it at ${pageOf(reel_id)}`);
      if (Date.now() >= giveUpAt) {
        if (reel.writing) return says(`${WRITING_STEP_CARDS[reel.writing.step].name}. Not finished yet.`);
        const { chunks } = await fetchQuery(api.reels.progress, { address: reel_id });
        return says(`${stageNote({ stage: reel.stage, frames: reel.frames, framesDone: chunks.reduce((sum, { framesDone }) => sum + framesDone, 0) })}. Not finished yet.`);
      }
      await pause(LOOK_EVERY_SECONDS * 1000);
    }
  }));

  connector.registerTool("list_reels", {
    title: "List my reels",
    description: "The person's most recent reels, newest first.",
    inputSchema: z.object({}), annotations: { readOnlyHint: true, openWorldHint: false },
  }, () => orRefusal(async () => {
    const reels = await fetchQuery(api.reels.recent, NO_BROWSER, { token });
    return says(reels.length ? reels.map(({ id, title, stage }) => `${title} (${STAGE_NAMES[stage]}), reel_id ${id}, ${pageOf(id)}`).join("\n") : "No reels yet.");
  }));

  return connector;
};
