/** What takes two. */
import type { Thing } from "../../../render/src/story-spec.ts";
import type { MoveName } from "../moves.ts";
import { keepsake, keepsakeName } from "../keepsakes.ts";
import { areFreeToPromise, bondBetween, lifeOf, promisedTo } from "../lives.ts";
import { shortName } from "../residents.ts";
import { thing } from "../scenes/form.ts";
import { coins, fact, holds, warmly, type Between, type Deed, type Enacted } from "./deed.ts";

const [RING, PIE, BOUQUET, PHONE, PILLOW, CUP, GLASS, GIFT, COIN, EGG] = (["ring", "pie", "bouquet", "phone", "pillow", "cup", "glass", "gift", "coin", "egg"] as const).map(keepsake) as [Thing, Thing, Thing, Thing, Thing, Thing, Thing, Thing, Thing, Thing];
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

/** Who comes out on top, and who does not. */
const settled = ({ me, them, chance }: Between) => (chance.roll() < 0.5 ? { winner: me, loser: them } : { winner: them, loser: me });
const JOKES = [
  ["Why did the bicycle lie down?", "It was two tyred."], ["What has hands and cannot clap?", "A clock."], ["What do you call a fish with no eyes?", "A fsh."], ["Why did the egg hide?", "It was a little chicken."],
  ["What is orange and sounds like a parrot?", "A carrot."], ["Why was the broom late?", "It overswept."], ["What did one wall say to the other?", "I will meet you at the corner."], ["What is brown and sticky?", "A stick."],
] as const;
const PRAISE = [
  "You have the best elbows on this street.", "You walk like somebody with good news.", "I would lend you my umbrella. In the rain.", "Clouds move over so that you can be seen.",
  "Your shadow is better dressed than I am.", "Pigeons speak well of you.", "You make standing about look like a job.", "If you were a biscuit, I would keep you.",
] as const;
const SHOWN = ["floss", "robot-dance", "disco-point", "breakdance", "worm", "moonwalk", "squat-kick", "tap-dance", "chicken-dance", "dab"] as const satisfies readonly MoveName[];
/** What somebody is told they are, and how they go about it. */
const TRANCES = [["a chicken", "chicken-dance"], ["a penguin", "penguin"], ["a kangaroo", "kangaroo"], ["a frog", "frog-hop"], ["a monkey", "monkey"], ["a seal", "seal"], ["an aeroplane", "aeroplane"]] as const satisfies readonly (readonly [string, MoveName])[];

