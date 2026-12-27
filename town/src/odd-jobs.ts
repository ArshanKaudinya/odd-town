/** Small favours for things that can not walk. Each is a story of a minute or two, and is paid with something odd that no coin buys. */
import { companyAfter, type Answer, type Beat, type Company, type Line, type Spot, type Voice } from "./beats.ts";
import { countedDeed, lifeOf, MOST_COINS, type Life, type Lives } from "./lives.ts";
import { placeCalled, type PlaceId } from "./places.ts";
import type { OddityId } from "./shop.ts";
import { LOTS } from "./street.ts";

/** As much of a job as the town writes down at once. Whoever leaves in the middle of one begins that one again. */
export interface Leg { readonly told: string; readonly beats: readonly Beat[] }
export interface OddJob {
  /** Also under which it is written down among what they did. */ readonly id: string; readonly giver: PlaceId; readonly title: string; /** What is the matter, in the words of whatever has the trouble. */ readonly asks: string;
  /** How many there are never changes, because the town has written down how many of them people have done. The last one ends at the giver. */ readonly legs: readonly Leg[];
  readonly thanks: string; readonly gives: OddityId;
  /** What it says whenever they come by afterwards, for each answer that is remembered. */ readonly later: readonly (readonly Line[])[];
  /** Who else needs a hand, for as long as they do. */ readonly sendsTo?: { readonly job: string; readonly says: Line };
  /** Nobody hears of it before they have done all of these. */ readonly after?: readonly string[];
}
const lotX = (id: string) => LOTS.find((one) => one.id === id)!.x;
const at = (x: number, z: number): Spot => ({ x, z });
const spotAt = (id: PlaceId): Spot => { const { x, z } = placeCalled(id)!.spot; return at(x, z); };
/** Somebody behind a front door on Main Street, who does not come out. */
const behindDoor = (id: string, name: string): Voice => ({ name, x: lotX(id), z: -1.9, up: 2.5 });
const [BAKERY, TOWN_HALL, NEWSPAPER] = [behindDoor("bakery", "The bakery"), behindDoor("townhall", "The town hall"), behindDoor("paper", "The newspaper")];
const [PIER_END, THE_DARK] = [at(50.6, 34.4), at(104.6, 8.2)];
const FLOWER_BED: Voice = { name: "The flower bed", x: -33, z: 8.3, up: 1.3 };
const THE_MOUNTAIN: Voice = { name: "The mountain", x: -53.4, z: -40.4, up: 2.6 };
/** The one that stayed. */
const FIRST_SHEEP: Voice = { name: "One", x: -58.1, z: -24.7, up: 1.2 };
const ABOVE: Voice = { name: "Somebody above", x: 92.6, z: -2.4, up: 4.4 };

