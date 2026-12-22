import type { SpokenAudio } from "../../render/src/narration.ts";
import { splitIntoLines } from "../../render/src/take.ts";
import { NARRATORS, type Narrator, type VoiceService } from "../narrators.ts";
import { readWithAssemblyAI } from "./assemblyai.ts";
import { readWithDeepgram } from "./deepgram.ts";

const READERS: Record<VoiceService, (text: string, voice: string, apiKey: string) => Promise<SpokenAudio>> = {
  deepgram: readWithDeepgram, assemblyai: readWithAssemblyAI,
};

/** Reads the whole script in one take, so it sounds like one performance, then hands back each line. */
export const narrate = async (lines: readonly string[], narrator: Narrator, keys: Record<VoiceService, string>) => {
  const { service } = NARRATORS.find(({ id }) => id === narrator)!;
  return splitIntoLines(lines, await READERS[service](lines.join(" "), narrator, keys[service]));
};
