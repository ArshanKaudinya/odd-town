/** What people are likely to wonder about right now, before they have typed anything. */
import { hourOf } from "../../town/src/clock.ts";
import type { Snapshot } from "../../town/live/engine.ts";
import { articleCalled } from "./articles/index.ts";
import type { Article } from "./guide.ts";

export type Now = Pick<Snapshot, "time" | "ownLife" | "story">;
const SHOWN = 6;
const FEW_COINS = 3;
const [EVENING, MORNING] = [19, 6];
const isNight = (time: number) => hourOf(time) >= EVENING || hourOf(time) < MORNING;
const FOR_WATCHERS = ["what-is-this", "make-character", "need-account", "just-watch", "does-it-cost", "turn-the-camera", "who-lives-here"];
const FOR_CHARACTERS = ["what-can-i-do", "what-are-odd-jobs", "town-events", "furnish-my-room", "get-money", "find-secrets", "make-friends"];

export const questionsFor = (now: Now | undefined, { hasCharacter, isTouch }: { readonly hasCharacter: boolean; /** Without a keyboard. */ readonly isTouch: boolean }): readonly Article[] => {
  const life = now?.ownLife;
  const done = Object.keys(life?.done ?? {}).length;
  const promised = life?.bonds.some(({ kind }) => kind === "engaged");
  const fitting = [
    hasCharacter && !done && (isTouch ? "walk-on-a-phone" : "how-to-walk"), hasCharacter && !done && "first-steps", promised && "how-to-marry", life && life.coins < FEW_COINS && "get-money", life?.habit && "how-to-stop", life?.holds && "put-it-down",
    now?.story?.phase === "deciding" && now.story.mine === undefined && "how-to-vote", now?.story?.phase === "playing" && "the-story", now && isNight(now.time) && "why-is-it-dark",
  ].filter((id) => typeof id === "string");
  return [...new Set([...fitting, ...(hasCharacter ? FOR_CHARACTERS : FOR_WATCHERS)])].slice(0, SHOWN).map((id) => articleCalled(id)!);
};
