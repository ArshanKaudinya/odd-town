import { PLOTS } from "../../../town/src/street.ts";
import { deed, open, place, read, type Written } from "../guide.ts";

export const TOWN: readonly Written[] = [
  {
    id: "what-time-is-it", question: "What time is it in town?", presses: [read("why-is-it-dark"), place("clock-tower")],
    answer: "It says so at the top left, next to the day. The town keeps the time of India, the same for everybody, wherever they sit. So it may well be breakfast there while you are brushing your teeth for bed.",
    asks: ["time", "clock", "what time is it", "time zone", "timezone", "why is the time wrong", "the clock is wrong", "which day is it", "what does day 3 mean", "how fast does time go", "indian time", "what is the date", "is it real time", "hours"],
  },
  {
    id: "why-is-it-dark", question: "Why is it dark?", presses: [read("what-time-is-it"), place("telescope"), place("campfire")],
    answer: "Because it is night in town, and the sun keeps to it. It gets dark at about seven in the evening and light again at about half past six. Most people sleep, but the lamps are on, and some things only come out then.",
    asks: ["night", "dark", "too dark", "i can not see it is dark", "make it day", "when does it get light", "when is morning", "sunrise", "sunset", "night time", "turn on the light", "why is everything dark blue", "dark mode", "light mode", "day and night", "when does the sun come up"],
  },
  {
    id: "the-weather", question: "Does the weather change?", presses: [place("weather-machine"), read("the-story")],
    answer: "It comes with what is going on. A chapter can bring snow or rain with it, and so can a scene in the street, and after a few minutes the sun is back. On the square there is also a machine for it, which should not be kicked.",
    asks: ["weather", "rain", "why is it raining", "snow", "make it snow", "storm", "is it winter", "seasons", "can i change the weather", "sun", "fog", "wind", "forecast", "it is raining", "will it rain"],
  },
  {
    id: "how-the-map-works", question: "How does the map work?", presses: [open("map"), read("street-names")],
    answer: "It lifts you above the town and lists every street. Press a street and you are there, or unfold it to see who lives on which plot. Buttons for the square and for your own house are at the top.",
    asks: ["map", "the map", "open the map", "where is the map", "how do i use the map", "see the whole town", "overview", "bird's eye view", "from above", "how do i go to another street", "where is my house", "find my house", "go to my house", "navigate"],
  },
  {
    id: "street-names", question: "Which streets are there?", presses: [open("map"), read("choose-plot")],
    answer: `Main Street comes first, then Kettle Lane, Button Row, Pickle Road and so on, one after the other along the same road. Each new street has ${PLOTS} plots. When it fills up, the road grows another one.`,
    asks: ["streets", "street names", "how many streets are there", "kettle lane", "button row", "how many houses fit in a street", "names of the streets", "who names the streets", "new streets", "is the town growing", "other streets", "how big is the town"],
  },
  {
    id: "town-is-full", question: "Is there room for everybody?", presses: [read("just-watch"), open("map")],
    answer: "For a few hundred, so far. If every house is taken, you can still watch, and we will be building. The road is longer than it looks.",
    asks: ["town is full", "every house in town is taken", "no room", "how many people can live here", "maximum players", "server full", "can not join", "waiting list", "player limit", "how many characters are there"],
  },
  {
    id: "what-is-gossip", question: "What is the gossip?", presses: [open("gossip"), deed("secret")],
    answer: "What people tell each other about what happened. It changes a little every time it is told, so by the evening a sneeze can be a scandal. In the list you can see who has heard it, and press for what really happened.",
    asks: ["gossip", "rumours", "rumors", "what are people saying about me", "why is the gossip wrong", "that is not true", "who told them that", "news", "what really happened", "somebody is telling lies about me", "how does gossip spread", "false rumour", "who is friends with whom", "feud", "drama"],
  },
  {
    id: "look-back", question: "Can I see what happened before?", presses: [open("history"), read("watch-again")],
    answer: "Yes, the history has everything since the first day, newest first. You can look at the whole town or only at your own character. Recent things can be watched again, and older ones are kept in a line of writing.",
    asks: ["history", "log", "diary", "what happened yesterday", "what did my character do", "past events", "timeline", "what did i miss", "yesterday", "last night", "what happened while i was asleep", "see everything that happened", "first day of the town", "archive", "records"],
  },
  {
    id: "one-town", question: "Does everybody see the same town?", presses: [read("person-or-town"), read("play-with-a-friend")],
    answer: "Yes. There is one town, and everybody in it sees the others walk, wave and throw pies as it happens. Only where the camera stands is up to you.",
    asks: ["do others see me", "can other people see what i do", "is it the same for everybody", "same town", "different servers", "is this live", "is it live or a video", "does everyone see this", "is it a recording", "shared world", "can my friend see me"],
  },
  {
    id: "who-made-this", question: "Who made this?", presses: [read("other-things-here"), read("contact")],
    answer: "Oddtown, a small place on the internet that also turns ideas into cartoon reels. The town was opened on 25 December 2026, which is why its first day is a holiday. Every town has to begin somewhere.",
    asks: ["who created this", "who made the game", "who made the town", "who built this", "developer", "who is behind this", "which company", "made by", "who owns this", "creator", "credits", "how old is the town", "when did it open", "who are you", "the team"],
  },
  {
    id: "other-things-here", question: "What else is there at Oddtown?", presses: [read("who-made-this")],
    answer: "Cartoon reels. Type an idea on the front page, choose a look, and you get a short film with a narrator in it. Press “Oddtown” at the top left to get there. The town will manage without you for a while.",
    asks: ["reels", "make a reel", "cartoon reel", "make a cartoon", "make a video", "front page", "home page", "go to the main page", "where do i make a film", "what is a reel", "make a movie", "other pages", "oddtown website"],
  },
  {
    id: "is-there-ai", question: "Is there AI in it?", presses: [read("who-checks-words"), read("person-or-town")],
    answer: "Not while you play. The stories, the answers and the jokes were all written beforehand, and the town plays them by fixed rules. A model is asked about one thing only: whether a name, a job or a sign that somebody typed is fit for everybody to read.",
    asks: ["ai", "is this ai", "artificial intelligence", "is it generated", "are the characters ai", "am i talking to an ai", "is kevin an ai", "chatgpt", "robot answers", "language model", "are the answers written by a computer", "does it use ai", "machine learning", "is it made with ai", "llm", "do you train on my data"],
  },
  {
    id: "will-it-grow", question: "Will there be more to do?", presses: [open("things"), read("contact")],
    answer: "There has been more every time so far, but nobody here makes promises, because Agnes writes them down. If something new arrives while you are here, the page asks you to load it again. You lose nothing by it.",
    asks: ["updates", "new things", "when is the next update", "will you add more", "new features", "a newer town is about to load", "load it now", "what is new", "changelog", "roadmap", "is it finished", "coming soon", "why do i have to reload", "refresh the page"],
  },
];