export const ODD_JOBS = [
  {
    id: "job-dark", giver: "lighthouse", title: "Afraid of the dark", asks: "The light is not for the ships. It is for me.", gives: "pocket-lighthouse",
    legs: [
      { told: "Let three fireflies come to you", beats: [
        { kind: "wait", told: "Stand still on the lawn", hint: "There are three fireflies behind the duck pond. They only come to whoever keeps still.", spot: at(11.2, 10.6), seconds: 5.5, comes: [{ token: "firefly", ...at(6.6, 9.6) }, { token: "firefly", ...at(15.6, 9.6) }, { token: "firefly", ...at(12.6, 13) }],
          says: [[0.3, ["firefly", "Something is standing there. Is it a lamp?"]], [3, ["firefly", "It is a nice lamp. We go where the lamp goes."]]], brings: { token: "firefly", count: 3, how: "follows" } },
      ] },
      { told: "Lead them to the lighthouse", beats: [
        { kind: "visit", told: "Lead them to the lighthouse", hint: "They fly behind you, in a line. The lighthouse is at the right end of Main Street.", spots: [spotAt("lighthouse")],
          chatter: [["firefly", "What does a lighthouse want with a light?"], ["firefly", "Hum along, if you know it."], ["firefly", "Nobody tell it that we go out at ten."]],
          ends: [["lighthouse", "You came. With light. Now look round my other side."], ["lighthouse", "Something stands there every night. I have never dared."]] },
        { kind: "gather", told: "Look round the other side", hint: "Something small and dark is standing there.", token: "dark", spots: [THE_DARK],
          ends: [["dark", "Not in my eyes, please."], ["dark", "I am the dark. I am only small."], ["dark", "I come for the company. It is so nice and bright here."]] },
        { kind: "ask", told: "They are afraid of each other", hint: "Both of them are looking at you.", spot: at(104.2, 9.9), isKept: true, beside: [{ token: "dark", ...THE_DARK }], answers: [
          { label: "Introduce them", does: "hello", pops: "hearts", says: [["lighthouse", "Oh. You are shorter than I thought."], ["dark", "You are taller. May I sit by your door?"]] },
          { label: "Lend it a firefly", does: "yes", pops: "sparks", says: [["firefly", "I will stay. I like a quiet house."], ["dark", "It is warm. Come, we sit by the door."]] },
        ] },
      ] },
    ],
    thanks: "We sit together now, the dark and I. Take my small light. I do not need two.",
    later: [[["dark", "It hums when it is asleep. Do not say I said so."], ["lighthouse", "The dark tells very good jokes. You have to wait for them."]], [["dark", "The firefly is called Lamp now. It chose that itself."], ["lighthouse", "Three of us. It is nearly a party."]]],
    sendsTo: { job: "job-door", says: ["lighthouse", "I can see a door from up here, in the woods on the left. Nobody ever knocks."] },
  },
  {
    id: "job-door", giver: "lone-door", title: "Nobody ever knocks", asks: "I was built to be opened. Then they forgot the house.", gives: "pocket-door",
    legs: [
      { told: "Dig up its key", beats: [
        { kind: "wait", told: "Dig where the cross is", hint: "In the sandpit on Main Street. Stand still, and you dig.", spot: spotAt("sandpit"), seconds: 6, digs: true,
          says: [[0.6, ["sandpit", "A spoon."]], [2, ["sandpit", "Another spoon. We wondered where they went."]], [4.4, ["sandpit", "That is a foot. Sorry. That is your foot."]]],
          brings: { token: "key", count: 1, how: "follows" }, ends: [["key", "Careful. I have not been turned in years."]] },
      ] },
      { told: "Catch its doorbell", beats: [
        { kind: "chase", told: "Catch the doorbell", hint: "It ran away to Main Street, and rings at every house. Run at it.", token: "doorbell", startledBy: "anybody", spots: [at(30.6, 2.2), at(42, 1.2), at(33, 3), at(21.4, 1.4)],
          says: [[["doorbell", "Ding dong!"], [NEWSPAPER, "No comment!"]], [["doorbell", "Ding dong!"], [TOWN_HALL, "We are closed. Who is this? We are closed."]], [["doorbell", "Ding dong!"], [BAKERY, "If that is the bread, let yourself in."]]],
          brings: { token: "doorbell", count: 1, how: "follows" }, ends: [["doorbell", "I am out of doors. Out of doors! Get it?"], ["doorbell", "At home, nobody ever shouts at me."]] },
      ] },
      { told: "Ring at the door", beats: [
        { kind: "visit", told: "Bring them home", hint: "The door stands in the Wrong Woods, left of the square, without a house.", spots: [spotAt("lone-door")],
          chatter: [["key", "Is that the doorbell? We do not speak."], ["doorbell", "It says I am loud."], ["key", "It is loud."]],
          ends: [["doorbell", "Ding dong."], ["lone-door", "…"], ["lone-door", "Who is it?"]] },
        { kind: "ask", told: "Somebody is in there", hint: "There is no house, and somebody asks who it is.", spot: spotAt("lone-door"), isKept: true, answers: [
          { label: "It is me", does: "hello", pops: "exclamation", says: [["lone-door", "Me? No. I am me. You must be somebody else."], ["lone-door", "Come in, both of us."]] },
          { label: "Ring and hide", does: "laugh", pops: "poof", says: [["lone-door", "Hello? Hello?"], ["lone-door", "Children. Real children! This is what a door is for."]] },
        ] },
      ] },
    ],
    thanks: "Somebody! At me! Here, take my little one. It opens anywhere.",
    later: [[["lone-door", "Who is it? Is it me again?"], ["lone-door", "We are all in. Mind the draught."]], [["lone-door", "I know that you are there. Go on. Ring."], ["lone-door", "Nobody at home. Listen how well I say that."]]],
    sendsTo: { job: "job-echo", says: ["lone-door", "The echo at the Point says sock all night. Ask who began. I only say knock."] },
  },
  {
    id: "job-cloud", giver: "weather-machine", title: "One cloud short", asks: "I had eleven. The small one did not like it in there.", gives: "cloud",
    legs: [
      { told: "Creep up on the small cloud", beats: [
        { kind: "chase", told: "Creep up on the small cloud", hint: "It floats low over the square, and it hears running. Walk the last bit.", token: "cloud", startledBy: "runners", spots: [at(-30, 3.4), at(-15, -3.4), at(-5.4, 9.8), at(-20, 12)],
          says: [[["cloud", "Boots! I heard boots!"]], [["cloud", "Thud, thud, thud. No, thank you."]], [["cloud", "You are the loudest person I have ever met."]]],
          brings: { token: "cloud", count: 1, how: "overhead" }, ends: [["cloud", "You are not from the machine? Good."], ["cloud", "I did not run away. I have to go. Badly."]] },
        { kind: "visit", told: "Find it somewhere to rain", hint: "The long flower bed on the square looks thirsty.", spots: [at(-33, 9.6)], chatter: [["cloud", "Quickly."], ["cloud", "Do not say waterfall."]],
          pops: "splash", grows: [-1.9, -0.6, 0.6, 1.9].map((x) => ({ token: "flower" as const, ...at(-33 + x, 10.1 + Math.abs(x) * 0.25) })), ends: [["cloud", "Oh. Oh, that is so much better."], [FLOWER_BED, "Is it June already?"]] },
      ] },
      { told: "Take it back to the machine", beats: [
        { kind: "visit", told: "Take it back to the machine", hint: "The weather machine stands at the left end of the square.", spots: [spotAt("weather-machine")], chatter: [["cloud", "There are ten of us in there, and one window."]],
          ends: [["weather-machine", "Nine. Ten. And you. Eleven!"]] },
        { kind: "ask", told: "It holds on to your hat", hint: "The machine has its lid open. The cloud has not let go of you.", spot: spotAt("weather-machine"), isKept: true, answers: [
          { label: "Put it back in", does: "yes", pops: "poof", says: [["cloud", "It is just as I left it."], ["weather-machine", "Now it has come out at the other end. It wants you."]] },
          { label: "It is with me", does: "no", pops: "hearts", says: [["weather-machine", "Does it rain on you?"], ["cloud", "All the time."], ["weather-machine", "Then it is serious."]] },
        ] },
      ] },
    ],
    thanks: "Look at it. It likes you better. Go on, then, both of you.",
    later: [[["weather-machine", "Ten clouds. I tell people that it is eleven."], ["weather-machine", "Does it still sleep with the thunder on?"]], [["weather-machine", "It wrote. The ink had run."], ["weather-machine", "Ten clouds, one empty bed, and flowers. I can not complain."]]],
    sendsTo: { job: "job-tree", says: ["weather-machine", "There is a tree in the woods that keeps asking for rain. From below."] },
  },
  {
    id: "job-moon", giver: "spare-moon", title: "The moon’s slippers", asks: "I only came down for a minute, and I have cold feet.", gives: "moon-slippers",
    legs: [
      { told: "Find both slippers", beats: [
        { kind: "coax", told: "Fetch the left slipper", hint: "It is at the end of the pier, and it is offended.", token: "slipper", from: PIER_END, refuses: [["slipper", "No. I was left here. That is why they call me left."], ["slipper", "Go away. Go on. See if I care."]],
          then: { told: "Walk away from it", hint: "It does the opposite of what you do.", to: at(49.2, 21.5) }, brings: { token: "slipper", count: 1, how: "follows" }, ends: [["slipper", "Where are you going? Wait. Wait!"]] },
        { kind: "gather", told: "Fetch the right slipper", hint: "Behind the telescope, at the right end of Main Street.", token: "slipper", spots: [at(64.2, 8)], chatter: [["slipper", "I am not following you. We are going the same way."]],
          brings: { token: "slipper", count: 2, how: "follows" }, ends: [["slipper", "Left! You are back!"], ["slipper", "I was here all the time. You left, Left."]] },
      ] },
      { told: "Bring them to the moon", beats: [
        { kind: "visit", told: "Bring them to the moon", hint: "It came down at the Point, past the lighthouse.", spots: [spotAt("spare-moon")], chatter: [["slipper", "Left."], ["slipper", "Right."], ["slipper", "Left."]],
          ends: [["spare-moon", "My slippers. Now I have to go back up, I suppose."], ["spare-moon", "That is what I have cold feet about. It is so high."]] },
        { kind: "ask", told: "The moon is afraid of heights", hint: "It would like to hear what you think.", spot: spotAt("spare-moon"), isKept: true, answers: [
          { label: "Stay down here", does: "no", pops: "zzz", says: [["spare-moon", "May I? The other one does most of the work anyway."]] },
          { label: "Try one metre", does: "yes", pops: "stars", says: [["spare-moon", "I am doing it. Do not let go. Were you holding on?"], ["spare-moon", "One metre! I can see my house from here."]] },
        ] },
      ] },
    ],
    thanks: "Keep the slippers. They do not weigh much, and nor will you.",
    later: [[["spare-moon", "I am having a lie-in. It is my fourth thousand."], ["spare-moon", "If anybody asks, I am a hill."]], [["spare-moon", "One metre and four centimetres today."], ["spare-moon", "Do not look down, they say. There is nothing else to look at."]]],
    sendsTo: { job: "job-cloud", says: ["spare-moon", "I count the clouds, for something to do. The machine on the square is one short."] },
  },
  {
    id: "job-meeting", giver: "mushroom-ring", title: "Four members missing", asks: "We can not begin. We have not been able to begin since spring.", gives: "biscuits",
    legs: [
      { told: "Round up four mushrooms", beats: [
        { kind: "gather", told: "Round up four mushrooms", hint: "They are all over the Wrong Woods, avoiding the meeting. Each of them has an excuse.", token: "mushroom", spots: [at(-60, 8), at(-81, -3.4), at(-91, 7), at(-71, -12)],
          says: [["mushroom", "I was on my way. I have been on my way since April."], ["mushroom", "I sent my apologies. Nobody accepted them."], ["mushroom", "Is there cake? Last time I was told that there was cake."], ["mushroom", "I am not even a member. I am a toadstool. Oh, all right."]],
          brings: { token: "mushroom", count: 4, how: "follows" }, chatter: [["mushroom", "Whose turn is it to be late?"]] },
      ] },
      { told: "Fetch the minutes", beats: [
        { kind: "visit", told: "Fetch the minutes", hint: "Lead everybody to the town hall on Main Street. The minutes are kept behind the door.", spots: [at(lotX("townhall"), -1.2)],
          chatter: [["mushroom", "Are we there? I propose that we are there."], ["mushroom", "Seconded."], ["mushroom", "I should like it written down that my feet hurt."], ["mushroom", "You have one foot."]], ends: [[TOWN_HALL, "The minutes? Those only go to the chair."], [TOWN_HALL, "Are you the chair?"]] },
        { kind: "ask", told: "Be the chair", hint: "The town hall is looking at you through the letter box.", spot: at(lotX("townhall"), -1.2), brings: { token: "minutes", count: 1, how: "beside" }, answers: [
          { label: "Sit like a chair", does: "sit", says: [[TOWN_HALL, "Four legs, no opinions. That is a chair. Sign here."]] },
          { label: "Say that you are", does: "yes", says: [[TOWN_HALL, "Chairs do not talk. But it was a very wooden answer. Here."]] },
        ] },
      ] },
      { told: "Bring everything to the meeting", beats: [
        { kind: "visit", told: "Take everybody to the meeting", hint: "It is in the Wrong Woods, behind the door without a house.", spots: [spotAt("mushroom-ring")], chatter: [["mushroom", "If we walk slowly, it may be over."], ["minutes", "Item one: footsteps. Item two: more footsteps."]],
          ends: [["mushroom-ring", "Everybody is here! I do not know what to do now."], ["mushroom-ring", "Item one: fewer meetings. Nine for, nine against."]] },
        { kind: "ask", told: "Yours is the last vote", hint: "Nineteen mushrooms hold their breath.", spot: spotAt("mushroom-ring"), isKept: true, answers: [
          { label: "Fewer meetings", does: "yes", pops: "confetti", says: [["mushroom-ring", "Carried! We meet tomorrow to arrange it."]] },
          { label: "More meetings", does: "no", pops: "zzz", says: [["mushroom-ring", "More! Then this one never has to end."], ["mushroom", "What have you done?"]] },
        ] },
      ] },
    ],
    thanks: "Item two: biscuits. Item three: give two of them away. Carried.",
    later: [[["mushroom-ring", "This is not a meeting. We are standing about with an agenda."], ["mushroom-ring", "Any other business? Please say no."]], [["mushroom-ring", "Item four hundred and six."], ["mushroom-ring", "Shh. The toadstool is speaking. It has the floor. It is on the floor."]]],
    sendsTo: { job: "job-sheet", says: ["mushroom-ring", "Item nine: a sheet was seen at the Point. Nobody was under it."] },
  },
  {
    id: "job-sheet", giver: "lost-property", title: "Handed in, still moving", asks: "Somebody left a sheet here. Now the sheet has left, too.", gives: "spare-sheet",
    legs: [
      { told: "Catch the sheet", beats: [
        { kind: "chase", told: "Catch the sheet", hint: "It was last seen on the lawn below the telescope.", token: "sheet", startledBy: "anybody", spots: [at(67, 11.6), at(55, 12), at(72, 3.6), at(105.4, 16.8)],
          says: [[["sheet", "Boo?"]], [["sheet", "That was a good one. You may say so."]], [["sheet", "You have not screamed once. It is rude."]]], ends: [["sheet", "Caught. Good. My turn."], ["sheet", "Three. Two. Two and a half."]] },
      ] },
      { told: "Hand it in at the lost property", beats: [
        { kind: "tag", told: "Run to the lost property", hint: "Now it is after you! It only wants to say one word.", token: "sheet", from: at(105.4, 16.8), to: spotAt("lost-property"), says: [["sheet", "BOO!"], ["sheet", "Boo. Again. I am so happy."], ["sheet", "You could run, you know."]],
          pops: "exclamation", ends: [["lost-property", "Stop. Form a queue. Whose sheet is this?"]] },
        { kind: "ask", told: "Who is under there?", hint: "There are two eyes and no feet.", spot: spotAt("lost-property"), isKept: true, beside: [{ token: "sheet", ...at(84.2, 1) }], answers: [
          { label: "Lift the sheet", does: "hello", says: [["lost-property", "There is nobody under it."], ["sheet", "Yes? That is my name."]] },
          { label: "Leave it on", does: "thank-you", pops: "hearts", says: [["sheet", "Thank you. Everybody always looks."], ["lost-property", "Name? Nobody. Good. I shall write down Nobody."]] },
        ] },
      ] },
    ],
    thanks: "So it belongs to Nobody, and Nobody has a spare. It is yours. Mind the walls. Or do not.",
    later: [[["sheet", "Boo. I work here now."], ["lost-property", "Nobody is very good at this job."]], [["sheet", "Boo. Next, please."], ["lost-property", "Nobody has tidied the gloves. By hand. By a lot of hands."]]],
    sendsTo: { job: "job-foot", says: ["lost-property", "The foot of the mountain was here again, for a sock. We only do gloves."] },
  },
  {
    id: "job-tree", giver: "wrong-tree", title: "Planted by the book", asks: "They held the book the wrong way up. I have said nothing so far.", gives: "bush",
    legs: [
      { told: "Fetch the watering can", beats: [
        { kind: "gather", told: "Fetch the watering can", hint: "It is by the fountain on the square, and it is very full.", token: "watering-can", spots: [at(-28.2, -4.8)], brings: { token: "watering-can", count: 1, how: "beside" }, ends: [["watering-can", "I am full to the top. Whatever you do, do not run."]] },
      ] },
      { told: "Pick up five leaves", beats: [
        { kind: "carry", told: "Carry it to the tree", hint: "It spills if you run. Things grow where it spills, so nobody minds.", to: at(-78.6, 3), spills: "flower", says: [["watering-can", "What did I say?"], ["flower", "Good morning!"], ["watering-can", "That was somebody’s path."], ["flower", "Over here! It is lovely here!"], ["watering-can", "I give up. Run."]],
          ends: [["wrong-tree", "First my leaves, please. They fell up, and then they fell down."]] },
        { kind: "gather", told: "Pick up five leaves", hint: "They lie all round the tree. You carry them on your head.", token: "leaf", spots: [at(-81.4, 7.6), at(-90, 0), at(-83, -1), at(-91.4, 5.4), at(-78.6, 3)], brings: { token: "leaf", count: 5, how: "overhead" },
          says: [["leaf", "Put me the right way up. Whichever that is."], ["leaf", "Do not put me next to him."], ["leaf", "I can see everything from here."], ["leaf", "Hold still. A bird is looking at us."], ["leaf", "Now you have more leaves than the tree."]] },
      ] },
      { told: "Water the tree, at the top", beats: [
        { kind: "visit", told: "Water the tree, at the top", hint: "Its roots are up there. Reach.", spots: [spotAt("wrong-tree")], pops: "splash", leaves: ["leaf"], ends: [["wrong-tree", "Oh. That went right to my feet."], ["wrong-tree", "You have a face as if you wanted to tell me something."]] },
        { kind: "ask", told: "Does it know?", hint: "It has been upside down for eleven years.", spot: spotAt("wrong-tree"), isKept: true, answers: [
          { label: "Tell it", does: "sorry", pops: "exclamation", says: [["wrong-tree", "Upside down? Me?"], ["wrong-tree", "So that was the sky. I did think it was a thin sort of soil."]] },
          { label: "Say something nice", does: "nice-hat", pops: "hearts", says: [["wrong-tree", "This? I have worn it for years. It is only bark."]] },
        ] },
      ] },
    ],
    thanks: "A bush came by and left its coat. You have it. It did not suit me.",
    later: [[["wrong-tree", "I asked the others. They say that they are the ones who are wrong."], ["wrong-tree", "Nobody move. I am trying to turn over."]], [["wrong-tree", "Everybody smiles when they see me. I must look wonderful."], ["wrong-tree", "My roots are in flower. That can not be usual."]]],
    sendsTo: { job: "job-meeting", says: ["wrong-tree", "The mushrooms over there can not begin. I hear them not beginning, all night."] },
  },
  {
    id: "job-echo", giver: "echo-horn", title: "Somebody said sock", asks: "Sock. Sock. Sock. I did not start it. Who did? Did. Did.", gives: "sock-magnet",
    legs: [
      { told: "Find who said it", beats: [
        { kind: "visit", told: "Ask who said it", hint: "Everybody blames the telephone box, the bakery and the dance floor.", token: "word", spots: [at(placeCalled("phone-box")!.spot.x, -0.4), at(lotX("bakery"), -0.8), at(36.7, 2)],
          says: [[["phone-box", "Not me. I said clock. It was one."]], [[BAKERY, "Sock? I said stock. We are out of it."]], [["dance-floor", "I said rock. I only ever say rock."]]] },
      ] },
      { told: "Tell the echo", beats: [
        { kind: "visit", told: "Tell the echo that it was nobody", hint: "The echo stands at the far end of the Point.", spots: [spotAt("echo-horn")], ends: [["echo-horn", "Clock? Stock? Rock? Rock?"], ["echo-horn", "Then who said sock? Who said it first? First?"]] },
        { kind: "ask", told: "Nobody said it first", hint: "It waits for an answer. It has never had to before.", spot: spotAt("echo-horn"), isKept: true, answers: [
          { label: "You did", does: "cheer", pops: "exclamation", says: [["echo-horn", "Me? I said something? First?"], ["echo-horn", "Sock! Nobody said that before me! Trousers!"]] },
          { label: "I did", does: "sorry", pops: "notes", says: [["echo-horn", "Thank you for owning up. Owning up."], ["echo-horn", "That was not true. Not true. It was kind. Was kind."]] },
        ] },
      ] },
    ],
    thanks: "Take this. Socks can not resist it. Sist it. Sist it.",
    later: [[["echo-horn", "Good morning! I thought of that by myself."], ["echo-horn", "Trousers. Trousers! I have so many of these."]], [["echo-horn", "Did you say something? You did not? Did not?"], ["echo-horn", "Sock. I say it for you now. For you now."]]],
    sendsTo: { job: "job-moon", says: ["echo-horn", "The moon next to me has cold feet. Cold feet. It never stops. Stops."] },
  },
  {
    id: "job-foot", giver: "big-toe", title: "One foot awake", asks: "All the rest of me is asleep up there. I am wide awake. I have nothing to count.", gives: "spare-sheep",
    legs: [
      { told: "Collect the sheep on the way up", beats: [
        { kind: "gather", told: "Collect four sheep on the way up", hint: "They stand about on the path up the mountain. A foot can not sleep without them.", token: "sheep", spots: [at(-51.5, -28.7), at(-63, -30.5), at(-70, -34.4), at(-61.5, -37.8)],
          says: [["sheep", "One."], ["sheep", "Two."], ["sheep", "Four."], ["sheep", "Three. Four was early."]], brings: { token: "sheep", count: 4, how: "follows" },
          ends: [["sheep", "Where is Five? Five is the round white one, right at the top."]] },
      ] },
      { told: "Fetch Five from the top", beats: [
        { kind: "creep", told: "Walk on while it snores", hint: "As long as it snores, it hears nothing.", to: at(-60.6, -45.6), hush: { told: "Stand still", hint: "It has stopped snoring. That means that it is listening." },
          snores: [[THE_MOUNTAIN, "Hhhhnnnnk."], [THE_MOUNTAIN, "Shhhhnnnrrr."], [THE_MOUNTAIN, "Hhhhnnn. Onions."]],
          stirs: [[THE_MOUNTAIN, "Mm? Who is walking on my knee?"], ["sheep", "Nobody. We are a blanket."], [THE_MOUNTAIN, "Five more minutes. Or years."], ["sheep", "Baa. I mean, creak."]],
          ends: [["sheep", "It never heard us. We are very quiet for wool."]] },
        { kind: "visit", told: "Ask Five to come along", hint: "It is white, round and made of wool, at the very top.", spots: [spotAt("bobble")], ends: [["bobble", "I am not a sheep. I am the end of a nightcap. I do get asked."]] },
        { kind: "ask", told: "Then who is Five?", hint: "All four of them are looking at you.", spot: spotAt("bobble"), answers: [
          { label: "Not me", does: "no", says: [["sheep", "That is just what Five would say."]] },
          { label: "Baa", does: "yes", says: [["sheep", "There. We knew that voice at once."]] },
        ] },
      ] },
      { told: "Come and be counted", beats: [
        { kind: "ride", told: "Slide down to the foot", hint: "You are Five. The slide begins right beside the summit.", past: at(-42, -55.9), to: spotAt("big-toe"), says: [["sheep", "Baaaaaaaaa!"], ["sheep", "Who is driving?"]],
          ends: [["big-toe", "One. Two. Four. Three."], ["big-toe", "And a Five on two legs. I had always imagined that one differently."]] },
        { kind: "ask", told: "It is nearly asleep", hint: "It only needs one last thing.", spot: spotAt("big-toe"), isKept: true, answers: [
          { label: "Tuck it in", does: "yes", pops: "zzz", says: [["big-toe", "Not so tight. Oh. Nobody has ever done the left side."]] },
          { label: "Sing to it", does: "dance", pops: "notes", says: [["big-toe", "I know that one. It has no end. I never"], ["sheep", "It has gone. In the middle of a word."]] },
        ] },
      ] },
    ],
    thanks: "Zzz. Take one with you. Zzz. Nobody will miss Two.",
    later: [[["big-toe", "Zzz. A little higher. Zzz."], [FIRST_SHEEP, "Shh. It has been asleep since you did the left side."]], [["big-toe", "Zzz. La. Zzz."], [FIRST_SHEEP, "We sing it every night. We still do not know how it ends."]]],
    sendsTo: { job: "job-last", says: [FIRST_SHEEP, "We saw a very large hand from up there. It has only one glove."] },
  },
] as const satisfies readonly OddJob[];
export type JobId = (typeof ODD_JOBS)[number]["id"] | typeof LAST_JOB.id;
/** The last one, which nobody hears of before all that they helped can meet. */
export const LAST_JOB = {
  id: "job-last", giver: "model-town", title: "And this", asks: "Everybody you helped is in here. Look how far apart they stand.", gives: "other-glove",
  after: ["job-dark", "job-door", "job-cloud", "job-moon", "job-meeting", "job-sheet", "job-tree", "job-echo", "job-foot"],
  legs: [
    { told: "Look into the smaller town", beats: [
      { kind: "visit", told: "Look into the smaller town", hint: "It stands on a table at the Point. Look very closely.", spots: [spotAt("model-town")],
        ends: [["model-town", "You went to all of them. None of them has ever met another."], ["model-town", "I would push them together, but I have no hands."]] },
    ] },
    { told: "Borrow the large red glove", beats: [
      { kind: "gather", told: "Borrow the large red glove", hint: "It hangs about at the lost property, a few steps from here.", token: "glove", spots: [at(84.8, 0.8)], brings: { token: "glove", count: 1, how: "overhead" },
        ends: [["lost-property", "That one? It is not lost. It is waiting for its hand."], ["lost-property", "Bring it back before it is missed."]] },
    ] },
    { told: "Push them together", beats: [
      { kind: "visit", told: "Take the glove to the smaller town", hint: "It fits you like a tent.", spots: [spotAt("model-town")], chatter: [["glove", "I used to be so much higher up."]], ends: [["model-town", "Now. Push them together. Mind the bakery."]] },
      { kind: "ask", told: "Push them together", hint: "They are very small, and so is the glue.", spot: spotAt("model-town"), isKept: true, leaves: ["glove"], answers: [
        { label: "Gently", does: "yes", says: [["model-town", "A little to the left. Stop. There."], [ABOVE, "A little to the left. Stop. There."]] },
        { label: "All at once", does: "cheer", says: [["model-town", "Not the bakery! Oh, well. There."], [ABOVE, "Not the bakery! Oh, well. There."]] },
      ] },
      { kind: "wait", told: "Stand still", hint: "Did the ground just move?", spot: spotAt("model-town"), seconds: 17, beside: [{ token: "hand", ...at(95.6, -4.2) }],
        comes: [{ token: "doorbell", ...at(80, 6) }, { token: "mushroom", ...at(82, 8) }, { token: "sheet", ...at(84, 2) }, { token: "firefly", ...at(94.6, 10.4) }, { token: "slipper", ...at(101, 11) }, { token: "dark", ...at(99, 1) }, { token: "word", ...at(103, -3) }, { token: "sheep", ...at(86, -2) }],
        says: [[4.6, ["doorbell", "Ding dong! It is open!"]], [6.8, ["mushroom", "Everybody is present. I can hardly bear it."]], [9.4, ["sheet", "Nobody came, too."]], [11.2, ["dark", "It is so bright here. I am so glad."]], [13.6, ["word", "Sock!"]], [14.8, ["slipper", "Left! Right! Everybody!"]], [16, ["sheep", "Six. Seven. Eight. Oh no."]]],
        pops: "fireworks", ends: [["model-town", "There they are, all together. And look, the smallest one in the middle."], ["model-town", "That is you. And this is this. And this."]] },
    ] },
  ],
  thanks: "Somebody pushes things together for us, I think. With one glove. Here is the other.",
  later: [[["model-town", "They still meet, you know. When you look away."], ["model-town", "Wave now and then. Upwards. It is only polite."]], [["model-town", "The bakery has nearly got over it."], ["model-town", "Wave now and then. Upwards. It is only polite."]]],
} as const satisfies OddJob;
/** With the last one, which is not to be told of before its time. */
export const EVERY_JOB: readonly (OddJob & { readonly id: JobId })[] = [...ODD_JOBS, LAST_JOB];
export const jobCalled = (id: string) => EVERY_JOB.find((one) => one.id === id);

