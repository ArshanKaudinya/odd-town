import { CRITTERS } from "../../../town/src/critters.ts";
import { deed, open, read, type Written } from "../guide.ts";

export const SECRETS_AND_VISITORS: readonly Written[] = [
  {
    id: "what-are-finds", question: "What is the book of finds?", presses: [open("finds"), read("find-secrets")],
    answer: "Your own collection of what most people walk past. Each page starts with a question mark and a hint. When you find what it is about, the page fills itself in and your character knows something the others do not.",
    asks: ["finds", "what are finds", "book", "the book", "what is in the book", "collection", "what are the question marks", "question mark pages", "secret book", "what does finds mean", "how many finds are there", "how many secrets are there", "collectibles", "the finds button"],
  },
  {
    id: "find-secrets", question: "How do I find a secret?", presses: [open("finds"), read("cannot-find-it"), open("things")],
    answer: "Do something ordinary somewhere odd. The place matters, and so can the hour, the weather, who is with you and what you have in your hand. The hints in the book are fair, if you take them at their word.",
    asks: ["secrets", "secret", "easter eggs", "easter egg", "hidden things", "find a secret", "are there secrets", "how do secrets work", "discover something", "unlock a secret", "hidden", "mystery", "how do i find easter eggs", "where are the secrets", "hints"],
  },
  {
    id: "cannot-find-it", question: "I cannot work out a hint.", presses: [open("finds"), read("what-time-is-it"), read("who-passes-by")],
    answer: "Read it once more and look for three things: a place, a time and something to do. If it names somebody, go and stand by them. If it names no place at all, it may be something that passes by, and then waiting is most of the work.",
    asks: ["i can not find the secret", "help with a hint", "the hint is too hard", "i do not understand the hint", "stuck on a secret", "another hint", "what does the hint mean", "more hints", "i give up", "hint does not make sense", "this secret is impossible", "stuck in the book"],
  },
  {
    id: "just-tell-me", question: "Can you just tell me the secrets?", presses: [open("finds"), read("cannot-find-it")],
    answer: "We could, and by this evening you would wish we had not. One thing, though: bowing is polite, and not only people notice. That is all you get.",
    asks: ["tell me a secret", "tell me the secrets", "spoiler", "spoilers", "list of all secrets", "solution", "solutions", "cheat", "cheats", "cheat codes", "walkthrough", "the answer to the hint", "all easter eggs", "give me the answer", "hack"],
  },
  {
    id: "who-passes-by", question: "What are the creatures that pass by?", presses: [open("finds"), read("press-in-time"), read("missed-visitor")],
    answer: `There are ${CRITTERS.length} of them, from a line of ducks to a hat with nobody in it. Each keeps its own times, and some only come out in the dark. Press one while it is there, and it goes into your book.`,
    asks: ["creatures", "animals in the town", "what was that", "i saw something strange", "something moved", "ducks", "what is that animal", "who is that small thing", "ghost", "ufo", "where are the ducks", "visitors", "critters", "monsters", "a cat on the flags", "a hat rolled past", "wild animals"],
  },
  {
    id: "press-in-time", question: "How do I catch one that passes by?", presses: [open("finds"), read("follow-somebody")],
    answer: "Press it, before it is gone. Your character does not have to be near. The book also says who is passing by right now, with a button that shows you where.",
    asks: ["catch the ducks", "catch the cat", "it is too fast", "press the ghost", "how do i catch it", "how do i click on the hat", "it got away", "it runs away", "how to get the balloon", "who is passing by right now", "catch an animal", "catch creatures"],
  },
  {
    id: "missed-visitor", question: "I missed it. Will it come back?", presses: [open("finds"), read("what-time-is-it")],
    answer: "Yes. They all come back, most of them several times an hour, and a very few only once or twice a day. They come at the same time for everybody, so somebody who has seen one can tell you when.",
    asks: ["when does it come back", "when do the ducks come", "when does the ghost come", "how often do they come", "i missed the ducks", "timetable", "schedule of the animals", "what time does the saucer come", "will it be here again", "when can i see it", "it is gone", "waiting for the whale"],
  },
  {
    id: "secret-twice", question: "Can I do a secret again?", presses: [open("finds"), deed("bow")],
    answer: "Yes, as often as you like, and it is just as good for whoever is watching. The book only writes it down once. Doing it in front of somebody who does not know it yet is the best part.",
    asks: ["repeat a secret", "do it again", "show a secret to my friend", "does a secret work twice", "secret only once", "can everybody find the same secret", "did somebody find it before me", "are secrets the same for everybody", "lose my finds", "do finds disappear"],
  },
];
