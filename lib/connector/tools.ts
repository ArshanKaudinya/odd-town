import { McpServer, type CallToolResult } from "@modelcontextprotocol/server";
import { fetchAction, fetchMutation, fetchQuery } from "convex/nextjs";
import { ConvexError } from "convex/values";
import { setTimeout as pause } from "node:timers/promises";
import { z } from "zod";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { NARRATORS } from "../../convex/narrators";
import { stagingSchema } from "../../convex/writer/staging";
import { PRODUCT } from "../product";
import { STAGE_NAMES, stageNote } from "../stages";
import { STYLE_CARDS } from "../styles";
import { STYLES } from "../../render/src/style-names.ts";
import { connectorAddress } from "./access";
import { guideTo } from "./guide";

/** The website names a browser when nobody is signed in. Here somebody always is. */
const NO_BROWSER = { visitor: "" };
/** Long enough to save a round of asking, short enough for any app to wait for. */
const WAIT_SECONDS = 45;
const LOOK_EVERY_SECONDS = 5;

const style = z.enum(STYLES).describe(STYLES.map((id) => `${id}: ${STYLE_CARDS[id].look}`).join(". "));
const reelId = z.string().describe("The reel_id that save_story or list_reels gave you.");
const storySchema = stagingSchema.extend({
  title: z.string(),
  lines: z.array(stagingSchema.shape.lines.element.extend({ text: z.string().describe("What the narrator says.") })),
});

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
    instructions: `${PRODUCT.name} turns a story into a cartoon reel: a tall 1080p video with a narrator, characters, music and sound. You write the script and choreograph every shot. Always read get_guide before writing.`,
  });

  connector.registerTool("get_guide", {
    title: "Read the reel guide",
    description: "How to write and direct a reel in one style: the script rules, everything that can be filmed, and an example. Read this before save_story.",
    inputSchema: z.object({ style }), annotations: { readOnlyHint: true, openWorldHint: false },
  }, ({ style }) => says(guideTo(style)));

  connector.registerTool("save_story", {
    title: "Save a story",
    description: "Checks a script with its staging and saves it as a reel that is ready to make. Nothing is drawn yet. Returns the reel_id, or everything that has to be fixed first. Give a reel_id to replace the story of a reel that has not been made.",
    inputSchema: z.object({
      style, story: storySchema,
      idea: z.string().describe("What the person asked for, in their own words."),
      narrator: z.enum(NARRATORS.map(({ id }) => id)).optional().describe(`Leave out for the person's usual narrator. ${NARRATORS.map(({ id, name, manner }) => `${id}: ${name}, ${manner}`).join(". ")}`),
      reel_id: reelId.optional(),
    }),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  }, ({ reel_id, ...reel }) => orRefusal(async () => {
    const { saved, problems } = await fetchMutation(api.connector.saveStory, { ...reel, replaces: reel_id as Id<"reels"> | undefined }, { token });
    if (!saved) return refuses(`Not saved. Fix these and send the whole story again:\n${problems.map((problem) => `- ${problem}`).join("\n")}`);
    return says(`Saved. reel_id: ${saved}\nIt can be read and edited at ${pageOf(saved)}`);
  }));

  connector.registerTool("see_shots", {
    title: "See test pictures",
    description: "Draws one test picture for every shot of a saved story, in order: the moment before its hit word beside the moment after. Takes about a minute.",
    inputSchema: z.object({ reel_id: reelId }), annotations: { readOnlyHint: true, openWorldHint: false },
  }, ({ reel_id }) => orRefusal(async () => {
    const shots = await fetchAction(api.rehearsing.pictureShots, { reelId: reel_id as Id<"reels"> }, { token });
    return { content: shots.flatMap(({ line, shot, picture }) => [
      { type: "text" as const, text: `Line ${line + 1}, shot ${shot + 1}` },
      { type: "image" as const, data: Buffer.from(picture).toString("base64"), mimeType: "image/jpeg" },
    ]) };
  }));

  connector.registerTool("make_reel", {
    title: "Make the reel",
    description: "Records the voice and draws the video. This uses one of the person's reels for the day, so ask them first. Takes four to eight minutes, depending on its length; follow it with check_reel.",
    inputSchema: z.object({ reel_id: reelId }), annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  }, ({ reel_id }) => orRefusal(async () => {
    await fetchMutation(api.reels.make, { ...NO_BROWSER, reelId: reel_id as Id<"reels"> }, { token });
    return says(`It is being made. Call check_reel now to follow it, or watch it at ${pageOf(reel_id)}`);
  }));

  connector.registerTool("check_reel", {
    title: "Check on a reel",
    description: `Says how far a reel is, and gives the video link once it is finished. Waits up to ${WAIT_SECONDS} seconds for it to finish, so call it again straight away if it has not.`,
    inputSchema: z.object({ reel_id: reelId }), annotations: { readOnlyHint: true, openWorldHint: false },
  }, ({ reel_id }) => orRefusal(async () => {
    const giveUpAt = Date.now() + WAIT_SECONDS * 1000;
    while (true) {
      const reel = await fetchQuery(api.reels.watch, { ...NO_BROWSER, address: reel_id }, { token });
      if (!reel) return refuses("There is no such reel.");
      if (reel.stage === "done") return says(`"${reel.title}" is finished.\nWatch: ${pageOf(reel_id)}\nVideo: ${reel.video}\nDownload: ${reel.download}`);
      if (reel.stage === "failed") return refuses(reel.forOwner?.problem ?? "This reel could not be made.");
      if (reel.stage === "script") return says("The story is saved, but nobody has started making it. Call make_reel to start.");
      if (Date.now() >= giveUpAt) return says(`${stageNote({ stage: reel.stage, frames: reel.frames, framesDone: reel.chunks.reduce((sum, { framesDone }) => sum + framesDone, 0) })}. Not finished yet.`);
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
