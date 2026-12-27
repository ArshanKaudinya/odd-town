/** What the things in town say to one's own character: one line after the other, each for as long as it takes to read. */
import type { Line } from "../src/beats.ts";
import { readingSeconds } from "../src/script.ts";

/** Seconds that a line is up at the least, before something newer takes its place. */
const HEARD_FOR = 1.3;

export const createTalk = () => {
  let waiting: readonly Line[] = [];
  let saying: { readonly line: Line; readonly from: number } | undefined;
  let quietSince = -Infinity;
  const isRead = (time: number) => saying === undefined || time - saying.from >= (waiting.length && isHurried ? HEARD_FOR : readingSeconds(saying.line[1]));
  /** What waits is news, and what is being said is not any more. */
  let isHurried = false;
  return {
    /** At once, instead of whatever was still to be said. */
    say: (lines: readonly Line[]) => { if (lines.length) [waiting, isHurried] = [lines, true]; },
    /** Once everything else has been said. */
    goOn: (lines: readonly Line[]) => { waiting = [...waiting, ...lines]; },
    now: (time: number): Line | undefined => {
      if (isRead(time)) {
        const [next, ...others] = waiting;
        if (saying && !next) quietSince = time;
        saying = next && { line: next, from: time };
        waiting = others;
        isHurried = false;
      }
      return saying?.line;
    },
    hasMore: () => waiting.length > 0,
    /** Seconds since the last word. */
    quietFor: (time: number) => (saying || waiting.length ? 0 : time - quietSince),
    hush: () => { [waiting, saying] = [[], undefined]; },
  };
};
export type Talk = ReturnType<typeof createTalk>;