export const PEOPLE: readonly Deed[] = [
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
  {
    id: "secret-handshake", group: "people", label: "Secret handshake", about: "Five steps, and nobody may know. Please do it on the open street.", words: ["secret handshake", "special handshake", "fist bump", "our handshake"], needs: "somebody",
    enact: ({ me, them, chance }) => ({
      title: "Tell nobody", told: `${me.name} and ${them.name} have a secret handshake, and the whole street has seen it`, whispers: ["step four is a sneeze", `${them.name} did the third step twice`], feelings: warmly(me, them, 2), leaves: [fact(me, `Has a secret handshake with ${them.name}.`)],
      play: `${me.id} sly: ${chance.pick(["It goes like this. Do not tell the pigeons.", "Step one is easy. Step four is not.", "Nobody is looking. Everybody is looking. Go."])}\n= ${me.id} handshake ${them.id} 2\n= ${me.id} high-five ${them.id}\n= ${me.id} spin\n= ${them.id} spin\n= ${me.id} dab\n= ${them.id} curtsy\n${them.id} ${chance.pick(["worried: Was that the spin or the bow?", "delighted: Nobody must ever know.", "calm: I did a different one."])}`,
    }),
  },
  {
    id: "thumb-war", group: "people", label: "Thumb war", about: "The smallest war there is. It is over by tea.", words: ["thumb war", "thumb wrestle", "thumb wrestling", "thumbs", "thumb fight"], needs: "somebody",
    enact: (between) => {
      const { me, them, chance } = between;
      const { winner, loser } = settled(between);
      return { title: "Thumbs", told: `${winner.name} beat ${loser.name} in a thumb war, and both thumbs are fine`, whispers: [`${winner.name} trains that thumb at night`], feelings: warmly(me, them), leaves: [fact(winner, `Won a thumb war against ${loser.name}.`)], play: `${me.id} sly: One, two, three, four. I declare a thumb war.\n= ${me.id} handshake ${them.id} 6\n! ${winner.id} sparks\n= ${winner.id} tada\n${loser.id} ${chance.pick(["worried: My thumb slipped. On your thumb.", "calm: It was a peace talk on my side.", "shocked: That thumb has had lessons."])}\n${winner.id} proud: ${chance.pick(["This one is only the left.", "He never sleeps, this thumb.", "I would shake your hand, but look at it."])}` };
    },
  },
  {
    id: "hide-and-seek", group: "people", label: "Hide and seek", about: "They hide. You count. Neither of you is good at it.", words: ["hide and seek", "hide", "seek", "find me", "peekaboo", "count to ten"], needs: "somebody",
    enact: ({ me, them, chance }) => ({
      title: "Ready or not", told: `${me.name} counted to ten, more or less, and found ${them.name} being a statue`, whispers: [`${them.name} is still hiding`, "somebody is still being looked for since spring"], feelings: warmly(me, them),
      play: `* ${me.id} look-down calm\n${me.id} calm: ${chance.pick(["One. Two. Nine. Ten.", "One. Two. I can hear you giggling. Ten.", "Ten. I started earlier."])}\n@ ${them.id} right sneak\n= ${them.id} statue\n= ${me.id} peer\n@ ${me.id} ${them.id} sneak\n${me.id} delighted: ${chance.pick(["Found you. Statues do not blink.", "There you are. You are the one with the face."])}\n${them.id} ${chance.pick(["shocked: I was being a lamp post.", "sad: Was it the breathing?", "proud: Indoors, I would have won."])}`,
    }),
  },
  {
    id: "tag", group: "people", label: "Tag", about: "You are it. Now they are. It has been going on for years.", words: ["tag", "play tag", "you are it", "catch me", "chase me", "tig"], needs: "somebody",
    enact: ({ me, them, chance }) => ({
      title: "You are it", told: `${me.name} and ${them.name} played tag, and nobody is sure who is it`, whispers: [`${me.name} is still it`, `${them.name} is still it`, "the lamp post is it"], feelings: warmly(me, them),
      play: `@ ${me.id} ${them.id} run\n= ${me.id} pat ${them.id}\n${me.id} delighted: You are it.\n@ ${me.id} round run\n@ ${them.id} ${me.id} run\n= ${them.id} pat ${me.id}\n${them.id} sly: ${chance.pick(["No, you are it. For life.", "And no tagging back until Friday.", "It does not count on a pavement. This does."])}\n* ${me.id} fall-over tired\n${me.id} tired: ${chance.pick(["Can the lamp post be it?", "I would like to be something else."])}`,
    }),
  },
  {
    id: "boo", group: "people", label: "Shout boo", about: "From behind. It cures hiccups, or starts them.", words: ["boo", "scare", "sneak up", "shout boo", "surprise", "frighten", "jump scare", "startle", "spook"], needs: "somebody",
    enact: ({ me, them, chance }) => ({
      title: "Boo", told: `${me.name} shouted boo at ${them.name}, who has had the hiccups since`, whispers: [`${them.name} jumped over a lamp post`, `${me.name} only wanted to know the time`], feelings: [{ who: me.id, about: them.id, by: 1 }],
      play: `@ ${me.id} ${them.id} sneak\n${me.id} sly: Boo.\n! ${them.id} exclamation\n* ${them.id} panic scared\n* ${me.id} laugh delighted\n= ${them.id} hiccup 2\n${them.id} ${chance.pick(["worried: Now I have hiccups.", "angry: That was my last calm nerve.", "tired: I have to start this whole day again."])}\n${me.id} ${chance.pick(["proud: I can cure that. Boo.", "worried: Hold your breath. For a week.", "happy: You are welcome."])}`,
    }),
  },
  {
    id: "selfie", group: "people", label: "Take a selfie", about: "Both of you, and mostly a thumb.", words: ["selfie together", "selfie with", "photo together", "picture together", "take a selfie together", "pose together"], needs: "somebody",
    enact: ({ me, them, chance }) => ({
      title: "Say cheese", told: `${me.name} took a picture with ${them.name}, and it is a good one of the thumb`, whispers: ["there was a third person in it"], things: [PHONE], feelings: warmly(me, them),
      play: `$ ${me.id} phone\n@ ${me.id} ${them.id} walk\n${me.id} delighted: ${chance.pick(["Everybody look natural.", "Say cheese. Not that loudly."])}\n= ${them.id} ${chance.pick(["disco-point", "flex", "tada"])}\n! ${them.id} sparks\n* ${me.id} look-down shocked\n${me.id} ${chance.pick(["worried: That is my thumb. It looks well.", "calm: Your eyes are shut. So are mine.", "shocked: Who is that behind us?"])}\n${them.id} ${chance.pick(["proud: That is the best I have ever looked.", "worried: Again. I was thinking about soup.", "happy: It goes over the fireplace."])}`,
    }),
  },
  {
    id: "joke", group: "people", label: "Tell a joke", about: "They get it. It can take a moment.", words: ["joke", "tell a joke", "jokes", "be funny", "make them laugh", "pun", "riddle", "funny"], needs: "somebody",
    enact: ({ me, them, chance }) => {
      const [asked, answer] = chance.pick(JOKES);
      const ending = chance.pick([
        `* ${them.id} laugh delighted\n${them.id} delighted: ${chance.pick(["Stop. I am holding a face here.", "I have to tell my kettle.", "That is terrible. Again."])}\n= ${me.id} bow`,
        `* ${them.id} stand calm\n${them.id} calm: I see.\n= ${me.id} facepalm\n! ${them.id} exclamation\n* ${them.id} laugh delighted\n${them.id} delighted: Oh. Now I see.`,
        `${them.id} worried: ${chance.pick(["Is that true?", "The poor thing.", "Did they get help?"])}\n* ${me.id} shrug worried\n* ${them.id} cry sad\n= ${me.id} pat ${them.id} 2`,
      ]);
      return { title: "Have you heard this one", told: `${me.name} told ${them.name} a joke, and it got there in the end`, whispers: [`${them.name} is still explaining it to people`], feelings: warmly(me, them), play: `${me.id} sly: ${asked}\n* ${them.id} think calm\n${them.id} calm: ${chance.pick(["I do not know.", "Is it a trick?", "Tuesday?"])}\n${me.id} delighted: ${answer}\n${ending}` };
    },
  },
  {
    id: "compliments", group: "people", label: "Compliment battle", about: "The kindest fight in town. Somebody always gives in.", words: ["compliment", "compliments", "compliment battle", "say something nice", "praise", "flatter", "be nice", "be kind"], needs: "somebody",
    enact: ({ me, them, chance }) => {
      const [first, second, third] = chance.shuffled(PRAISE) as [string, string, string];
      return { title: "No, you", told: `${me.name} and ${them.name} were nice to each other until one of them had to sit down`, whispers: [`${them.name} meant every word but one`], feelings: warmly(me, them, 2), play: `${me.id} proud: ${first}\n! ${them.id} hearts\n${them.id} sly: ${second}\n= ${me.id} reel-back\n${me.id} angry: ${third}\n= ${them.id} swoon\n${them.id} ${chance.pick(["delighted: Stop. You win. I am all pink.", "tired: I need to sit down with that one.", "angry: How dare you. Thank you."])}\n= ${me.id} bow ${them.id}` };
    },
  },
  {
    id: "staring-contest", group: "people", label: "Staring contest", about: "Whoever blinks washes up.", words: ["staring contest", "stare", "stare at", "do not blink", "blink", "stare down"], needs: "somebody",
    enact: (between) => {
      const { me, them, chance } = between;
      const { winner, loser } = settled(between);
      return { title: "Do not blink", told: `${winner.name} stared at ${loser.name} until ${loser.name} blinked with everything`, whispers: [`${winner.name} sleeps like that`], feelings: warmly(me, them), leaves: [fact(winner, `Has out-stared ${loser.name}.`)], play: `${me.id} sly: ${chance.pick(["Whoever blinks first washes up.", "Look at me. No, at both eyes."])}\n* ${them.id} stand shocked\n* ${me.id} stand shocked\n${winner.id} calm: ${chance.pick(["I have not blinked since Tuesday.", "I could do this until lunch.", "You have something in your eye. It is me."])}\n= ${loser.id} shiver 5\n= ${loser.id} sneeze\n${loser.id} sad: ${chance.pick(["That was a sneeze, not a blink.", "I will get the tea towel.", "My eyes were full."])}\n= ${winner.id} tada` };
    },
  },
  {
    id: "dance-off", group: "people", label: "Dance-off", about: "Two rounds. The pavement decides.", words: ["dance off", "dance battle", "dance contest", "dance against", "battle dance", "show them your moves"], needs: "somebody",
    enact: (between) => {
      const { me, them, chance } = between;
      const { winner, loser } = settled(between);
      const [a, b, c, d] = chance.shuffled(SHOWN) as [MoveName, MoveName, MoveName, MoveName];
      return { title: "Step aside", told: `${winner.name} beat ${loser.name} in a dance-off, and the pavement has marks`, whispers: [`${loser.name} was dancing to a different song`, "a lamp post joined in"], feelings: warmly(me, them), leaves: [fact(winner, `Won a dance-off against ${loser.name}.`)], play: `${me.id} sly: ${chance.pick(["This pavement is too small for both of us.", "Hold my biscuit.", "Watch and learn. Mostly watch."])}\n= ${me.id} ${a} 2\n! ${me.id} notes\n= ${them.id} ${b} 2\n= ${me.id} ${c} 2\n= ${them.id} ${d} 2\n! ${them.id} notes\n! ${winner.id} confetti\n${loser.id} ${chance.pick(["tired: My legs would like a word.", "shocked: Where do you keep all that?", "calm: I taught you that. Just now, by losing."])}\n= ${loser.id} bow ${winner.id}` };
    },
  },
  {
    id: "blow-kiss", group: "people", label: "Blow a kiss", about: "It flies well. It does not always land well.", words: ["blow a kiss", "kiss", "blow kiss", "send a kiss", "flirt", "kisses", "mwah"], needs: "somebody",
    enact: ({ me, them, chance }) => ({
      title: "By air", told: `${me.name} blew a kiss and ${them.name} was where it came down`, whispers: ["it was meant for the bakery"], feelings: warmly(me, them),
      play: `= ${me.id} blow-kiss ${them.id}\n! ${them.id} hearts\n${chance.pick([
        `= ${them.id} catch\n${them.id} delighted: Got it. I will keep it in a jar.\n* ${me.id} jump delighted`,
        `= ${them.id} reel-back\n${them.id} shocked: Right in the eye.\n${me.id} worried: They pull to the left.\n= ${them.id} blow-kiss ${me.id}`,
        `= ${them.id} dodge\n${them.id} worried: It is behind me now. It got the lamp post.\n${me.id} calm: The lamp post needed it more.`,
      ])}`,
    }),
  },
  {
    id: "pillow-fight", group: "people", label: "Pillow fight", about: "A soft disagreement.", words: ["pillow fight", "pillow", "pillows", "throw a pillow", "sleepover", "cushion"], needs: "somebody",
    enact: ({ me, them, chance }) => ({
      title: "A soft disagreement", told: `${me.name} and ${them.name} had a pillow fight, and the pillow won`, whispers: ["there was a brick of cake in it", `${them.name} had come to buy that pillow`], things: [PILLOW], feelings: warmly(me, them),
      play: `$ ${me.id} pillow\n${me.id} sly: ${chance.pick(["You look tired. Let me help.", "Room service.", "Is this yours? Catch."])}\n& ${me.id} pillow ${them.id}\n${them.id} calm: ${chance.pick(["So it is like that.", "Feathers. You chose feathers.", "I was going to be nice today."])}\n& ${them.id} pillow ${me.id}\n# ${me.id} ${them.id}\n* everyone fall-over tired\n${them.id} tired: ${chance.pick(["Now I could really use a pillow.", "Same time tomorrow?", "I have feathers where I had thoughts."])}`,
    }),
  },
  {
    id: "conga-line", group: "people", label: "Conga line", about: "Two is a line. Mathematicians agree.", words: ["conga line", "conga with", "line dance", "dance in a line", "party line", "congo line"], needs: "somebody",
    enact: ({ me, them, chance }) => ({
      title: "One line, two people", told: `${me.name} and ${them.name} were a conga line, and it had no front`, whispers: ["it is still going, further out", "it began as a queue"], feelings: warmly(me, them),
      play: `${me.id} delighted: ${chance.pick(["All it takes is two of us and no reason.", "Hands on hips. Not those hips."])}\n= ${me.id} conga 2\n= ${them.id} conga 2\n! ${them.id} notes\n@ ${me.id} round hop\n@ ${them.id} ${me.id} hop\n${them.id} worried: ${chance.pick(["Who is at the front?", "Is this the queue for the pies?"])}\n${me.id} shocked: ${chance.pick(["I thought you were.", "I have been following you."])}\n* everyone laugh delighted`,
    }),
  },
  {
    id: "tug-of-war", group: "people", label: "Tug of war", about: "Somebody forgot the rope. It works just as well.", words: ["tug of war", "tug", "pull", "rope", "tug war", "pull the rope"], needs: "somebody",
    enact: (between) => {
      const { me, them, chance } = between;
      const { winner, loser } = settled(between);
      return { title: "Heave", told: `${winner.name} beat ${loser.name} at tug of war without a rope`, whispers: [`${loser.name} let go of nothing`, "the rope is at the cleaner's"], feelings: warmly(me, them), leaves: [fact(winner, `Won a tug of war against ${loser.name}.`)], play: `${me.id} angry: ${chance.pick(["Pull on three. Two. Three.", "This rope is mine.", "Dig your heels in. Heave."])}\n= ${me.id} tug-of-war ${them.id} 4\n! ${loser.id} exclamation\n* ${loser.id} fall-over shocked\n= ${winner.id} flex\n${loser.id} ${chance.pick(["shocked: Wait. There is no rope.", "tired: I think it snapped.", "worried: I can still feel it in my hands."])}\n${winner.id} proud: ${chance.pick(["And I still won.", "Next time I am bringing one.", "That is what a loser would say."])}` };
    },
  },
  {
    id: "trust-fall", group: "people", label: "Trust fall", about: "You fall. They catch you. That is the idea.", words: ["trust fall", "trust", "catch me when i fall", "fall backwards", "team building"], needs: "somebody",
    enact: ({ me, them, chance }) => ({
      title: "I have you", told: `${me.name} fell backwards for ${them.name}, who was looking at a kite`, whispers: ["there was no kite", `${them.name} caught the hat`], feelings: [{ who: them.id, about: me.id, by: 1 }],
      play: `${me.id} happy: ${chance.pick(["Catch me. I trust you completely.", "I will fall, and you will be there."])}\n${them.id} proud: ${chance.pick(["I have never dropped anything.", "Ready. Always ready."])}\n* ${them.id} look-up delighted\n${them.id} delighted: ${chance.pick(["Is that a kite?", "Look, a cloud with ears."])}\n= ${me.id} faint\n! ${me.id} stars\n${them.id} shocked: ${chance.pick(["Oh. Now?", "You did not say when."])}\n${me.id} tired: ${chance.pick(["I trusted the pavement. It was there for me.", "Again. This time with arms."])}\n= ${them.id} pat ${me.id} 2`,
    }),
  },
  {
    id: "tea-party", group: "people", label: "Tea party", about: "Nine lumps, no tea. Little fingers out.", words: ["tea party", "tea together", "have tea with", "tea with", "coffee with", "invite for tea", "drink together"], needs: "somebody",
    enact: ({ me, them, chance }) => ({
      title: "One lump or nine", told: `${me.name} gave ${them.name} tea, and there was no tea in it`, whispers: ["they ate the cups", `${them.name} took a spoon home`], things: [CUP, GLASS], feelings: warmly(me, them, 2),
      play: `$ ${me.id} cup\n$ ${them.id} glass\n${me.id} calm: ${chance.pick(["One lump or nine?", "Milk, sugar, or gravel?"])}\n${them.id} happy: ${chance.pick(["Nine. I am cutting down.", "Both. And a biscuit for my friend here."])}\n= ${me.id} drink\n= ${them.id} drink\n${them.id} worried: ${chance.pick(["This is empty.", "I do not want to be rude. Where is the tea?"])}\n${me.id} proud: ${chance.pick(["It is a party. It is not a tea shop.", "You drank it. You were very quick."])}\n= ${them.id} toast`,
    }),
  },
  {
    id: "rock-paper-scissors", group: "people", label: "Rock paper scissors", about: "Best of one. Then best of three. Then best of a hundred.", words: ["rock paper scissors", "rock", "paper", "scissors", "roshambo", "best of three"], needs: "somebody",
    enact: ({ me, them, chance }) => {
      const [mine, theirs, last] = chance.pick([["proud: Rock.", "sly: Paper.", "angry: Paper does not beat rock. I have met rock."], ["proud: Rock.", "proud: Rock.", "calm: Then we are both very strong."], ["sly: Scissors.", "delighted: Spoon.", "shocked: Can you do spoon? Since when?"], ["happy: Paper.", "calm: What did you write on it?", "worried: I owe you a biscuit, it says."]] as const);
      return { title: "On three", told: `${me.name} and ${them.name} settled it with rock paper scissors, and it is not settled`, whispers: [`${them.name} played a spoon`, "the rock was real"], feelings: warmly(me, them), play: `= ${me.id} rock-paper-scissors ${them.id}\n${me.id} ${mine}\n${them.id} ${theirs}\n${me.id} ${last}\n= ${me.id} rock-paper-scissors ${them.id}\n* everyone shrug worried\n= ${me.id} handshake ${them.id} 2` };
    },
  },
  {
    id: "carry-shopping", group: "people", label: "Carry their shopping", about: "It is only a few things. It is never a few things.", words: ["carry shopping", "carry their shopping", "help", "help them", "carry bags", "groceries", "good deed", "lend a hand", "do a favour"], needs: "somebody",
    enact: ({ me, them, chance }) => ({
      title: "Only a few things", told: `${me.name} carried the shopping for ${them.name}, once round and to the wrong house`, whispers: [`${them.name} had bought a wardrobe`, "there was one bun in it"], things: [GIFT], feelings: warmly(me, them, 2), leaves: [fact(me, `Carried the shopping for ${them.name}.`)],
      play: `${them.id} happy: It is only a few things.\n~ ${me.id} pile 2 gift\n${them.id} happy: ${chance.pick(["And this. It is not heavy, it is wide.", "And the bricks. For the cake."])}\n~ ${me.id} pile 4 gift\n@ ${me.id} round walk\n${me.id} worried: ${chance.pick(["I cannot see. Is this still our street?", "Something in here is moving."])}\n${them.id} ${chance.pick(["delighted: You are so kind. I live the other way.", "calm: Now back, please. I forgot the list."])}\n! ${me.id} hearts`,
    }),
  },
  {
    id: "copycat", group: "people", label: "Copy them", about: "Everything they do, one moment later. They love it.", words: ["copy", "copycat", "imitate", "mimic", "pretend to be them", "mirror", "impression", "do an impression", "copy cat"], needs: "somebody",
    enact: ({ me, them, chance }) => {
      const shown = chance.pick(SHOWN);
      return {
        title: "Stop that", told: `${me.name} copied ${them.name} until ${them.name} started to copy back`, whispers: [`nobody knows which one went home`], feelings: [{ who: me.id, about: them.id, by: 1 }],
        play: `* ${them.id} wave happy\n* ${me.id} wave happy\n${them.id} worried: Stop that.\n${me.id} worried: Stop that.\n= ${them.id} ${shown}\n= ${me.id} ${shown}\n${them.id} angry: I am ${shortName(them.name)}.\n${me.id} angry: I am ${shortName(them.name)}.\n${them.id} sly: ${chance.pick(["Good. Then it is your turn to wash up.", "Then you owe Kevin four coins.", "Then my mother is expecting you at six."])}\n= ${me.id} facepalm`,
      };
    },
  },
  {
    id: "hypnotise", group: "people", label: "Hypnotise", about: "You are getting sleepy. Not you, them.", words: ["hypnotise", "hypnotize", "hypnosis", "trance", "mind control", "you are getting sleepy", "put under a spell"], needs: "somebody",
    enact: ({ me, them, chance }) => {
      const [what, move] = chance.pick(TRANCES);
      return {
        title: "Look at the coin", told: `${me.name} told ${them.name} that they were ${what}, and they were`, whispers: [`${them.name} was ${what} before`, `${me.name} hypnotised the coin as well`], things: [COIN, EGG], feelings: [{ who: me.id, about: them.id, by: 1 }],
        play: `$ ${me.id} coin\n${me.id} sly: ${chance.pick(["Look at the coin. You are getting sleepy.", "Watch the coin. It is worth one."])}\n* ${them.id} sleep tired\n${me.id} sly: You are ${what}.\n= ${them.id} ${move} 2\n! ${me.id} exclamation\n* ${me.id} laugh delighted\n$ ${them.id} egg\n${them.id} ${chance.pick(["calm: It did not work. Whose egg is this?", "worried: Did I miss anything? I have an egg.", "happy: I feel nothing. Would you like an egg?"])}`,
      };
    },
  },
];
