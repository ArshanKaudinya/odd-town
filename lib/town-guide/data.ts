/** Answers that nobody has to write, because the town knows them already. */
import { CRITTERS } from "../../town/src/critters.ts";
import { DEEDS, type Deed } from "../../town/src/deeds.ts";
import { ODD_JOBS, stepsOf, type OddJob } from "../../town/src/odd-jobs.ts";
import { PLACES, placeCalled, type Place } from "../../town/src/places.ts";
import { RESIDENTS, shortName, type Resident } from "../../town/src/residents.ts";
import { belongingCalled } from "../../town/src/shop.ts";
import { FINDS, type Find } from "../../town/src/secrets.ts";
import { LOTS } from "../../town/src/street.ts";
import { deed, open, place, read, type Answer, type Press } from "./guide.ts";

export interface Fact extends Answer { /** Every way to ask for it. */ readonly asks: readonly string[] }
const capital = (text: string) => text.replace(/^./, (letter) => letter.toUpperCase());
const sentences = (...all: readonly (string | false | undefined)[]) => all.filter(Boolean).join(" ");
const [MINUTE, HOUR] = [60, 3600];
const everySoOften = (seconds: number) => (seconds === HOUR ? "once an hour" : `every ${Math.round(seconds / MINUTE)} minutes`);

const aboutDeed = (one: Deed): Fact => ({
  id: `deed-${one.id}`, question: one.label, asks: [one.label, ...one.words],
  answer: sentences(one.about, one.place && `It is done at ${placeCalled(one.place)!.name}.`, one.needs === "somebody" && "It takes two.", one.price !== undefined && `It costs ${one.price} ${one.price === 1 ? "coin" : "coins"}.`, one.paysEvery !== undefined && `It pays ${everySoOften(one.paysEvery)}.`, one.group === "hands" && "It is under “In your hands”."),
  presses: [deed(one.id)],
});

const MOST_NAMED = 2;
const aboutPlace = ({ id, name, note }: Place): Fact => {
  const here = DEEDS.filter((one) => one.place === id);
  return {
    id: `place-${id}`, question: capital(name), asks: [name, `where is ${name}`, `what is ${name}`],
    answer: sentences(note, here.length > 0 && `What there is to do: ${here.map(({ label }) => label.toLowerCase()).join(", ")}.`),
    presses: [place(id), ...here.slice(0, MOST_NAMED).map((one): Press => deed(one.id))],
  };
};

/** The way to something no shop has. */
const aboutJob = (job: OddJob): Fact => {
  const { called, label, about } = belongingCalled(job.gives);
  return {
    id: job.id, question: `How do I get ${called}?`, asks: [label, job.title, `how do i get ${called}`, `where do i find ${called}`],
    answer: sentences(`From ${placeCalled(job.giver)!.name}, for an odd job.`, `${stepsOf(job).map(({ told }) => told).join(", then ")}.`, about),
    presses: [open("finds"), place(job.giver)],
  };
};

const STAND = "Dot’s stand";
const lotCalled = (id: string) => (id === "stand" ? STAND : LOTS.find((one) => one.id === id)!.name);
const aboutResident = ({ id, name, job, home, work, want, known, look }: Resident): Fact => {
  const short = shortName(name);
  return {
    id: `person-${id}`, question: `Who is ${name}?`, asks: [`who is ${name}`, `where is ${name}`, `where does ${name} live`, `where does ${name} work`, `what does ${name} want`, `about ${name}`, `who is the ${job}`, ...(look.species === "person" ? [] : [`who is the ${look.madeOf || look.species}`])],
    answer: sentences(`${capital(job)}, and one of the first twelve.`, known, `What ${short} wants most: ${want}.`, home === work ? `To be found at ${lotCalled(home)}.` : `Lives at ${lotCalled(home)} and works at ${lotCalled(work)}.`),
    presses: [read("how-to-talk"), read("about-somebody")],
  };
};

const PASSING: ReadonlySet<string> = new Set(CRITTERS.map(({ id }) => id));
/** Until somebody has found it, nothing but its hint is known about it, so nothing else can be searched for. */
export const aboutFind = ({ id, title, hint }: Find, isFound: boolean): Fact => ({
  id: `find-${id}`, question: isFound ? title : PASSING.has(id) ? "Somebody you have not met yet" : "A secret you have not found yet", asks: isFound ? [title, hint] : [hint],
  answer: isFound ? `${hint} It is in your book already.` : `${hint} The book shows you how.`, presses: [open("finds"), read(PASSING.has(id) ? "who-passes-by" : "cannot-find-it")],
});

export const DEED_FACTS = DEEDS.map((one) => ({ deed: one, fact: aboutDeed(one) }));
export const JOB_FACTS = ODD_JOBS.map(aboutJob);
export const PLACE_FACTS = PLACES.map(aboutPlace);
export const RESIDENT_FACTS = RESIDENTS.map((one) => ({ resident: one, fact: aboutResident(one) }));
export const FIND_FACTS = FINDS.map((one) => ({ id: one.id, hidden: aboutFind(one, false), found: aboutFind(one, true) }));
