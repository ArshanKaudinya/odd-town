/** What the things that stand about in town do for whoever comes at the right moment. */
import { coins, fact, holds } from "../deeds/deed.ts";
import { keepsake } from "../keepsakes.ts";
import { thing } from "../scenes/form.ts";
import type { Secret } from "../secrets.ts";
import { DUCKS, GHOST, WHALE } from "./things.ts";
import { afterDark, at, between, both, everyNth, holding, notYet, rightAfter, soonAfter } from "./when.ts";

const [A_HUNDRED, THE_LAST_ONE] = [100, 1];

export const AT_THE_RIGHT_PLACE: readonly Secret[] = [
  {
    id: "brass-goose", title: "The brass goose", hint: "The goose on the fountain only listens to those who bow to it.", deeds: ["bow"], when: at("fountain"),
    enact: ({ me }) => ({
      title: "The brass goose", told: `${me.name} bowed to the fountain and the brass goose bowed back`, whispers: ["the goose has taken a pupil"], leaves: [coins(me, 15), fact(me, "The brass goose nodded to them once.")],
      play: `= ${me.id} bow\n! ${me.id} sparks\n* ${me.id} jump shocked\n${me.id} shocked: It bowed. You all saw that it bowed.\n! ${me.id} money`,
    }),
  },
  {
    id: "everything-they-had", title: "The very last coin", hint: "Give the fountain the very last coin you have.", deeds: ["wish"], when: ({ life }) => life.coins === THE_LAST_ONE,
    enact: ({ me }) => ({
      title: "All of it", told: `${me.name} gave the fountain their last coin and it gave them everybody else's`, whispers: ["the fountain has never liked rich people"], things: [keepsake("coin")], leaves: [coins(me, 40), fact(me, "Gave away their last coin and could not get rid of the others.")],
      play: `$ ${me.id} coin\n* ${me.id} look-down sad\n= ${me.id} throw\n$ ${me.id} nothing\n! ${me.id} splash\n${me.id} sad: That was all of it.\n% things coin\n* ${me.id} look-up shocked\n~ ${me.id} pile 4 coin\n${me.id} shocked: It has been saving up for somebody.\n! ${me.id} money`,
    }),
  },
  {
    id: "third-coin", title: "The third coin", hint: "The fountain does not listen to every coin. It listens to the third.", deeds: ["wish"], when: everyNth(3),
    enact: ({ me }) => ({
      title: "Granted, briefly", told: `${me.name} wished to be taller and could see into the bakery for a moment`, whispers: ["it only does height on weekdays"], things: [keepsake("coin")], leaves: [coins(me, 4), fact(me, "Was tall for a moment.")],
      play: `$ ${me.id} coin\n= ${me.id} throw\n$ ${me.id} nothing\n! ${me.id} splash\n${me.id} calm: I wished to be a little taller.\n~ ${me.id} size 3\n${me.id} shocked: Who told it?\n* ${me.id} look-down worried\n${me.id} happy: I can see into the bakery. The rolls are asleep.\n~ ${me.id} size 0\n! ${me.id} sparks\n${me.id} calm: That will do. Thank you.`,
    }),
  },
  {
    id: "back-of-the-moon", title: "The back of the moon", hint: "The first go on the trampoline is only for getting to know it. Go straight up again.", deeds: ["bounce"], when: rightAfter("bounce", "trampoline-flop"),
    enact: ({ me }) => ({
      title: "Too high", told: `${me.name} bounced too high and interrupted the moon`, whispers: ["the moon has asked for a net"], things: [thing("moon", "moon")], leaves: [coins(me, 5), fact(me, "Has seen the moon from behind.")],
      play: `= ${me.id} bounce 3\n~ ${me.id} float 4\n^ space\n+ moon slide-in\n${me.id} shocked: Good evening. Sorry. I was only bouncing.\n+ moon shake\n${me.id} calm: It has a nice back. I do not think it gets told.\n! moon hearts\n^ day\n~ ${me.id} float 0\n! ${me.id} smoke\n= ${me.id} bounce`,
    }),
  },
  {
    id: "thirteen-o-clock", title: "Thirteen o'clock", hint: "The town bell can count to thirteen. It only does so in the hour after midnight.", deeds: ["ring-the-bell"], when: between(0, 1),
    enact: ({ me }) => ({
      title: "The thirteenth stroke", told: `${me.name} rang the bell at midnight and it did one more by itself`, whispers: ["there is an extra hour and it is kept in a drawer", "somebody from yesterday is still here"], leaves: [coins(me, 25), fact(me, "Was there at thirteen o'clock.")],
      play: `= ${me.id} pull-rope 3\n! ${me.id} notes\n${me.id} calm: Eleven. Twelve.\n* ${me.id} look-up worried\n! ${me.id} exclamation\n${me.id} shocked: Thirteen.\n^ space\n~ ${me.id} copies 3\n${me.id} worried: Which of us are from yesterday?\n* ${me.id} point shocked\n${me.id} tired: Off you go. It is only tomorrow for one of us.\n~ ${me.id} copies 0\n! ${me.id} poof`,
    }),
  },
  {
    id: "cloudy-with-crust", title: "Cloudy, with a crust", hint: "Kick the weather machine, and then ask it for some weather.", deeds: ["weather-lever"], when: rightAfter("kick-the-machine"),
    enact: ({ me }) => ({
      title: "Cloudy, with a crust", told: `${me.name} kicked the weather machine and it rained pies`, whispers: ["there was a light custard towards evening"], things: [keepsake("pie")], leaves: [holds(me, keepsake("pie")), coins(me, 5), fact(me, "Has been rained on by pies.")],
      play: `= ${me.id} pull-rope 2\n! ${me.id} smoke\n${me.id} worried: It is making a noise like lunch.\n^ storm\n% things pie\n* ${me.id} panic shocked\n~ ${me.id} pile 3 pie\n${me.id} calm: Cherry. It has forgiven me.\n^ day\n~ ${me.id} pile 0 pie\n$ ${me.id} pie\n= ${me.id} eat-up 2`,
    }),
  },
  {
    id: "the-slow-way-down", title: "The slow way down", hint: "Take an umbrella with you into the cannon. Coming down is the better half.", deeds: ["human-cannon", "confetti-cannon"], when: holding("umbrella"),
    enact: ({ me }) => ({
      title: "The slow way down", told: `${me.name} went up with a bang and came down with an umbrella, around teatime`, whispers: ["they stopped twice on the way, for the view"], things: [keepsake("umbrella")], leaves: [coins(me, 10), fact(me, "Came down slowly.")],
      play: `$ ${me.id} umbrella\n! ${me.id} smoke\n~ ${me.id} float 4\n! ${me.id} fireworks\n${me.id} scared: That was the loud part.\n^ sunset\n% petals\n${me.id} happy: I can see all the roofs. Gus has written his name on his.\n~ ${me.id} float 2\n${me.id} calm: I am in no hurry.\n~ ${me.id} float 0\n= ${me.id} bow\n! ${me.id} confetti`,
    }),
  },
  {
    id: "the-whole-band", title: "The whole band", hint: "Sing, then air guitar, then air drums. Then up on the bandstand, before the band gets cold.", deeds: ["busk"], when: soonAfter("sing", "air-guitar", "air-drums"),
    enact: ({ me }) => ({
      title: "Together at last", told: `${me.name} played the bandstand as all four members of the band`, whispers: ["the one on the left never practised", "they have split up over who is who"], leaves: [coins(me, 40), fact(me, "Was once a whole band.")],
      play: `~ ${me.id} copies 2\n${me.id} proud: We have never all been in one place before.\n^ night\n= ${me.id} air-guitar 3\n! ${me.id} notes\n= ${me.id} sing 3\n! ${me.id} fireworks\n= ${me.id} headbang 4\n! ${me.id} money\n${me.id} worried: We are splitting up. I want to go my own way.\n~ ${me.id} copies 0\n= ${me.id} bow\n! ${me.id} confetti`,
    }),
  },
  {
    id: "a-push-from-the-bear", title: "A push from the bear", hint: "Try to swing higher than the bear. Then have a quiet swing, and the bear will show you how.", deeds: ["swing"], when: rightAfter("outswing-the-bear"),
    enact: ({ me }) => ({
      title: "A push from the bear", told: `${me.name} had a swinging lesson from the bear and went all the way round`, whispers: ["the bear gives lessons on Thursdays, and nobody has come back"], leaves: [coins(me, 10), fact(me, "Has had a swinging lesson from a bear.")],
      play: `* ${me.id} sit happy\n${me.id} calm: Thank you, I can manage by myself.\n~ ${me.id} float 1\n${me.id} worried: That is really high enough.\n~ ${me.id} float 4\n^ space\n${me.id} shocked: So that is how you do it!\n! ${me.id} stars\n^ day\n~ ${me.id} float 0\n! ${me.id} smoke\n= ${me.id} salute\n${me.id} tired: I would like to be taught by somebody smaller.`,
    }),
  },
  {
    id: "the-birds-have-heard", title: "The birds have heard", hint: "Launch the goose. Then try to feed any other bird in this town.", deeds: ["feed-the-ducks", "feed-the-pigeon", "feed-the-goose"], when: soonAfter("launch-the-goose"),
    enact: ({ me }) => ({
      title: "Returned with thanks", told: `${me.name} launched a goose and the other birds sent back the bread`, whispers: ["there was a meeting on the roof of the bakery", "the pigeon spoke for nine minutes"], things: [keepsake("slice-of-toast")], leaves: [coins(me, 8), fact(me, "Said sorry to a goose in front of its friends.")],
      play: `= ${me.id} offer\n${me.id} happy: Here. Crumbs. The good ones.\n! ${me.id} anger\n* ${me.id} look-up worried\n${me.id} worried: They have all turned their backs. At the same time.\n% things slice-of-toast\n* ${me.id} panic scared\n${me.id} shocked: They are returning it.\n= ${me.id} bow\n${me.id} sad: I am sorry about the goose. It flew beautifully.\n! ${me.id} hearts`,
    }),
  },
  {
    id: "a-small-favour", title: "A small favour", hint: "Come to the cash machine with a hundred coins. It has been meaning to ask you something.", deeds: ["withdraw"], when: both(({ life }) => life.coins >= A_HUNDRED, notYet("a-small-favour")),
    enact: ({ me }) => ({
      title: "This is awkward", told: `${me.name} went to the bank for money and the bank borrowed four coins`, whispers: ["the bank is saving up for a bigger door"], leaves: [coins(me, -4), fact(me, "Is owed four coins by the bank.")],
      play: `= ${me.id} knock 2\n! ${me.id} question\n= ${me.id} peer\n${me.id} calm: It says that this is awkward.\n${me.id} shocked: It wants to borrow four coins.\n* ${me.id} think sly\n= ${me.id} offer\n! ${me.id} money\n~ ${me.id} size 2\n${me.id} proud: I asked what it was for. It said a rainy day.\n^ storm\n% rain\n${me.id} worried: That was quick.`,
    }),
  },
  {
    id: "a-seat-for-the-bench", title: "Somebody joins the bench", hint: "Sit on the bench. Then sit on it again at once. Others would like to sit there, too.", deeds: ["rest"], when: rightAfter("rest"),
    enact: ({ me }) => ({
      title: "Is this taken?", told: `${me.name} was sitting on the bench when another bench sat down next to them`, whispers: ["the two benches are cousins", "one of them is only a sofa in disguise"], things: [thing("other-bench", "bench", "teal")], leaves: [coins(me, 5), fact(me, "Had a bench sit down next to them.")],
      play: `* ${me.id} sit calm\n+ other-bench slide-in\n* ${me.id} look-down shocked\n${me.id} shocked: It is a bench. It has come to sit down.\n+ other-bench shake\n! other-bench hearts\n${me.id} worried: They have a lot to say to each other.\n* ${me.id} stand calm\n${me.id} calm: I will leave you two to it.\n+ other-bench vanish`,
    }),
  },
  {
    id: "end-of-the-hopscotch", title: "The end of the hopscotch", hint: "Nobody has finished the hopscotch. Nobody has gone round three times without a break, either.", deeds: ["hopscotch"], when: ({ before }) => before.slice(-2).filter((one) => one === "hopscotch").length === 2,
    enact: ({ me }) => ({
      title: "Eleven", told: `${me.name} got to the end of the hopscotch and there was a door`, whispers: ["behind it is more hopscotch"], things: [thing("last-door", "door", "red"), keepsake("trophy")], leaves: [holds(me, keepsake("trophy")), coins(me, 25), fact(me, "Has finished the hopscotch.")],
      play: `= ${me.id} bounce 3\n${me.id} tired: Nine. Ten.\n+ last-door pop-in\n${me.id} shocked: Eleven has a door in it.\n= ${me.id} knock 2\n! last-door question\n${me.id} calm: They want me to wipe my feet.\n! last-door fireworks\n$ ${me.id} trophy\n+ last-door vanish\n${me.id} proud: I am not allowed to say what is in there. It is warm.`,
    }),
  },
  {
    id: "you-again", title: "It is for you", hint: "Ring any number in the telephone box. Then stay, and answer when it rings.", deeds: ["answer-phone"], when: rightAfter("ring-somebody"),
    enact: ({ me }) => ({
      title: "Engaged", told: `${me.name} rang a number, answered it, and sounded busy`, whispers: ["they have agreed to have lunch"], things: [keepsake("telephone")], leaves: [coins(me, 6), fact(me, "Has rung themselves up and been a little short.")],
      play: `$ ${me.id} telephone\n${me.id} calm: Hello? Who is this?\n~ ${me.id} copies 1\n* ${me.id} jump shocked\n${me.id} shocked: It is me. I sound busy.\n! ${me.id} question\n${me.id} worried: I asked how I was. I said that I would ring back.\n~ ${me.id} copies 0\n$ ${me.id} nothing\n${me.id} sad: I never do.`,
    }),
  },
  {
    id: "a-whale-in-the-pond", title: "The one that took them for a walk", hint: "Look for whales through the telescope. Then go fishing, and hold on tight.", deeds: ["fish"], when: rightAfter("look-for-whales"),
    enact: ({ me }) => ({
      title: "Slightly too big", told: `${me.name} caught a whale in the duck pond and let it go, more or less`, whispers: ["the ducks had been hiding it", "it was a small whale in a tight pond"], things: [WHALE], leaves: [coins(me, 20), fact(me, "Caught a whale in the duck pond.")],
      play: `= ${me.id} fish 2\n! ${me.id} exclamation\n= ${me.id} pull-rope 3\n@ ${me.id} round run\n${me.id} scared: It is taking me for a walk.\n+ whale drop-in\n! whale splash\n% rain\n${me.id} worried: I have only brought the small pan.\n+ whale shake\n! whale hearts\n+ whale fly-away\n* ${me.id} wave delighted`,
    }),
  },
  {
    id: "a-different-bite", title: "A different sort of bite", hint: "Do the chicken dance, and then go fishing. Word gets round in a pond.", deeds: ["fish"], when: rightAfter("chicken-dance"),
    enact: ({ me }) => ({
      title: "That is not a fish", told: `${me.name} danced like a chicken and then caught one in the pond`, whispers: ["it squeaks when nobody is there"], things: [keepsake("rubber-chicken")], leaves: [holds(me, keepsake("rubber-chicken")), coins(me, 8), fact(me, "Was recognised by a rubber chicken.")],
      play: `= ${me.id} fish 2\n! ${me.id} exclamation\n= ${me.id} pull-rope 2\n$ ${me.id} rubber-chicken\n${me.id} shocked: That is not a fish.\n* ${me.id} look-down worried\n${me.id} worried: It says that it saw me dance. It has notes.\n% things rubber-chicken\n= ${me.id} chicken-dance 3\n${me.id} tired: They all have notes.`,
    }),
  },
  {
    id: "ducks-join-in", title: "The ducks join in", hint: "Do the chicken dance where the ducks can see it.", deeds: ["chicken-dance"], when: at("pond"),
    enact: ({ me }) => ({
      title: "From the beginning", told: `${me.name} did the chicken dance and the ducks corrected it`, whispers: ["the ducks tour in the summer"], things: [DUCKS], leaves: [coins(me, 8), fact(me, "Is late on the elbows, say the ducks.")],
      play: `= ${me.id} chicken-dance 3\n+ ducks slide-in\n+ ducks bounce\n! ducks notes\n${me.id} delighted: They know the second verse!\n= ${me.id} chicken-dance 3\n+ ducks grow\n${me.id} worried: The middle one says that I am late on the elbows.\n= ${me.id} chicken-dance 2\n! ducks confetti\n= ${me.id} bow`,
    }),
  },
  {
    id: "somebody-in-the-audience", title: "Somebody in the audience", hint: "Ghosts are shy. Tell the fire a ghost story after dark, and leave some room beside you.", deeds: ["ghost-story"], when: afterDark,
    enact: ({ me }) => ({
      title: "It had a question", told: `${me.name} told a ghost story and a ghost had to leave before the end`, whispers: ["it sleeps with the light on now"], things: [GHOST], leaves: [coins(me, 12), fact(me, "Has frightened a ghost.")],
      play: `* ${me.id} sit sly\n${me.id} sly: And then the door opened, all by itself.\n^ night\n+ ghost slide-in\n* ${me.id} jump scared\n${me.id} scared: Good evening. Do sit down. Or through.\n+ ghost shake\n! ghost question\n${me.id} calm: It would like to know whether the door was all right.\n+ ghost vanish\n${me.id} worried: I had not even got to the hinges.`,
    }),
  },
];
