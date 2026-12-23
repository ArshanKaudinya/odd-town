/** Writes one story without the website: node --env-file=.env.keys scripts/try-idea.ts <style> <out.json> "<idea>" [care] [length] [tone] */
import { writeFileSync } from "node:fs";
import { CARES, LENGTHS, TONES, USUAL_OPTIONS, type WritingStep } from "../convex/options.ts";
import { planFor, stepAfter, takeStep, type Notes } from "../convex/writer/index.ts";
import { isStyle } from "../render/src/style-names.ts";

const [style = "", out = "", idea = "", care = USUAL_OPTIONS.care, length = USUAL_OPTIONS.length, tone = USUAL_OPTIONS.tone] = process.argv.slice(2);
const chosen = { care: CARES.find(({ id }) => id === care), length: LENGTHS.find(({ id }) => id === length), tone: TONES.find(({ id }) => id === tone) };
if (!isStyle(style) || !idea || !chosen.care || !chosen.length || !chosen.tone) throw new Error('usage: try-idea.ts <style> <out.json> "<idea>" [care] [length] [tone]');
const options = { ...USUAL_OPTIONS, care: chosen.care.id, length: chosen.length.id, tone: chosen.tone.id };

let notes: Notes = {};
for (let step: WritingStep | undefined = planFor(options, notes)[0]; step; step = stepAfter(step, planFor(options, notes))) {
  const started = performance.now();
  notes = await takeStep(step, { idea, style, options }, notes, { gateway: process.env.AI_GATEWAY_API_KEY!, gemini: process.env.GEMINI_API_KEY });
  const { facts, angle, script } = notes;
  console.log(`\n${step}: ${((performance.now() - started) / 1000).toFixed(0)} s`);
  if (step === "research") console.log(facts);
  if (step === "angles") console.log(angle ?? "a finished script");
  if (step === "draft" || step === "tableRead") console.log(script!.lines.map(({ text }) => `  ${text}`).join("\n"));
}
writeFileSync(out, JSON.stringify(notes.story));
