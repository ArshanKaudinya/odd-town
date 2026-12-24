import { STOPPING, type Stage } from "@/lib/stages";
import type { Action } from "./Actions";

const LOST: Partial<Record<Stage, string>> = { done: "The video and its script will be gone for good, and the link will stop working." };
const LOST_BEFORE_THE_END = "Everything about this reel will be gone for good.";

export const removing = (stage: Stage, onChoose: () => void): Action => ({
  name: "Delete this reel", onChoose,
  sure: { warning: LOST[stage] ?? LOST_BEFORE_THE_END, yes: "Delete it", no: "Keep it" },
});

export const stopping = (stage: Stage, onChoose: () => void): Action[] => {
  const stop = STOPPING[stage];
  return stop ? [{ name: stop.name, onChoose, sure: { warning: stop.keeps, yes: "Stop", no: "Carry on" } }] : [];
};

export const rewriting = (onChoose: () => void): Action => ({
  name: "Write a different script", onChoose, sure: { warning: "This script will be replaced.", yes: "Replace it", no: "Keep it" },
});
