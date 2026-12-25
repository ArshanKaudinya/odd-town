import type { Portrait } from "@/town/live/engine";

export const capital = (text: string) => text.replace(/^./, (letter) => letter.toUpperCase());
export const plainName = (one: string) => capital(one.replaceAll("-", " "));
const TITLES = new Set(["Officer", "Mayor"]);
/** What to call somebody for short. */
export const shortName = (name: string) => { const [first = name] = name.split(" "); return TITLES.has(first) ? name : first; };
export const article = (word: string) => (/^[aeiou]/i.test(word) ? `an ${word}` : `a ${word}`);
/** On its own line, without the name in front. Somebody nobody has seen yet is still on the way. */
export const doingLine = (who: Portrait | undefined) => (who ? capital(who.told.replace(/^is /, "")) : "On the way in, with one suitcase");
export const doingClass = (who: Portrait | undefined) => `lv-doing${who?.activity === "asleep" ? " is-asleep" : !who || who.activity === "busy" ? " is-busy" : ""}`;
export const countdown = (seconds: number) => { const whole = Math.max(0, Math.floor(seconds)); return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`; };
export const waitText = (seconds: number) => (seconds > 90 ? `in ${Math.ceil(seconds / 60)} minutes` : seconds === 1 ? "in 1 second" : `in ${seconds} seconds`);
