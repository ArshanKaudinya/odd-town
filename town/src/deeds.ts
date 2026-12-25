/** Everything somebody can have their own character do with one press or a few plain words. The town plays these by itself, so they cost nothing, start at once and are never refused. */
import type { Action, Mood, Thing } from "../../render/src/story-spec.ts";
import type { Chance } from "./chance.ts";
import { HOLDABLE, keepsake, keepsakeName, type Keepsake } from "./keepsakes.ts";
import { areFreeToPromise, bondBetween, lifeOf, promisedTo, type Habit, type Lasting, type Life, type Lives } from "./lives.ts";
import type { MoveName } from "./moves.ts";
import { placeCalled, type PlaceId } from "./places.ts";
import { shortName, type Resident } from "./residents.ts";
import { thing } from "./scenes/form.ts";
import type { Feeling } from "./town.ts";

export const GROUPS = { moves: "On your own", people: "With somebody", places: "Around town", hands: "In your hands" } as const;
export type Group = keyof typeof GROUPS;
interface Around { readonly me: Resident; readonly town: Lives & { readonly feelings: Readonly<Record<string, number>> }; readonly chance: Chance }
interface Between extends Around { readonly them: Resident; /** Somebody else plays them, so nobody can say yes on their behalf. */ readonly isSomebodys: boolean }
export interface Enacted {
  readonly title: string; readonly told: string; readonly whispers?: readonly string[]; readonly things?: readonly Thing[];
  /** In the short form of `play.ts`. */ readonly play: string;
  readonly feelings?: readonly Feeling[]; readonly leaves?: readonly Lasting[];
  /** It did not come to what was wanted, so it does not count as done. */ readonly isInVain?: true;
}
interface Described {
  readonly id: string; readonly group: Group; /** On a button. */ readonly label: string; /** What comes of it, for whoever looks it up. */ readonly about: string;
  /** How people ask for it in their own words. */ readonly words: readonly string[];
  readonly place?: PlaceId; /** Pretend money it takes. */ readonly price?: number; /** Seconds before it pays again. */ readonly paysEvery?: number;
}
export type Deed = Described & (
  | { readonly needs: "nobody"; readonly enact: (around: Around) => Enacted; /** Done for good, if they are to do it always. */ readonly habit?: Habit }
  | { readonly needs: "somebody"; readonly enact: (between: Between) => Enacted; /** The other one has to agree. */ readonly asks?: boolean; /** How it goes on once they have answered. */ readonly answered?: (between: Between, yes: boolean) => Enacted; /** Everybody comes to watch. */ readonly isFeast?: boolean }
);

const [RING, PIE, BOUQUET, LETTER, COIN] = (["ring", "pie", "bouquet", "letter", "coin"] as const).map(keepsake) as [Thing, Thing, Thing, Thing, Thing];
const warmly = (a: Resident, b: Resident, by = 1): Feeling[] => [{ who: a.id, about: b.id, by }, { who: b.id, about: a.id, by }];
const holds = (who: Resident, one?: Thing): Lasting => ({ kind: "holds", who: who.id, thing: one });
const coins = (who: Resident, by: number): Lasting => ({ kind: "coins", who: who.id, by });
const fact = (who: Resident, text: string): Lasting => ({ kind: "fact", who: who.id, text });

