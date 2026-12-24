/** Everything a script can go through, in order. Each is one conversation with a model. */
export const WRITING_STEPS = ["research", "angles", "draft", "tableRead", "staging"] as const;
export type WritingStep = (typeof WRITING_STEPS)[number];

/** What a visitor may ask for beyond the idea. The website shows the names; the writer and the studio act on the ids. */
export const CARES = [
  { id: "quick", name: "Quick", does: "One draft, straight from your idea.", steps: ["draft", "staging"] },
  { id: "careful", name: "Careful", does: "Tries five angles, writes the best one, then reads it aloud and fixes it.", steps: ["angles", "draft", "tableRead", "staging"] },
  { id: "researched", name: "Researched", does: "Looks your topic up on Wikipedia, then does everything Careful does with real facts.", steps: ["research", "angles", "draft", "tableRead", "staging"] },
] as const satisfies readonly { steps: readonly WritingStep[]; [shown: string]: unknown }[];
export const REVIEWS = [
  { id: "none", rounds: 0, name: "None", does: "Films the first plan as it is." },
  { id: "once", rounds: 1, name: "One review", does: "Draws a test picture of every shot, then fixes the weak ones." },
  { id: "twice", rounds: 2, name: "Two reviews", does: "Reviews the shots, fixes them, then looks again." },
] as const;
export const LENGTHS = [
  { id: "short", seconds: 15, name: "15 seconds", does: "One quick joke.", lines: [4, 6], words: [28, 42] },
  { id: "medium", seconds: 30, name: "30 seconds", does: "Room for a small story.", lines: [7, 11], words: [55, 85] },
  { id: "long", seconds: 60, name: "1 minute", does: "A longer story. Drawing takes twice as long.", lines: [14, 21], words: [130, 170] },
] as const;
export const TONES = [
  { id: "deadpan", name: "Deadpan", does: "Silly things, told with a straight face." },
  { id: "warm", name: "Warm", does: "Gentle and kind, with a soft landing." },
  { id: "dramatic", name: "Dramatic", does: "A thriller, however small the subject." },
  { id: "clear", name: "Clear", does: "Explains it properly. Good for facts and how-tos." },
] as const;

export type Care = (typeof CARES)[number]["id"];
export type Review = (typeof REVIEWS)[number]["id"];
export type Length = (typeof LENGTHS)[number]["id"];
export type Tone = (typeof TONES)[number]["id"];
export interface Options { readonly care: Care; readonly review: Review; readonly length: Length; readonly tone: Tone }

/** Characters for saying what is seen during one line, when somebody else wrote the script. */
export const PICTURE_LENGTH = 400;

/** What a reel gets when nobody chose anything, including reels made before there was a choice. */
export const USUAL_OPTIONS: Options = { care: "careful", review: "once", length: "medium", tone: "deadpan" };

export const stepsOf = ({ care }: Pick<Options, "care">): readonly WritingStep[] => CARES.find(({ id }) => id === care)!.steps;
/** Whether two choices ask for the same script. Reviews only matter once it is written. */
export const writtenAlike = (a: Options, b: Options) => (["care", "length", "tone"] as const).every((option) => a[option] === b[option]);
/** Questions each step puts to a model when nothing has to be corrected. */
const QUESTIONS: Record<WritingStep, number> = { research: 2, angles: 1, draft: 1, tableRead: 1, staging: 1 };
/** What a script costs the models: its steps, and the reviews that follow once it is made. */
export const questionsIn = (steps: readonly WritingStep[], options: Options) => steps.reduce<number>((sum, step) => sum + QUESTIONS[step], roundsOf(options));
export const roundsOf = ({ review }: Options) => REVIEWS.find(({ id }) => id === review)!.rounds;
export const lengthOf = ({ length }: Options) => LENGTHS.find(({ id }) => id === length)!;
