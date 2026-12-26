import { read, type Written } from "../guide.ts";

export const SAFETY: readonly Written[] = [
  {
    id: "safe-for-children", question: "Is it safe for children?", presses: [read("type-messages"), read("who-checks-words"), read("report-somebody")],
    answer: "It is made to be. Nobody can write messages to anybody, there is no real money, and every name and sign that is typed is checked before the street sees it. Fights end in a handshake. The one rule worth telling a child is not to use their full real name.",
    asks: ["kids", "children", "is it safe", "safe for kids", "age", "how old do i have to be", "age limit", "parents", "can my child play", "my daughter plays this", "my son plays this", "is there violence", "family friendly", "inappropriate", "parental controls", "is it for kids", "am i too old for this", "school"],
  },
  {
    id: "who-checks-words", question: "Who checks what people type?", presses: [read("name-refused"), read("is-there-ai"), read("report-somebody")],
    answer: "First a list of words that have no business here, then a model that decides whether it is fit for every age. Names, jobs, what somebody wants most and signs all go through it. Whatever you pick from the ready-made ones needs no check.",
    asks: ["moderation", "are names checked", "bad words", "swear words", "rude names", "word filter", "censorship", "why was my sign refused", "who reads my sign", "is it moderated", "profanity", "why is my job not allowed", "it is still checking my name"],
  },
  {
    id: "others-cannot", question: "What can others not do to my character?", presses: [read("others-to-mine"), read("lose-coins")],
    answer: "They cannot change the name, the clothes or the house, spend the coins, or set your character to doing something for good. They cannot marry or befriend them without your yes. What they can do is over in a minute.",
    asks: ["can somebody steal my character", "can somebody change my clothes", "can others delete my character", "can somebody take over my character", "protect my character", "can somebody change my house", "is my character safe", "can somebody marry me without asking", "keep people away", "block somebody", "turn off other people", "leave me alone", "can they rename me"],
  },
  {
    id: "report-somebody", question: "How do I report somebody?", presses: [read("contact"), read("left-in-peace")],
    answer: "Write to us on the contact page and say who it is and what is wrong, such as a name or a sign that should not be there. A character that does not belong on a street for everybody has to leave. If somebody only keeps throwing pies, your character is left in peace by itself after a few.",
    asks: ["report", "report a player", "report a name", "rude sign", "bad name", "somebody has a rude name", "offensive", "complain", "complaint", "ban somebody", "somebody is being mean", "harassment", "bullying", "that name is not nice", "flag"],
  },
  {
    id: "contact", question: "How do I reach you?", presses: [read("report-somebody"), read("black-screen")],
    answer: "Press the magnifying glass and choose “Write to us” at the bottom, or add /contact to the address of the town. Leave an email address if you would like an answer.",
    asks: ["contact", "contact us", "support", "customer service", "email you", "write to you", "talk to a human", "send feedback", "feedback", "i have an idea", "suggest something", "request a feature", "ask you something", "this did not help", "my question is not here", "speak to somebody real", "get in touch", "thank you"],
  },
  {
    id: "what-is-stored", question: "What do you store about me?", presses: [read("about-cookies"), read("who-can-see-me"), read("delete-account")],
    answer: "Your character, what happens to them, and roughly how long you watch each day, which is kept for 60 days. Your internet address is not kept, only an unreadable code made from it that stops people from overdoing things. With an account there is your email address as well. If the page breaks, we get a report of what went wrong, in which browser and in roughly which city, but not whose. Your browser itself keeps a cookie, whether the sound is off, and a half-made character.",
    asks: ["privacy", "data", "my data", "personal data", "what do you know about me", "gdpr", "do you track me", "tracking", "do you sell my data", "ip address", "privacy policy", "what information do you collect", "are you spying on me", "is my data safe", "analytics"],
  },
  {
    id: "about-cookies", question: "What is the cookie for?", presses: [read("forgot-my-character"), read("what-signing-in-does")],
    answer: "It is how this browser proves that your character is yours. You only get it once you have one, and it lasts for more than a year after your last visit. If your browser refuses it, the town says so, and then signing in is the way to keep your character.",
    asks: ["cookie", "cookies", "do you use cookies", "cookie settings", "i block cookies", "can i delete the cookie", "refuse cookies", "keeps no cookies", "accept cookies", "what happens if i clear my cookies", "how long do you remember me", "browser data", "is there a real cookie"],
  },
  {
    id: "what-signing-in-does", question: "What does signing in do?", presses: [read("on-another-device"), read("delete-account")],
    answer: "It ties your character to you instead of to one browser. After that they are there wherever you sign in, and you can clear your cookies without a farewell. It costs nothing, and nobody in town can see that you did.",
    asks: ["sign in", "log in", "login", "how do i sign in", "sign up", "why should i sign in", "keep my character", "make sure i do not lose my character", "save my character", "back up", "link my account", "account", "how do i log in", "i live here already", "where is the sign in button", "sign out", "log out"],
  },
  {
    id: "delete-account", question: "How do I delete everything?", presses: [read("what-signing-in-does"), read("contact")],
    answer: "Sign in, press the magnifying glass, choose “Your account” at the bottom and there “Delete everything I’ve made”. It removes your character and your messages to us, for good, and nobody can bring them back. What the town remembers of your character is cleared away soon after, and only the sign-in itself stays. If you never signed in, do it once first, so that the character is yours to delete.",
    asks: ["delete my account", "delete my character", "remove my character", "delete my data", "close my account", "erase everything", "how do i delete it", "get rid of my character", "leave for good", "right to be forgotten", "remove me from the town", "unregister", "kill my character", "move out", "delete account"],
  },
  {
    id: "who-can-see-me", question: "Who can see what I do?", presses: [read("what-is-stored"), read("one-town")],
    answer: "Everybody sees your character: the name, the job, the house and what they get up to. Nobody sees who you are, your email address or where you live. While you only watch, you are one more in a number.",
    asks: ["am i anonymous", "can people see my name", "can people see my email", "do they know who i am", "is my name public", "can anybody see me", "who is watching", "how many people are watching", "is it public", "hide my character", "be invisible", "private", "can somebody find out where i live", "secret account", "do they know i am watching"],
  },
];