/** Movements people do by themselves: how often, what it is called, how it is told, and what everybody says to it. */
interface Turn { readonly move: MoveName; readonly times?: number; readonly label: string; readonly about: string; readonly did: string; readonly is: string; readonly words: readonly string[]; readonly burst?: string }
const TURNS: readonly Turn[] = [
  { move: "twist", times: 5, label: "Dance", about: "The one everybody knows, done as if nobody did.", did: "danced in the street", is: "is dancing", words: ["dance", "dances", "dancing", "boogie", "twist", "party", "bust a move"], burst: "notes" },
  { move: "breakdance", times: 2, label: "Breakdance", about: "Mostly on the floor. It is meant to be there.", did: "breakdanced on the bare pavement", is: "is breakdancing", words: ["breakdance", "break dance", "headspin"], burst: "stars" },
  { move: "moonwalk", times: 3, label: "Moonwalk", about: "Forwards, but the other way.", did: "moonwalked past everybody", is: "is moonwalking", words: ["moonwalk", "moon walk", "slide backwards"], burst: "sparks" },
  { move: "robot-dance", times: 3, label: "Do the robot", about: "Kevin watches this one very closely.", did: "did the robot", is: "is doing the robot", words: ["robot dance", "do the robot", "the robot"] },
  { move: "chicken-dance", times: 4, label: "Chicken dance", about: "There are elbows in it.", did: "did the chicken dance", is: "is doing the chicken dance", words: ["chicken dance", "chicken", "flap"], burst: "notes" },
  { move: "worm", times: 3, label: "The worm", about: "Along the ground and proud of it.", did: "did the worm", is: "is doing the worm", words: ["worm", "do the worm"] },
  { move: "headbang", times: 6, label: "Headbang", about: "To music only they can hear.", did: "headbanged at a lamp post", is: "is headbanging", words: ["headbang", "head bang", "rock out", "mosh"], burst: "notes" },
  { move: "air-guitar", times: 4, label: "Air guitar", about: "The solo goes on a while.", did: "played a guitar that was not there", is: "is playing air guitar", words: ["air guitar", "play guitar", "guitar solo", "guitar"], burst: "notes" },
  { move: "backflip", label: "Backflip", about: "Up, over, and usually down.", did: "did a backflip", is: "is doing backflips", words: ["backflip", "back flip", "flip", "somersault"], burst: "stars" },
  { move: "cartwheel", times: 2, label: "Cartwheel", about: "The quickest way to see everything upside down.", did: "cartwheeled along the street", is: "is cartwheeling", words: ["cartwheel", "cart wheel"] },
  { move: "handstand", label: "Handstand", about: "Coins may fall out. They are pretend.", did: "stood on their hands", is: "is standing on their hands", words: ["handstand", "hand stand", "stand on your hands", "upside down"] },
  { move: "karate", times: 3, label: "Karate", about: "Against the air. The air is losing.", did: "practised karate on the air", is: "is practising karate", words: ["karate", "kung fu", "martial arts", "ninja", "shadow box", "shadowbox"], burst: "sparks" },
  { move: "flex", times: 2, label: "Flex", about: "Both arms, and a look at each.", did: "flexed at nobody in particular", is: "is flexing", words: ["flex", "show off", "show muscles", "muscles"], burst: "sparks" },
  { move: "push-up", times: 4, label: "Push-ups", about: "Four. They will say it was forty.", did: "did push-ups and counted out loud", is: "is doing push-ups", words: ["push up", "pushup", "pushups", "work out", "workout", "exercise", "gym"] },
  { move: "star-jump", times: 5, label: "Star jumps", about: "Good for the heart and the neighbours.", did: "did star jumps", is: "is doing star jumps", words: ["star jump", "jumping jack", "jumping jacks", "jump", "jumps"] },
  { move: "yoga", label: "Yoga", about: "One leg, both eyes shut.", did: "did yoga in everybody's way", is: "is doing yoga", words: ["yoga", "meditate", "balance", "zen"] },
  { move: "spin", times: 3, label: "Spin", about: "Until the street goes round by itself.", did: "spun until the street went round", is: "is spinning", words: ["spin", "twirl", "pirouette", "turn around"], burst: "stars" },
  { move: "sing", times: 3, label: "Sing", about: "All of it, including the difficult part.", did: "sang to the whole street", is: "is singing", words: ["sing", "sings", "singing", "karaoke", "song"], burst: "notes" },
  { move: "bow", label: "Take a bow", about: "Whether or not there was a show.", did: "took a bow for no reason", is: "is bowing", words: ["bow", "take a bow", "curtsy"], burst: "confetti" },
  { move: "salute", label: "Salute", about: "Officer Stoop always salutes back.", did: "saluted a flower bed", is: "is saluting", words: ["salute"] },
  { move: "zombie", times: 3, label: "Zombie walk", about: "Slow, but they mean it.", did: "went about as a zombie", is: "is being a zombie", words: ["zombie", "act like a zombie"] },
  { move: "tiptoe", times: 3, label: "Tiptoe", about: "Nobody will notice. Everybody does.", did: "tiptoed about in plain sight", is: "is tiptoeing", words: ["tiptoe", "sneak", "sneaks", "creep"] },
  { move: "catwalk", times: 2, label: "Catwalk", about: "The pavement has never been worn so well.", did: "walked the pavement like a catwalk", is: "is on the catwalk", words: ["catwalk", "strut", "model", "pose", "runway"], burst: "sparks" },
  { move: "tantrum", times: 2, label: "Tantrum", about: "Fists, feet and the pavement.", did: "had a tantrum on the pavement", is: "is having a tantrum", words: ["tantrum", "scream", "rage"], burst: "anger" },
  { move: "faint", label: "Faint", about: "Backwards, with the back of a hand.", did: "fainted, beautifully", is: "keeps fainting", words: ["faint", "pass out", "collapse", "play dead"], burst: "stars" },
  { move: "facepalm", label: "Facepalm", about: "For when words would only help.", did: "could not believe it", is: "cannot believe it", words: ["facepalm", "face palm"] },
  { move: "yawn", label: "Yawn", about: "It is catching.", did: "yawned at the whole street", is: "is yawning", words: ["yawn", "stretch"], burst: "zzz" },
  { move: "juggle", times: 4, label: "Juggle", about: "Three eggs, and for now all three.", did: "juggled three eggs", is: "is juggling", words: ["juggle", "juggling"] },
];
const turned = ({ move, times = 1, label, about, did, is, words, burst }: Turn): Deed => ({
  id: move, group: "moves", label, about, words, needs: "nobody", habit: { told: is, move },
  enact: ({ me }) => ({ title: label, told: `${me.name} ${did}`, play: `= ${me.id} ${move} ${times}${burst ? `\n! ${me.id} ${burst}` : ""}` }),
});

