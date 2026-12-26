import { DEEDS } from "../../../town/src/deeds.ts";
import { open, read, type Written } from "../guide.ts";

export const START: readonly Written[] = [
  {
    id: "what-is-this", question: "What is this place?", presses: [read("first-steps"), read("can-i-win")],
    answer: "One long cartoon street that runs day and night, and is the same for everybody who looks at it. You make one character, it moves in, and from then on you decide what it gets up to. There is a pedestal on the square, and all twelve neighbours have to sign before you are the statue on it.",
    asks: ["what is this", "what is oddtown", "what is the live town", "what am i looking at", "what is this game", "is this a game", "explain this", "what is going on", "i am confused", "i do not get it", "what is this website", "about oddtown", "how does this work", "tell me about the town"],
  },
  {
    id: "first-steps", question: "How do I start?", presses: [open("lessons"), read("can-i-win"), read("how-to-walk")],
    answer: "Make a character first. Then walk about with W, A, S and D, with the arrow keys or by pressing the ground. The card at the top always says what to do next, and its button takes you there. Anything else you see can be pressed, too, whenever you feel like it.",
    asks: ["how to play", "how do you play", "how do i play this", "how do i begin", "start playing", "getting started", "first steps", "tutorial", "instructions", "rules", "how does it work", "i am new here", "beginner", "what do i do first", "where do i start", "guide", "manual", "help", "help me"],
  },
  {
    id: "what-can-i-do", question: "What can I do here?", presses: [open("petition"), open("things"), open("finds")],
    answer: `There are ${DEEDS.length} things to have your character do, and the bar at the bottom always offers a few that fit the moment. Dance, throw a pie, go fishing, propose to a baker. If you would rather be told, the card at the top has the next thing for you, and the book of finds has hints for whoever likes to look.`,
    asks: ["what can i do", "what should i do", "what now", "what is there to do", "i am bored", "this is boring", "nothing to do", "give me ideas", "any ideas", "suggestions", "things to do", "activities", "list of things", "options", "what next", "something fun", "fun things", "what do people do here", "commands", "actions"],
  },
  {
    id: "can-i-win", question: "How do I win?", presses: [open("petition"), read("what-do-they-want"), read("after-the-end")],
    answer: "Get all twelve neighbours to sign. Each of them wants a favour first. With the twelfth name everybody comes to the square, and you stand on the pedestal, in stone. It takes about an hour, and nobody can lose.",
    asks: ["is there a goal", "what is the goal", "what is the point", "what is the aim", "how do i win", "do i get points", "score", "levels", "level up", "next level", "how does it end", "can i lose", "game over", "can i die", "leaderboard", "how do i finish the game", "beat the game", "complete the game", "purpose", "statue", "pedestal", "how do i get the statue", "what is the pedestal for", "petition", "how many signatures do i need", "what is the ending", "how long does it take"],
  },
  {
    id: "what-do-they-want", question: "What do the neighbours want?", presses: [open("petition"), read("can-i-win"), read("cannot-find-it")],
    answer: "Ask, and they tell you. Each wants two or three small things, and the card at the top shows them one after the other, with a button that takes you there. Three neighbours can be asked at a time, in any order. It only counts from when they have asked for it.",
    asks: ["errands", "errand", "favours", "quests", "missions", "tasks", "challenges", "signatures", "who has to sign", "how do i get a signature", "get somebody to sign", "stuck on a favour", "i did it but it does not count", "quest is broken", "to do list", "goals", "where are my quests", "they will not sign", "why does the mayor not sign", "skip a quest"],
  },
  {
    id: "after-the-end", question: "What happens after the end?", presses: [open("finds"), open("things"), open("story")],
    answer: "You keep living here. There are secrets left to find, records to break and a story that goes on every hour. Your statue stays on the square until somebody else has all twelve names, so visit it while you can.",
    asks: ["i finished the game", "i have the statue", "what now after the statue", "my statue is gone", "who is the statue", "whose statue is that", "play again", "end game", "all twelve have signed", "how long does my statue stay"],
  },
  {
    id: "does-it-cost", question: "Does it cost anything?", presses: [read("real-money"), read("need-account")],
    answer: "No. The town is free, and there is nothing in it to buy with real money. The coins are pretend, and so is the bank.",
    asks: ["is it free", "how much does it cost", "do i have to pay", "price", "subscription", "free to play", "is there a premium version", "do i need a credit card", "does it cost money", "is this free"],
  },
  {
    id: "need-account", question: "Do I need an account?", presses: [read("what-signing-in-does"), read("make-character")],
    answer: "No. You can make a character without one, and this browser remembers it with a cookie. Signing in is for keeping it safe: then your character is there on your other devices too, and clearing your cookies does no harm.",
    asks: ["do i need to sign in", "do i have to sign up", "do i need to register", "play without account", "no account", "without signing in", "do i need an email", "can i play as a guest", "do i have to log in", "need a password", "registration", "create an account"],
  },
  {
    id: "just-watch", question: "Can I just watch?", presses: [read("follow-somebody"), open("story"), read("make-character")],
    answer: "Yes, for as long as you like. The town carries on by itself, and you can follow anybody, look at the map and read the gossip. Doing things and voting take a character, because somebody has to be there.",
    asks: ["watch only", "only watching", "can i look around first", "play without a character", "without making a character", "do i have to make a character", "spectator", "spectate", "i only want to look", "watch the town", "just looking"],
  },
  {
    id: "need-to-install", question: "Is there an app to install?", presses: [read("on-a-phone"), read("which-browser")],
    answer: "No app and no download. The town lives in the browser, on a computer, a tablet or a phone. Close the page and nothing is left lying about but a cookie.",
    asks: ["is there an app", "download", "how do i download it", "install", "app store", "play store", "android app", "iphone app", "do i need to download anything", "desktop version", "can i get the app"],
  },
  {
    id: "the-ring", question: "What opens when I press somebody?", presses: [read("the-bar"), read("others-to-mine")],
    answer: "A ring with what you can do with them, right there in the picture. It works on people, on their houses and on the things that stand about in town. Press one of the choices and your character goes and does it. Press somewhere else and the ring is gone. Creatures that pass by do not wait for a ring: one press, and your character runs over.",
    asks: ["what is the ring", "what is the circle", "circle menu", "the wheel", "what are the buttons around people", "press a person", "click on a person", "tap on somebody", "click on things", "what can i press", "what can i click", "menu around a person", "interact", "how do i interact", "close the ring", "how do i use things"],
  },
  {
    id: "the-bar", question: "What is the bar at the bottom?", presses: [open("things"), read("all-keys")],
    answer: "It shows what can be done right where you stand, with whoever is next to you. On a keyboard, the number keys 1 to 5 press its buttons for you. The two arrows at its end bring up something else, and so does a short walk.",
    asks: ["bottom bar", "what are the buttons at the bottom", "buttons below", "number keys", "what do the numbers do", "numbers 1 to 5", "suggestions at the bottom", "why do the buttons change", "the buttons keep changing", "toolbar", "quick actions"],
  },
  {
    id: "everything-list", question: "Where is the list of everything?", presses: [open("things")],
    answer: "Press “Everything” in the bar at the bottom. It opens the whole list: what you do on your own, with somebody, around town and with something in your hands. Type a word at the top to find one, or press “Surprise me” and see where you end up. Press any of them, and off they go, wherever they have to walk for it.",
    asks: ["full list", "all the things", "complete list", "list of actions", "all actions", "everything button", "where are all the moves", "where is everything", "show me everything", "all moves", "see all", "surprise me with a thing to do", "something random", "random", "find an action", "more options", "more things to do", "how many things are there"],
  },
  {
    id: "typing-wishes", question: "Can I type what should happen?", presses: [open("things"), read("how-to-search")],
    answer: "No, everything is done by pressing. That way it happens at once, and nobody has to wait for the town to think it over. If you know what you want but not where it is, type it in here: this search finds the button.",
    asks: ["type a command", "where is the text box", "where can i type", "tell my character what to do", "type an idea", "write what i want", "make a wish come true", "send an idea", "can i write my own", "custom action", "prompt", "the box to type in is gone", "enter text", "ask for something"],
  },
  {
    id: "how-to-search", question: "How does this search work?", presses: [read("typing-wishes"), read("contact")],
    answer: "Press the key / or the question mark, and type a word or a whole question. Spelling does not have to be perfect. The arrow keys go through the answers, Enter opens one, and Escape puts it all away.",
    asks: ["how do i search", "search the help", "find an answer", "where is the help", "open the help", "faq", "questions", "slash key", "how do i ask a question", "who answers this", "am i talking to somebody", "is this a chat", "help search", "close the help"],
  },
  {
    id: "when-i-leave", question: "What happens when I close the page?", presses: [open("history"), read("others-to-mine")],
    answer: "The town goes on without you. Your character gets up, goes about, meets people and goes to bed, and others can still do things with them. When you come back, a line at the top tells you the best of what you missed.",
    asks: ["what happens when i am away", "when i log off", "when i am offline", "does it save", "is it saved", "how do i save", "save my game", "save progress", "will my progress be lost", "does my character keep going", "what does my character do while i am gone", "can i come back later", "pause", "how do i pause", "stop playing", "quit", "exit", "how do i leave"],
  },
  {
    id: "other-languages", question: "Is it in other languages?", presses: [],
    answer: "Only in English so far. Most of what happens can be followed without a word, though. A pie in the face is the same everywhere.",
    asks: ["change language", "language", "translate", "hindi", "spanish", "french", "german", "is it only in english", "other language", "switch language", "espanol"],
  },
];
