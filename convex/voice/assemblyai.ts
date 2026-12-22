import { VOICE_RATE, type SpokenAudio } from "../../render/src/narration.ts";
import { requestWithRetries } from "./request.ts";

const ENDPOINT = "https://tts.us.assemblyai.com/v1/speech/events";

type SpeechEvent =
  | { readonly type: "Audio"; readonly audio: string }
  | { readonly type: "WordBoundaries"; readonly words: readonly { readonly start: number; readonly end: number }[] }
  | { readonly type: "Error"; readonly message: string }
  | { readonly type: "Begin" | "FlushDone" | "Termination" };

/** AssemblyAI reports a time for every written word along with the audio. */
export const readWithAssemblyAI = async (text: string, voice: string, apiKey: string): Promise<SpokenAudio> => {
  const response = await requestWithRetries("AssemblyAI", ENDPOINT, {
    method: "POST",
    headers: { Authorization: apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({ text, voice_id: voice, language: "english", encoding: "pcm_s16le", sample_rate: VOICE_RATE }),
  });
  const events = (await response.text()).split("\n").filter((line) => line.startsWith("data: ")).map((line): SpeechEvent => JSON.parse(line.slice("data: ".length)));
  const error = events.find((event) => event.type === "Error");
  if (error) throw new Error(`AssemblyAI: ${error.message}`);
  if (events.at(-1)?.type !== "Termination") throw new Error("AssemblyAI: the voice was cut off");
  const audio = Buffer.concat(events.flatMap((event) => (event.type === "Audio" ? [Buffer.from(event.audio, "base64")] : [])));
  const timings = events.find((event) => event.type === "WordBoundaries");
  if (!timings) throw new Error("AssemblyAI: the voice came without word times");
  return {
    samples: new Int16Array(new Uint8Array(audio).buffer),
    words: timings.words.map(({ start, end }) => ({ start: start / 1000, end: end / 1000 })),
  };
};
