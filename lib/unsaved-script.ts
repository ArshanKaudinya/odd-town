import { tabStorage } from "./storage";

const keyOf = (reelId: string) => `unsaved:${reelId}`;

/** Text that never reached the backend, kept in this tab through a reload or a lost sign-in. Packed by `script-draft.ts`. */
export const unsavedScript = {
  read: (reelId: string) => tabStorage.read(keyOf(reelId)),
  keep: (reelId: string, packed: string) => tabStorage.write(keyOf(reelId), packed),
  forget: (reelId: string) => tabStorage.remove(keyOf(reelId)),
};
