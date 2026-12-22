/** Writes one story without the website: node --env-file=.env.keys scripts/try-idea.ts <out.json> "<idea>" */
import { writeFileSync } from "node:fs";
import { composeStory } from "../convex/writer.ts";

const [out = "", idea = ""] = process.argv.slice(2);
if (!idea) throw new Error('usage: try-idea.ts <out.json> "<idea>"');
const started = performance.now();
const story = await composeStory(idea, process.env.AI_GATEWAY_API_KEY!);
if (story) writeFileSync(out, JSON.stringify(story));
console.log(`${story ? story.title : "no story"}: ${((performance.now() - started) / 1000).toFixed(0)} s\n${story?.lines.map(({ text }) => `  ${text}`).join("\n") ?? ""}`);
