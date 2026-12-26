/** What stands on the buttons under an answer, and who can use them. */
import { deedCalled } from "../../town/src/deeds.ts";
import { placeCalled } from "../../town/src/places.ts";
import { shortName } from "../../town/src/residents.ts";
import { deedWith } from "../town-words.ts";
import { articleCalled } from "./articles/index.ts";
import { PARTS, type Part, type Press } from "./guide.ts";

/** Whoever only watches has no clothes to change and nothing to do yet. */
const FOR_CHARACTERS: ReadonlySet<Part> = new Set(["things", "finds", "petition", "clothes", "house", "shop", "lessons"]);
export const isFor = (press: Press, hasCharacter: boolean) => hasCharacter || (press.kind !== "deed" && !(press.kind === "open" && FOR_CHARACTERS.has(press.part)));
export const labelOf = (press: Press, hasCharacter: boolean): string => {
  switch (press.kind) {
    case "deed": { const deed = deedCalled(press.id)!; return press.other ? deedWith(deed, shortName(press.other.name)) : deed.label; }
    case "place": return `${hasCharacter ? "Go to" : "Show"} ${placeCalled(press.id)!.name}`;
    case "open": return PARTS[press.part];
    case "read": return articleCalled(press.id)!.question;
  }
};
/** What it takes, in pretend coins. */
export const priceOf = (press: Press) => (press.kind === "deed" ? deedCalled(press.id)?.price : undefined);
