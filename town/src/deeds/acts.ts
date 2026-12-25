/** Small acts for one: a movement or two, often with a thing, and something said about it. */
import { keepsake, type Keepsake } from "../keepsakes.ts";
import type { Deed } from "./deed.ts";

interface Act {
  readonly id: string; readonly label: string; readonly about: string; readonly words: readonly string[];
  readonly title: string; /** As it follows their name. */ readonly did: string; readonly things?: readonly Keepsake[];
  /** One of them is said, with its mood in front. */ readonly lines: readonly string[];
  /** In the short form of `play.ts`, with their id and what they say. */ readonly play: (me: string, says: string) => string;
}
const ACTED: readonly Act[] = [
  {
    id: "read", label: "Read a book", about: "The end is torn out. It always is.", words: ["read", "read a book", "reading", "book", "story book", "novel"],
    title: "Chapter one", did: "read a whole book standing up", lines: ["shocked: It was the butler. It was the spoon and the butler.", "sad: Somebody has torn out the end.", "proud: I only skipped the words."],
    play: (me, says) => `= ${me} read 2\n! ${me} exclamation\n${says}\n= ${me} read`,
  },
  {
    id: "write", label: "Write a poem", about: "It rhymes, if you say it quickly.", words: ["write", "write a poem", "poem", "poetry", "write a letter", "writing", "compose", "take notes"],
    title: "A poem", did: "wrote a poem and read it to a wall", lines: ["proud: The duck. The duck is round. It floats about.", "proud: Roses are red. I have run out of colours.", "delighted: Oh pavement. You are always under me."],
    play: (me, says) => `= ${me} write 3\n${says}\n= ${me} bow\n! ${me} sparks`,
  },
  {
    id: "paint", label: "Paint a picture", about: "Of what, we find out together.", words: ["paint", "paint a picture", "painting", "draw", "drawing", "art", "artist", "make art"],
    title: "Wet paint", did: "painted a picture of either a horse or a Tuesday", things: ["picture"], lines: ["proud: It is a horse. Turn it round.", "calm: It is not finished. Neither am I.", "proud: I call this one Wall."],
    play: (me, says) => `= ${me} paint 2\n+ picture pop-in\n* ${me} present proud\n${says}\n! picture sparks`,
  },
  {
    id: "toast", label: "Raise a glass", about: "Of lemonade, to everybody who is not listening.", words: ["toast", "raise a glass", "cheers", "make a toast", "propose a toast", "drink to", "raise a toast"],
    title: "To all of us", did: "raised a glass of lemonade to everybody", things: ["lemonade"], lines: ["delighted: To the pavement. It has always been there for us.", "happy: To whoever is hiding the biscuits.", "proud: To me. I could not have done it without me."],
    play: (me, says) => `$ ${me} lemonade\n${says}\n= ${me} toast\n! ${me} confetti`,
  },
  {
    id: "hammer", label: "Fix something", about: "It was not broken. It is now.", words: ["fix", "fix something", "repair", "mend", "hammer", "build", "diy", "bang", "make something"],
    title: "Nearly mended", did: "fixed a chair until there was no chair", things: ["chair"], lines: ["proud: There. It no longer wobbles.", "worried: It came like that.", "calm: That is how you make a stool."],
    play: (me, says) => `+ chair pop-in\n= ${me} hammer 4\n+ chair break\n* ${me} look-down shocked\n${says}`,
  },
  {
    id: "drink", label: "Drink tea", about: "Slowly, with one finger out.", words: ["drink tea", "tea", "cup of tea", "have tea", "sip", "coffee", "hot chocolate", "have a drink", "thirsty"],
    title: "Tea time", did: "had a cup of tea and would not be hurried", things: ["cup"], lines: ["calm: It is always four o'clock somewhere.", "happy: I can feel my ears again.", "worried: This is soup."],
    play: (me, says) => `$ ${me} cup\n= ${me} drink\n${says}\n= ${me} drink`,
  },
  {
    id: "snack", label: "Eat a pizza", about: "The first slice is for sharing. There is no first slice.", words: ["eat", "eat pizza", "pizza", "eat something", "snack", "have lunch", "lunch", "dinner", "hungry", "munch", "have a bite"],
    title: "Just a small one", did: "ate a pizza in seven bites and counted them", things: ["pizza"], lines: ["happy: That was the starter.", "tired: I may have to lie down on somebody.", "sly: What pizza?"],
    play: (me, says) => `$ ${me} pizza\n= ${me} eat-up 6\n$ ${me} nothing\n${says}`,
  },
  {
    id: "magic-trick", label: "Do a magic trick", about: "Nothing up either sleeve. That is usually the problem.", words: ["magic", "magic trick", "do magic", "abracadabra", "cast a spell", "conjure", "trick", "wizard", "hocus pocus"],
    title: "Nothing up my sleeve", did: "made an egg appear, and cannot make it go", things: ["magic-wand", "egg"], lines: ["shocked: It worked. It has never worked.", "proud: And now I make it vanish. Any moment.", "worried: It was meant to be a rabbit."],
    play: (me, says) => `$ ${me} magic-wand\n${me} sly: Watch my other hand.\n! ${me} smoke\n+ egg pop-in\n= ${me} tada\n+ egg grow\n${says}`,
  },
  {
    id: "ask-the-duck", label: "Ask a rubber duck", about: "It listens well and charges nothing.", words: ["ask the duck", "rubber duck", "duck", "advice", "get advice", "ask for help", "talk to a duck", "quack"],
    title: "A second opinion", did: "asked a rubber duck for advice and took it", things: ["rubber-duck"], lines: ["shocked: That is what my mother said.", "calm: It says to float.", "worried: It has gone quiet. That means yes."],
    play: (me, says) => `$ ${me} rubber-duck\n${me} worried: Be honest. What would you do?\n* ${me} nod calm\n${says}\n= ${me} bow`,
  },
  {
    id: "detective", label: "Play detective", about: "There is a clue on the pavement. It is the pavement.", words: ["detective", "investigate", "look for clues", "clue", "clues", "search", "spy", "solve a mystery", "mystery", "inspect"],
    title: "A clue", did: "looked for clues and found their own footprints", things: ["magnifying-glass"], lines: ["sly: Somebody has been standing here. It was me.", "shocked: A footprint. In my size. I am close.", "proud: The ant did it. It has six alibis."],
    play: (me, says) => `$ ${me} magnifying-glass\n@ ${me} left sneak\n= ${me} peer\n! ${me} question\n@ ${me} right sneak\n* ${me} look-down shocked\n${says}`,
  },
  {
    id: "phone-call", label: "Take a call", about: "It is for somebody else. It usually is.", words: ["phone", "call", "phone call", "telephone", "ring somebody", "answer the phone", "make a call", "prank call"],
    title: "Wrong number", did: "had a long talk with a wrong number", things: ["telephone"], lines: ["worried: It was me. I sound terrible.", "calm: Wrong number. We are having lunch on Friday.", "shocked: It is for the pigeon."],
    play: (me, says) => `$ ${me} telephone\n! ${me} exclamation\n${me} calm: Hello? Yes. No. Yes. Which one?\n* ${me} nod worried\n${says}`,
  },
  {
    id: "speech", label: "Make a speech", about: "Short, for a long one.", words: ["speech", "make a speech", "give a speech", "talk to everybody", "announce", "announcement", "address the town", "run for mayor", "microphone"],
    title: "A few words", did: "made a speech and voted for it", things: ["microphone"], lines: ["proud: I promise more of everything, and less of the rest.", "proud: I will be brief. That was it.", "delighted: Some of you know me. The others are lucky, too."],
    play: (me, says) => `$ ${me} microphone\n${me} calm: Is this on?\n${says}\n= ${me} bow\n! ${me} confetti`,
  },
  {
    id: "forecast", label: "Read the weather", about: "It is right about once a day.", words: ["forecast", "weather", "weather forecast", "predict the weather", "will it rain", "read the weather"],
    title: "And now the weather", did: "read out the weather from the look of a cloud", lines: ["proud: Today there will be weather. Bring a coat or do not.", "sly: Sunny, with a chance of soup.", "worried: That cloud is looking at me."],
    play: (me, says) => `* ${me} look-up calm\n* ${me} point proud\n${says}\n* ${me} shiver worried`,
  },
  {
    id: "trombone-solo", label: "Trombone solo", about: "Three notes, all of them the same one.", words: ["trombone", "play the trombone", "trumpet", "play an instrument", "brass", "horn", "sad trombone", "toot"],
    title: "Wah wah", did: "played the trombone until the windows shut", things: ["trombone"], lines: ["proud: That is the only one I know.", "sad: It was meant to be a happy one.", "tired: The rest of it is just breathing."],
    play: (me, says) => `$ ${me} trombone\n= ${me} conga 2\n! ${me} notes\n= ${me} elephant\n! ${me} notes\n${says}`,
  },
  {
    id: "walk-the-dog", label: "Walk an invisible dog", about: "Very well trained. You would never know it was there.", words: ["walk the dog", "invisible dog", "dog", "walk a dog", "pet", "puppy", "pet a dog", "imaginary friend"],
    title: "Good boy", did: "walked an invisible dog, or the other way round", lines: ["delighted: Good boy. Sit. He is sitting.", "worried: Has anybody seen my dog? Nobody? Me neither.", "tired: He has seen a cat. I have not."],
    play: (me, says) => `= ${me} pull-rope\n@ ${me} right run\n= ${me} pull-rope\n@ ${me} left run\n${says}\n= ${me} pat 2`,
  },
  {
    id: "slip", label: "Slip on a banana", about: "Everybody saw it coming but one.", words: ["slip", "banana", "slip on a banana", "banana peel", "banana skin", "slapstick", "fall down"],
    title: "Mind the banana", did: "found a banana with one foot", things: ["banana"], lines: ["tired: I meant to sit here.", "proud: The banana is fine. Thank you for asking.", "shocked: Who eats half a banana?"],
    play: (me, says) => `+ banana drop-in\n${me} proud: What a lovely day for a walk.\n@ ${me} banana walk\n* ${me} fall-over shocked\n! ${me} stars\n${says}`,
  },
  {
    id: "win-award", label: "Accept an award", about: "For what, nobody has said. Do not ask.", words: ["award", "accept an award", "win", "prize", "winner", "trophy", "thank everybody", "win a prize"],
    title: "And the winner is", did: "accepted an award they had brought along", things: ["trophy"], lines: ["proud: I would like to thank my elbows.", "delighted: I had no idea. I wrote this speech years ago.", "delighted: To everybody I beat. There was nobody. Thank you."],
    play: (me, says) => `$ ${me} trophy\n= ${me} swoon\n${says}\n= ${me} curtsy\n! ${me} confetti`,
  },
  {
    id: "balloon-ride", label: "Hold a balloon too long", about: "It goes up. So do you, a little.", words: ["float", "balloon", "fly", "hover", "balloon ride", "up in the air", "levitate", "drift away"],
    title: "Up and slightly away", did: "held on to a balloon for longer than one should", things: ["balloon"], lines: ["shocked: It said helium. I thought that was its name.", "delighted: I can see the tops of things.", "worried: Can somebody pull my shoes?"],
    play: (me, says) => `$ ${me} balloon\n* ${me} look-up happy\n~ ${me} float 2\n${says}\n* ${me} swim worried`,
  },
  {
    id: "big-idea", label: "Have a big idea", about: "Too big, in fact, for the usual head.", words: ["idea", "big idea", "big head", "be clever", "genius", "eureka", "invent", "invention", "brain"],
    title: "Eureka", did: "had an idea too big for their head", lines: ["delighted: Bread, but round. Why has nobody done it?", "proud: I know everything now. It is quite heavy.", "worried: It has gone. It was a good one."],
    play: (me, says) => `* ${me} think calm\n! ${me} question\n~ ${me} big-head 2\n! ${me} exclamation\n${says}\n= ${me} dizzy`,
  },
  {
    id: "double", label: "Be in several places", about: "There are chores. This should help, and does not.", words: ["copy myself", "clone", "clones", "twins", "double", "multiply", "duplicate", "be in two places", "copies"],
    title: "Which one", did: "was in several places at once, all of them here", lines: ["shocked: Which of us left the oven on?", "proud: At last, somebody I can talk to.", "worried: One of us has to do the dishes."],
    play: (me, says) => `${me} tired: If only there were more of me.\n~ ${me} copies 2\n* ${me} wave delighted\n${says}`,
  },
  {
    id: "be-huge", label: "Be enormous", about: "For a moment, and please mind the bakery.", words: ["grow", "giant", "huge", "enormous", "be huge", "get big", "be tall", "bigger", "grow tall", "be a giant"],
    title: "Mind the roofs", did: "was enormous for a moment and saw the top of everything", lines: ["delighted: I can see what you all keep on your roofs.", "worried: Sorry. Sorry. Was that yours?", "proud: Now who cannot reach the biscuits?"],
    play: (me, says) => `* ${me} look-up calm\n~ ${me} size 2\n${says}\n= ${me} stomp 2\n* ${me} look-down worried`,
  },
  {
    id: "be-tiny", label: "Be very small", about: "The ants say hello. They are taller now.", words: ["shrink", "tiny", "small", "little", "be tiny", "get small", "smaller", "miniature", "ant sized"],
    title: "Down here", did: "was very small for a moment and met an ant", lines: ["shocked: That ant has a face. A tired one.", "worried: Nobody step anywhere, please.", "delighted: One biscuit would last me until spring."],
    play: (me, says) => `~ ${me} size -2\n* ${me} look-up shocked\n${says}\n* ${me} jump worried`,
  },
  {
    id: "shake-snow", label: "Shake a snow globe", about: "It snows in there. Then it snows out here.", words: ["snow", "snow globe", "make it snow", "shake a snow globe", "winter", "snowflakes", "let it snow"],
    title: "Snow, by hand", did: "shook a snow globe, and it snowed on everybody", things: ["snow-globe"], lines: ["shocked: Is there somebody shaking us?", "worried: That was me. Sorry. Coats, everybody.", "delighted: There is a tiny me in it. They are waving."],
    play: (me, says) => `$ ${me} snow-globe\n= ${me} shiver 5\n% snow\n* ${me} look-up shocked\n${says}`,
  },
  {
    id: "water-cactus", label: "Water a cactus", about: "Once a year. Today is the day.", words: ["water", "water a cactus", "cactus", "water the plants", "water a plant", "gardening", "plants", "garden"],
    title: "Once a year", did: "watered a cactus and was thanked in its own way", things: ["watering-can", "potted-cactus"], lines: ["happy: He never says thank you. You can feel it, though.", "shocked: I hugged it. That was a mistake.", "calm: Same time next year, then."],
    play: (me, says) => `+ potted-cactus slide-in\n$ ${me} watering-can\n* ${me} work happy\n! potted-cactus splash\n+ potted-cactus grow\n${says}`,
  },
  {
    id: "claim-land", label: "Plant a flag", about: "This bit of pavement was free. It still is.", words: ["flag", "plant a flag", "claim", "claim land", "conquer", "explore", "explorer", "discover", "wave a flag"],
    title: "New land", did: "discovered a bit of pavement and named it after themselves", things: ["flag"], lines: ["proud: I name this land Mine. It has a drain.", "proud: One small step. I have small legs.", "sly: Everybody on this bit owes me a biscuit."],
    play: (me, says) => `* ${me} walk proud\n$ ${me} flag\n${says}\n= ${me} salute\n! ${me} fireworks`,
  },
  {
    id: "draw-door", label: "Draw a door", about: "With a pencil that size, it opens.", words: ["pencil", "giant pencil", "draw a door", "door", "sketch", "doodle", "scribble", "write big"],
    title: "Anybody in", did: "drew a door, knocked, and was not let in", things: ["giant-pencil", "door"], lines: ["sad: Nobody in. I drew them out.", "worried: Somebody said wait a minute.", "calm: I forgot to draw the key."],
    play: (me, says) => `$ ${me} giant-pencil\n= ${me} paint\n+ door pop-in\n= ${me} knock\n! door question\n${says}`,
  },
  {
    id: "ghost-hunt", label: "Hunt a ghost", about: "With a lantern, in broad daylight if need be.", words: ["ghost", "ghosts", "ghost hunt", "haunt", "haunted", "spooky", "lantern", "look for ghosts", "halloween"],
    title: "Who goes there", did: "hunted a ghost and was found by it", things: ["lantern"], lines: ["scared: It was right behind me. It was my coat.", "delighted: It says boo. It says it a lot.", "worried: I heard steps. They stopped when I did."],
    play: (me, says) => `$ ${me} lantern\n@ ${me} right sneak\n${me} worried: Is anybody there? Say no.\n! ${me} exclamation\n= ${me} shiver 5\n* ${me} jump scared\n${says}`,
  },
  {
    id: "bedtime", label: "Tuck in a teddy", about: "One of them is asleep in no time. It is not the bear.", words: ["teddy", "teddy bear", "bedtime", "tuck in", "lullaby", "good night", "goodnight", "cuddle a teddy"],
    title: "Good night, bear", did: "sang a teddy to sleep and went first", things: ["teddy-bear"], lines: ["tired: And the little bear lived happily ever. Ever.", "happy: Good night, bear. Mind the pavement.", "calm: He wants one more story. So do I."],
    play: (me, says) => `$ ${me} teddy-bear\n= ${me} sing\n${says}\n= ${me} yawn\n* ${me} sleep tired\n! ${me} zzz`,
  },
  {
    id: "taste-cheese", label: "Judge a cheese", about: "It gets a mark out of ten and a stern look.", words: ["cheese", "taste cheese", "judge cheese", "cheese tasting", "eat cheese", "critic"],
    title: "Out of ten", did: "gave a cheese six out of ten, to its face", things: ["wedge-of-cheese"], lines: ["proud: Six out of ten. The holes were the best part.", "shocked: It is older than me. It is wiser, too.", "calm: Notes of sock. Good sock."],
    play: (me, says) => `$ ${me} wedge-of-cheese\n= ${me} peer\n= ${me} eat-up 3\n* ${me} think calm\n${says}`,
  },
];
const acted = ({ id, label, about, words, title, did, things = [], lines, play }: Act): Deed => ({
  id, group: "moves", label, about, words, needs: "nobody",
  enact: ({ me, chance }) => ({ title, told: `${me.name} ${did}`, things: things.map(keepsake), play: play(me.id, `${me.id} ${chance.pick(lines)}`) }),
});

const BURIED = [
  ["key", "a key", "shocked: A key. Now I only need the rest of the house."], ["bottle", "a bottle", "worried: There is a map in it. It leads here."], ["egg", "an egg", "worried: Something is going to miss this."],
  ["rubber-chicken", "a rubber chicken", "delighted: The legend was true."], ["trophy", "a trophy", "proud: Second place. In digging."], ["telephone", "a telephone", "shocked: It is ringing."],
] as const satisfies readonly (readonly [Keepsake, string, string])[];
const DIG: Deed = {
  id: "dig", group: "moves", label: "Dig for treasure", about: "Somebody buried something here. It is never the same thing.", words: ["dig", "dig a hole", "dig for treasure", "treasure", "treasure hunt", "shovel", "spade", "bury", "pirate"], needs: "nobody",
  enact: ({ me, chance }) => { const [found, what, line] = chance.pick(BURIED); return { title: "Something down there", told: `${me.name} dug up the street and found ${what}`, things: [keepsake(found)], play: `= ${me.id} dig 3\n! ${me.id} exclamation\n$ ${me.id} ${found}\n! ${me.id} stars\n${me.id} ${line}` }; },
};
export const ACTS: readonly Deed[] = [...ACTED.map(acted), DIG];
