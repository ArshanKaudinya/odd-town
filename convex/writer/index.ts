/** Writes a story one step at a time. Every step is a single conversation with a model, so each can be stored, shown and tried again on its own. */
import type { Story } from "../../render/src/story-spec.ts";
import { stepsOf, type Options, type WritingStep } from "../options.ts";
import type { ModelKeys } from "./ask.ts";
import { findAngle } from "./angles.ts";
import type { Brief, Fact } from "./brief.ts";
import { lookUp } from "./research.ts";
import { draftScript, readAloud, type Script } from "./script.ts";
import { stage } from "./staging.ts";

/** What the steps so far have come up with. */
export interface Notes {
  /** A script the visitor turned down, so the next one is different. */
  readonly rejected?: string;
  readonly facts?: Fact[];
  readonly angle?: string;
  readonly script?: Script;
  readonly story?: Story;
}

/** The steps this script goes through. Words the visitor wrote to be spoken are not ours to improve, so they skip the table read. */
export const planFor = (options: Options, { script }: Notes): WritingStep[] => stepsOf(options).filter((step) => step !== "tableRead" || script?.source !== "script");
export const stepAfter = (step: WritingStep, plan: readonly WritingStep[]): WritingStep | undefined => plan[plan.indexOf(step) + 1];

const scriptIn = ({ script }: Notes) => {
  if (!script) throw new Error("there is no script to work from");
  return script;
};
const WORK: Record<WritingStep, (brief: Brief, notes: Notes, keys: ModelKeys) => Promise<Notes>> = {
  research: async (brief, _, keys) => ({ facts: await lookUp(brief, keys) }),
  angles: async (brief, { facts = [], rejected }, keys) => ({ angle: await findAngle(brief, facts, rejected, keys) }),
  draft: async (brief, { facts = [], angle, rejected }, keys) => ({ script: await draftScript(brief, facts, angle, rejected, keys) }),
  tableRead: async (brief, notes, keys) => ({ script: await readAloud(brief, notes.facts ?? [], scriptIn(notes), keys) }),
  staging: async ({ style, options }, notes, keys) => ({ story: await stage(scriptIn(notes), style, options, keys) }),
};
export const takeStep = async (step: WritingStep, brief: Brief, notes: Notes, keys: ModelKeys): Promise<Notes> => ({ ...notes, ...(await WORK[step](brief, notes, keys)) });
