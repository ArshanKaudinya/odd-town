/** Which stickers a reel shows, and when. */
import { isSmall, plain } from "./captions.ts";
import type { Landing } from "./landings.ts";
import { timedShots, type Production, type TimedShot } from "./production.ts";
import { wordsOf } from "./story-spec.ts";

export interface Sticker { readonly text: string; readonly start: number; readonly end: number }

const STICKER_SECONDS = 1.5;
/** A sticker shown for less than this cannot be read. */
const LEAST_SECONDS = 0.6;
/** The title is already in place in the very first frame, which feeds show as a still. */
const TITLE_START = -0.5;

/** A sticker lands with whatever lands in its shot from the hit word on, or else on the hit word. */
export const stickerStart = ({ index, hitAt, until }: TimedShot, landings: readonly Landing[]) =>
  landings.find(({ shotIndex, at }) => shotIndex === index && at >= hitAt && at <= until - LEAST_SECONDS)?.at ?? hitAt;

/** The title opens the reel, unless there is something else to read or the narrator says much the same. */
const opensWithTitle = ({ story: { title, lines } }: Production) => {
  const { text, shots: [first] } = lines[0]!;
  const spoken = new Set(wordsOf(text).map(plain));
  const telling = wordsOf(title).filter((word) => plain(word) && !isSmall(word));
  return telling.length > 0 && !first!.sticker && !first!.cast.some(({ says }) => says) && telling.filter((word) => spoken.has(plain(word))).length <= telling.length / 2;
};

export const stickersOf = (production: Production, landings: readonly Landing[]): Sticker[] => {
  const shots = timedShots(production);
  const title = opensWithTitle(production) ? [{ text: production.story.title, start: TITLE_START, end: Math.min(shots[0]!.until, STICKER_SECONDS) }] : [];
  return [...title, ...shots.filter(({ shot }) => shot.sticker).map((timed) => { const start = stickerStart(timed, landings); return { text: timed.shot.sticker, start, end: Math.min(timed.until, start + STICKER_SECONDS) }; })];
};
