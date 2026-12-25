import { CRITTERS } from "../../../town/src/critters.ts";
import { deed, open, read, type Written } from "../guide.ts";

export const SECRETS_AND_VISITORS: readonly Written[] = [
  {
    id: "what-are-finds", question: "What is the book of finds?", presses: [open("finds"), read("find-secrets")],
    answer: "Your own collection of everything there is to discover. For each secret it lists the steps, and a button has your character do them. Each one you find pays coins, the first time.",
    asks: ["finds", "what are finds", "book", "the book", "what is in the book", "collection", "what are the question marks", "question mark pages", "secret book", "what does finds mean", "how many finds are there", "how many secrets are there", "collectibles", "the finds button"],
  },
  {
    id: "find-secrets", question: "How do I find a secret?", presses: [open("finds"), read("cannot-find-it"), open("things")],
    answer: "Press the golden button at the bottom, “Find a secret”. Your character does everything it takes, one step after another. Anything else with a golden edge turns into a secret if you press it right now. The book of finds shows all of them with their steps.",
    asks: ["secrets", "secret", "easter eggs", "easter egg", "hidden things", "find a secret", "are there secrets", "how do secrets work", "discover something", "unlock a secret", "hidden", "mystery", "how do i find easter eggs", "where are the secrets", "hints"],
  },
  {
    id: "cannot-find-it", question: "A secret did not work. What now?", presses: [open("finds"), read("get-money"), read("who-passes-by")],
    answer: "Press “Do it” next to it in the book, and your character does the steps in the right order. If you do them by hand, do nothing else in between, or it starts over. A few need a coin or two, so have some in your purse.",
    asks: ["i can not find the secret", "help with a hint", "the hint is too hard", "i do not understand the hint", "stuck on a secret", "another hint", "what does the hint mean", "more hints", "i give up", "hint does not make sense", "this secret is impossible", "stuck in the book", "the secret did not work", "do it does not work", "it did not count as a secret"],
  },
  {
    id: "just-tell-me", question: "Can you just tell me the secrets?", presses: [open("finds"), read("cannot-find-it")],
    answer: "Yes. The book of finds lists every secret with its steps, and “Do it” has your character do them for you. Doing them by hand is more fun, and it counts just as much.",
    asks: ["tell me a secret", "tell me the secrets", "spoiler", "spoilers", "list of all secrets", "solution", "solutions", "cheat", "cheats", "cheat codes", "walkthrough", "the answer to the hint", "all easter eggs", "give me the answer", "hack"],
  },
  {
    id: "who-passes-by", question: "What are the creatures that pass by?", presses: [open("finds"), read("press-in-time"), read("missed-visitor")],
    answer: `There are ${CRITTERS.length} of them, from a line of ducks to a hat with nobody in it. They come by all day and all night. Press one while it is there, and it goes into your book and pays coins.`,
    asks: ["creatures", "animals in the town", "what was that", "i saw something strange", "something moved", "ducks", "what is that animal", "who is that small thing", "ghost", "ufo", "where are the ducks", "visitors", "critters", "monsters", "a cat on the flags", "a hat rolled past", "wild animals"],
  },
  {
    id: "press-in-time", question: "How do I catch one that passes by?", presses: [open("finds"), read("follow-somebody")],
    answer: "Press it, before it is gone. Your character does not have to be near. The book also says who is passing by right now, with a button that shows you where.",
    asks: ["catch the ducks", "catch the cat", "it is too fast", "press the ghost", "how do i catch it", "how do i click on the hat", "it got away", "it runs away", "how to get the balloon", "who is passing by right now", "catch an animal", "catch creatures"],
  },
  {
    id: "missed-visitor", question: "I missed it. Will it come back?", presses: [open("finds"), read("what-time-is-it")],
    answer: "Yes, and it does not take long. They all come back again and again, and the book of finds says in how many minutes. They come at the same time for everybody, so you can wait for one together.",
    asks: ["when does it come back", "when do the ducks come", "when does the ghost come", "how often do they come", "i missed the ducks", "timetable", "schedule of the animals", "what time does the saucer come", "will it be here again", "when can i see it", "it is gone", "waiting for the whale"],
  },
  {
    id: "secret-twice", question: "Can I do a secret again?", presses: [open("finds"), deed("bow")],
    answer: "Yes, as often as you like, and it is just as good for whoever is watching. The book only writes it down once. Doing it in front of somebody who does not know it yet is the best part.",
    asks: ["repeat a secret", "do it again", "show a secret to my friend", "does a secret work twice", "secret only once", "can everybody find the same secret", "did somebody find it before me", "are secrets the same for everybody", "lose my finds", "do finds disappear"],
  },
];
