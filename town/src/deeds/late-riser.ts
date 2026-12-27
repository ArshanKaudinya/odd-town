/** What there is to do on a mountain that is still in bed. */
import { keepsake } from "../keepsakes.ts";
import { fact, holds, type Deed } from "./deed.ts";

export const LATE_RISER: readonly Deed[] = [
  {
    id: "tickle-the-foot", group: "places", label: "Tickle it", about: "All of Main Street will feel it, in the cups.", words: ["tickle", "tickle the foot", "tickle the toes", "foot", "toes", "big toe"], place: "big-toe", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Coochie coo", told: `${me.name} tickled a mountain, and every cup on Main Street moved one to the left`, play: `= ${me.id} tiptoe 2\n${me.id} sly: ${chance.pick(["Who has a big toe? You have a big toe.", "This little piggy went to the ice age."])}\n= ${me.id} chicken-dance\n! ${me.id} exclamation\n* ${me.id} shiver scared\n${me.id} ${chance.pick(["shocked: It giggled. In my knees.", "worried: That was a very small earthquake. Nobody saw me.", "delighted: It moved! It is ticklish!"])}` }),
  },
  {
    id: "measure-the-foot", group: "places", label: "Take its shoe size", about: "For its birthday. There is still time.", words: ["shoe size", "measure the foot", "measure", "shoes for the mountain"], place: "big-toe", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "A wide fitting", told: `${me.name} took a mountain’s shoe size and had to turn the page`, things: [keepsake("letter")], play: `= ${me.id} peer 2\n$ ${me.id} letter\n= ${me.id} write 2\n${me.id} ${chance.pick(["calm: Left foot. Size: yes.", "shocked: They do not make them. They would have to dig them.", "worried: And it wants laces."])}\n$ ${me.id} nothing\n* ${me.id} nod calm` }),
  },
  {
    id: "press-snooze", group: "places", label: "Press snooze", about: "Nine more minutes. There have been a lot of those.", words: ["press snooze", "alarm", "alarm clock", "nine more minutes", "five more minutes"], place: "snooze", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Nine more minutes", told: `${me.name} pressed snooze for the mountain, so the ice age is not over yet`, leaves: [fact(me, "Once let a mountain sleep in.")], play: `! ${me.id} notes\n* ${me.id} panic scared\n= ${me.id} punch\n! ${me.id} zzz\n${me.id} ${chance.pick(["calm: There. Nobody has to get up.", "tired: I know exactly how it feels.", "worried: It would have stood up. With all of us on it."])}\n= ${me.id} tiptoe 2` }),
  },
  {
    id: "let-it-ring", group: "places", label: "Let it ring", about: "Somebody should, one day. Not for long.", words: ["let it ring", "wake the mountain", "wake up the mountain", "wake it up"], place: "snooze", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Rise and shine", told: `${me.name} let the alarm clock ring, and the mountain asked what day it was, and then what year`, play: `* ${me.id} stand sly\n! ${me.id} notes\n${me.id} sly: ${chance.pick(["Three. Two. One.", "Up you get. All of you."])}\n! ${me.id} exclamation\n* ${me.id} panic scared\n${me.id} scared: ${chance.pick(["It opened one eye. ONE EYE.", "It said Tuesday? I said yes. Is it?"])}\n= ${me.id} punch 2\n! ${me.id} zzz\n${me.id} tired: ${chance.pick(["Never mind. Never mind. Sleep.", "False alarm. Literally."])}` }),
  },
  {
    id: "stand-in-the-snore", group: "places", label: "Stand in the snore", about: "In, and you lean. Out, and your hair is done.", words: ["snore", "snoring", "cave", "stand in the snore", "blow dry"], place: "snore", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Bless you", told: `${me.name} stood in a mountain’s snore and came out with another hairstyle`, play: `* ${me.id} look-up calm\n= ${me.id} moonwalk\n! ${me.id} smoke\n~ ${me.id} float 2\n${me.id} ${chance.pick(["shocked: Onions! Somebody had onions! In the year four!", "delighted: Warm. With a hint of glacier.", "delighted: Again! It is doing it again!"])}\n~ ${me.id} none\n= ${me.id} dizzy` }),
  },
  {
    id: "suggest-a-dream", group: "places", label: "Suggest a dream", about: "It dreams whatever it is told. Choose with care.", words: ["dream", "whisper", "suggest a dream", "tell it a dream"], place: "snore", needs: "nobody",
    enact: ({ me, chance }) => {
      const [says, comes] = chance.pick([["You are at the seaside. You ARE the seaside.", "It is smiling. The path just moved."], ["You are a very small hill. Nobody climbs you.", "Oh no. Now it is crying. That is the waterfall."], ["You are late for school.", "It is running. In its sleep. Hold on to something."]] as const);
      return { title: "Sweet dreams", told: `${me.name} suggested a dream to a mountain, which turned over`, play: `= ${me.id} tiptoe 2\n${me.id} sly: ${says}\n! ${me.id} zzz\n! ${me.id} question\n${me.id} shocked: ${comes}\n= ${me.id} tiptoe 2` };
    },
  },
  {
    id: "take-a-pillow", group: "places", label: "Take a pillow", about: "One each. Somebody has slept on all of them.", words: ["take a pillow", "borrow a pillow", "sledge", "sled", "slide"], place: "pillows", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "For the way down", told: `${me.name} took a pillow from the top of the mountain and has not said when it is coming back`, things: [keepsake("pillow")], leaves: [holds(me, keepsake("pillow"))], play: `* ${me.id} think calm\n= ${me.id} punch 2\n! ${me.id} poof\n$ ${me.id} pillow\n${me.id} ${chance.pick(["proud: This is the fast one. I can tell.", "happy: It is still warm. From whom?", "sly: They said return it to the top. They did not say when."])}` }),
  },
  {
    id: "push-the-bobble", group: "places", label: "Give it a push", about: "It comes back. That is the best part, and also the worst.", words: ["bobble", "push the bobble", "punch the bobble", "pompom", "pom pom", "summit"], place: "bobble", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "And back again", told: `${me.name} pushed the highest point in Oddtown, and it pushed back`, play: `= ${me.id} punch\n${me.id} proud: ${chance.pick(["I moved the summit. Write that down.", "Take that, altitude."])}\n! ${me.id} exclamation\n! ${me.id} stars\n* ${me.id} fall-over shocked\n${me.id} ${chance.pick(["shocked: It has a very good memory.", "tired: Soft. But it means it."])}` }),
  },
  {
    id: "claim-the-summit", group: "places", label: "Claim the summit", about: "Everybody does. It is quite a long list by now.", words: ["claim the summit", "conquer the mountain", "plant a flag", "i am on top of the world"], place: "bobble", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Mine, all mine", told: `${me.name} claimed the summit in their own name, quietly, so as not to wake it`, leaves: [fact(me, "Owns a summit, by their own account.")], play: `= ${me.id} salute\n${me.id} proud: ${chance.pick(["I name this hat after me.", "Because it was there. And because of the slide."])}\n! ${me.id} confetti\n${me.id} worried: ${chance.pick(["Sorry. Was that loud?", "Who are all these other names?"])}\n= ${me.id} tiptoe 2` }),
  },
];
