/** What the first twelve turn out to be like, for those who go about it the right way. */
import { coins, fact, holds, warmly } from "../deeds/deed.ts";
import { keepsake } from "../keepsakes.ts";
import { thing } from "../scenes/form.ts";
import type { Resident } from "../residents.ts";
import type { Moment, Secret } from "../secrets.ts";
import type { Enacted } from "../deeds/deed.ts";
import { FRONT_PAGE, LOAF, PENCIL_LINE, SANDWICH, SAUCER, SCARF } from "./things.ts";
import { afterDark, at, between, both, holding, onceDone, rightAfter, seldomAgain, withWhom, type When } from "./when.ts";

interface Meeting extends Moment { readonly them: Resident }
/** A secret somebody keeps, and only tells whoever comes to them like this. */
const keptBy = (who: string, { when, enact, ...find }: Omit<Secret, "when" | "enact"> & { readonly when?: When; readonly enact: (meeting: Meeting) => Enacted }): Secret => ({ ...find, when: both(withWhom(who), when ?? seldomAgain(find.id)), enact: (moment) => enact({ ...moment, them: moment.them! }) });
const A_GREETING = ["handshake", "hug", "high-five"] as const;

export const WITH_SOMEBODY: readonly Secret[] = [
  keptBy("odile", {
    id: "kenneth", title: "The return of Kenneth", hint: "Odile knows every slice of toast by name. Give her one and see.", deeds: ["give"], when: holding("slice-of-toast"),
    enact: ({ me, them }) => ({
      title: "Kenneth", told: `${me.name} gave ${them.name} a slice of toast and it was somebody ${them.name} knew`, whispers: ["Kenneth had left home to be a sandwich", "Kenneth was buttered at the time"], things: [keepsake("slice-of-toast"), keepsake("pie")], feelings: warmly(me, them, 2), leaves: [holds(me, keepsake("pie")), coins(me, 5), fact(me, "Brought Kenneth home.")],
      play: `$ ${me.id} slice-of-toast\n${me.id} happy: I brought you some toast.\n/ ${me.id} slice-of-toast ${them.id}\n* ${them.id} look-down shocked\n${them.id} sad: That is Kenneth.\n% petals\n* everyone cry sad\n${them.id} sad: He wanted to be a sandwich. He had it all planned.\n$ ${them.id} nothing\n${them.id} calm: Thank you for bringing him home. Have a pie.\n$ ${me.id} pie\n! ${me.id} hearts`,
    }),
  }),
  keptBy("odile", {
    id: "namesake", title: "A loaf like you", hint: "Shake Odile's hand before six in the morning, while the loaves get their names.", deeds: A_GREETING, when: between(4, 6),
    enact: ({ me, them }) => ({
      title: "The naming of the loaves", told: `${them.name} named a loaf after ${me.name} and it got away`, whispers: ["there are two of them now and one is rye"], things: [LOAF], feelings: warmly(me, them, 2), leaves: [coins(me, 15), fact(me, "There was a loaf named after them. It got away.")],
      play: `= ${me.id} handshake ${them.id} 2\n${them.id} calm: Hold still. You have the right sort of face.\n+ loaf slide-in\n+ loaf grow\n${them.id} proud: This one is you. A little dark on one side.\n${me.id} worried: And what happens to me at nine?\n${them.id} sad: At nine, the shop opens.\n+ loaf fly-away\n! ${me.id} poof\n${them.id} shocked: There you go. You always were quick.`,
    }),
  }),
  keptBy("gus", {
    id: "eleven-centimetres", title: "Eleven centimetres", hint: "Be enormous for a while. Then shake Gus's hand before he has put the ruler away.", deeds: A_GREETING, when: rightAfter("be-huge"),
    enact: ({ me, them }) => ({
      title: "To the centimetre", told: `${me.name} had eleven centimetres left over and gave them to ${them.name}`, whispers: ["they are kept in a drawer, lying down"], feelings: warmly(me, them, 3), leaves: [coins(me, 15), fact(me, "Gave Gus the eleven centimetres.")],
      play: `~ ${me.id} size 2\n${them.id} shocked: Stay like that. Do not breathe in.\n* ${them.id} work proud\n${them.id} worried: Four metres. And eleven centimetres.\n${me.id} calm: You can have those. I never use them.\n~ ${me.id} size 0\n* ${them.id} cry delighted\n${them.id} delighted: Eleven! They fit exactly!\n! ${them.id} fireworks`,
    }),
  }),
  keptBy("gus", {
    id: "the-line", title: "A pencil that reaches", hint: "Gus has never had a pencil that was long enough for what he has in mind. Give him one.", deeds: ["give"], when: holding("giant-pencil"),
    enact: ({ me, them }) => ({
      title: "The line", told: `${me.name} gave ${them.name} a very long pencil and there is now a line`, whispers: ["the bakery is on the wrong side of it"], things: [keepsake("giant-pencil"), PENCIL_LINE], feelings: warmly(me, them, 2), leaves: [holds(me), coins(me, 8), fact(me, "Gave Gus a pencil longer than Gus.")],
      play: `$ ${me.id} giant-pencil\n/ ${me.id} giant-pencil ${them.id}\n~ ${them.id} size 1\n${them.id} delighted: Now I can draw the line. The big one.\n@ ${them.id} round run\n+ pencil-line slide-in\n! pencil-line sparks\n${them.id} proud: On this side, everything is straight.\n${me.id} worried: And on that side?\n${them.id} calm: On that side is the bakery.`,
    }),
  }),
  keptBy("mayor", {
    id: "king-plum", title: "King for a minute", hint: "The mayor has a hat for every day. Give him the one that he does not dare to buy.", deeds: ["give"], when: holding("crown"),
    enact: ({ me, them }) => ({
      title: "The first and shortest", told: `${me.name} gave ${them.name} a crown and he reigned for about a minute`, whispers: ["he signed eleven laws and all of them were his name", "the crown was a size too kind"], things: [keepsake("crown")], feelings: warmly(me, them, 2), leaves: [holds(me), coins(me, 20), fact(me, "Knelt to King Plum the First.")],
      play: `$ ${me.id} crown\n/ ${me.id} crown ${them.id}\n${them.id} shocked: For me? In front of everybody? I could not. Kneel.\n= ${me.id} kneel ${them.id}\n^ sunset\n~ ${them.id} size 3\n${them.id} proud: My first law. Everybody is to look at me.\n* ${me.id} look-up scared\n${them.id} worried: My second law. Somebody get me down.\n~ ${them.id} size 0\n! ${them.id} confetti`,
    }),
  }),
  keptBy("nell", {
    id: "front-page", title: "Not for the paper", hint: "Tell Nell a secret, and count to three.", deeds: ["secret"],
    enact: ({ me, them, chance }) => ({
      title: "Extra", told: `${me.name} told ${them.name} a secret and it rained the front page`, whispers: ["there was a second edition with the socks in it"], things: [FRONT_PAGE], leaves: [coins(me, 5), fact(me, "Was on the front page, spelled wrong.")],
      play: `* ${me.id} whisper sly\n${me.id} sly: This is not for the paper.\n= ${them.id} write 2\n${them.id} sly: Of course not.\n% things front-page\n* everyone look-up shocked\n${me.id} shocked: ${chance.pick(["It is raining the paper. I am on all of them.", "That is my face. That is my face again."])}\n${them.id} proud: I spelled your name wrong. That was to protect you.\n! ${me.id} stars`,
    }),
  }),
  keptBy("nell", {
    id: "meets-ground", title: "Page three", hint: "Nell always gets there too late. Trip over, and be in a picture with her straight after.", deeds: ["selfie"], when: rightAfter("fall-over", "slip", "faint"),
    enact: ({ me, them }) => ({
      title: "Once more, for the paper", told: `${me.name} fell over a second time so that ${them.name} could print it`, whispers: ["the pavement has been asked for its side"], feelings: warmly(me, them), leaves: [coins(me, 8), fact(me, "Made page three by falling over.")],
      play: `${them.id} sly: I missed it. Could you do that again? With the leg?\n* ${me.id} fall-over shocked\n! ${them.id} sparks\n${me.id} worried: Did you get it?\n${them.id} calm: I had my thumb on it. Once more, and look surprised.\n= ${me.id} faint\n! ${them.id} sparks\n${them.id} delighted: Lovely. Local person meets ground.\n~ ${me.id} big-head 2\n${me.id} proud: Was that my good side?\n${them.id} calm: It was mostly your shoes.`,
    }),
  }),
  keptBy("dot", {
    id: "one-coin", title: "One coin, well looked after", hint: "Give Dot one coin. Only one. Then take a step back.", deeds: ["give"], when: holding("coin"),
    enact: ({ me, them }) => ({
      title: "Interest", told: `${me.name} gave ${them.name} one coin and ${them.name} bought the pavement with it`, whispers: ["the lamp posts are next"], things: [keepsake("coin"), keepsake("money-bag")], feelings: warmly(me, them), leaves: [holds(me), coins(me, 9), fact(me, "Was the first to put money into Dot.")],
      play: `$ ${me.id} coin\n/ ${me.id} coin ${them.id}\n${them.id} sly: One coin. Watch.\n+ money-bag pop-in\n+ money-bag grow\n~ ${them.id} size 3\n% things coin\n${them.id} proud: I have just bought the pavement. You are standing on it.\n${me.id} worried: How much do I owe you?\n${them.id} calm: Nothing. You were in early. Here are nine.\n~ ${them.id} size 0\n! ${me.id} money`,
    }),
  }),
  keptBy("kevin", {
    id: "his-people", title: "The dance of his people", hint: "Kevin watches the robot dance very closely. Do it, and then shake his hand.", deeds: A_GREETING, when: rightAfter("robot-dance"),
    enact: ({ me, them }) => ({
      title: "He knew the steps", told: `${me.name} did the robot and ${them.name} knew all the steps, as did three others`, whispers: ["they are all called Kevin", "it is a very large family with one plug"], feelings: warmly(me, them, 2), leaves: [coins(me, 8), fact(me, "Was taught a step by Kevin that needs a socket.")],
      play: `= ${me.id} handshake ${them.id} 2\n! ${them.id} sparks\n${them.id} shocked: That was the dance of my people. Of people.\n= ${them.id} robot-dance 3\n~ ${them.id} copies 2\n! ${them.id} notes\n${me.id} worried: There are more of you.\n${them.id} delighted: They are from work!\n= ${me.id} robot-dance 3\n~ ${them.id} copies 0\n! ${them.id} hearts`,
    }),
  }),
  keptBy("kevin", {
    id: "invited", title: "Invited", hint: "Kevin keeps a party hat at the bank. All that is missing is a letter.", deeds: ["give"], when: holding("letter"),
    enact: ({ me, them }) => ({
      title: "He accepts", told: `${me.name} invited ${them.name} to something and ${them.name} was early`, whispers: ["he brought a stapler and it was the best present there"], things: [keepsake("letter"), thing("party-cake", "cake", "pink")], feelings: warmly(me, them, 3), leaves: [holds(me), coins(me, 10), fact(me, "Invited Kevin to something."), fact(them, "Has been invited to something.")],
      play: `$ ${me.id} letter\n${me.id} happy: It is an invitation. It has your name on it.\n/ ${me.id} letter ${them.id}\n* ${them.id} cry delighted\n${them.id} delighted: I accept! I have been ready since April!\n+ party-cake drop-in\n% confetti\n* everyone dance delighted\n${me.id} worried: It is only the two of us.\n${them.id} delighted: That is one more than last year!\n! ${them.id} fireworks`,
    }),
  }),
  keptBy("bertrand", {
    id: "warm-after-all", title: "Warm after all", hint: "Everybody says that the café owner is cold. Nobody has hugged him to check.", deeds: ["hug"],
    enact: ({ me, them }) => ({
      title: "Somebody checked", told: `${me.name} hugged ${them.name} and said that he was warm`, whispers: ["the milk has not been the same since", "he is thinking of becoming an oven"], feelings: warmly(me, them, 3), leaves: [coins(me, 8), fact(me, "Has hugged a fridge and called him warm.")],
      play: `= ${me.id} hug ${them.id}\n${them.id} shocked: Something in me has come on. I do not have that button.\n^ sunset\n! ${them.id} hearts\n${me.id} happy: You are warm.\n${them.id} worried: Say it again, and slowly. I am going to need it in January.\n~ ${them.id} size 1\n% petals\n* ${them.id} cry delighted`,
    }),
  }),
  keptBy("bertrand", {
    id: "second-half", title: "The second half of a song", hint: "Bertrand has hummed the end of the same song for years. Sing him the beginning.", deeds: ["serenade"],
    enact: ({ me, them }) => ({
      title: "So that is how it starts", told: `${me.name} sang the first half of a song and ${them.name} had the second`, whispers: ["the third half is with a freezer in another town"], feelings: warmly(me, them, 2), leaves: [coins(me, 8), fact(me, "Knows the first half of Bertrand's song.")],
      play: `= ${me.id} sing 3\n! ${me.id} notes\n${them.id} shocked: I know that one. I only ever had the end of it.\n= ${them.id} sing 3\n^ night\n~ ${me.id} float 1\n~ ${them.id} float 1\n% snow\n${me.id} delighted: It is snowing!\n${them.id} happy: It does that at the good part. I thought it was a fault.`,
    }),
  }),
  keptBy("stoop", {
    id: "sandwich-case", title: "The sandwich case", hint: "A small witness runs sideways over the square. Meet it, then tell Officer Stoop a secret.", deeds: ["secret"], when: onceDone("meet-crab"),
    enact: ({ me, them }) => ({
      title: "Nine years", told: `${me.name} told ${them.name} about the crab and the sandwich case was closed for four seconds`, whispers: ["the crab has a brother who does pickles", "the crab was only minding it"], things: [SANDWICH], feelings: warmly(me, them, 4), leaves: [coins(me, 30), fact(me, "Solved the sandwich case."), fact(them, "Has a new sandwich case.")],
      play: `* ${me.id} whisper sly\n${me.id} sly: It was a crab. It went off sideways.\n^ storm\n${them.id} shocked: Sideways. For nine years I looked in front of me.\n+ sandwich slide-in\n${them.id} delighted: That is it! That is my writing on the crust!\n! ${them.id} fireworks\n* everyone cheer delighted\n* ${them.id} look-down worried\n${them.id} angry: There is a bite out of it. Nobody leaves.`,
    }),
  }),
  keptBy("stoop", {
    id: "deputy", title: "The new deputy", hint: "Play detective. Then shake Officer Stoop's hand and try not to look guilty.", deeds: [...A_GREETING, "secret-handshake"], when: rightAfter("detective"),
    enact: ({ me, them }) => ({
      title: "Hired, or arrested", told: `${them.name} arrested ${me.name} and then gave them the job`, whispers: ["the badge is a biscuit tin lid", "the biscuits are now evidence"], feelings: warmly(me, them, 2), leaves: [coins(me, 10), fact(me, "Is a deputy. The badge used to be a lid.")],
      play: `= ${me.id} handshake ${them.id} 2\n${them.id} sly: That is a detective's hand. Or a thief's.\n${me.id} scared: I only found a footprint. It was mine.\n~ ${them.id} copies 2\n* ${them.id} point angry\n${them.id} delighted: A clue and a confession! In one morning!\n~ ${them.id} copies 0\n${them.id} proud: You start on Monday. Bring your own whistle.\n! ${me.id} sparks\n= ${me.id} salute`,
    }),
  }),
  keptBy("ivo", {
    id: "high-and-dry", title: "High and dry", hint: "Splash about in the fountain or paddle in the pond. Then hug a retired pirate.", deeds: ["hug"], when: rightAfter("splash-about", "paddle"),
    enact: ({ me, them }) => ({
      title: "High and dry", told: `${me.name} hugged ${them.name} while still wet and ${them.name} went straight up`, whispers: ["pirates float if you startle them"], feelings: [{ who: them.id, about: me.id, by: -1 }], leaves: [coins(me, 8), fact(me, "Has seen how high Ivo goes.")],
      play: `= ${me.id} hug ${them.id}\n! ${them.id} splash\n${them.id} scared: You are wet. You are wet all over. It is on my sleeve.\n~ ${them.id} float 4\n* ${me.id} look-up shocked\n${me.id} worried: Ivo, how are you doing that?\n${them.id} scared: I have not asked, and I am not coming down.\n${me.id} calm: I have dried off a bit.\n~ ${them.id} float 0\n${them.id} proud: A pirate goes up now and then, to look for ships.`,
    }),
  }),
  keptBy("ivo", {
    id: "eyes-shut", title: "Why Ivo shuts his eyes", hint: "Have a tea party with Ivo, who drinks with his eyes shut. Keep yours open.", deeds: ["tea-party"],
    enact: ({ me, them }) => ({
      title: "Every day at four", told: `${me.name} had tea with ${them.name} and saw what he does not look at`, whispers: ["the tea goes out with the tide", "the fish takes two sugars"], things: [keepsake("fish")], feelings: warmly(me, them), leaves: [coins(me, 8), fact(me, "Knows why Ivo drinks tea with his eyes shut.")],
      play: `= ${them.id} drink\n${them.id} calm: Now we shut our eyes.\n^ underwater\n% bubbles\n+ fish slide-in\n${me.id} shocked: There is a fish in the street.\n+ fish grow\n~ ${me.id} float 1\n${them.id} calm: Is it gone? Tell me when it is gone.\n+ fish fly-away\n^ day\n${me.id} worried: Does that happen often?\n${them.id} tired: Only with tea.`,
    }),
  }),
  keptBy("agnes", {
    id: "nothing-new", title: "She had heard", hint: "There is a neighbour in lavender who has never been told anything new. Go on, try.", deeds: ["secret"],
    enact: ({ me, them }) => ({
      title: "Old news", told: `${me.name} tried to tell ${them.name} a secret and ${them.name} finished it`, whispers: ["there are three of her on washing days"], leaves: [coins(me, 5), fact(me, "Will like Thursday, according to Agnes.")],
      play: `* ${me.id} whisper sly\n${me.id} sly: Nobody knows this yet.\n${them.id} calm: The lamp post, dear. On Tuesday. You said sorry to it.\n* ${me.id} jump shocked\n${me.id} shocked: I had not even started.\n~ ${them.id} copies 2\n${them.id} sly: We know, dear. All of us.\n~ ${them.id} copies 0\n${them.id} calm: Now I will tell you one. You are going to like Thursday.\n! ${me.id} question`,
    }),
  }),
  keptBy("agnes", {
    id: "for-the-landing", title: "Boo, dear", hint: "Tiptoe about first. Then shout boo at Agnes, and see which of you jumps.", deeds: ["boo"], when: rightAfter("tiptoe"),
    enact: ({ me, them }) => ({
      title: "Boo, dear", told: `${me.name} crept up on ${them.name} and was the one who jumped`, whispers: ["she had knitted the landing in advance"], things: [SCARF], feelings: warmly(me, them), leaves: [coins(me, 5), fact(me, "Was frightened by Agnes, who was standing still.")],
      play: `@ ${me.id} ${them.id} sneak\n${them.id} calm: Not yet, dear. Breathe in first.\n* ${me.id} panic scared\n~ ${me.id} float 3\n${me.id} shocked: How did you know?\n${them.id} sly: You told your shoes, dear. They squeak.\n+ scarf drop-in\n${them.id} calm: I knitted this for you to land on.\n~ ${me.id} float 0\n! ${me.id} poof`,
    }),
  }),
  keptBy("tobias", {
    id: "a-letter-of-his-own", title: "Addressed to Tobias", hint: "One neighbour has carried every letter in town and never had one. Give him his.", deeds: ["give"], when: holding("letter"),
    enact: ({ me, them }) => ({
      title: "Post for the postman", told: `${me.name} gave ${them.name} a letter with his own name on it`, whispers: ["it said hello, and he has framed the hello", "he has read it aloud, with a voice of his own"], things: [keepsake("letter")], feelings: warmly(me, them, 4), leaves: [holds(me), holds(them, keepsake("letter")), coins(me, 15), fact(me, "Wrote to Tobias."), fact(them, "Has had a letter.")],
      play: `$ ${me.id} letter\n${me.id} happy: This one says Tobias.\n/ ${me.id} letter ${them.id}\n* ${them.id} shiver shocked\n${them.id} shocked: That is my name. That is how I spell it.\n= ${them.id} read 2\n${them.id} delighted: It says hello! It says it twice!\n~ ${them.id} float 2\n% things letter\n= ${them.id} spin 2\n! ${them.id} fireworks\n~ ${them.id} float 0\n= ${them.id} hug ${me.id}`,
    }),
  }),
  keptBy("lorna", {
    id: "local-handshake", title: "The local handshake", hint: "Lorna has learned how everybody here shakes hands. Try the secret one. Do not count.", deeds: ["secret-handshake"],
    enact: ({ me, them }) => ({
      title: "And now the other hands", told: `${me.name} learned a handshake from ${them.name} and left the ground`, whispers: ["there is a seventh part and it is only for weddings"], feelings: warmly(me, them, 2), leaves: [coins(me, 8), fact(me, "Can do a handshake from two towns over.")],
      play: `= ${me.id} handshake ${them.id} 3\n${them.id} happy: Very good. And now the other hands.\n! ${them.id} sparks\n~ ${me.id} float 2\n~ ${them.id} float 2\n^ space\n${me.id} worried: My feet have stopped touching anything.\n${them.id} calm: Yes. As is usual here.\n* ${me.id} refuse worried\n${them.id} scared: Ha ha. Nor is it. Down, please.\n~ ${them.id} float 0\n~ ${me.id} float 0`,
    }),
  }),
];

