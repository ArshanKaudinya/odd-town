/** Scenes with more running than talking: chases, dances, snow and things that go off too early. */
import { cross, warm } from "./arc.ts";
import { everydayForm, HANDY, withArticle, type Ending, type Everyday, type Prop } from "./everyday.ts";
import { thing, type Form } from "./form.ts";

/** Somebody has something that is not theirs, and it goes round the street. */
const chase: Everyday = {
  id: "chase", minutes: 14, weight: 3, people: [2, 3],
  draw: ({ chance, from, props }, a, b, [c = b]) => {
    const [item] = props(HANDY, 1) as [Prop];
    return {
      title: from(["Stop that neighbour", "Round and round", "Mine, I think"]), things: [item.as("item")],
      before: `
        + item pop-in
        ${a.id} shocked: ${from([`That is my ${item.noun}.`, `Is that my ${item.noun}?`, `Put the ${item.noun} down.`])}
        @ ${b.id} round run
        @ ${a.id} round run
        ! ${a.id} anger
        ${b.id} sly: ${from(["You will have to be quicker.", "I am only minding it.", "Finders, runners."])}
        @ ${b.id} left run
        @ ${a.id} ${b.id} run`,
      ending: chance.pick<() => Ending>([
        () => ({ play: `
            * ${a.id} fall-over tired
            ! ${a.id} stars
            ${b.id} worried: ${from(["Do you want it back?", "You can have it. It is not even warm.", "Are you all right down there?"])}
            @ ${b.id} ${a.id} walk
            ! ${a.id} hearts`, told: `${a.name} ran after ${b.name} for ${withArticle(item.noun)} and had to be given it lying down`, whispers: [`${a.name} sleeps on the pavement now`, `the ${item.noun} did all the running`], feelings: warm(a.id, b.id) }),
        () => ({ play: `
            + item break
            * everyone look-down shocked
            ${c.id} calm: ${from(["Now there is enough for everybody.", "Well. That settles that.", "I saw nothing. I saw all of it."])}`, told: `${a.name} and ${b.name} raced over ${withArticle(item.noun)} until nobody had one`, whispers: [`${b.name} breaks things for a living`, `there was never any ${item.noun}`], feelings: cross(a.id, b.id) }),
      ])(),
    };
  },
};
/** It snows on a perfectly ordinary day, and only one of them is prepared. */
const snowball: Everyday = {
  id: "snowball", minutes: 45, weight: 1.5, people: [2, 4],
  draw: ({ from }, a, b, [c = a]) => ({
    title: from(["Snow, briefly", "A cold minute", "Somebody ordered winter"]),
    before: `
      % snow
      * everyone look-up shocked
      ${a.id} delighted: ${from(["I knew keeping the scarf was right.", "Nobody move. It is settling.", "It is the good kind."])}
      @ ${a.id} back sneak
      ${b.id} calm: ${from(["I do not do snow.", "This will ruin the pavement.", "Is it meant to be this quiet?"])}
      * ${a.id} push sly
      ! ${b.id} splash
      * ${b.id} shiver shocked`,
    ending: { play: `
      @ ${b.id} ${a.id} run
      ! ${a.id} splash
      ${c.id} delighted: ${from(["Again. I was not ready to enjoy it.", "One all.", "Do me. No, do not do me."])}
      * everyone laugh delighted`, told: `it snowed for a minute and ${a.name} and ${b.name} used all of it`, whispers: [`${b.name} is allergic to weather`, `${a.name} keeps winter in a cupboard`], feelings: warm(a.id, b.id) },
  }),
};
/** Everybody joins in, and nobody knows how to stop. */
const conga: Everyday = {
  id: "conga", minutes: 26, weight: 2, people: [3, 4],
  draw: ({ from }, a, b, [c = b, d = c]) => ({
    title: from(["It started with one", "Nobody can stop", "A dance with no end"]),
    before: `
      * ${a.id} dance delighted
      ! ${a.id} notes
      ${b.id} worried: ${from(["Are you all right?", "Is that a condition?", "What is the music? There is no music."])}
      @ ${b.id} ${a.id} hop
      * ${b.id} dance happy
      @ ${c.id} ${b.id} hop
      * everyone dance delighted
      ! ${b.id} notes`,
    ending: { play: `
      ${c.id} worried: ${from(["How do we stop?", "Who is in charge of ending it?", "My legs have not been told."])}
      ${a.id} scared: ${from(["I thought you knew.", "I have been trying since noon.", "I joined in with you."])}
      @ ${d.id} round hop
      * everyone fall-over tired
      ! ${c.id} confetti`, told: `${a.name} started a dance and ${c.name} asked too late how it ends`, whispers: ["they are dancing yet, underground", `${a.name} is wanted for dancing in two towns`], feelings: warm(a.id, c.id) },
  }),
};
/** A rehearsal for fireworks is the same as fireworks. */
const rehearsal: Everyday = {
  id: "rehearsal", minutes: 50, weight: 1.5, people: [2, 3],
  draw: ({ from }, a, b, [c = b]) => ({
    title: from(["Only a rehearsal", "Not yet", "Safety first, then this"]), things: [thing("rocket", "rocket", "red")],
    before: `
      + rocket drop-in
      ${a.id} proud: ${from(["Nobody touch it until tonight.", "This is only a rehearsal.", "It cannot go off. I have asked it."])}
      ${b.id} sly: ${from(["What does this string do?", "Is it on?", "I only want to look with my hands."])}
      @ ${b.id} rocket sneak
      * ${b.id} point happy
      + rocket shake
      ! rocket sparks`,
    ending: { play: `
      @ ${a.id} right run
      + rocket fly-away
      ! ${b.id} fireworks
      * everyone cheer delighted
      ${c.id} calm: ${from(["And tonight, the real one.", "What will we do tonight, then?", "I give it eight. The end was sudden."])}
      ! ${a.id} fireworks`, told: `${b.name} pulled a string and ${a.name}'s fireworks were at the wrong time of day`, whispers: [`${b.name} set fire to the afternoon`, "there is a hole in the sky and it is ours"], feelings: [{ who: a.id, about: b.id, by: -1 }] },
  }),
};
/** Two people pass one another very quietly, for no reason. */
const sneaking: Everyday = {
  id: "sneaking", minutes: 22, weight: 2, people: [2, 2],
  draw: ({ from }, a, b) => ({
    title: from(["Very quietly", "Nothing to see", "Two secrets"]),
    before: `
      @ ${a.id} back sneak
      @ ${b.id} front sneak
      * everyone look-down sly
      ! ${a.id} exclamation
      ${a.id} shocked whisper: ${from(["You did not see me.", "Why are you sneaking?", "This is my sneaking spot."])}
      ${b.id} sly whisper: ${from(["I am not sneaking. These are my shoes.", "I was sneaking first.", "I am following somebody. Is it you?"])}`,
    ending: { play: `
      ! ${b.id} question
      ${a.id} calm whisper: ${from(["Shall we sneak together?", "What are we sneaking up on?", "Same time tomorrow?"])}
      @ ${a.id} left sneak
      @ ${b.id} ${a.id} sneak
      * everyone nod sly`, told: `${a.name} and ${b.name} sneaked into each other and went on as a pair`, whispers: [`${a.name} and ${b.name} are spies, and bad at it`, "there is a tunnel, and it is full"], feelings: warm(a.id, b.id) },
  }),
};
/** Something soft falls out of the sky for a while, and somebody has an explanation. */
const downpour: Everyday = {
  id: "downpour", minutes: 55, weight: 1.5, people: [2, 3],
  draw: ({ chance, from, props }, a, b, [c = a]) => {
    const item = chance.pick(props(HANDY, 6).filter(({ noun }) => ["cake", "pizza", "book", "egg", "cup", "ball", "present"].includes(noun)).concat(props(HANDY, 1)));
    return {
      title: from(["Not rain", "Cloudy, with something", "Look out above"]), things: [item.as("item")],
      before: `
        * everyone look-up calm
        ${a.id} calm: ${from(["It looks like rain.", "That cloud has corners.", "I felt a drop. It had a handle."])}
        % things item
        * everyone panic shocked
        @ ${b.id} round run
        ${a.id} shocked: ${from([`It is raining ${item.plural}.`, `${item.plural}. Out of the sky. On a weekday.`])}`,
      ending: { play: `
        ${c.id} proud: ${from(["I did ask for one. I did not say when to stop.", "I have a bucket. I have two buckets.", "They will be cheap tomorrow."])}
        * ${b.id} jump delighted
        ! ${b.id} stars
        * everyone cheer delighted`, told: `it rained ${item.plural} and ${c.name} had half expected it`, whispers: [`${c.name} controls the weather, and badly`, `the clouds are full of ${item.plural} and always were`] },
    };
  },
};

export const romps: readonly Form[] = [chase, snowball, conga, rehearsal, sneaking, downpour].map(everydayForm);
