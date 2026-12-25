import { useState } from "react";
import type { StoryNow } from "@/town/live/engine";
import type { Deeds } from "./use-deeds";

/** What people can do about the story. Without a character they can only read along. */
export interface Vote { /** The sign they chose. They may still be on the way to it. */ readonly chosen?: number; readonly onVote?: (choice: number) => void; readonly busy: boolean }

export const useVote = (story: StoryNow | undefined, { deeds, busy, canVote }: { readonly deeds: Deeds; readonly busy: boolean; readonly canVote: boolean }): Vote => {
  /** What was asked for and is not on the record yet. */
  const [asked, setAsked] = useState<{ readonly chapter: string; readonly choice: number }>();
  const chapter = `${story?.title} ${story?.number}`;
  if (asked && (asked.chapter !== chapter || asked.choice === story?.mine)) setAsked(undefined);
  const chosen = asked?.choice ?? story?.mine;
  const vote = async (choice: number) => {
    const mine = { chapter, choice };
    setAsked(mine);
    if (!(await deeds.vote(choice, story!.choices[choice]!.label))) setAsked((now) => (now === mine ? undefined : now));
  };
  return { chosen, busy, ...(canVote && { onVote: (choice) => { if (choice !== chosen) void vote(choice); } }) };
};
