import { deed, open, read, type Written } from "../guide.ts";

export const DOING: readonly Written[] = [
  {
    id: "how-to-dance", question: "How do I dance?", presses: [deed("twist"), deed("disco"), deed("waltz")],
    answer: "Anywhere, with one press. There is a plain dance, a moonwalk, a chicken dance, the robot, the worm and more, all under “On your own”. The dance floor lights up for you, and with somebody else it becomes a waltz, more or less.",
    asks: ["dance", "dancing", "dances", "which dances are there", "dance moves", "dance with somebody", "party", "disco", "where can i dance", "dance floor", "make my character dance", "can we dance", "boogie"],
  },
  {
    id: "keep-doing-it", question: "How do I keep doing something?", presses: [open("things"), read("how-to-stop")],
    answer: "In the full list, under “On your own”, there is a switch for keeping it up. Turn it on, press a dance, and from then on your character does it whenever they have a moment. People get used to it. Some even join in.",
    asks: ["always dance", "dance forever", "do it always", "keep dancing", "repeat", "loop", "do it again and again", "habit", "never stop", "non stop", "all the time", "forever", "keep it up", "do something for good", "permanently"],
  },
  {
    id: "how-to-stop", question: "How do I stop it?", presses: [deed("stop"), deed("put-down")],
    answer: "Choose “Stop that”, and your character goes back to normal, or close to it. If it is something in their hand that has to go, choose “Put it down”. Anything else is over by itself in a moment, or as soon as you walk away.",
    asks: ["stop", "make it stop", "stop dancing", "my character will not stop", "how do i make them stop", "stop doing that", "cancel", "undo", "he keeps dancing", "she keeps crying", "it does not stop", "turn it off", "be normal again", "end it"],
  },
  {
    id: "hold-things", question: "How do I hold something?", presses: [open("things"), deed("hold-balloon"), deed("put-down")],
    answer: "Under “In your hands” in the full list there is a balloon, a letter, a wooden sword and plenty more, all for nothing. Whatever you pick stays in hand, day and night, until you put it down. One thing at a time, though.",
    asks: ["hold", "carry something", "what can i hold", "pick something up", "hold a balloon", "hold a sword", "items", "inventory", "my bag", "backpack", "carry two things", "hold two things", "get an item", "equip", "things in my hand", "umbrella", "take something with me", "tools"],
  },
  {
    id: "put-it-down", question: "How do I put it down?", presses: [deed("put-down"), deed("give")],
    answer: "Choose “Put it down”, under “In your hands”. Then both hands are free again. Or give it to somebody, which gets rid of it more politely.",
    asks: ["drop it", "drop something", "let go", "empty hands", "get rid of the umbrella", "stop holding", "throw it away", "why am i still holding this", "remove the thing in my hand", "put away", "free my hands", "i can not drop it"],
  },
  {
    id: "wait-a-turn", question: "Why do I have to wait?", presses: [read("left-in-peace"), open("things")],
    answer: "Because somebody else is on the trampoline, or the person you want is in the middle of something. Your character walks there and waits for a turn. If it would take too long they give up with a wave, and you can send them again.",
    asks: ["wait for my turn", "why does it take so long", "waiting", "is waiting for their turn", "the place is taken", "queue", "somebody is using it", "why does nothing happen yet", "it does not start", "how long do i wait", "busy", "occupied", "my character just stands there"],
  },
  {
    id: "watch-again", question: "Can I watch something again?", presses: [open("history")],
    answer: "Yes. The history has a “Watch it again” for what happened in the last few hours, and so has everybody’s own page. While you look back, a frame and a button at the top remind you that it is not live. Older things stay in writing only.",
    asks: ["replay", "see it again", "rewind", "i missed it", "go back in time", "watch the wedding again", "show me that again", "back to live", "why is there a pink frame", "it says not live", "recording", "playback", "watch my fight again", "return to live"],
  },
  {
    id: "something-funny", question: "What is the silliest thing to do?", presses: [deed("worm"), deed("pie"), deed("chicken-dance")],
    answer: "Opinions differ. There is the worm, along the whole pavement, and there is a pie, straight to the mayor. Fainting in front of somebody who has just said hello is also well thought of.",
    asks: ["funny", "something funny", "silly", "make me laugh", "joke", "tell me a joke", "prank", "best thing to do", "weird things", "crazy", "coolest move", "what is the funniest", "surprise me with something", "chaos"],
  },
  {
    id: "have-a-pet", question: "Can I have a pet?", presses: [open("shop"), read("get-money"), read("who-passes-by")],
    answer: "Yes, there is a puppy in the shop. It follows you wherever you go and sits down when you stop, and everybody in town can see it. When you fly, it comes along under a balloon. Other creatures only pass through, at times of their own.",
    asks: ["pets", "get a dog", "get a cat", "buy a pet", "animals", "adopt", "where are the animals", "tame", "have a dog", "horse", "can i keep the duck", "feed the animals", "puppy", "kitten", "dog", "buy a dog", "my dog", "where is my puppy", "does my dog follow me", "feed my dog", "name my dog"],
  },
  {
    id: "ride-something", question: "Can I ride or drive something?", presses: [deed("piggyback"), read("the-cannon")],
    answer: "You can ride on somebody, if you are quick: up on their head and once round. There are no cars to drive. The only one in town belongs to Lorna, and it hovers, and we have agreed not to ask.",
    asks: ["drive", "drive a car", "car", "bike", "bicycle", "vehicle", "ride", "ride a horse", "boat", "bus", "skateboard", "scooter", "piggyback", "ride on somebody", "truck", "train"],
  },
  {
    id: "eat-and-drink", question: "Where do I get something to eat?", presses: [deed("ice"), deed("pie-to-go"), deed("lemonade")],
    answer: "At the ice cart and the pie cart on the square, and at Dot’s stand for lemonade. You never have to eat. Nobody goes hungry here, they just look better with an ice.",
    asks: ["food", "eat", "i am hungry", "hungry", "drink", "thirsty", "where is the food", "restaurant", "cafe", "lunch", "snack", "do i need to eat", "ice cream", "buy food", "cook", "dinner", "will i starve"],
  },
  {
    id: "take-a-picture", question: "How do I take a picture?", presses: [deed("photo"), read("play-with-a-friend")],
    answer: "Press the camera beside the picture. Your character turns to you and cheers, and you get a framed photo to save or to send. It is made on your own device and goes nowhere by itself. There is also the photo board, with a hole to put your head through.",
    asks: ["photo", "screenshot", "selfie", "take a photo", "save a picture", "share a picture", "camera to take a picture", "record a video", "post it online", "photograph", "send a picture to my friend", "share this", "make a video of my character"],
  },
  {
    id: "did-it-count", question: "What do the stamps and numbers on the list mean?", presses: [open("things"), open("finds")],
    answer: "They show how often your character has done each thing. Nobody has to collect them all. It is only that some people sleep better.",
    asks: ["stamps", "what is the number on the button", "done 3 times", "achievements", "trophies", "progress", "how many have i done", "complete everything", "badges", "statistics", "stats", "how much have i done", "check list"],
  },
];
