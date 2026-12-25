/** What there is to do at the things that are there to be played with. Each model in `town/world` knows when its own moment comes: 0.8 seconds in, the first step begins. */
import { keepsake } from "../keepsakes.ts";
import { coins, fact, holds, warmly, type Deed } from "./deed.ts";

export const PLAYTHINGS: readonly Deed[] = [
  {
    id: "swing", group: "places", label: "Have a swing", about: "One swing is free. The bear has had the other one since Tuesday.", words: ["swing", "swings", "go on the swings", "have a swing", "playground", "swinging"], place: "swings", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "To and fro", told: `${me.name} had a swing next to the bear and neither of them said a word`, play: `= ${me.id} swing 2\n${me.id} delighted sit: ${chance.pick(["I can see over the bakery. They are out of buns.", "The bear nodded at me.", "My stomach is still at the front."])}\n= ${me.id} swing 2\n! ${me.id} stars` }),
  },
  {
    id: "outswing-the-bear", group: "places", label: "Swing higher than the bear", about: "Nobody has done it yet. The bear goes all the way round.", words: ["beat the bear", "swing higher", "race the bear"], place: "swings", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Higher", told: `${me.name} tried to swing higher than the bear, and the bear went all the way round`, leaves: [fact(me, "Lost to a bear on the swings.")], play: `= ${me.id} swing\n${me.id} proud sit: ${chance.pick(["Watch this, bear.", "I will have you know I trained for this."])}\n= ${me.id} swing 3\n! ${me.id} exclamation\n${me.id} shocked sit: ${chance.pick(["It went all the way round.", "The bear is not even holding on."])}` }),
  },
  {
    id: "dig-at-the-cross", group: "places", label: "Dig at the cross", about: "The sign says there is nothing down there. Somebody wrote that sign.", words: ["dig at the cross", "sandpit", "dig in the sand", "red cross", "treasure map"], place: "sandpit", needs: "nobody",
    enact: ({ me, chance }) => {
      const luck = chance.roll();
      const [found, what, by, line] = luck < 0.05 ? ["crown", "a crown", 20, "The sign lied. I knew it."] as const : luck < 0.4 ? ["coin", "four coins", 4, "Four coins. And a very cross worm."] as const : luck < 0.65 ? ["key", "a key", 0, "A key. Now I only need the door."] as const : luck < 0.85 ? ["rubber-duck", "a rubber duck", 0, "It has been waiting for a bath."] as const : ["spoon", "the spoon that dug the last hole", 0, "Somebody tried this with a spoon."] as const;
      return { title: "X", told: `${me.name} dug where the cross is and found ${what}`, things: [keepsake(found)], leaves: [holds(me, keepsake(found)), ...(by ? [coins(me, by)] : [])], play: `= ${me.id} dig 3\n! ${me.id} exclamation\n$ ${me.id} ${found}\n${me.id} ${by ? "delighted" : "worried"}: ${line}\n${by > 10 ? `= ${me.id} tada` : `* ${me.id} shrug calm`}` };
    },
  },
  {
    id: "sandcastle", group: "places", label: "Build a sandcastle", about: "Two towers, one flag and no door, which was noticed too late.", words: ["sandcastle", "build a sandcastle", "build a castle", "castle", "play in the sand"], place: "sandpit", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Two towers", told: `${me.name} built a castle and was not let in`, play: `= ${me.id} dig 2\n= ${me.id} pat 2\n! ${me.id} poof\n${me.id} ${chance.pick(["proud: I am the king of a very small beach.", "worried: I forgot the door.", "delighted: One room, sea view, no sea."])}\n= ${me.id} salute` }),
  },
  {
    id: "play-piano", group: "places", label: "Play the piano", about: "It knows the tune. You only have to keep up.", words: ["piano", "play the piano", "play piano", "keyboard"], place: "piano", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "With both hands", told: `${me.name} played the street piano, or stood close while it played`, play: `= ${me.id} drum 4\n! ${me.id} notes\n= ${me.id} headbang\n= ${me.id} drum 3\n${me.id} ${chance.pick(["proud: I had no idea I could do that.", "shocked: My hands were not even down.", "sly: I only know the one. It lasts all day."])}\n= ${me.id} bow` }),
  },
  {
    id: "piano-duet", group: "places", label: "Play a duet", about: "One plays, one sings, and the piano does as it likes.", words: ["duet", "play a duet", "sing together", "sing along"], place: "piano", needs: "somebody",
    enact: ({ me, them, chance }) => ({ title: "For four hands", told: `${me.name} and ${them.name} played a duet, and the piano won`, feelings: warmly(me, them), play: `@ ${them.id} right\n= ${me.id} drum 3\n= ${them.id} sing 2\n! ${them.id} notes\n${them.id} ${chance.pick(["delighted: That was nearly the same song.", "calm: We finished. You finished first."])}\n= ${me.id} drum 2\n* everyone laugh delighted` }),
  },
  {
    id: "seesaw", group: "places", label: "Seesaw with the goose", about: "The goose looks light. It is not.", words: ["seesaw", "see saw", "teeter totter", "go on the seesaw"], place: "seesaw", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Up", told: `${me.name} went on the seesaw with the goose and spent most of it in the air`, play: `* ${me.id} sit happy\n* ${me.id} sit shocked\n${me.id} worried sit: ${chance.pick(["Excuse me. I would like to come down.", "What do they feed you?", "It is looking at me on purpose."])}\n* ${me.id} sit delighted` }),
  },
  {
    id: "launch-the-goose", group: "places", label: "Launch the goose", about: "Sit down hard. The goose brought its own goggles.", words: ["launch the goose", "goose", "launch goose", "make the goose fly"], place: "seesaw", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Lift-off", told: `${me.name} launched the goose, which had asked for it`, play: `* ${me.id} sit sly\n! ${me.id} poof\n* ${me.id} sit delighted\n! ${me.id} stars\n${me.id} delighted sit: ${chance.pick(["Again! It said again.", "It went higher than the bank.", "It waved with both wings."])}` }),
  },
  {
    id: "hopscotch", group: "places", label: "Play hopscotch", about: "The squares go round in a ring, and a frog is ahead of you.", words: ["hopscotch", "play hopscotch", "chalk", "hop on the squares"], place: "hopscotch", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "One, two, three", told: `${me.name} played hopscotch ${chance.pick(["until eight came before one", "against a frog, and the frog was ahead"])}`, play: `= ${me.id} frog-hop 2\n= ${me.id} kangaroo 2\n! ${me.id} question\n= ${me.id} spin\n${me.id} ${chance.pick(["worried: Eight. And then one again. Oh.", "proud: Nineteen rounds. Or one long one.", "shocked: The frog says I stepped on a line."])}\n= ${me.id} bow` }),
  },
  {
    id: "bendy-mirror", group: "places", label: "Look in the mirror", about: "It shows what you look like to a spoon.", words: ["bendy mirror", "funny mirror", "look in the mirror"], place: "mirror", needs: "nobody",
    enact: ({ me, chance }) => {
      const [effect, level, line] = chance.pick([["big-head", 3, "Now there is room for all my ideas."], ["size", -2, "I have been further away than this."], ["size", 2, "I always knew I was tall inside."]] as const);
      return { title: "Not quite", told: `${me.name} looked in the bendy mirror and came away a different shape`, play: `= ${me.id} peer\n~ ${me.id} ${effect} ${level}\n${me.id} shocked: ${line}\n= ${me.id} flex\n~ ${me.id} none\n${me.id} calm: ${chance.pick(["That is better. I think.", "I will miss that."])}` };
    },
  },
  {
    id: "mirror-talk", group: "places", label: "Talk to your reflection", about: "It is a good listener. It is also a copycat.", words: ["reflection", "talk to myself", "talk to your reflection", "talk to the mirror"], place: "mirror", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Two of a kind", told: `${me.name} had a word with their reflection and the reflection had the last one`, play: `${me.id} proud point: ${chance.pick(["You look wonderful today.", "One of us is late again."])}\n= ${me.id} disco-point\n! ${me.id} question\n${me.id} shocked: ${chance.pick(["You did it first. I saw you.", "Which one of us said that?", "It waved. I had not waved yet."])}\n= ${me.id} stadium-wave 2\n= ${me.id} mime-box` }),
  },
  {
    id: "answer-phone", group: "places", label: "Answer the telephone", about: "It rings every few seconds. It is always for whoever picks it up.", words: ["answer the telephone", "telephone box", "phone box", "pick up the phone", "phone is ringing"], place: "phone-box", needs: "nobody",
    enact: ({ me, chance }) => ({
      title: "Hello?", told: `${me.name} answered the telephone, and it was ${chance.pick(["the moon, asking them to turn the lights down", "a fish with a complaint", "themselves, from next Thursday"])}`, things: [keepsake("telephone")],
      play: `! ${me.id} exclamation\n$ ${me.id} telephone\n${me.id} calm: Hello?\n${me.id} ${chance.pick([["shocked: It is the moon. It cannot sleep with the lights on.", "calm: Yes. I will tell the lamp posts."], ["worried: It is a fish. It says we parked on the pond.", "calm: No, I do not have a number for the ducks."], ["shocked: It is me. From Thursday.", "worried: I said to wear a hat."], ["delighted: Somebody wants to know if I am in.", "sad: I said no. They hung up."]]).join(`\n${me.id} `)}\n$ ${me.id} nothing\n* ${me.id} shrug calm`,
    }),
  },
  {
    id: "ring-somebody", group: "places", label: "Ring any number", about: "One coin. Whoever picks up has been expecting you.", words: ["call a number", "dial", "make a phone call", "wrong number", "ring any number"], place: "phone-box", price: 1, needs: "nobody",
    enact: ({ me, chance }) => {
      const asked = chance.pick(["Is anybody there? No? Good.", "Is that the sea? I will hold.", "One pie to the telephone box, please."]);
      return { title: "Wrong number", told: `${me.name} rang a number and it rang the box next to them`, things: [keepsake("telephone")], leaves: [coins(me, -1)], play: `! ${me.id} money\n$ ${me.id} telephone\n* ${me.id} think sly\n${me.id} sly: ${asked}\n${me.id} ${chance.pick(["shocked: They said they were expecting me.", "worried: It is ringing in here as well.", "delighted: They laughed first."])}\n$ ${me.id} nothing\n* ${me.id} laugh delighted` };
    },
  },
  {
    id: "spin-wheel", group: "places", label: "Spin the lucky wheel", about: "Two coins. It pays nothing, a little, or forty.", words: ["lucky wheel", "spin the wheel", "wheel", "try my luck", "win coins"], place: "lucky-wheel", price: 2, needs: "nobody",
    enact: ({ me, chance }) => {
      const luck = chance.roll();
      const [by, what, end] = luck < 0.04 ? [40, "won forty coins on the lucky wheel and had to sit down", "delighted: Forty! I would like to thank the wheel."] as const : luck < 0.2 ? [8, "won eight coins on the lucky wheel", "delighted: Eight. I am never spinning again. One more."] as const : luck < 0.5 ? [3, "won three coins on the lucky wheel for two", "proud: Three back for two. That is business."] as const : luck < 0.6 ? [0, "won a balloon on the lucky wheel", "happy: It is a balloon. It was the big prize."] as const : [0, "spun the lucky wheel and it landed on maybe", "sad: It says maybe. They all say maybe."] as const;
      const isBalloon = what.includes("balloon");
      return {
        title: "Round it goes", told: `${me.name} ${what}`, things: isBalloon ? [keepsake("balloon")] : [], leaves: [coins(me, by - 2), ...(isBalloon ? [holds(me, keepsake("balloon"))] : []), ...(by === 40 ? [fact(me, "Won the big one on the lucky wheel.")] : [])],
        play: `= ${me.id} pull-rope\n* ${me.id} look-up worried\n* ${me.id} think worried\n${isBalloon ? `$ ${me.id} balloon` : `! ${me.id} ${by ? "money" : "poof"}`}\n${me.id} ${end}\n${by === 40 ? `! ${me.id} fireworks\n= ${me.id} star-jump 2` : by ? `= ${me.id} dab` : `* ${me.id} shrug calm`}`,
      };
    },
  },
  {
    id: "human-cannon", group: "places", label: "Get in the cannon", about: "Straight up and straight down again. It has never missed.", words: ["cannon", "human cannonball", "get in the cannon", "fire the cannon", "shoot me up"], place: "cannon", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Three, two, one", told: `${me.name} was fired out of the cannon and landed back in it`, leaves: [fact(me, "Has been fired out of a cannon, twice if you count coming back.")], play: `= ${me.id} salute\n${me.id} proud: ${chance.pick(["Tell the bakery I said goodbye.", "I read the instructions. There was one.", "Three. Two. What comes after two?"])}\n! ${me.id} smoke\n~ ${me.id} float 4\n! ${me.id} stars\n${me.id} shocked: ${chance.pick(["There is a gull up here with a chair.", "I can see tomorrow.", "It is quiet. I like it."])}\n~ ${me.id} none\n! ${me.id} poof\n= ${me.id} dizzy` }),
  },
  {
    id: "confetti-cannon", group: "places", label: "Go up with confetti", about: "Two coins for the confetti. Going up is free.", words: ["confetti", "confetti cannon"], place: "cannon", price: 2, needs: "nobody",
    enact: ({ me, chance }) => ({ title: "With everything", told: `${me.name} went up with two coins' worth of confetti and came down with most of it`, leaves: [coins(me, -2)], play: `= ${me.id} salute\n${me.id} delighted: ${chance.pick(["All of it, please.", "It is nobody's birthday. That is why."])}\n! ${me.id} smoke\n~ ${me.id} float 4\n! ${me.id} fireworks\n% confetti\n= ${me.id} stadium-wave\n~ ${me.id} none\n${me.id} happy: ${chance.pick(["Some of it is in my ears.", "Who sweeps this up? Not me."])}` }),
  },
  {
    id: "weather-lever", group: "places", label: "Pull the lever", about: "There is one lever and a great deal of weather.", words: ["weather machine", "pull the lever", "lever", "change the weather", "make it rain", "rain"], place: "weather-machine", needs: "nobody",
    enact: ({ me, chance }) => {
      const [weather, what, line] = chance.pick([["snow", "it snowed", "Snow. I had asked for toast."], ["petals", "it rained petals", "It smells of somebody's garden."], ["leaves", "it was autumn for a moment", "Autumn. Did we miss the summer?"], ["bubbles", "the air was full of bubbles", "It has washed the weather."], ["stars", "small stars came down", "Those should be further up."], ["fog", "nobody could see a thing", "Where is everybody? Where am I?"]] as const);
      return { title: "Outlook: some", told: `${me.name} pulled the lever and ${what}`, play: `= ${me.id} pull-rope\n! ${me.id} question\n% ${weather}\n* ${me.id} look-up shocked\n${me.id} ${weather === "fog" ? "worried" : "delighted"}: ${line}\n= ${me.id} spin` };
    },
  },
  {
    id: "kick-the-machine", group: "places", label: "Kick the machine", about: "Please do not. Something else falls out every time.", words: ["kick the machine", "kick the weather machine", "break the weather", "raining ducks"], place: "weather-machine", needs: "nobody",
    enact: ({ me, chance }) => {
      const [thing, what, line] = chance.pick([["rubber-duck", "ducks", "It is raining ducks. The dry kind."], ["banana", "bananas", "Bananas. Nobody move."], ["pillow", "pillows", "Finally, some decent weather."], ["slice-of-toast", "toast", "Butter side up. It is broken."], ["wedge-of-cheese", "cheese", "Cloudy, with cheese."]] as const);
      return { title: "Do not kick", told: `${me.name} kicked the weather machine and it rained ${what}`, things: [keepsake(thing)], leaves: [holds(me, keepsake(thing))], play: `= ${me.id} kick\n! ${me.id} sparks\n% things ${thing}\n${me.id} shocked: ${line}\n$ ${me.id} ${thing}\n${me.id} calm: ${chance.pick(["I am keeping one.", "I did not touch it. It was the wind."])}` };
    },
  },
  {
    id: "be-a-statue", group: "places", label: "Be a statue", about: "Stand still until somebody believes it. The pigeon always does.", words: ["pedestal", "stand on the pedestal", "stand in for the statue", "living statue"], place: "pedestal", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "In stone", told: `${me.name} stood in for the statue, and a pigeon took notes`, play: `= ${me.id} statue 2\n! ${me.id} question\n${me.id} calm: ${chance.pick(["My nose itches. It has been two hundred years.", "Is it over? Do not make me look.", "I blinked once. In spring."])}\n= ${me.id} statue\n= ${me.id} sneeze\n${me.id} worried: That was the wind.` }),
  },
  {
    id: "unveil", group: "places", label: "Unveil yourself", about: "Somebody ought to get a statue. It might as well be you.", words: ["unveil", "statue of me", "my own statue", "be famous", "famous"], place: "pedestal", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "At last", told: `${me.name} unveiled themselves, and there was some clapping, all of it theirs`, leaves: [fact(me, "Had their own statue for about ten seconds.")], play: `= ${me.id} tada\n! ${me.id} confetti\n${me.id} proud present: ${chance.pick(["I would like to thank me.", "It is very like me. I checked.", "They got the ears just right."])}\n* ${me.id} clap delighted\n= ${me.id} flex 2\n! ${me.id} stars` }),
  },
  {
    id: "ring-the-bell", group: "places", label: "Ring the bell", about: "The whole town looks at its watch, and only half of it has one.", words: ["ring the bell", "bell", "town bell", "ding dong", "clock tower"], place: "clock-tower", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Dong", told: `${me.name} rang the town bell and it was ${chance.pick(["lunchtime again", "suddenly everybody's bedtime", "ten to, as far as anybody could tell"])}`, play: `= ${me.id} pull-rope 4\n! ${me.id} notes\n= ${me.id} dizzy\n${me.id} ${chance.pick(["delighted: What? I cannot hear you. It is lovely.", "proud: That was me. In case anybody asks.", "sly: Now it is lunchtime. Again."])}` }),
  },
  {
    id: "set-the-clock", group: "places", label: "Argue with the clock", about: "The clock is never wrong. The clock says so, loudly.", words: ["argue with the clock", "set the clock", "what time is it", "clock", "time"], place: "clock-tower", needs: "nobody",
    enact: ({ me, chance }) => ({ title: "Four minutes", told: `${me.name} told the clock it was late, and the clock struck the subject`, play: `${me.id} angry point: ${chance.pick(["You are four minutes late.", "I have a watch, you know. Somewhere."])}\n! ${me.id} anger\n${me.id} angry: ${chance.pick(["Do not talk over me.", "There is no need to shout."])}\n* ${me.id} think worried\n${me.id} worried: ${chance.pick(["It says I am four minutes early.", "Fine. It is whatever you say."])}\n= ${me.id} bow` }),
  },
];
