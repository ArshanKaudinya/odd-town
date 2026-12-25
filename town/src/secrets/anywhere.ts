/** What can happen on any bit of pavement to those who do things in the right order, in the right weather or with the right thing in hand. */
import { coins, fact, holds, warmly } from "../deeds/deed.ts";
import { keepsake } from "../keepsakes.ts";
import { thing } from "../scenes/form.ts";
import type { Secret } from "../secrets.ts";
import { RAINBOW, SHEEP } from "./things.ts";
import { afterDark, everyNth, holding, rightAfter, whileIt } from "./when.ts";

/** Worth a bow. */
export const PERFORMANCES = ["sing", "twist", "breakdance", "moonwalk", "tap-dance", "ballet-leap", "disco", "backflip", "cartwheel", "juggle", "magic-trick", "air-guitar", "air-drums", "trombone-solo", "speech", "busk", "play-piano", "conduct-the-square"] as const;

export const ANYWHERE: readonly Secret[] = [
  {
    id: "encore", title: "Encore", hint: "Do something worth watching. Then take a bow, and wait for it.", deeds: ["bow", "curtsy", "tada"], when: rightAfter(...PERFORMANCES),
    enact: ({ me, chance }) => ({
      title: "Encore", told: `${me.name} took a bow and somebody threw flowers, then more flowers`, whispers: ["they brought their own flowers", "a tulip was hurt"], things: [keepsake("bouquet")], leaves: [coins(me, 6), fact(me, "Has been thrown flowers.")],
      play: `= ${me.id} bow\n! ${me.id} confetti\n% things bouquet\n* ${me.id} look-up shocked\n${me.id} shocked: ${chance.pick(["Flowers. Who has flowers with them?", "For me? All of them?"])}\n~ ${me.id} pile 2 bouquet\n! ${me.id} fireworks\n= ${me.id} bow 2\n${me.id} proud: I only know the one. Shall I do it again?`,
    }),
  },
  {
    id: "somebody-waves-back", title: "Somebody waves back", hint: "Wave at everybody three times. The third one is answered from higher up.", deeds: ["wave"], when: everyNth(3),
    enact: ({ me }) => ({
      title: "Up there", told: `${me.name} waved at the street and a cloud waved back`, whispers: ["it was waving at somebody behind them", "all the clouds want to be waved at now"], things: [thing("friendly-cloud", "cloud", "white")], leaves: [coins(me, 5), fact(me, "Knows a cloud to wave to.")],
      play: `* ${me.id} wave happy\n+ friendly-cloud drop-in\n+ friendly-cloud shake\n* ${me.id} look-up shocked\n${me.id} shocked: That cloud waved.\n* ${me.id} wave delighted\n! friendly-cloud hearts\n+ friendly-cloud bounce\n${me.id} worried: Now I will have to greet all of them.\n+ friendly-cloud fly-away`,
    }),
  },
  {
    id: "the-high-note", title: "The high note", hint: "Sing, and then sing again at once. The sky will tell you what it thinks.", deeds: ["sing"], when: rightAfter("sing"),
    enact: ({ me }) => ({
      title: "The high note", told: `${me.name} sang until the sky had to cry`, whispers: ["the sky knows all the words", "it was the part about the ferry"], leaves: [coins(me, 5), fact(me, "Has sung until it rained.")],
      play: `= ${me.id} sing 3\n! ${me.id} notes\n= ${me.id} sing 3\n^ storm\n${me.id} worried: That was me. That was the high note.\n% rain\n* ${me.id} look-up shocked\n${me.id} proud: I have never moved anybody that much.\n! ${me.id} splash\n= ${me.id} bow`,
    }),
  },
  {
    id: "carried-off", title: "Carried off", hint: "Put up an umbrella when it is really raining. It has been waiting to be needed.", deeds: ["hold-umbrella"], when: whileIt("rain"),
    enact: ({ me }) => ({
      title: "Dry, and elsewhere", told: `${me.name} put up an umbrella and it had somewhere to be`, whispers: ["the umbrella was going home for the weekend"], things: [keepsake("umbrella")], leaves: [holds(me, keepsake("umbrella")), coins(me, 8), fact(me, "Went along with an umbrella.")],
      play: `$ ${me.id} umbrella\n${me.id} happy: Dry. Perfectly dry.\n~ ${me.id} float 2\n${me.id} worried: Dry, and higher than I was.\n~ ${me.id} float 4\n@ ${me.id} round fly\n${me.id} shocked: It knows where it is going. I do not.\n~ ${me.id} float 1\n! ${me.id} poof\n~ ${me.id} float 0\n${me.id} calm: It only wanted to see the other side of the street.`,
    }),
  },
  {
    id: "good-colours", title: "The good colours", hint: "Dance in the rain. Not before it, and not after it. The weather machine may help.", deeds: ["twist", "tap-dance", "ballet-leap", "hula"], when: whileIt("rain"),
    enact: ({ me, deed }) => ({
      title: "Its good colours", told: `${me.name} danced in the rain and the sky put on its good colours`, whispers: ["there were nine colours, but two were shy"], things: [RAINBOW], leaves: [coins(me, 12), fact(me, "Danced in the rain, and it danced back.")],
      play: `= ${me.id} ${deed.id} 3\n! ${me.id} splash\n${me.id} delighted: It is keeping time!\n= ${me.id} spin 3\n^ sunset\n+ rainbow grow\n* ${me.id} look-up shocked\n${me.id} shocked: It has put on its good colours. For me. In these shoes.\n! rainbow stars\n% petals\n= ${me.id} ${deed.id} 3\n! ${me.id} notes`,
    }),
  },
  {
    id: "wrong-side-up", title: "The wrong side of the lemonade", hint: "Never turn head over heels just after a lemonade. Or do, and see.", deeds: ["backflip", "cartwheel", "handstand"], when: rightAfter("lemonade"),
    enact: ({ me, deed }) => ({
      title: "Fizz", told: `${me.name} went head over heels after a lemonade and fizzed`, whispers: ["Dot is charging by the bubble", "they were shaken, and then opened"], leaves: [coins(me, 6), fact(me, "Has been fizzy.")],
      play: `= ${me.id} ${deed.id}\n! ${me.id} splash\n${me.id} worried: The lemonade is on the wrong side of me.\n~ ${me.id} big-head 2\n% bubbles\n~ ${me.id} float 3\n= ${me.id} sneeze 2\n${me.id} shocked: I am fizzing.\n! ${me.id} poof\n~ ${me.id} float 0\n${me.id} tired: Dot is going to charge me for the bubbles.`,
    }),
  },
  {
    id: "the-long-nap", title: "The long nap", hint: "A nap is only a nap until you bring a pillow.", deeds: ["sleep"], when: holding("pillow"),
    enact: ({ me }) => ({
      title: "The long nap", told: `${me.name} lay down with a pillow and counted the same sheep four times`, whispers: ["the sheep is paid by the jump"], things: [keepsake("pillow"), SHEEP], leaves: [coins(me, 6), fact(me, "Knows one sheep very well.")],
      play: `$ ${me.id} pillow\n* ${me.id} sleep tired\n! ${me.id} zzz\n^ night\n~ ${me.id} float 1\n+ sheep slide-in\n+ sheep bounce\n${me.id} tired: One. Two. That is the same one again.\n+ sheep fly-away\n^ day\n~ ${me.id} float 0\n* ${me.id} jump shocked\n${me.id} shocked: What year is it? Who has been running the bakery?`,
    }),
  },
  {
    id: "thunder-please", title: "Thunder, please", hint: "Laugh like a villain after dark. The weather knows its part.", deeds: ["evil-laugh"], when: afterDark,
    enact: ({ me }) => ({
      title: "Thunder, please", told: `${me.name} took over the whole street for the length of a laugh`, whispers: ["they gave it back before supper", "the letter box never surrendered"], leaves: [coins(me, 8), fact(me, "Ruled the street, as far as the letter box.")],
      play: `* ${me.id} laugh sly\n~ ${me.id} size 3\n^ storm\n! ${me.id} fireworks\n${me.id} sly: At last. The whole street is mine.\n! ${me.id} smoke\n${me.id} proud: As far as the letter box.\n% rain\n${me.id} worried: That is enough. I have washing out.\n~ ${me.id} size 0\n= ${me.id} bow`,
    }),
  },
  {
    id: "wrong-end", title: "The other end of the wand", hint: "Do a magic trick with the wand in your hand, and point it away from yourself, if you can.", deeds: ["magic-trick"], when: holding("magic-wand"),
    enact: ({ me }) => ({
      title: "The other end", told: `${me.name} held a magic wand by the end that does things`, whispers: ["one of them has not come back", "the wand is asking for a new owner"], things: [keepsake("magic-wand")], leaves: [coins(me, 8), fact(me, "Has been several sizes in one minute.")],
      play: `$ ${me.id} magic-wand\n${me.id} proud: Nothing in my sleeves. Nothing in my hat.\n! ${me.id} poof\n~ ${me.id} size -4\n${me.id} shocked: That was the wrong end.\n! ${me.id} stars\n~ ${me.id} size 3\n${me.id} worried: So was that.\n! ${me.id} poof\n~ ${me.id} copies 2\n${me.id} tired: How many ends does it have?\n~ ${me.id} copies 0\n= ${me.id} bow`,
    }),
  },
  {
    id: "head-first", title: "The head goes first", hint: "Be very small, and straight after that enormous. Some of you will be late.", deeds: ["be-huge"], when: rightAfter("be-tiny"),
    enact: ({ me }) => ({
      title: "Arriving in parts", told: `${me.name} grew so fast that the head got there first`, whispers: ["the knees came on a later one"], leaves: [coins(me, 6), fact(me, "Has arrived in parts.")],
      play: `~ ${me.id} size -3\n~ ${me.id} big-head 4\n${me.id} shocked: My head is here. Where is the rest?\n* ${me.id} shiver worried\n${me.id} calm: On its way. It has the shoes.\n~ ${me.id} size 3\n! ${me.id} stars\n${me.id} proud: There. All present.\n~ ${me.id} size 0\n* ${me.id} present delighted`,
    }),
  },
  {
    id: "the-chicken-knew", title: "The chicken knew it", hint: "Tell somebody a joke with a rubber chicken in your hand. It knows how it ends.", deeds: ["joke"], when: holding("rubber-chicken"),
    enact: ({ me, them }) => ({
      title: "It told it first", told: `${me.name} told ${them!.name} a joke and the rubber chicken got there first`, whispers: ["the chicken writes all of them", "it wants its own bandstand"], things: [keepsake("rubber-chicken")], feelings: warmly(me, them!, 2), leaves: [coins(me, 8), fact(me, "Works for a rubber chicken.")],
      play: `$ ${me.id} rubber-chicken\n${me.id} sly: Somebody walks into a bakery with a ladder.\n! ${me.id} notes\n* ${them!.id} laugh delighted\n${me.id} worried: I have not got to the good part.\n${them!.id} delighted: It has! It told me!\n% things rubber-chicken\n* everyone fall-over delighted\n! ${them!.id} stars\n${them!.id} tired: Make it stop. No. One more.`,
    }),
  },
  {
    id: "the-loud-one", title: "Heard in the next town", hint: "Most high fives are only practice. The fifth is the loud one.", deeds: ["high-five"], when: everyNth(5),
    enact: ({ me, them }) => ({
      title: "The loud one", told: `${me.name} and ${them!.name} got a high five so right that it echoed`, whispers: ["two windows clapped", "it is still going round the hills"], feelings: warmly(me, them!, 2), leaves: [coins(me, 10), fact(me, "Was in a high five that is still echoing.")],
      play: `= ${me.id} high-five ${them!.id}\n! ${them!.id} fireworks\n^ storm\n~ ${me.id} float 2\n~ ${them!.id} float 2\n${them!.id} shocked: Was that us?\n% stars\n${me.id} proud: I looked at the elbow.\n~ ${me.id} float 0\n~ ${them!.id} float 0\n${them!.id} delighted: My hand is still ringing! Hello?`,
    }),
  },
  {
    id: "everybody-had-one", title: "Everybody had one", hint: "Throw a pie, and another. After the third, find out who else has been holding one.", deeds: ["pie"], when: everyNth(3),
    enact: ({ me, them }) => ({
      title: "The pie weather", told: `${me.name} threw one pie too many and the whole street had been waiting`, whispers: ["one of the pies was a hat", "somebody up there has a very good arm"], things: [keepsake("pie")], feelings: warmly(me, them!), leaves: [coins(me, 8), fact(me, "Started the big one, with the pies.")],
      play: `$ ${me.id} pie\n& ${me.id} pie ${them!.id}\n! ${them!.id} splash\n${them!.id} calm: Very well.\n% things pie\n* everyone look-up shocked\n${me.id} scared: Where are they all coming from?\n${them!.id} delighted: We have been waiting for somebody to start!\n~ ${me.id} pile 3 pie\n~ ${them!.id} pile 3 pie\n* everyone laugh delighted\n${me.id} tired: Cherry. And one apple.`,
    }),
  },
];