export const stepsOf = ({ legs }: OddJob): readonly Leg[] => legs;
/** How many steps of it somebody has done. */
export const stepsDone = ({ jobs }: Pick<Life, "jobs">, id: string) => jobs?.[id] ?? 0;
export const isDone = (life: Pick<Life, "jobs">, job: OddJob) => stepsDone(life, job.id) >= stepsOf(job).length;
const isKnownTo = (life: Pick<Life, "jobs">, { after = [] }: OddJob) => after.every((id) => isDone(life, jobCalled(id)!));
/** Whether somebody wants it done by them. */
export const isOffered = (life: Pick<Life, "jobs">, job: OddJob) => !isDone(life, job) && isKnownTo(life, job);
export const jobsFor = (life: Pick<Life, "jobs">) => EVERY_JOB.filter((job) => isOffered(life, job));
/** What they have been told of, done or not. */
export const jobsKnownTo = (life: Pick<Life, "jobs">) => EVERY_JOB.filter((job) => isKnownTo(life, job));
/** What something that can not walk wants done, whether or not it has been. */
export const jobGivenAt = (place: PlaceId) => EVERY_JOB.find(({ giver }) => giver === place);
/** What something that can not walk wants done by them. */
export const jobAt = (place: PlaceId, life: Pick<Life, "jobs">) => { const job = jobGivenAt(place); return job && isOffered(life, job) ? job : undefined; };
/** What comes along with somebody who is so far with a job. */
export const companyOf = ({ legs }: OddJob, step: number, beat: number): readonly Company[] => companyAfter([...legs.slice(0, step).flatMap(({ beats }) => beats), ...(legs[step]?.beats.slice(0, beat) ?? [])]);
/** Which of the answers in that step the town remembers. */
const keptAnswers = (job: OddJob, step: number): readonly Answer[] => job.legs[step]?.beats.flatMap((beat) => (beat.kind === "ask" && beat.isKept ? beat.answers : [])) ?? [];
/** What has changed for good at each place that they helped, by which answer they gave. Whoever helped before there were answers gave the first one. */
export const changedBy = ({ jobs, chose }: Pick<Life, "jobs" | "chose">): ReadonlyMap<PlaceId, number> => new Map(EVERY_JOB.filter((job) => isDone({ jobs }, job)).map(({ id, giver }) => [giver, chose?.[id] ?? 0]));

/** On top of what it gives. */
export const PAYS_A_JOB = 15;
/** Nothing, if that is not the step they are at. */
export const helped = <Town extends Lives>(town: Town, who: string, { job: id, step, chose }: { readonly job: string; readonly step: number; readonly chose?: number }): { readonly town: Town; readonly job: OddJob; readonly isOver: boolean } | undefined => {
  const [job, life] = [jobCalled(id), lifeOf(town, who)];
  if (!job || !isOffered(life, job) || stepsDone(life, id) !== step) return undefined;
  const isOver = step + 1 === stepsOf(job).length;
  const next: Life = {
    ...life, jobs: { ...life.jobs, [id]: step + 1 }, ...(chose !== undefined && keptAnswers(job, step)[chose] && { chose: { ...life.chose, [id]: chose } }),
    ...(isOver && { coins: Math.min(MOST_COINS, life.coins + PAYS_A_JOB), owns: [...new Set([...(life.owns ?? []), job.gives])] }),
  };
  const after: Town = { ...town, lives: { ...town.lives, [who]: next } };
  return { job, isOver, town: isOver ? countedDeed(after, who, id) : after };
};
