const FIRST_PAUSE_MS = 1000;
const LONGEST_PAUSE_MS = 5000;
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Asks again after longer and longer pauses, for as long as asking fails. `isFinal` picks out the failures that asking again can't change. */
export const untilAnswered = async <T>(ask: () => Promise<T>, isFinal: (error: unknown) => boolean, pause = wait): Promise<T> => {
  for (let ms = FIRST_PAUSE_MS; ; ms = Math.min(ms * 2, LONGEST_PAUSE_MS)) {
    try { return await ask(); } catch (error) { if (isFinal(error)) throw error; }
    await pause(ms);
  }
};
