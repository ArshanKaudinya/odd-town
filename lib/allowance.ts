/** What to say about how many reels somebody can still make today. */
const MINUTE = 60_000;
export const minuteOf = (time: number) => Math.floor(time / MINUTE) * MINUTE;
/** The first whole minute at which a reel that opens at `time` is there. */
export const minuteAfter = (time: number) => Math.ceil(time / MINUTE) * MINUTE;

export interface ReelsLeft { readonly left: number; readonly nextAt: number | null }
interface Asked { readonly isFree: boolean; readonly now: number; readonly language?: string }

const timeOf = (time: number, now: number, language?: string) => {
  const clock = new Date(time).toLocaleTimeString(language, { hour: "numeric", minute: "2-digit" });
  return new Date(time).toDateString() === new Date(now).toDateString() ? clock : `${clock} tomorrow`;
};
export const allowanceNote = ({ left, nextAt }: ReelsLeft, { isFree, now, language }: Asked) => {
  if (isFree) return "This try won’t count towards today’s reels.";
  if (left) return `${left} ${left === 1 ? "reel" : "reels"} left today.`;
  return `No reels left today.${nextAt ? ` The next one opens at ${timeOf(minuteAfter(nextAt), now, language)}.` : ""}`;
};
export const canMake = ({ left }: ReelsLeft, isFree: boolean) => isFree || left > 0;
