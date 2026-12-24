import { VOICE_RATE, type SpokenAudio } from "../../render/src/narration.ts";
import { wordsOf } from "../../render/src/story-spec.ts";
import { matchWords, type HeardWord } from "../../render/src/take.ts";
import { requestWithRetries } from "./request.ts";
import { UnreadableError } from "./unreadable.ts";

const API = "https://api.deepgram.com";
const SPEED = 1.1;
/** How animated each take is, from -2 to 2. Livelier takes misread more often, so the last one plays it safe. */
const TAKES = [1, 1, 0];
/** Below this share of words heard as written, the voice skipped or invented something. */
const ACCEPTABLE = 0.85;

/** Deepgram's voices come without word times, so each take is transcribed. That also catches misread takes. */
export const readWithDeepgram = async (text: string, voice: string, apiKey: string): Promise<SpokenAudio> => {
  const authorization = { Authorization: `Token ${apiKey}` };
  const written = wordsOf(text);
  for (const expressivity of TAKES) {
    const speech = await requestWithRetries("Deepgram voice", `${API}/v2/speak?${new URLSearchParams({
      model: voice, encoding: "linear16", container: "none", sample_rate: `${VOICE_RATE}`, speed: `${SPEED}`, expressivity: `${expressivity}`,
    })}`, { method: "POST", headers: { ...authorization, "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
    const audio = await speech.arrayBuffer();
    const transcript = await requestWithRetries("Deepgram transcript", `${API}/v1/listen?${new URLSearchParams({
      model: "nova-3", encoding: "linear16", sample_rate: `${VOICE_RATE}`, channels: "1",
    })}`, { method: "POST", headers: { ...authorization, "Content-Type": "application/octet-stream" }, body: audio });
    const { results } = (await transcript.json()) as { results: { channels: { alternatives: { words: { word: string; start: number; end: number }[] }[] }[] } };
    const heard = (results.channels[0]?.alternatives[0]?.words ?? []).map(({ word, start, end }): HeardWord => ({ text: word, start, end }));
    const { words, agreement } = matchWords(written, heard);
    if (agreement >= ACCEPTABLE) return { samples: new Int16Array(audio.slice(0, audio.byteLength & ~1)), words };
    console.warn(`${voice} read ${Math.round(agreement * 100)}% as written, taking it again`);
  }
  throw new UnreadableError(`Deepgram: ${voice} could not read this script`);
};
