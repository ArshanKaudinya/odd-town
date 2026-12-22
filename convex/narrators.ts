export type VoiceService = "deepgram" | "assemblyai";

/** The voices on offer. The first is the default. Each has a demo in `public/voices`. */
export const NARRATORS = [
  { id: "flux-jordan-en", service: "deepgram", name: "Jordan", manner: "American, lively" },
  { id: "flux-sean-en", service: "deepgram", name: "Sean", manner: "British, animated" },
  { id: "flux-cliff-en", service: "deepgram", name: "Cliff", manner: "American, upbeat" },
  { id: "flux-ross-en", service: "deepgram", name: "Ross", manner: "Australian, quick" },
  { id: "flux-sienna-en", service: "deepgram", name: "Sienna", manner: "American" },
  { id: "flux-maeve-en", service: "deepgram", name: "Maeve", manner: "Irish" },
  { id: "aai-montgomery", service: "assemblyai", name: "Montgomery", manner: "Warm and dry" },
  { id: "aai-charlotte", service: "assemblyai", name: "Charlotte", manner: "Storyteller" },
  { id: "aai-brayden", service: "assemblyai", name: "Brayden", manner: "Irish, lively" },
  { id: "aai-hoyt", service: "assemblyai", name: "Hoyt", manner: "Theatrical" },
] as const satisfies readonly { id: string; service: VoiceService; name: string; manner: string }[];
export type Narrator = (typeof NARRATORS)[number]["id"];