/** What needs no more than a face and a hand. */
interface Gesture { readonly action: Action; readonly mood: Mood; readonly label: string; readonly about: string; readonly did: string; readonly is: string; readonly words: readonly string[] }
const GESTURES: readonly Gesture[] = [
  { action: "wave", mood: "happy", label: "Wave", about: "At everybody, to be on the safe side.", did: "waved at everybody", is: "is waving", words: ["wave", "say bye", "wave hello"] },
  { action: "cheer", mood: "delighted", label: "Cheer", about: "For whatever just happened.", did: "cheered for no reason given", is: "is cheering", words: ["cheer", "celebrate", "hooray", "woohoo"] },
  { action: "clap", mood: "delighted", label: "Clap", about: "Somebody has to start.", did: "clapped first", is: "is clapping", words: ["clap", "applaud", "applause"] },
  { action: "laugh", mood: "delighted", label: "Laugh", about: "At a joke from last week.", did: "laughed at something from last week", is: "is laughing", words: ["laugh", "giggle", "lol", "haha"] },
  { action: "cry", mood: "sad", label: "Cry", about: "Loudly, and then it is better.", did: "cried until it was better", is: "is crying", words: ["cry", "sob", "weep"] },
  { action: "sulk", mood: "sad", label: "Sulk", about: "Until somebody notices.", did: "sulked until somebody noticed", is: "is sulking", words: ["sulk", "pout", "be sad"] },
  { action: "shrug", mood: "calm", label: "Shrug", about: "Who knows. Not them.", did: "shrugged, and meant it", is: "is shrugging", words: ["shrug", "dunno", "whatever"] },
  { action: "think", mood: "calm", label: "Think", about: "You can nearly hear it.", did: "had a think in the middle of the street", is: "is thinking", words: ["think", "ponder", "wonder"] },
  { action: "sleep", mood: "tired", label: "Nap", about: "Right there on the pavement.", did: "had a nap on the pavement", is: "is having a nap", words: ["nap", "sleep", "go to sleep", "take a nap", "snooze"] },
  { action: "panic", mood: "scared", label: "Panic", about: "Arms up. The reason comes later.", did: "panicked before there was a reason", is: "is panicking", words: ["panic", "freak out", "scared"] },
];
const gestured = ({ action, mood, label, about, did, is, words }: Gesture): Deed => ({
  id: action, group: "moves", label, about, words, needs: "nobody", habit: { told: is, action, mood },
  enact: ({ me }) => ({ title: label, told: `${me.name} ${did}`, play: `* ${me.id} ${action} ${mood}\n* ${me.id} ${action} ${mood}` }),
});

const YES = ["Yes. Obviously yes.", "I thought you would never ask.", "Yes, and I have already told my mother.", "I will. Is that my size?"] as const;
const NO = ["That is very kind. No.", "I would rather stay as we are.", "I am married to my work.", "Ask me when I have had my tea."] as const;
const LANDED = ["I walked into that.", "I let you do that.", "My good side, too.", "Is it still on my face?"] as const;
const WON = ["Best of three?", "I have been practising.", "Nobody saw that but everybody.", "And that is only my left."] as const;
const accepted = ({ me, them, town, chance }: Between, isYes: boolean): Enacted => {
  const isFree = areFreeToPromise(town, me.id, them.id);
  return isYes && isFree ? {
    title: "Yes", told: `${them.name} said yes to ${me.name}, and everybody heard`, things: [RING], whispers: [`${them.name} asked first`, "the ring came out of a cracker"], feelings: warmly(me, them, 3), leaves: [{ kind: "bond", a: me.id, b: them.id, bond: "engaged" }, { kind: "answered", who: me.id, to: them.id }, fact(me, `Asked ${them.name} to marry them, and got a yes.`), fact(them, `Said yes to ${me.name}.`)],
    play: `$ ${me.id} ring\n= ${me.id} kneel ${them.id}\n= ${them.id} accept ${me.id}\n${them.id} delighted: ${chance.pick(YES)}\n/ ${me.id} ring ${them.id}\n= ${me.id} hug ${them.id}\n! ${me.id} hearts\n! ${them.id} fireworks`,
  } : {
    title: "Not today", told: `${me.name} asked ${them.name} for their hand and went home with their own`, things: [RING], whispers: [`${me.name} is keeping the ring for next week`, `${them.name} thought it was about parking`], feelings: [{ who: them.id, about: me.id, by: 1 }], leaves: [{ kind: "answered", who: me.id, to: them.id }, fact(me, `Asked ${them.name} to marry them. It was a no, but a kind one.`)],
    play: `$ ${me.id} ring\n= ${me.id} kneel ${them.id}\n* ${them.id} think worried\n${them.id} worried: ${isFree ? chance.pick(NO) : bondBetween(town, me.id, them.id)?.kind === "married" ? "We are married. I have the photographs." : promisedTo(town, them.id) ? "I am promised already." : "You are promised already."}\n= ${them.id} pat ${me.id} 2\n$ ${me.id} nothing\n* ${me.id} cry sad\n= ${me.id} faint`,
  };
};
const befriended = ({ me, them, chance }: Between, isYes: boolean): Enacted => (isYes ? {
  title: "Friends", told: `${me.name} and ${them.name} became friends, and shook on it`, feelings: warmly(me, them, 2), leaves: [{ kind: "bond", a: me.id, b: them.id, bond: "friends" }, { kind: "answered", who: me.id, to: them.id }, fact(me, `Is friends with ${them.name}.`), fact(them, `Is friends with ${me.name}.`)],
  play: `= ${me.id} handshake ${them.id} 3\n${them.id} delighted: ${chance.pick(["Friends, then.", "I will need your birthday.", "Good. I was running low."])}\n= ${them.id} high-five ${me.id}\n! ${me.id} hearts`,
} : { title: "Not yet", told: `${them.name} would like to know ${me.name} a little longer first`, leaves: [{ kind: "answered", who: me.id, to: them.id }], play: `= ${me.id} handshake ${them.id}\n${them.id} calm: ${chance.pick(["Let us start with neighbours.", "I have a full set at the moment."])}\n= ${them.id} pat ${me.id} 2` });
const feltBy = ({ town: { feelings }, me, them }: Between) => feelings[`${them.id}>${me.id}`] ?? 0;
/** The first twelve and the newcomers make up their own minds, and it helps to have been kind to them. */
const saysYes = (between: Between, to: number) => between.chance.roll() < to + feltBy(between) * 0.14;

