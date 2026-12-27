/** What there is to do at the things that stand about in town. */
import type { Piece, Thing } from "../../drawing/vocabulary.ts";
import { keepsake, type Keepsake } from "../keepsakes.ts";
import type { PlaceId } from "../places.ts";
import { coins, fact, holds, warmly, type Deed } from "./deed.ts";
import { FAR_OUT } from "./far-out.ts";
import { LATE_RISER } from "./late-riser.ts";
import { PLAYTHINGS } from "./playthings.ts";

const [LETTER, COIN] = [keepsake("letter"), keepsake("coin")];
const part = (color: Piece["color"], [width, height, depth]: readonly [number, number, number], y: number, shape: Piece["shape"] = "cylinder"): Piece => ({ shape, color, width, height, depth, x: 0, y, z: 0, facing: "up", tilt: 0, text: "" });
/** On a stick, and already on fire. */
const MARSHMALLOW: Thing = { id: "marshmallow", base: "custom", color: "natural", text: "", pieces: [part("brown", [0.04, 0.8, 0.04], 0), part("cream", [0.2, 0.22, 0.2], 0.74), part("orange", [0.18, 0.24, 0.18], 0.94, "cone")] };
/** Bought at a place and carried away. */
const bought = (id: string, place: PlaceId, price: number, one: Keepsake, what: string, label: string, about: string, words: readonly string[], lines: readonly string[]): Deed => ({
  id, group: "places", label, about, words, place, price, needs: "nobody",
  enact: ({ me, chance }) => ({ title: label, told: `${me.name} bought ${what}`, things: [keepsake(one)], leaves: [coins(me, -price), holds(me, keepsake(one))], play: `= ${me.id} offer\n$ ${me.id} ${one}\n! ${me.id} money\n${me.id} happy: ${chance.pick(lines)}` }),
});
export const AT_PLACES: readonly Deed[] = [
  {
    id: "withdraw", group: "places", label: "Take out money", about: "Pretend coins from the cash machine. It pays once an hour, and Kevin counts.", words: ["bank", "take out money", "get money", "withdraw", "withdraw money", "get funds", "get some funds", "take out funds", "cash", "atm", "cash machine", "money", "rob the bank"], place: "cash-machine", paysEvery: 3600, needs: "nobody",
    enact: ({ me, chance }) => { const by = Math.round(chance.between(8, 25)); return { title: "Cash", told: `${me.name} took ${by} coins out of the bank, and the bank was sad to see them go`, things: [keepsake("money-bag")], leaves: [coins(me, by)], play: `= ${me.id} knock 2\n! ${me.id} question\n$ ${me.id} money-bag\n! ${me.id} money\n${me.id} proud: ${chance.pick([`${by}. I have never been this rich.`, `${by} coins. Nobody run at me.`, "It gave me money. Nobody touch anything."])}` }; },
  },
  bought("ice", "ices", 3, "ice-cream", "an ice", "Buy an ice", "Three coins. It keeps for as long as you hold it.", ["ice cream", "buy an ice", "buy ice cream", "get ice cream", "eat ice cream", "icecream"], ["One of each, on top of each other.", "It is looking at me.", "Do not talk to me until it is gone."]),
  bought("pie-to-go", "pies", 4, "pie", "a pie", "Buy a pie", "Four coins. Throwing it is extra.", ["buy a pie", "buy pie", "eat pie", "get food", "buy food"], ["Still warm. So am I.", "I asked what was in it. She said pie."]),
  bought("lemonade", "lemonade", 1, "lemonade", "a lemonade", "Buy lemonade", "One coin, until Dot sees how thirsty you look.", ["lemonade", "buy lemonade", "drink lemonade", "get a drink", "drink"], ["The price went up while I was paying.", "It is mostly lemon.", "She kept the change and the coin."]),
  bought("bouquet", "flowers", 5, "bouquet", "a bunch of flowers", "Buy flowers", "Five coins. Give them to somebody, or be seen with them.", ["buy flowers", "get flowers", "flowers", "bouquet", "roses"], ["They are for somebody. I will find out who.", "The bee was free."]),
  {
    id: "wish", group: "places", label: "Toss a coin", about: "One coin into the fountain. Sometimes it throws more back.", words: ["toss a coin", "make a wish", "throw a coin", "fountain", "wish"], place: "fountain", price: 1, needs: "nobody",
    enact: ({ me, chance }) => { const back = chance.roll() < 0.2 ? 12 : 0; return { title: "A wish", told: back ? `${me.name} threw a coin into the fountain and it threw twelve back` : `${me.name} wished ${me.want.startsWith("to ") ? "" : "for "}${me.want} and paid a coin for it`, things: [COIN], leaves: [coins(me, back - 1)], play: `$ ${me.id} coin\n* ${me.id} think happy\n= ${me.id} throw\n$ ${me.id} nothing\n! ${me.id} splash\n${back ? `! ${me.id} money\n${me.id} shocked: It threw them back. With interest.` : `${me.id} calm: ${chance.pick(["I cannot say, or it will not happen.", "It was a small one, to start with."])}`}` }; },
  },
  {
    id: "busk", group: "places", label: "Play the bandstand", about: "People throw coins, if only to help.", words: ["busk", "perform", "play music", "concert", "play the bandstand", "put on a show", "stage", "bandstand"], place: "bandstand", paysEvery: 300, needs: "nobody",
    enact: ({ me, chance }) => { const by = Math.round(chance.between(2, 8)); return { title: "Live tonight", told: `${me.name} played the bandstand and was given ${by} coins, one of them a button`, leaves: [coins(me, by), fact(me, "Has played the bandstand.")], play: `= ${me.id} strum 4\n! ${me.id} notes\n= ${me.id} sing 3\n= ${me.id} air-guitar 2\n! ${me.id} money\n= ${me.id} bow` }; },
  },
  { id: "bounce", group: "places", label: "Trampoline", about: "Higher than is strictly allowed.", words: ["trampoline", "bounce", "bounces"], place: "trampoline", needs: "nobody", enact: ({ me, chance }) => ({ title: "Up", told: `${me.name} bounced high enough to see over the bakery`, play: `= ${me.id} bounce 4\n= ${me.id} backflip 2\n! ${me.id} stars\n${me.id} delighted: ${chance.pick(["I can see my house.", "I saw the sea. It saw me."])}\n= ${me.id} bounce 2` }) },
  { id: "disco", group: "places", label: "Dance floor", about: "It lights up under whoever means it.", words: ["dance floor", "disco", "club", "nightclub"], place: "dance-floor", needs: "nobody", enact: ({ me, chance }) => ({ title: "Lights", told: `${me.name} had the dance floor to themselves`, play: `= ${me.id} ${chance.pick(["twist", "robot-dance", "conga"])} 4\n= ${me.id} spin 3\n! ${me.id} notes\n= ${me.id} ${chance.pick(["breakdance", "moonwalk", "worm"])} 2\n! ${me.id} confetti` }) },
  {
    id: "fish", group: "places", label: "Go fishing", about: "The pond has fish, boots and one crown.", words: ["fish", "go fishing", "fishing", "pond", "catch a fish"], place: "pond", needs: "nobody",
    enact: ({ me, chance }) => {
      const luck = chance.roll();
      const [caught, what, by, line] = luck < 0.06 ? ["crown", "a crown", 15, "It fits. It fits me."] as const : luck < 0.5 ? ["fish", "a fish", 3, "It is this big. You can see it is."] as const : luck < 0.75 ? ["bottle", "a bottle with a letter in it", 0, "It says to put it back."] as const : ["umbrella", "an umbrella", 0, "Somebody was fishing for me."] as const;
      return { title: "A bite", told: `${me.name} caught ${what} in the duck pond`, things: [keepsake(caught)], leaves: [holds(me, keepsake(caught)), ...(by ? [coins(me, by)] : []), ...(by > 10 ? [fact(me, "Fished the crown out of the pond.")] : [])], play: `= ${me.id} fish 3\n! ${me.id} exclamation\n= ${me.id} pull-rope 2\n! ${me.id} splash\n$ ${me.id} ${caught}\n${me.id} ${by ? "delighted" : "worried"}: ${line}` };
    },
  },
  { id: "campfire", group: "places", label: "Sit by the fire", about: "Good for stories, and for one side of you.", words: ["campfire", "sit by the fire", "fire", "tell a story", "warm up"], place: "campfire", needs: "nobody", enact: ({ me, chance }) => ({ title: "By the fire", told: `${me.name} told the fire a story and the fire crackled at the end`, play: `* ${me.id} sit happy\n${me.id} sly: ${chance.pick(["It was a night like this, only darker.", "And the sandwich was never seen again.", "Then the door opened. It was a window."])}\n! ${me.id} sparks\n* ${me.id} laugh delighted` }) },
  { id: "stargaze", group: "places", label: "Look through the telescope", about: "Lorna will ask what you saw.", words: ["telescope", "stargaze", "look at the stars", "look at the moon", "look at the sea", "stars"], place: "telescope", needs: "nobody", enact: ({ me, chance }) => ({ title: "Far away", told: `${me.name} looked through the telescope and something waved`, play: `= ${me.id} peer 2\n! ${me.id} question\n${me.id} shocked: ${chance.pick(["It waved.", "There is somebody on it.", "It is looking at us through one of these."])}\n= ${me.id} peer\n! ${me.id} stars` }) },
  { id: "photo", group: "places", label: "Have a picture taken", about: "Put your head through the hole. It suits everybody.", words: ["photo", "take a photo", "take a picture", "picture", "selfie", "take a selfie"], place: "photo-board", needs: "nobody", enact: ({ me, chance }) => ({ title: "Say cheese", told: `${me.name} had a picture taken and blinked`, play: `* ${me.id} present proud\n! ${me.id} sparks\n= ${me.id} catwalk\n! ${me.id} sparks\n${me.id} proud: ${chance.pick(["That is my good side. They both are.", "I blinked. Again, please."])}` }) },
  { id: "post", group: "places", label: "Fetch a letter", about: "There is one with your name on it, more or less.", words: ["get a letter", "post", "mail", "letter box", "read a letter", "collect post", "check mail"], place: "letter-box", needs: "nobody", enact: ({ me, chance }) => ({ title: "Something came", told: `${me.name} got a letter that was meant for next door`, things: [LETTER], leaves: [holds(me, LETTER)], play: `= ${me.id} peer\n$ ${me.id} letter\n= ${me.id} read 2\n${me.id} ${chance.pick(["shocked: It is from me.", "delighted: It says I have won. It does not say what.", "worried: It only says “stop”."])}` }) },
  { id: "rest", group: "places", label: "Sit on the bench", about: "It has heard everything.", words: ["sit", "sit down", "bench", "relax", "rest", "chill"], place: "bench", needs: "nobody", enact: ({ me }) => ({ title: "A sit down", told: `${me.name} sat on the bench until the bench got used to it`, play: `* ${me.id} sit calm\n* ${me.id} sit happy\n= ${me.id} yawn\n! ${me.id} zzz` }) },
  {
    id: "stone-account", group: "places", label: "Open an account for a stone", about: "The stone has no papers and a very good face.", words: ["open an account", "bank account", "stone", "save money"], place: "cash-machine", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "A new customer", told: `${me.name} opened an account for a stone, and the stone was given a better rate`, play: `= ${me.id} knock\n${me.id} calm: ${chance.pick(["This is my friend. They would like to save.", "It is for a stone. It is very steady."])}\n! ${me.id} question\n* ${me.id} nod happy\n${me.id} shocked: ${chance.pick(["It gets a better rate than me.", "They gave it a card. It has no hands."])}` }),
  },
  {
    id: "post-to-nobody", group: "places", label: "Post a letter to nobody", about: "Nobody always writes back.", words: ["post a letter", "send a letter", "letter to nobody", "write to nobody"], place: "letter-box", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Dear nobody", told: `${me.name} posted a letter to nobody, and nobody was pleased`, things: [LETTER], play: `$ ${me.id} letter\n= ${me.id} write 2\n= ${me.id} offer\n$ ${me.id} nothing\n! ${me.id} poof\n${me.id} ${chance.pick(["calm: Nobody will be so surprised.", "happy: I told nobody everything.", "shocked: There is an answer already. It says who."])}` }),
  },
  {
    id: "lemonade-recipe", group: "places", label: "Ask for the recipe", about: "It is a secret. It is also written on the back of the stand.", words: ["recipe", "lemonade recipe", "ask for the recipe", "secret recipe"], place: "lemonade", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "A secret", told: `${me.name} asked what is in the lemonade and was told not to ask that`, play: `${me.id} sly whisper: ${chance.pick(["What is in it? I will tell nobody.", "Is it lemons? Nod if it is lemons."])}\n= ${me.id} peer 2\n! ${me.id} exclamation\n${me.id} shocked: ${chance.pick(["It says water, twice.", "Step one: know somebody with a lemon.", "It only says “stir”."])}` }),
  },
  {
    id: "three-scoops", group: "places", label: "Three scoops on a dare", about: "Five coins. Nobody has ever got to the third.", words: ["three scoops", "big ice cream", "dare", "brain freeze"], place: "ices", price: 5, needs: "nobody",
    enact: ({ me, chance }) => ({ title: "On a dare", told: `${me.name} ate three scoops on a dare that nobody had made`, things: [keepsake("ice-cream")], leaves: [coins(me, -5)], play: `$ ${me.id} ice-cream\n= ${me.id} eat-up 3\n${me.id} proud: ${chance.pick(["Was that the second one?", "I cannot feel my hat."])}\n! ${me.id} exclamation\n~ ${me.id} big-head 2\n= ${me.id} shiver 2\n~ ${me.id} none\n${me.id} tired: ${chance.pick(["Worth it. Ask me again in an hour.", "The third one won."])}` }),
  },
  {
    id: "tuesday-pie", group: "places", label: "Try the Tuesday one", about: "Two coins, because it is not Tuesday. Nobody says which Tuesday.", words: ["tuesday pie", "old pie", "cheap pie", "try the tuesday one"], place: "pies", price: 2, needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Tuesday", told: `${me.name} ate the Tuesday pie and has gone a little Wednesday`, things: [keepsake("pie")], leaves: [coins(me, -2)], play: `$ ${me.id} pie\n= ${me.id} peer\n= ${me.id} eat-up 2\n$ ${me.id} nothing\n${me.id} ${chance.pick(["worried: It was looking forward to this.", "shocked: That was not a raisin.", "calm: It tastes of last week. I liked last week."])}\n= ${me.id} hiccup 2` }),
  },
  {
    id: "smell-the-flowers", group: "places", label: "Smell the flowers", about: "Free, unless you count the bee.", words: ["smell the flowers", "sniff", "smell"], place: "flowers", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Free of charge", told: `${me.name} smelled every flower and thanked them one by one`, play: `= ${me.id} peer 2\n${me.id} happy: ${chance.pick(["That one smells of Sunday.", "That one smells of feet. Nice feet."])}\n= ${me.id} sneeze\n! ${me.id} poof\n${me.id} worried: ${chance.pick(["That was the bee. I have met the bee.", "Sorry. They say that here as well."])}` }),
  },
  {
    id: "splash-about", group: "places", label: "Splash about", about: "Swimming in the fountain is not allowed. Swimming next to it is.", words: ["splash about", "bath", "get wet", "wash"], place: "fountain", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Wet", told: `${me.name} swam right round the fountain and only missed the water`, play: `= ${me.id} cannonball\n! ${me.id} splash\n${me.id} delighted: ${chance.pick(["I can swim! It is very dry in here.", "Four lengths. The water is further in."])}\n= ${me.id} air-swim 2\n! ${me.id} splash\n= ${me.id} shiver` }),
  },
  {
    id: "feed-the-goose", group: "places", label: "Feed the brass goose", about: "It is made of brass. It still eats first.", words: ["feed the goose", "brass goose", "feed the statue", "golden goose"], place: "fountain", needs: "nobody",
    enact: ({ me, chance }) => {
      const by = chance.roll() < 0.15 ? 3 : 0;
      return { title: "Bread for brass", told: by ? `${me.name} fed the brass goose and it laid three coins` : `${me.name} fed the brass goose, and the bread was gone when they looked again`, things: [keepsake("slice-of-toast")], leaves: by ? [coins(me, by)] : [], play: `$ ${me.id} slice-of-toast\n${me.id} happy: Here, goose.\n= ${me.id} throw\n$ ${me.id} nothing\n! ${me.id} question\n${by ? `! ${me.id} money\n${me.id} delighted: It paid. In coins.` : `${me.id} shocked: ${chance.pick(["It chewed.", "It winked. Brass does not wink.", "The bread is gone. So is the crust."])}`}` };
    },
  },
  {
    id: "conduct-the-square", group: "places", label: "Conduct the square", about: "Everybody plays along, most of them without knowing.", words: ["conduct the square", "conduct the pigeons"], place: "bandstand", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "From the top", told: `${me.name} conducted the fountain, two pigeons and somebody's cough`, play: `= ${me.id} conduct 2\n${me.id} proud: ${chance.pick(["And now the pigeons.", "Fountain, you are early."])}\n= ${me.id} conduct 3\n! ${me.id} notes\n= ${me.id} bow` }),
  },
  {
    id: "shadow-boxing", group: "places", label: "A round with your shadow", about: "It knows all your moves and is not even tired.", words: ["shadow boxing", "fight my shadow", "boxing ring", "box my shadow", "boxing match"], place: "ring", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Round one", told: `${me.name} went a round with their shadow and it was a draw`, play: `= ${me.id} guard\n= ${me.id} punch\n= ${me.id} dodge\n= ${me.id} uppercut\n= ${me.id} faint\n! ${me.id} stars\n${me.id} ${chance.pick(["tired: It fell over when I did. A draw.", "proud: It is lying down as well. I win."])}` }),
  },
  { id: "trampoline-flop", group: "places", label: "Land on your front", about: "On purpose, as far as anybody can prove.", words: ["land on your front", "trampoline trick", "flop"], place: "trampoline", needs: "nobody", enact: ({ me, chance }) => ({ title: "Flat", told: `${me.name} landed on their front and called it a trick`, play: `= ${me.id} bounce 2\n= ${me.id} belly-flop\n! ${me.id} poof\n${me.id} ${chance.pick(["proud: Nine out of ten. I moved my foot.", "calm: I meant that. All of it."])}\n= ${me.id} bounce 2\n= ${me.id} cannonball` }) },
  {
    id: "disco-together", group: "places", label: "Dance under the lights", about: "The floor lights up for two at once, and sulks for neither.", words: ["disco together", "dance under the lights", "dance floor together"], place: "dance-floor", needs: "somebody",
    enact: ({ me, them, chance }) => { const step = chance.pick(["floss", "twist", "disco-point"]); return { title: "Lights on", told: `${me.name} and ${them.name} danced until the floor asked for a rest`, feelings: warmly(me, them), play: `= ${me.id} ${step} 2\n= ${them.id} ${step} 2\n! ${them.id} notes\n${them.id} ${chance.pick(["delighted: The green one is mine.", "happy: Do not look at my feet. They are thinking."])}\n* everyone dance delighted\n! ${me.id} confetti` }; },
  },
  {
    id: "toast-something", group: "places", label: "Toast a marshmallow", about: "Golden outside, a small fire inside.", words: ["marshmallow", "toast a marshmallow", "toast something", "smores"], place: "campfire", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Nearly golden", told: `${me.name} toasted a marshmallow until it was a small sun`, things: [MARSHMALLOW], play: `$ ${me.id} marshmallow\n= ${me.id} offer 2\n! ${me.id} sparks\n${me.id} ${chance.pick(["shocked: It is on fire. It is lovely, but it is on fire.", "calm: Black on the outside. That is the flavour."])}\n= ${me.id} eat-up 2\n$ ${me.id} nothing\n${me.id} delighted: ${chance.pick(["Hot. Hot. Again.", "It is still talking in there."])}` }),
  },
  {
    id: "ghost-story", group: "places", label: "Tell a ghost story", about: "The ghost is usually standing behind you, waiting for its line.", words: ["ghost story", "scary story"], place: "campfire", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Behind you", told: `${me.name} told a ghost story and scared themselves out of it`, things: [keepsake("lantern")], play: `$ ${me.id} lantern\n${me.id} sly whisper: ${chance.pick(["It was a dark night. So dark it was tomorrow.", "And the door went creak. There was no door."])}\n! ${me.id} smoke\n${me.id} scared: ${chance.pick(["Who said boo? It was not me.", "The end. I have to go home now."])}\n* ${me.id} panic scared` }),
  },
  {
    id: "feed-the-ducks", group: "places", label: "Feed the ducks", about: "They have eaten already. They will not mention it.", words: ["feed the ducks", "ducks", "bread for the ducks"], place: "pond", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Second lunch", told: `${me.name} fed the ducks, who said it was their first meal today`, things: [keepsake("slice-of-toast")], play: `$ ${me.id} slice-of-toast\n= ${me.id} throw\n$ ${me.id} nothing\n! ${me.id} splash\n${me.id} ${chance.pick(["happy: One each. You have had yours.", "shocked: They asked for butter.", "worried: They know my name now."])}\n* ${me.id} wave happy` }),
  },
  {
    id: "paddle", group: "places", label: "Have a paddle", about: "Shoes off, or on, as the ducks prefer.", words: ["have a paddle", "wade", "paddle in the pond"], place: "pond", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Up to the ankles", told: `${me.name} had a paddle in the pond and came out with one more sock`, play: `= ${me.id} tiptoe 2\n! ${me.id} splash\n${me.id} ${chance.pick(["shocked: Cold. Cold. Cold. Lovely.", "worried: Something shook my toe. Politely."])}\n= ${me.id} air-swim 2\n! ${me.id} splash\n= ${me.id} shiver` }),
  },
  {
    id: "look-for-whales", group: "places", label: "Look for whales", about: "There is one, if you wait. It is looking for you as well.", words: ["whale", "whales", "look for whales", "whale watching", "sea monster"], place: "telescope", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Out at sea", told: `${me.name} looked for whales and found ${chance.pick(["a wave with ambitions", "one, reading", "an island that moved over"])}`, play: `= ${me.id} peer 2\n${me.id} calm: ${chance.pick(["That is a wave. That is also a wave.", "Come on. I have all afternoon."])}\n! ${me.id} exclamation\n${me.id} delighted: ${chance.pick(["There! It has a hat of birds.", "It blew at me. Hello, whale."])}\n* ${me.id} wave delighted` }),
  },
  {
    id: "chess-alone", group: "places", label: "Move one piece", about: "Somebody else moves the next one. Nobody has seen them do it.", words: ["move a piece", "checkmate", "move a chess piece"], place: "chess", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Your move", told: `${me.name} moved one piece, looked away, and it was their turn again`, play: `* ${me.id} think calm\n= ${me.id} offer\n${me.id} sly: ${chance.pick(["Horse to the corner with the crumbs.", "I have been planning that since breakfast."])}\n* ${me.id} look-up calm\n! ${me.id} question\n${me.id} shocked: ${chance.pick(["It has moved. Who moved?", "The queen has left the table."])}` }),
  },
  {
    id: "funny-face", group: "places", label: "Pull a funny face", about: "If the wind changes, that is your face now.", words: ["funny face", "pull a face", "silly face", "make a face"], place: "photo-board", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Hold still", told: `${me.name} pulled a face and the wind nearly changed`, play: `= ${me.id} chicken-dance\n! ${me.id} sparks\n~ ${me.id} big-head 3\n= ${me.id} evil-laugh\n! ${me.id} sparks\n~ ${me.id} none\n${me.id} ${chance.pick(["proud: That is the one for my passport.", "worried: Was that my usual face?"])}` }),
  },
  {
    id: "feed-the-pigeon", group: "places", label: "Feed the pigeon", about: "There is one pigeon. It has told the others.", words: ["feed the pigeon", "pigeon", "pigeons", "feed the birds", "birds"], place: "bench", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Just the one", told: `${me.name} fed one pigeon and is now known to all of them`, things: [keepsake("slice-of-toast")], play: `* ${me.id} sit happy\n$ ${me.id} slice-of-toast\n${me.id} happy sit: ${chance.pick(["Do not tell the others.", "This one is for you. So is that one."])}\n$ ${me.id} nothing\n! ${me.id} poof\n${me.id} shocked sit: ${chance.pick(["It told the others.", "It has brought a friend. And a plate."])}` }),
  },
  ...PLAYTHINGS,
  ...FAR_OUT,
  ...LATE_RISER,
];
