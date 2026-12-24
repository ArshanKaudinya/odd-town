import type { SpokenAudio } from "../../render/src/narration.ts";
import { wordsOf } from "../../render/src/story-spec.ts";
import { splitIntoLines } from "../../render/src/take.ts";
import { NARRATORS, type Narrator, type VoiceService } from "../narrators.ts";
import { readWithAssemblyAI } from "./assemblyai.ts";
import { readWithDeepgram } from "./deepgram.ts";
import { UnreadableError } from "./unreadable.ts";

const READERS: Record<VoiceService, (text: string, voice: string, apiKey: string) => Promise<SpokenAudio>> = {
  deepgram: readWithDeepgram, assemblyai: readWithAssemblyAI,
};

/** Reads the whole script in one take, so it sounds like one performance, then hands back each line. */
export const narrate = async (lines: readonly string[], narrator: Narrator, keys: Record<VoiceService, string>) => {
  const { service } = NARRATORS.find(({ id }) => id === narrator)!;
  const script = lines.join(" ");
  const spoken = await READERS[service](script, narrator, keys[service]);
  if (spoken.words.length !== wordsOf(script).length) throw new UnreadableError(`${narrator}: ${wordsOf(script).length} words written, ${spoken.words.length} spoken`);
  return splitIntoLines(lines, spoken);
};