const PEOPLE: readonly Deed[] = [
  {
    id: "fight", group: "people", label: "Throw hands", about: "Fists, a cloud of dust, and a handshake. Nobody is ever really hurt.", needs: "somebody",
    words: ["fight", "fights", "throw hands", "throw a punch", "punch", "punches", "beat up", "brawl", "attack", "battle", "hit", "slap", "kick", "wrestle", "duel", "square up", "fist fight"],
    enact: ({ me, them, chance }) => {
      const [winner, loser] = chance.roll() < 0.5 ? [me, them] : [them, me];
      return {
        title: `${shortName(me.name)} against ${shortName(them.name)}`, told: `${me.name} and ${them.name} threw hands, and ${winner.name} won by about an inch`, whispers: [`${loser.name} was fighting a bee`, `it was about a parking space for a hat`],
        feelings: [{ who: me.id, about: them.id, by: -1 }, { who: them.id, about: me.id, by: -1 }], leaves: [fact(winner, `Beat ${loser.name} in a fair fight.`)],
        play: `= ${me.id} guard\n${me.id} angry: ${chance.pick(["Put them up.", "You and me. Here. Now.", "This has been coming since breakfast."])}\n= ${me.id} punch ${them.id}\n! ${them.id} stars\n= ${them.id} uppercut ${me.id}\n= ${me.id} dodge\n= ${me.id} kick ${them.id}\n# ${me.id} ${them.id}\n= ${winner.id} punch ${loser.id}\n! ${loser.id} stars\n* ${loser.id} fall-over tired\n= ${winner.id} flex 2\n${loser.id} tired: ${chance.pick(LANDED)}\n${winner.id} proud: ${chance.pick(WON)}`,
      };
    },
  },
  {
    id: "high-five", group: "people", label: "High five", about: "Look at the elbow and it always lands.", words: ["high five", "highfive", "five"], needs: "somebody",
    enact: ({ me, them }) => ({ title: "High five", told: `${me.name} and ${them.name} got a high five right the first time`, feelings: warmly(me, them), play: `= ${me.id} high-five ${them.id}\n! ${them.id} sparks\n= ${them.id} spin` }),
  },
  {
    id: "hug", group: "people", label: "Hug", about: "Long enough to be noticed.", words: ["hug", "hugs", "cuddle", "embrace"], needs: "somebody",
    enact: ({ me, them, chance }) => ({ title: "A hug", told: `${me.name} hugged ${them.name} for longer than was planned`, feelings: warmly(me, them), play: `= ${me.id} hug ${them.id}\n! ${them.id} hearts\n${them.id} happy: ${chance.pick(["I needed that.", "You can let go now. Or not.", "You smell of biscuits.", "Is this for me?"])}` }),
  },
  {
    id: "handshake", group: "people", label: "Shake hands", about: "Firm, and three times.", words: ["shake hands", "handshake", "greet", "say hello", "say hi", "introduce"], needs: "somebody",
    enact: ({ me, them, chance }) => ({ title: "How do you do", told: `${me.name} shook hands with ${them.name}`, feelings: warmly(me, them), play: `= ${me.id} handshake ${them.id} 3\n${them.id} happy: ${chance.pick(["How do you do.", "A good firm one.", "I will not wash it."])}` }),
  },
  {
    id: "waltz", group: "people", label: "Dance together", about: "One of you leads. Nobody agrees on who.", words: ["dance together", "waltz", "slow dance", "tango", "dance with"], needs: "somebody",
    enact: ({ me, them, chance }) => ({ title: "One two three", told: `${me.name} and ${them.name} danced as if there had been music`, whispers: ["there was music, but only in one ear"], feelings: warmly(me, them), play: `= ${me.id} bow ${them.id}\n= ${me.id} waltz ${them.id} 3\n! ${me.id} notes\n${them.id} delighted: ${chance.pick(["You are standing on my foot. Stay there.", "Who is leading?", "Again, but with the lights off."])}` }),
  },
  {
    id: "piggyback", group: "people", label: "Ride on", about: "Up on their head and once round. They did not see it coming.", words: ["ride", "ride on", "piggyback", "piggyback ride", "sit on", "climb on", "carry me"], needs: "somebody",
    enact: ({ me, them, chance }) => ({ title: "Giddy up", told: `${me.name} rode ${them.name} once round and wants to go again`, whispers: [`${them.name} charges by the lap`], feelings: warmly(me, them), play: `@ ${me.id} ${them.id} sneak\n| ${me.id} ${them.id} run\n${me.id} delighted: ${chance.pick(["Faster. We close at five.", "Left. No, the other left.", "I can see my house from here."])}\n${them.id} ${chance.pick(["tired: Is somebody up there?", "worried: This is not what I meant by a lift.", "calm: That will be two coins."])}` }),
  },
  {
    id: "tickle", group: "people", label: "Tickle", about: "Even the fridge laughs.", words: ["tickle", "tickles"], needs: "somebody",
    enact: ({ me, them, chance }) => ({ title: "Not the ribs", told: `${me.name} tickled ${them.name} until it was official`, feelings: warmly(me, them), play: `@ ${me.id} ${them.id} sneak\n= ${me.id} tickle ${them.id} 3\n* ${them.id} laugh delighted\n${them.id} delighted: ${chance.pick(["Not the ribs.", "I have ribs?", "Stop. Carry on. Stop."])}` }),
  },
  {
    id: "arm-wrestle", group: "people", label: "Arm wrestle", about: "Elbows down. No standing up.", words: ["arm wrestle", "arm wrestling"], needs: "somebody",
    enact: ({ me, them, chance }) => {
      const [winner, loser] = chance.roll() < 0.5 ? [me, them] : [them, me];
      return { title: "Elbows down", told: `${winner.name} beat ${loser.name} at arm wrestling`, feelings: warmly(me, them), leaves: [fact(winner, `Beat ${loser.name} at arm wrestling.`)], play: `= ${me.id} arm-wrestle ${them.id} 2\n! ${winner.id} sparks\n= ${winner.id} flex 2\n${loser.id} worried: ${chance.pick(["That was my resting arm.", "I let go out of respect."])}` };
    },
  },
  {
    id: "pie", group: "people", label: "Throw a pie", about: "Straight in the face. It is a compliment here.", words: ["throw a pie", "pie", "throw cake", "throw a cake", "throw food", "food fight", "splat"], needs: "somebody",
    enact: ({ me, them, chance }) => ({ title: "Special delivery", told: `${me.name} threw a pie and ${them.name} was exactly where it went`, whispers: [`${them.name} ordered it`, "it was a very good pie"], things: [PIE], feelings: [{ who: them.id, about: me.id, by: -1 }], play: `$ ${me.id} pie\n* ${me.id} whisper sly\n& ${me.id} pie ${them.id}\n! ${them.id} splash\n* ${them.id} look-down shocked\n${them.id} calm: ${chance.pick(LANDED)}\n* ${me.id} laugh delighted` }),
  },
  {
    id: "give", group: "people", label: "Give a present", about: "Whatever you hold, or else flowers. Free hands keep it.", words: ["give a present", "give a gift", "give flowers", "give", "gift", "present", "bring flowers", "hand over"], needs: "somebody",
    enact: ({ me, them, town, chance }) => {
      const present = lifeOf(town, me.id).holds ?? BOUQUET;
      const what = present.id === BOUQUET.id ? "flowers" : `the ${keepsakeName(present.id)}`;
      return { title: "For you", told: `${me.name} gave ${them.name} ${what}`, things: [present], feelings: warmly(me, them, 2), leaves: [holds(me), ...(lifeOf(town, them.id).holds ? [] : [holds(them, present)])], play: `$ ${me.id} ${present.id}\n${me.id} happy: ${chance.pick(["This is for you.", "I saw it and thought of you.", "Do not open it. It is already open."])}\n/ ${me.id} ${present.id} ${them.id}\n! ${them.id} hearts\n${them.id} delighted: ${chance.pick(["For me? What did I do?", "I will put it where I can see it.", "Nobody has ever. Well. Once."])}` };
    },
  },
  {
    id: "serenade", group: "people", label: "Serenade", about: "Under a window, if there is one.", words: ["serenade", "sing to", "sing for"], needs: "somebody",
    enact: ({ me, them, chance }) => ({ title: "A song for one", told: `${me.name} sang to ${them.name} in front of everybody`, whispers: ["it rhymed twice"], feelings: warmly(me, them), play: `= ${me.id} strum 3\n= ${me.id} sing 3\n! ${me.id} notes\n${them.id} ${chance.pick(["delighted: Is there a second verse?", "worried: Please do not stop on my account.", "happy: That is my name you were singing."])}\n= ${them.id} swoon\n! ${them.id} hearts` }),
  },
  {
    id: "race", group: "people", label: "Race", about: "To the corner and back. The corner decides.", words: ["race", "races", "chase", "run against"], needs: "somebody",
    enact: ({ me, them, chance }) => {
      const [winner, loser] = chance.roll() < 0.5 ? [me, them] : [them, me];
      return { title: "On your marks", told: `${winner.name} beat ${loser.name} in a race to nowhere`, feelings: warmly(me, them), leaves: [fact(winner, `Won a race against ${loser.name}.`)], play: `${me.id} sly: To the corner and back.\n@ ${loser.id} round run\n@ ${winner.id} round run\n= ${winner.id} star-jump 3\n! ${winner.id} confetti\n* ${loser.id} fall-over tired\n${loser.id} tired: ${chance.pick(["I had something in my shoe. A foot.", "You started before me.", "I was winning until the end."])}` };
    },
  },
  {
    id: "secret", group: "people", label: "Tell a secret", about: "By this evening, everybody will know it slightly wrong.", words: ["tell a secret", "whisper", "gossip", "secret"], needs: "somebody",
    enact: ({ me, them, chance }) => {
      const secret = chance.pick(["has been feeding the clock tower", "keeps a second moustache at home", "is owed eleven biscuits by the mayor", "won the election by accident", "has never been able to whistle", "knows where the sandwich went"]);
      return { title: "Between us", told: `${me.name} told ${them.name} a secret about somebody who ${secret}`, whispers: [`it was ${me.name} who ${secret}`, `it was ${them.name} who ${secret}`, `everybody ${secret}`], feelings: warmly(me, them), play: `* ${me.id} whisper sly\n${me.id} sly: ${chance.pick(["Tell no one.", "You did not hear it from me.", "This stays on the pavement."])}\n* ${them.id} jump shocked\n${them.id} shocked: ${chance.pick(["No.", "The mayor?", "I will only tell two people."])}` };
    },
  },
  {
    id: "sorry", group: "people", label: "Say sorry", about: "It works better than people expect.", words: ["say sorry", "apologise", "apologize", "make up", "sorry"], needs: "somebody",
    enact: ({ me, them, chance }) => ({ title: "Sorry", told: `${me.name} said sorry to ${them.name}`, feelings: warmly(me, them, 2), play: `= ${me.id} bow ${them.id}\n${me.id} sad: I am sorry. For most of it.\n* ${them.id} think calm\n${them.id} ${chance.pick(["happy: I had forgotten. Now I remember. It is fine.", "calm: Accepted. In writing, please."])}\n= ${them.id} hug ${me.id}` }),
  },
  {
    id: "befriend", group: "people", label: "Become friends", about: "It has to be asked out loud. Whoever plays them gets to answer.", words: ["become friends", "befriend", "be friends", "make friends", "friend", "friends"], needs: "somebody", asks: true, answered: befriended,
    enact: (between) => { const { me, them, isSomebodys, chance } = between; return isSomebodys ? { title: "Friends?", told: `${me.name} asked ${them.name} to be friends`, leaves: [{ kind: "asked", who: me.id, to: them.id, deed: "befriend" }], play: `${me.id} worried: ${chance.pick(["Do you want to be friends?", "I made a list. You are on it."])}\n= ${me.id} handshake ${them.id} 2\n* ${them.id} think happy` } : befriended(between, saysYes(between, 0.7)); },
  },
  {
    id: "propose", group: "people", label: "Propose", about: "On one knee. Being kind to them first helps. Whoever plays them gets to answer.", words: ["propose", "proposes", "marry me", "ask to marry", "ask for marriage", "get engaged"], needs: "somebody", asks: true, answered: accepted,
    enact: (between) => {
      const { me, them, isSomebodys, town, chance } = between;
      if (!isSomebodys || !areFreeToPromise(town, me.id, them.id)) return accepted(between, saysYes(between, 0.3));
      return { title: "On one knee", told: `${me.name} asked ${them.name} a very large question`, things: [RING], whispers: [`${me.name} was tying a shoe`], leaves: [{ kind: "asked", who: me.id, to: them.id, deed: "propose" }], play: `$ ${me.id} ring\n= ${me.id} kneel ${them.id}\n${me.id} worried: ${chance.pick(["Will you marry me?", "I had a speech. Will you marry me?"])}\n! ${me.id} hearts\n* ${them.id} jump shocked\n* ${them.id} think happy` };
    },
  },
  {
    id: "part", group: "people", label: "Part ways", about: "Ends a friendship, a promise or a marriage. Nobody has to agree.", words: ["part ways", "break up", "break up with", "split up", "divorce", "get divorced", "unfriend", "end it", "end it with"], needs: "somebody",
    enact: ({ me, them, town, chance }) => (bondBetween(town, me.id, them.id) ? {
      title: "Parting ways", told: `${me.name} and ${them.name} parted ways and divided the biscuits`, whispers: ["one of them got the good umbrella"], leaves: [{ kind: "bond", a: me.id, b: them.id }, fact(me, `Parted ways with ${them.name}.`)],
      play: `${me.id} sad: ${chance.pick(["We should be neighbours. Only neighbours.", "I think this is where I turn left."])}\n* ${them.id} look-down sad\n${them.id} calm: ${chance.pick(["I am keeping the kettle.", "I will tell the cat."])}\n= ${me.id} handshake ${them.id}\n@ ${me.id} round`,
    } : { title: "Nothing to end", isInVain: true, told: `${me.name} tried to part from ${them.name}, and they were not together`, play: `${me.id} sad: It is over.\n* ${them.id} look-up shocked\n${them.id} worried: ${chance.pick(["What is?", "Had it started?"])}\n= ${me.id} facepalm` }),
  },
  {
    id: "marry", group: "people", label: "Get married", about: "On the square, for those who are engaged. Everybody comes.", words: ["get married", "wedding", "marry"], needs: "somebody", isFeast: true,
    enact: (between) => {
      const { me, them, town, chance } = between;
      if (bondBetween(town, me.id, them.id)?.kind !== "engaged") return { title: "Too soon", isInVain: true, told: `${me.name} tried to marry ${them.name} without asking first`, play: `${them.id} shocked: ${chance.pick(["You have to ask me first.", "I am not dressed for that."])}\n= ${me.id} facepalm` };
      return {
        title: "The wedding", told: `${me.name} and ${them.name} got married on the square`, things: [thing("wedding-cake", "cake", "white")], whispers: ["it was for the cake", `${them.name} said maybe, but loudly`], feelings: warmly(me, them, 3), leaves: [{ kind: "bond", a: me.id, b: them.id, bond: "married" }, fact(me, `Is married to ${them.name}.`), fact(them, `Is married to ${me.name}.`)],
        play: `+ wedding-cake slide-in\n${me.id} delighted: I do. I did. I would again.\n${them.id} delighted: ${chance.pick(["So do I, then.", "I do, and I am keeping my hat."])}\n= ${me.id} hug ${them.id}\n! ${me.id} hearts\n% petals\n= ${me.id} waltz ${them.id} 3\n* everyone cheer delighted\n! ${them.id} fireworks`,
      };
    },
  },
  {
    id: "box", group: "people", label: "Box in the ring", about: "Three rounds, one bell, five coins for whoever is left standing.", words: ["box", "boxing", "boxing match", "ring"], place: "ring", needs: "somebody",
    enact: ({ me, them, chance }) => {
      const [winner, loser] = chance.roll() < 0.5 ? [me, them] : [them, me];
      return { title: "In the ring", told: `${winner.name} beat ${loser.name} in the boxing ring`, whispers: [`${loser.name} was paid in buns`], feelings: warmly(me, them), leaves: [coins(winner, 5), fact(winner, `Won a boxing match against ${loser.name}.`)], play: `= ${me.id} guard\n= ${them.id} guard\n= ${me.id} punch ${them.id}\n= ${them.id} punch ${me.id}\n= ${me.id} dodge\n= ${winner.id} uppercut ${loser.id}\n! ${loser.id} stars\n* ${loser.id} fall-over tired\n= ${winner.id} flex 2\n! ${winner.id} confetti\n${loser.id} tired: ${chance.pick(LANDED)}` };
    },
  },
  {
    id: "chess", group: "people", label: "Play chess", about: "Two moves in, somebody will knock it over.", words: ["play chess", "chess", "play a game", "board game"], place: "chess", needs: "somebody",
    enact: ({ me, them, chance }) => {
      const [winner, loser] = chance.roll() < 0.5 ? [me, them] : [them, me];
      return { title: "Your move", told: `${winner.name} beat ${loser.name} at chess in four moves, two of them legal`, feelings: warmly(me, them), leaves: [fact(winner, `Beat ${loser.name} at chess.`)], play: `* ${me.id} think calm\n* ${them.id} think sly\n${winner.id} sly: ${chance.pick(["Horse takes everything.", "Your castle is on my foot.", "That one is a salt cellar."])}\n= ${winner.id} star-jump 2\n= ${loser.id} facepalm` };
    },
  },
];

