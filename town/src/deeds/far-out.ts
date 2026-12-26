/** What there is to do off the ends of Main Street, where things have been left standing. */
import { keepsake } from "../keepsakes.ts";
import { coins, fact, holds, type Deed } from "./deed.ts";

export const FAR_OUT: readonly Deed[] = [
  {
    id: "ask-for-a-glove", group: "places", label: "Ask for your glove", about: "They have eleven hundred. None of them is yours, but one is close.", words: ["lost property", "lost and found", "glove", "i lost something"], place: "lost-property", needs: "nobody",
    enact: ({ me, chance }) => { const [found, line] = chance.pick([["umbrella", "I never had an umbrella. I do now."], ["rubber-chicken", "It is not a glove, but it has fingers. Sort of."], ["teddy-bear", "He says he was not lost. He was waiting."], ["trombone", "Who loses a trombone? Quietly?"]] as const); return { title: "Not quite it", told: `${me.name} asked for a glove at the lost property and signed for something else`, things: [keepsake(found)], leaves: [holds(me, keepsake(found))], play: `= ${me.id} knock\n${me.id} calm: ${chance.pick(["One glove. Left. Slightly chewed.", "It was a glove. It knew me."])}\n$ ${me.id} ${found}\n! ${me.id} question\n${me.id} shocked: ${line}` }; },
  },
  {
    id: "hand-yourself-in", group: "places", label: "Hand yourself in", about: "You will be kept for seven years, or until somebody asks.", words: ["hand myself in", "i am lost", "lost"], place: "lost-property", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Item 1,101", told: `${me.name} was handed in at the lost property and collected by nobody but themselves`, leaves: [fact(me, "Was lost property for a while.")], play: `= ${me.id} salute\n${me.id} calm: ${chance.pick(["Found this. Seems harmless.", "One of these. No label."])}\n= ${me.id} statue\n${me.id} worried: ${chance.pick(["Nobody has come. I will collect me, then.", "They put me between the hats."])}\n= ${me.id} tiptoe 2` }),
  },
  {
    id: "wave-at-ships", group: "places", label: "Wave at a ship", about: "There is always one. It always waves back, by horn.", words: ["ship", "ships", "wave at a ship", "lighthouse", "boat"], place: "lighthouse", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Ahoy", told: `${me.name} waved at a ship, and the ship turned round to see who it was`, play: `* ${me.id} wave delighted\n= ${me.id} star-jump 2\n${me.id} ${chance.pick(["delighted: It tooted! Two toots. That means me.", "worried: It is coming here. I only said hello.", "proud: I steered that."])}\n! ${me.id} notes\n= ${me.id} salute` }),
  },
  {
    id: "howl-at-the-moon", group: "places", label: "Howl at it", about: "From this near it is only polite to do it quietly.", words: ["howl", "moon", "howl at the moon", "werewolf"], place: "spare-moon", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Awoo", told: `${me.name} howled at the spare moon from two metres away, and it asked them to keep it down`, play: `= ${me.id} stretch\n${me.id} sly look-up: ${chance.pick(["Awoo? Awoo.", "Awooo. Sorry. Awooo."])}\n! ${me.id} exclamation\n${me.id} worried: ${chance.pick(["It said it can hear me. It is right here.", "It is trying to sleep. It works nights."])}\n= ${me.id} tiptoe 2` }),
  },
  {
    id: "sit-with-the-moon", group: "places", label: "Tell it your wishes", about: "It hears them all night at work. It nods anyway.", words: ["talk to the moon", "wish on the moon", "moon wishes"], place: "spare-moon", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Between the two of us", told: `${me.name} told the moon everything, and the moon has told nobody yet`, play: `* ${me.id} sit calm\n${me.id} calm sit: ${chance.pick(["I want what everybody wants. A bigger spoon.", "Do you ever get tired of being looked at?", "I once waved at you. Did you see?"])}\n! ${me.id} stars\n* ${me.id} nod happy` }),
  },
  {
    id: "shout-at-the-echo", group: "places", label: "Shout something", about: "It answers. It has started to add things.", words: ["echo", "shout", "scream", "yell", "horn"], place: "echo-horn", needs: "nobody",
    enact: ({ me, chance }) => { const [says, back] = chance.pick([["Hello!", "It said hello back, and then asked about my mother."], ["Is anybody there?", "It said no."], ["Who is a genius?", "It said: do not change the subject."], ["Oddtown!", "It corrected my grammar."]] as const); return { title: "And again", told: `${me.name} shouted at the echo and the echo had a better answer`, play: `= ${me.id} stretch\n${me.id} proud cheer: ${says}\n! ${me.id} notes\n! ${me.id} question\n${me.id} shocked: ${back}` }; },
  },
  {
    id: "find-yourself", group: "places", label: "Look for yourself", about: "You are in there. You are looking at something small.", words: ["model town", "small town", "miniature", "find myself", "tiny town"], place: "model-town", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "There I am", told: `${me.name} found themselves in the smaller town, looking for themselves in a smaller one`, play: `= ${me.id} kneel\n= ${me.id} peer 2\n${me.id} shocked: ${chance.pick(["That is me. I am waving. I am not waving.", "I look taller in there.", "Somebody is looking at me from above."])}\n* ${me.id} look-up scared\n! ${me.id} exclamation\n* ${me.id} wave worried` }),
  },
  {
    id: "be-a-giant", group: "places", label: "Be a giant", about: "Only for a moment, and mind the bakery.", words: ["giant", "godzilla", "stomp the town", "monster", "be a giant"], place: "model-town", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Run for your lives", told: `${me.name} was a giant for a while and apologised to every house`, play: `~ ${me.id} size 2\n= ${me.id} stomp 2\n${me.id} sly: ${chance.pick(["Fear me. But finish your tea first.", "I will have the bakery. To go."])}\n= ${me.id} evil-laugh\n~ ${me.id} none\n${me.id} worried: ${chance.pick(["Sorry. Sorry. Sorry, post office.", "I think I trod on Tuesday Street."])}` }),
  },
  {
    id: "knock-at-the-door", group: "places", label: "Knock", about: "There is nobody behind it. That is not what it sounds like.", words: ["knock", "door", "open the door", "who is there"], place: "lone-door", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Who is it?", told: `${me.name} knocked at a door with no house, and somebody said come in`, play: `= ${me.id} knock 2\n! ${me.id} question\n${me.id} ${chance.pick(["shocked: Somebody said come in. From where?", "worried: It said they are out. Who said that?", "sly: I walked round it. There is a back. It is also a door."])}\n= ${me.id} peer\n= ${me.id} tiptoe` }),
  },
  {
    id: "attend-the-meeting", group: "places", label: "Sit in on the meeting", about: "You will be asked to take notes. Everybody is.", words: ["mushroom", "mushrooms", "meeting", "attend the meeting", "fairy ring"], place: "mushroom-ring", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Any other business", told: `${me.name} sat in on the mushrooms’ meeting and was elected to something`, things: [keepsake("letter")], leaves: [fact(me, "Holds an office among mushrooms.")], play: `* ${me.id} sit calm\n$ ${me.id} letter\n= ${me.id} write 2\n${me.id} ${chance.pick(["worried sit: They want to know where I stand on damp.", "proud sit: Treasurer. I am the treasurer.", "shocked sit: We are on item one. Since spring."])}\n* ${me.id} nod calm\n$ ${me.id} nothing` }),
  },
  {
    id: "hang-like-the-tree", group: "places", label: "See it its way", about: "On your hands, it is an ordinary tree and the rest is wrong.", words: ["upside down tree", "upside down", "tree", "handstand by the tree"], place: "wrong-tree", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Oh, I see", told: `${me.name} stood on their hands until the tree looked right and nothing else did`, play: `= ${me.id} peer\n= ${me.id} handstand 2\n${me.id} ${chance.pick(["shocked: It is fine. We are the ones hanging.", "delighted: From here it has apples.", "tired: All my coins fell up."])}\n= ${me.id} dizzy` }),
  },
  {
    id: "climb-to-nowhere", group: "places", label: "Go up", about: "Twelve steps, and then you have to think of something.", words: ["stairs", "climb the stairs", "staircase", "go upstairs", "steps"], place: "stairs", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Second floor", told: `${me.name} went up the stairs in the woods and could not say afterwards where they had been`, play: `= ${me.id} stomp 3\n~ ${me.id} float 2\n${me.id} ${chance.pick(["shocked: There is a corridor. There is carpet.", "worried: Somebody up here is having lunch.", "delighted: You can see last week from here."])}\n~ ${me.id} none\n= ${me.id} dizzy\n${me.id} calm: ${chance.pick(["I would rather not say.", "It is nicer than it looks. It does not look like anything."])}` }),
  },
  {
    id: "buy-something", group: "places", label: "Press any button", about: "Three coins. The buttons have no labels, and neither has what comes out.", words: ["vending machine", "snack", "buy a snack", "press a button", "machine in the woods"], place: "vending-machine", price: 3, needs: "nobody",
    enact: ({ me, chance }) => {
      const luck = chance.roll();
      const [found, line, by] = luck < 0.12 ? ["money-bag", "It gave me more than I put in. I will say nothing.", 15] as const : luck < 0.4 ? ["snow-globe", "It is this wood. And that is me. Pressing a button.", 0] as const : luck < 0.6 ? ["potted-cactus", "Still warm.", 0] as const : luck < 0.8 ? ["wedge-of-cheese", "Cheese. From a tree. From a machine.", 0] as const : ["egg", "It says do not turn over. The egg says it.", 0] as const;
      return { title: "Clunk", told: `${me.name} pressed a button in the woods and something came out that nobody ordered`, things: [keepsake(found)], leaves: [holds(me, keepsake(found)), ...(by ? [coins(me, by)] : [])], play: `= ${me.id} peer\n= ${me.id} punch\n! ${me.id} poof\n$ ${me.id} ${found}\n${me.id} ${by ? "delighted" : "shocked"}: ${line}` };
    },
  },
];
