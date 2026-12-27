import { GARMENTS, HATS, MOST_GARMENTS, SPECIES } from "../../../town/src/look.ts";
import { TO_BE_OWNED } from "../../../town/src/shop.ts";
import { HOUSE_STYLES, LONGEST_SIGN, YARDS } from "../../../town/src/house.ts";
import { HOURS, LONGEST_NAME } from "../../../town/src/making.ts";
import { open, read, type Written } from "../guide.ts";

const KINDS = SPECIES.filter((one) => one !== "thing");
/** 27 is three in the morning. */
const bedtime = (hour: number) => (hour > 24 ? `${hour - 24} in the morning` : `${hour - 12} in the evening`);
const [EARLY, ORDINARY, LATE] = [HOURS["early bird"], HOURS.ordinary, HOURS["night owl"]];

export const CHARACTER: readonly Written[] = [
  {
    id: "make-character", question: "How do I make a character?", presses: [read("which-animals"), read("second-character"), read("name-refused")],
    answer: "The first card has somebody ready to move in, and “Somebody else” brings another. To see to it yourself, press “Make your own” and go through it from left to right: kind, body, colours, face, clothes, house and a bit of a life. If you cannot decide, “Surprise me” makes somebody up, as often as you like. At the end there is a passport to look over, and then they move in.",
    asks: ["create a character", "new character", "make a person", "make somebody", "create an avatar", "build a character", "how do i get a character", "design a character", "make my own guy", "move in", "join the town", "how do i join", "surprise me", "random character", "character maker", "become part of the town"],
  },
  {
    id: "change-clothes", question: "How do I change clothes?", presses: [open("clothes"), read("what-to-wear")],
    answer: "Open your clothes, put on whatever you like, and press the button to put it on for real. It costs nothing and can be done as often as you please. Hair, colours, face and size are in the same place.",
    asks: ["change my outfit", "dress up", "wear something", "put on a hat", "get dressed", "change my look", "change my hair", "customise", "customize my character", "new clothes", "wardrobe", "take off my hat", "change colour", "change color", "edit my character", "how do i look different", "get a beard", "wear glasses", "change skin", "change how i look", "different clothes", "appearance", "costume"],
  },
  {
    id: "what-to-wear", question: "What is there to wear?", presses: [open("clothes")],
    answer: `${HATS.length - 1} kinds of hat, ${GARMENTS.length - TO_BE_OWNED.size} kinds of clothes and up to ${MOST_GARMENTS} of those at once. Each thing takes any colour you like, and shirts come with patterns. A tutu goes with a jetpack. Nobody here will tell you otherwise.`,
    asks: ["how many hats", "hats", "which clothes are there", "cape", "crown", "wings", "jetpack", "dress", "sunglasses", "do clothes cost money", "buy clothes", "clothes shop", "unlock clothes", "how many things can i wear", "tutu", "patterns", "armour", "wizard hat"],
  },
  {
    id: "be-taller", question: "Can I be taller, or rounder?", presses: [open("clothes")],
    answer: "Yes, and back again. Height, belly, head, legs, arms and ears each have a slider, next to the clothes. The shortest fits in a hat, and the tallest is mistaken for a lamp post.",
    asks: ["change my height", "make me tall", "make me small", "be smaller", "be bigger", "long legs", "big head", "body shape", "make me fat", "make me thin", "size", "big ears", "grow", "giant", "tiny"],
  },
  {
    id: "which-animals", question: "What can I be?", presses: [read("change-animal"), read("make-character")],
    answer: `A ${KINDS.slice(0, -1).join(", ")} or ${KINDS.at(-1)}. Choose with some care: hair and hats come and go, but what you are stays for good.`,
    asks: ["which animals are there", "can i be a cat", "can i be a dog", "can i be a robot", "can i be a dinosaur", "be an animal", "kinds of characters", "species", "can i be a girl", "can i be a boy", "can i be a unicorn", "types of character", "what kinds are there", "be an alien", "be a frog", "what creatures can i choose"],
  },
  {
    id: "change-animal", question: "Can I become something else?", presses: [open("clothes"), read("which-animals")],
    answer: "No. A bear stays a bear. Everything on the outside can change, though: colours, clothes, hair, size and face. With enough effort a bear can look very much like somebody else’s idea of a bear.",
    asks: ["change my species", "change my animal", "turn into a cat", "become a robot", "change from a cat to a dog", "transform", "i picked the wrong animal", "i want to be another animal", "switch animal", "be something else"],
  },
  {
    id: "change-name", question: "Can I change my name?", presses: [read("second-character"), read("name-refused")],
    answer: "No, the name stays for ever. That is what the passport at the end was about. By now the neighbours have learned it, and some of them needed a while.",
    asks: ["rename", "change the name", "rename my character", "i do not like my name", "new name", "edit name", "i misspelled my name", "typo in my name", "wrong name", "different name", "how do i rename", "nickname"],
  },
  {
    id: "second-character", question: "Can I have a second character?", presses: [read("change-clothes"), read("delete-account")],
    answer: "No. Everybody has one character and one house, for good. If you made one before you signed in and your account had one already, the town asks you which of them stays. If you are tired of how yours looks, change nearly everything about them.",
    asks: ["two characters", "another character", "more than one character", "new character instead", "start over", "restart", "reset my character", "begin again", "swap character", "delete and make a new one", "multiple characters", "can i make another one", "how many characters can i have", "alt account", "remake my character", "two houses", "2 houses", "can i have two houses", "a second house", "which one stays", "you live here already"],
  },
  {
    id: "name-refused", question: "Why can I not have that name?", presses: [read("who-checks-words"), read("make-character")],
    answer: `A name has up to ${LONGEST_NAME} letters, no numbers, and nobody else in town may have it. It also has to be fit for every age and must not be that of a famous person. The dice next to the field knows plenty that are free.`,
    asks: ["name is taken", "name not allowed", "my name was refused", "it does not accept my name", "invalid name", "name already exists", "somebody has that name already", "that is not for the street", "numbers in my name", "what names are allowed", "how long can a name be", "good name ideas", "name rejected", "why is my name wrong"],
  },
  {
    id: "forgot-my-character", question: "Why has the town forgotten my character?", presses: [read("what-signing-in-does"), read("on-another-device")],
    answer: "Without an account, it is a cookie in this browser that knows who you are. In another browser or a private window, nobody recognises you. If you had signed in, sign in again and they are there. If not, the character still lives in town, but nobody can prove they are yours.",
    asks: ["my character is gone", "my character disappeared", "i lost my character", "it asks me to make a character again", "character deleted", "get my character back", "restore my character", "recover my character", "i cleared my cookies", "private window", "incognito", "it does not remember me", "logged out", "my progress is gone", "my account is gone"],
  },
  {
    id: "on-another-device", question: "Can I use my character on another device?", presses: [read("what-signing-in-does")],
    answer: "Yes, once you have signed in. Sign in where the character was made, so that your account takes them along, and then sign in on the other device. If you made a second one there already, you choose which of them stays.",
    asks: ["other device", "on my phone and computer", "another computer", "new phone", "transfer my character", "move my character to my phone", "same character on two devices", "play on my ipad too", "sync", "share between devices", "switch device", "use it at school and at home"],
  },
  {
    id: "sleeping", question: "Why is my character asleep?", presses: [read("what-time-is-it"), { kind: "deed", id: "twist" }],
    answer: `Everybody keeps the hours they were given. An early bird is up from ${EARLY[0]} to ${bedtime(EARLY[1])}, ordinary people from ${ORDINARY[0]} to ${bedtime(ORDINARY[1])}, and a night owl from ${LATE[0]} until ${bedtime(LATE[1])}. Have them do something and they get up for it. They only go back to bed afterwards.`,
    asks: ["my character is sleeping", "wake up", "wake my character", "how do i wake them", "everybody is asleep", "is everyone sleeping", "bedtime", "when do they get up", "sleep schedule", "early bird", "night owl", "in bed", "why is my guy in bed", "change my hours", "why does he sleep"],
  },
  {
    id: "what-temper-does", question: "What does the temper do?", presses: [read("how-to-talk")],
    answer: "It decides how your character answers when somebody talks to them. A grumbler and an optimist can hear the same good morning and have very different days. It stays as you chose it, as tempers do.",
    asks: ["temper", "personality", "grumbler", "optimist", "voice", "mood of my character", "change my personality", "what is a stickler", "character traits", "why is my character grumpy", "dreamer", "romantic", "worrier"],
  },
  {
    id: "job-and-want", question: "What are the job and the wish good for?", presses: [read("about-somebody"), { kind: "deed", id: "wish" }],
    answer: "They are who you are when somebody looks you up. The job stands under your name, and what you want most comes out at the fountain, for one coin. Neither has to make sense, and neither changes later.",
    asks: ["job", "what does my job do", "change my job", "get a job", "what does my character want", "occupation", "work", "career", "do i have to work", "do i get paid for my job", "wants most", "salary", "profession"],
  },
  {
    id: "change-the-house", question: "How do I change my house?", presses: [open("house"), read("put-up-a-sign")],
    answer: `Open your house and pick again, as often as you like and for nothing. There are ${HOUSE_STYLES.length} kinds, among them a castle, a teapot and a boot, and ${YARDS.length - 1} things for the yard. Walls, roof, door and trim take any colour.`,
    asks: ["paint my house", "build a house", "new house", "house colour", "change the roof", "my garden", "yard", "castle", "treehouse", "mushroom house", "design my home", "make my house bigger", "upgrade my house", "gnomes", "flamingos", "redecorate", "house style", "igloo", "front yard"],
  },
  {
    id: "put-up-a-sign", question: "How do I put up a sign?", presses: [open("house"), read("who-checks-words")],
    answer: `Open your house and type it under “Sign over the door”. It has room for ${LONGEST_SIGN} letters, which is enough for SOUP. Because everybody can read it, a sign of your own is looked over first. Leave it empty, and the sign comes down.`,
    asks: ["sign on my house", "write on my house", "name of my house", "sign over the door", "text on the house", "open a shop", "have my own shop", "remove the sign", "change my sign", "my sign was refused", "shop sign", "label my house"],
  },
  {
    id: "choose-plot", question: "Can I choose where I live?", presses: [open("map"), read("street-names")],
    answer: "While you make your character, yes: pick any free plot on the map or in the house step. Once they have moved in, the address stays. Without a wish of your own you get a free plot near other people.",
    asks: ["pick a plot", "choose my address", "move house", "move to another street", "change my address", "where will i live", "live next to my friend", "live next door", "free plots", "relocate", "choose my street", "where can i build", "buy land", "change where i live"],
  },
];