/** Bought at a place and carried away. */
const bought = (id: string, place: PlaceId, price: number, one: Keepsake, what: string, label: string, about: string, words: readonly string[], lines: readonly string[]): Deed => ({
  id, group: "places", label, about, words, place, price, needs: "nobody",
  enact: ({ me, chance }) => ({ title: label, told: `${me.name} bought ${what}`, things: [keepsake(one)], leaves: [coins(me, -price), holds(me, keepsake(one))], play: `= ${me.id} offer\n$ ${me.id} ${one}\n! ${me.id} money\n${me.id} happy: ${chance.pick(lines)}` }),
});
const PLACES: readonly Deed[] = [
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
];

const article = (word: string) => `${/^[aeiou]/.test(word) ? "an" : "a"} ${word}`;
const held = (what: Keepsake): Deed => {
  const word = keepsakeName(what);
  const one = keepsake(what);
  return {
    id: `hold-${what}`, group: "hands", label: word.replace(/^./, (letter) => letter.toUpperCase()), about: `You keep ${article(word)} in your hand until you put it down.`,
    words: ["hold", "holds", "holding", "carry", "take", "grab", "pick up"].map((verb) => `${verb} ${word}`), needs: "nobody",
    enact: ({ me }) => ({ title: "In hand", told: `${me.name} was seen with ${article(word)}`, things: [one], leaves: [holds(me, one)], play: `$ ${me.id} ${one.id}\n! ${me.id} sparks` }),
  };
};
const HANDS: readonly Deed[] = [
  ...HOLDABLE.map(held),
  { id: "put-down", group: "hands", label: "Put it down", about: "Both hands free again.", words: ["put it down", "put down", "let go", "drop it", "drop", "empty hands", "hold nothing"], needs: "nobody", enact: ({ me, town }) => { const one = lifeOf(town, me.id).holds; return { title: "Hands free", told: `${me.name} put it down`, things: one ? [one] : [], leaves: [holds(me)], play: `${one ? `$ ${me.id} nothing\n` : ""}* ${me.id} shrug happy` }; } },
];

