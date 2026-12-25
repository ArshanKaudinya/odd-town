import { deed, open, read, type Written } from "../guide.ts";

export const PEOPLE: readonly Written[] = [
  {
    id: "who-lives-here", question: "Who lives here?", presses: [read("person-or-town"), open("map"), read("on-main-street")],
    answer: "Twelve neighbours have been on Main Street from the start: a baker who names her loaves, a robot nobody has told, a fridge with feelings and nine more like that. Everybody else was made by somebody like you, and lives further along the road. Type a name in here to find out who that is.",
    asks: ["who are these people", "who are the neighbours", "the first twelve", "townspeople", "residents", "characters in the town", "who lives on main street", "npc", "list of characters", "names of people", "who is everybody", "how many people live here"],
  },
  {
    id: "person-or-town", question: "Is that a real person?", presses: [read("about-somebody"), read("who-lives-here")],
    answer: "A white name with a green dot over somebody means that their person is here right now and walks them. Without the dot they carry on by themselves, because their person may well be asleep. The first twelve never had one.",
    asks: ["are they real", "is this a real person", "is kevin real", "are there other players", "who is playing", "is it a bot", "are the people bots", "multiplayer", "is it online with other people", "is somebody controlling them", "am i alone here", "other players", "how many people are playing", "real people"],
  },
  {
    id: "meet-somebody", question: "How do I meet somebody?", presses: [open("map"), read("the-ring"), deed("handshake")],
    answer: "Walk up to them, or just press them from where you are. The ring shows what you can do together, and your character goes over by themselves. A handshake is a safe start. A pie is not, but it is remembered.",
    asks: ["meet people", "find people", "how do i find somebody", "say hello to somebody", "introduce myself", "where are the people", "how do i approach somebody", "greet somebody", "meet the neighbours", "how do i find kevin", "get to know somebody"],
  },
  {
    id: "how-to-talk", question: "How do I talk to somebody?", presses: [read("type-messages"), deed("secret")],
    answer: "Press them, choose to talk, and pick what to say. They answer at once, each in their own way: some grumble, some dream, and one of them is a fridge. What you say can warm them to you, or the opposite.",
    asks: ["talk", "speak", "chat with somebody", "have a conversation", "say something", "how do i chat", "talk to kevin", "speak to people", "ask somebody a question", "conversation", "what can i say", "say hi", "how do i speak", "tell somebody something"],
  },
  {
    id: "type-messages", question: "Can I write my own messages to people?", presses: [read("how-to-talk"), read("safe-for-children")],
    answer: "No. Everybody picks from things to say, and that goes for the people who play the others, too. It keeps the street fit for every age, and nobody ever gets a message from a stranger. There is more to say than you would think.",
    asks: ["type a message", "send a message", "write to somebody", "private message", "text chat", "dm somebody", "can i type to other players", "voice chat", "chat box", "write in the chat", "message my friend", "is there a chat", "how do i text people"],
  },
  {
    id: "make-friends", question: "How do I make friends?", presses: [deed("befriend"), deed("give"), read("be-liked")],
    answer: "Ask. “Become friends” is in the ring, and it has to be said out loud. The first twelve make up their own minds, and being kind to them first helps. Anybody who belongs to a person waits for that person to answer.",
    asks: ["become friends", "add a friend", "friend request", "friends", "be friends with kevin", "befriend somebody", "best friend", "i have no friends", "make a friend", "friendship", "how do i get friends", "i am lonely", "add friends", "can i be friends"],
  },
  {
    id: "how-to-marry", question: "How do I get married?", presses: [deed("propose"), deed("marry"), read("be-liked")],
    answer: "First propose, on one knee, to somebody who likes you. If they say yes you are engaged, and then “Get married” holds the wedding on the square. Whoever is up and free comes to watch, and there is cake. If the other one belongs to a person, that person has a day to answer.",
    asks: ["marry somebody", "get married", "marriage", "wedding", "propose", "how to propose", "engaged", "engagement", "husband", "wife", "boyfriend", "girlfriend", "fall in love", "can i marry kevin", "can i marry my friend", "love", "date somebody", "romance", "ring", "will you marry me", "how do i have a wedding"],
  },
  {
    id: "they-said-no", question: "They said no. What now?", presses: [read("be-liked"), deed("give"), deed("propose")],
    answer: "Be kind to them for a while and ask again. A present or an honest sorry counts double, and a hug, a dance or a high five counts too. If they are promised to somebody else already, no amount of flowers will do.",
    asks: ["they refused", "she said no", "he said no", "rejected", "proposal rejected", "why did they say no", "they do not want to marry me", "they do not want to be my friend", "try again", "ask again", "refused my proposal", "turned me down", "not today", "why does nobody want to marry me"],
  },
  {
    id: "somebody-asked-me", question: "Somebody wants to marry me. What do I do?", presses: [read("how-to-marry"), read("break-up")],
    answer: "A card at the top asks for your answer, with a yes and a no on it. You have a day, and the no is a kind one. If you say nothing at all, the question goes away by itself.",
    asks: ["somebody proposed to me", "somebody asked me to be friends", "how do i answer a proposal", "accept a proposal", "say yes", "say no", "decline", "answer a friend request", "what happens if i do not answer", "ignore a proposal", "a question is waiting", "i got a proposal"],
  },
  {
    id: "break-up", question: "How do I break up with somebody?", presses: [deed("part"), deed("sorry")],
    answer: "Choose “Part ways” with them. It ends a friendship, an engagement or a marriage at once, and nobody has to agree. That goes both ways, so the other one can do the same.",
    asks: ["divorce", "how do i divorce", "end the marriage", "leave my husband", "leave my wife", "stop being friends", "unfriend", "split up", "end a friendship", "separate", "cancel the engagement", "i do not want to be married", "remove a friend", "why am i divorced", "they left me"],
  },
  {
    id: "marry-two", question: "Can I marry two people?", presses: [read("break-up"), read("make-friends")],
    answer: "No, one at a time. The same goes for being engaged, so think before you kneel. You can have as many friends as you like, which is cheaper in cake.",
    asks: ["two husbands", "two wives", "marry more than one", "marry again", "remarry", "can i have two boyfriends", "marry somebody else", "how many people can i marry", "you are promised already", "many wives"],
  },
  {
    id: "can-i-fight", question: "Can I fight somebody?", presses: [deed("fight"), deed("box"), deed("sorry")],
    answer: "Yes. “Throw hands” is fists, a cloud of dust and a handshake. Nobody is ever really hurt, though they do think a little less of you afterwards. In the boxing ring it is a sport, and people like each other better for it.",
    asks: ["fight", "fighting", "how do i fight", "how to fight", "punch somebody", "hit somebody", "attack", "beat somebody up", "battle", "combat", "weapons", "kill somebody", "can i punch the mayor", "fight kevin", "kick somebody", "slap", "is there fighting", "war"],
  },
  {
    id: "win-a-fight", question: "How do I win a fight?", presses: [deed("fight"), deed("arm-wrestle"), deed("race")],
    answer: "By luck. It is an even chance every time, for fights, races, chess and arm wrestling alike. Push-ups make no difference, but they look as if they did.",
    asks: ["win the fight", "i always lose", "how do i get stronger", "get strong", "win the race", "win at chess", "beat kevin", "why did i lose", "be better at fighting", "training", "win at boxing", "how do i win a race", "strength", "power", "health"],
  },
  {
    id: "be-liked", question: "How do I get somebody to like me?", presses: [deed("give"), deed("hug"), deed("sorry")],
    answer: "Do things together. Hugs, dances, games and secrets all help, and presents and apologies help twice as much. Fights and pies do the opposite. Look somebody up to see whom they like and whom they cannot stand.",
    asks: ["make somebody like me", "why does kevin hate me", "somebody hates me", "why do they not like me", "be popular", "improve friendship", "feelings", "relationship", "raise friendship level", "be nice", "nobody likes me", "everybody hates me", "get along", "become popular", "be kind", "charm"],
  },
  {
    id: "say-sorry", question: "How do I make up with somebody?", presses: [deed("sorry"), deed("give"), deed("hug")],
    answer: "Say sorry. It works better than people expect, and it counts for two hugs. Flowers from the stall do no harm either. A pie that has landed cannot be taken back.",
    asks: ["say sorry", "apologise", "apologize", "make peace", "i was mean to somebody", "they are angry with me", "fix a friendship", "forgive me", "reconcile", "how do i apologise", "undo a fight", "make it up to somebody"],
  },
  {
    id: "give-a-present", question: "How do I give a present?", presses: [deed("give"), deed("bouquet"), read("hold-things")],
    answer: "Choose “Give a present” with somebody. They get whatever is in your hand, or else flowers. If their hands are free, they carry it about from then on, which is as close to a thank-you as the baker gets.",
    asks: ["give a gift", "gift", "presents", "give flowers", "give something to somebody", "hand something over", "buy a present", "birthday present", "give my friend something", "trade", "swap things", "donate", "surprise somebody"],
  },
  {
    id: "together", question: "What can two people do together?", presses: [open("things"), deed("waltz"), deed("piggyback")],
    answer: "Dance, race, box, play chess, arm wrestle, tell a secret, ride on each other’s heads and get married, among others. It is all under “With somebody” in the full list. Most of it needs nobody’s leave, just as in life.",
    asks: ["things to do with a friend", "do something together", "with somebody", "things for two", "games for two", "play together", "two player", "what can i do with other people", "what can i do with my wife", "do something with kevin", "date ideas", "activities for two"],
  },
  {
    id: "who-is-here", question: "Who is here right now?", presses: [read("play-with-a-friend"), read("person-or-town")],
    answer: "Press the green dot at the top. The list shows everybody whose person is in town at this moment, and how far away they are. “Join” runs you over to them. In the picture they have a white name with a green dot.",
    asks: ["who is online", "online players", "how many people are here", "list of players", "green dot", "what does the green dot mean", "find other players", "where are the other players", "is anybody here", "who else is here", "players online", "go to another player"],
  },
  {
    id: "say-in-passing", question: "How do I say hello quickly?", presses: [read("how-to-talk"), read("all-keys")],
    answer: "With the buttons above the bar, or with the key H. There are also “Follow me”, “Thank you”, “Shall we dance” and more. Everybody nearby sees it at once, and you can go on walking.",
    asks: ["wave to somebody", "emote", "emotes", "quick chat", "wave hello", "say hello", "say follow me", "say thank you", "gesture", "how do i sit down", "how do i laugh", "quick messages", "say goodbye", "bubble buttons"],
  },
  {
    id: "play-with-a-friend", question: "Can I play with a friend?", presses: [read("who-is-here"), read("say-in-passing"), read("choose-plot")],
    answer: "Yes. There is only one town, so whoever opens the page is in it already. Press the green dot at the top, send your friend the link, and once they have made a character they stand in that list. Press “Join” beside their name, and yours runs over to them. You see each other walk, wave and dance as it happens.",
    asks: ["invite a friend", "play with my brother", "play with my sister", "find my friend", "how do i find my friend", "is my friend here", "my friend is playing too", "join my friend", "share a link", "same server", "send an invite", "play with my family", "private room", "can we play together", "meet my friend in the town"],
  },
  {
    id: "about-somebody", question: "How do I find out about somebody?", presses: [open("gossip"), open("history")],
    answer: "Press them and look at what there is to know: their job, what they want most, their friends, whom they cannot stand and what they did lately. Pressing a house shows who lives in it. For everything that is not true, there is the gossip.",
    asks: ["look somebody up", "profile", "information about a person", "who is that", "who is this person", "what is their name", "who lives in that house", "whose house is this", "see their friends", "is somebody married", "facts about somebody", "about them", "what do they want", "somebody's profile"],
  },
  {
    id: "left-in-peace", question: "Why does somebody not want to play any more?", presses: [read("others-to-mine")],
    answer: "Because you have been at it for a while. After a few things in ten minutes with the same person’s character, that character is left in peace, and yours has to find somebody else. It wears off by itself. It protects yours in the same way.",
    asks: ["enough for now", "they need a minute", "why will they not let me", "somebody is ignoring me", "they walk away", "i will find somebody else", "too many times", "can i do it again", "why can i not hug them again", "limit", "cooldown", "spam", "somebody keeps hitting me", "somebody is annoying me", "somebody is bothering me", "bully"],
  },
  {
    id: "others-to-mine", question: "What can others do to my character?", presses: [read("others-cannot"), read("left-in-peace")],
    answer: "What you can do to theirs: hug them, race them, throw a pie at them, put a present in their free hands. Nothing lasting comes of it without your yes, except that a friend can stop being one. And nobody can keep at it, because after a few times your character is left in peace.",
    asks: ["can people hurt my character", "somebody punched me", "why did somebody hit me", "can somebody attack me", "somebody threw a pie at me", "can others control my character", "what can other players do to me", "why is somebody riding on me", "why am i holding something", "who gave me this", "why did somebody hug me", "what happens to my character", "somebody is fighting me"],
  },
  {
    id: "nobody-about", question: "Where is everybody?", presses: [read("follow-the-action"), read("the-square"), read("what-time-is-it")],
    answer: "Try Main Street and the square, where everybody turns up sooner or later. By day most people are in and out of work. At night nearly all of them are in bed, apart from the night owls, and it is worth meeting those.",
    asks: ["there is nobody here", "the town is empty", "nobody around", "it is empty", "no people", "where are all the people", "why is nobody outside", "lonely", "deserted", "dead town", "nobody is awake", "nobody to play with", "where did everybody go", "everybody is gone"],
  },
];