/** Things of theirs that somebody finds without them. */
export const BEHIND_THEIR_BACKS: readonly Secret[] = [
  {
    id: "a-likeness", title: "A likeness", hint: "Stand on the empty pedestal until it suits you, and only then unveil yourself.", deeds: ["unveil"], when: rightAfter("be-a-statue"),
    enact: ({ me }) => ({
      title: "A likeness", told: `${me.name} was unveiled on the pedestal as Mayor Plum`, whispers: ["the mayor has asked for the whiskers to be put right"], things: [thing("plaque", "signpost", "gold", "MAYOR PLUM")], leaves: [coins(me, 12), fact(me, "Is a statue of Mayor Plum, according to the sign.")],
      play: `* ${me.id} present proud\n! ${me.id} confetti\n+ plaque drop-in\n* ${me.id} look-down shocked\n${me.id} worried: It says Mayor Plum. They had it ready.\n+ plaque shake\n~ ${me.id} size 2\n${me.id} proud: Too late. I am up here now.\n! ${me.id} fireworks\n= ${me.id} flex 2`,
    }),
  },
  {
    id: "lornas-aunt", title: "Lorna's aunt", hint: "Lorna waves at one star every night. Stand by the telescope after dark and wave, too.", deeds: ["wave"], when: both(at("telescope"), afterDark),
    enact: ({ me }) => ({
      title: "Family from two towns over", told: `${me.name} waved at a star and Lorna's aunt pulled over`, whispers: ["she had only stopped to ask the way", "she left a casserole and it is still moving"], things: [SAUCER], leaves: [coins(me, 20), fact(me, "Has met Lorna's aunt.")],
      play: `* ${me.id} wave happy\n^ space\n+ saucer drop-in\n! saucer question\n* ${me.id} jump shocked\n${me.id} shocked: It waved back. It has a great many arms for that.\n+ saucer shake\n~ ${me.id} float 2\n${me.id} calm: I will tell her. Wrap up, and eat something. Yes.\n~ ${me.id} float 0\n! saucer hearts\n+ saucer fly-away\n${me.id} worried: She meant all of the necks.`,
    }),
  },
  {
    id: "nobody-writes", title: "Nobody writes back", hint: "Post a letter to nobody. Then look in the box, because nobody has answered.", deeds: ["post"], when: rightAfter("post-to-nobody"),
    enact: ({ me }) => ({
      title: "A letter from Nobody", told: `${me.name} wrote to nobody and got a very nice answer`, whispers: ["Nobody has lovely handwriting"], things: [keepsake("letter")], leaves: [holds(me, keepsake("letter")), coins(me, 10), fact(me, "Has a pen friend called Nobody.")],
      play: `= ${me.id} peer\n$ ${me.id} letter\n= ${me.id} read 2\n${me.id} shocked: It is from Nobody. With a capital N.\n^ sunset\n${me.id} happy: Nobody thinks about me all day. That is kind.\n% petals\n! ${me.id} hearts\n${me.id} delighted: Nobody is coming to tea on Sunday! I must bake!`,
    }),
  },
];