const STOP: Deed = { id: "stop", group: "moves", label: "Stop that", about: "Ends whatever they were told to do always.", words: ["stop", "stop it", "stop that", "stop dancing", "be normal", "act normal", "calm down"], needs: "nobody", enact: ({ me }) => ({ title: "As you were", told: `${me.name} went back to normal, or close to it`, leaves: [{ kind: "habit", who: me.id }], play: `* ${me.id} nod calm` }) };
export const DEEDS: readonly Deed[] = [...PEOPLE, ...PLACES, ...TURNS.map(turned), ...GESTURES.map(gestured), STOP, ...HANDS];
const BY_ID: ReadonlyMap<string, Deed> = new Map(DEEDS.map((deed) => [deed.id, deed]));
export const deedCalled = (id: string): Deed | undefined => BY_ID.get(id);
/** Everything there is to have done at least once. Holding is not much of an achievement. */
export const ACHIEVEMENTS: readonly Deed[] = DEEDS.filter(({ id, group }) => group !== "hands" && id !== STOP.id);

/** When it cannot be done, that is a small scene too, because nothing anybody asks for may simply not happen. */
const cannotPay = ({ me, chance }: Around, { place, price = 0 }: Deed, coinsLeft: number): Enacted => ({ title: "A little short", isInVain: true, told: `${me.name} was ${price - coinsLeft} short${place ? ` at ${placeCalled(place)!.name}` : ""}`, play: `= ${me.id} peer\n${me.id} sad: ${chance.pick(["I am a little short. There is a bank for that.", "Do you take buttons?", "I had it a minute ago."])}\n* ${me.id} shrug sad` });
const tooSoon = ({ me, chance }: Around, { place }: Deed): Enacted => ({ title: "Come back later", isInVain: true, told: `${me.name} went back to ${place ? placeCalled(place)!.name : "it"} too soon`, play: `= ${me.id} knock 2\n${me.id} worried: ${chance.pick(["It says to come back later.", "It remembers me.", "Apparently I have had enough."])}\n* ${me.id} shrug calm` });
/** They do it alone, because whoever has had enough is left in peace. */
export const enoughForNow = ({ me, them, chance }: Pick<Between, "me" | "them" | "chance">): Enacted => ({ title: "Enough for now", isInVain: true, told: `${me.name} was asked to give ${them.name} a moment's peace`, play: `= ${me.id} knock\n${me.id} calm: ${chance.pick(["They need a minute. Or ten.", "I will find somebody else.", "Later, then."])}\n* ${me.id} shrug worried` });
/** Whether somebody has the coins for it, and is not back too soon. */
const canPay = ({ coins: purse }: Pick<Life, "coins">, { price = 0 }: Deed) => purse >= price;
const isPaidAgain = ({ paid }: Pick<Life, "paid">, { id, paysEvery = 0 }: Deed, time: number) => time - (paid[id] ?? -Infinity) >= paysEvery;
export const isWorthwhile = (life: Pick<Life, "coins" | "paid">, deed: Deed, time: number) => canPay(life, deed) && isPaidAgain(life, deed, time);
export interface Request { readonly me: Resident; readonly them?: Resident; readonly isSomebodys: boolean; readonly always: boolean; readonly town: Around["town"]; readonly time: number; readonly chance: Chance }
/** How a deed goes for somebody at a moment. Returns nothing if it takes two and there is only one. */
export const enactedBy = (deed: Deed, { me, them, isSomebodys, always, town, time, chance }: Request): Enacted | undefined => {
  const around: Around = { me, town, chance };
  const life = lifeOf(town, me.id);
  if (!canPay(life, deed)) return cannotPay(around, deed, life.coins);
  if (!isPaidAgain(life, deed, time)) return tooSoon(around, deed);
  if (deed.needs === "somebody") return them && deed.enact({ ...around, them, isSomebodys });
  const enacted = deed.enact(around);
  return always && deed.habit ? { ...enacted, leaves: [...(enacted.leaves ?? []), { kind: "habit", who: me.id, habit: deed.habit }] } : enacted;
};
