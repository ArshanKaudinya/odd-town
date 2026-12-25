/** Secrets, misunderstandings and unlikely friendships, a good part of them after dark. */
import type { Color } from "../../../../render/src/colors.ts";
import type { Piece, Thing } from "../../../../render/src/story-spec.ts";
import { feel, MINUTES, warm, type Arc } from "../arc.ts";
import { thing } from "../form.ts";

type Triple = readonly [number, number, number];
const box = (color: Color, [width, height, depth]: Triple, [x, y, z]: Triple, text = ""): Piece => ({ shape: "box", color, width, height, depth, x, y, z, facing: "up", tilt: 0, text });
const made = (id: string, pieces: Piece[]): Thing => ({ id, base: "custom", color: "natural", text: "", pieces });

const LETTERBOX = made("letterbox", [box("brown", [0.14, 0.9, 0.14], [0, 0, 0]), box("red", [1.1, 0.6, 0.5], [0, 0.9, 0], "TOBIAS"), box("dark-red", [1.2, 0.1, 0.6], [0, 1.5, 0])]);
const KNITTING = made("knitting", (["pink", "lavender", "cream", "pink", "lavender", "cream", "pink"] as const).map((color, i) => box(color, [1.1, 0.14, 0.7], [i % 2 ? 0.06 : -0.06, i * 0.14, 0])));
const CARDIGAN = made("cardigan", [box("orange", [0.8, 0.45, 0.25], [0, 0.45, 0]), box("lime", [0.86, 0.45, 0.27], [0, 0, 0]), box("purple", [0.55, 0.24, 0.22], [-0.65, 0.62, 0]), box("yellow", [0.55, 0.24, 0.22], [0.65, 0.62, 0]), box("red", [0.36, 0.16, 0.22], [0, 0.9, 0])]);
const PUDDLE = made("puddle", [{ shape: "cylinder", color: "light-blue", width: 1.4, height: 0.04, depth: 0.9, x: 0, y: 0, z: 0, facing: "up", tilt: 0, text: "" }]);

export const SECRETS: readonly Arc[] = [
  {
    id: "hum-at-night", rests: 37 * MINUTES, instalments: [
      {
        title: "The tenth tea", cast: ["bertrand", "ivo"], told: "Ivo drank ten teas so that he would not have to go home", feelings: warm("bertrand", "ivo"), things: [thing("tea", "cup", "red")],
        whispers: ["Ivo is mostly tea", "Ivo has been turned into a teapot", "the teapot owes Bertrand money"],
        play: `
          ^ night
          bertrand tired: We are closed, captain. That was your ninth tea.
          ivo calm: Then I will have the tenth. Slowly.
          + tea pop-in
          bertrand happy: It must be lovely, living right on the water.
          ivo worried: You can hear it. All night.
          bertrand worried: I hum all night myself. I can try to stop.
          ivo tired: No. Leave it on.
          * ivo sleep calm
          * bertrand look-down shocked`,
      },
      {
        title: "Holding it in", cast: ["ivo", "bertrand"], told: "Bertrand held in his hum to be polite and nearly burst", feelings: [feel("ivo", "bertrand", 1)],
        whispers: ["Bertrand swallowed something and it was an engine", "Bertrand is expecting a smaller fridge"],
        play: `
          ^ night
          * bertrand stand worried
          ivo worried: You are very quiet tonight.
          bertrand proud: I am holding it in. So that you can sleep.
          ~ bertrand size 1
          ivo scared: I can hear the harbour, Bertrand.
          ~ bertrand size 2
          ivo scared: I would take it as a kindness if you let go.
          ~ bertrand size 0
          bertrand delighted: Whirr.
          * ivo sleep happy`,
      },
      {
        title: "Today's special", cast: ["nell", "bertrand"], told: "Bertrand told Nell that the pirate behind his counter was the special", feelings: warm("nell", "bertrand"),
        whispers: ["the café serves pirate", "the pirate comes with a salad", "Nell sent back her pirate"],
        play: `
          nell sly: There is a hat behind your counter.
          bertrand worried: That is the special.
          nell sly: The special is snoring.
          bertrand worried: It is very fresh.
          * nell think sly
          bertrand sad: He can only sleep when I hum. Please do not print it.
          nell tired: I have not slept since the spring edition.
          bertrand calm: There is room next to the special.
          * nell sleep calm`,
      },
      {
        title: "A long chair", cast: ["ivo", "mayor", "bertrand"], told: "the mayor came to forbid the bed in the café and fell asleep", things: [thing("bed", "bed", "dark-red")], keeps: ["bed"], feelings: [feel("mayor", "bertrand", 1)],
        whispers: ["the town hall has moved into a bed", "the mayor will only govern lying down"],
        play: `
          + bed slide-in
          mayor angry: A café with a bed is a hotel. Hotels need a permit.
          ivo proud: It is a long chair.
          mayor sly: It has a pillow.
          bertrand worried: Some people find the soup very slow.
          mayor proud: I shall inspect it for one minute. What is that humming?
          * mayor sit calm
          * mayor sleep calm
          * bertrand clap delighted`,
      },
      {
        title: "The power cut", cast: ["ivo", "bertrand", "nell", "mayor"], told: "the power went out and everybody hummed for Bertrand", feelings: [feel("bertrand", "ivo", 2), feel("bertrand", "nell", 1), feel("bertrand", "mayor", 1)],
        whispers: ["Bertrand was switched off and somebody else was switched on", "there is a choir living in the fridge"],
        play: `
          ^ night
          ivo scared: What is that noise?
          nell worried: There is no noise.
          ivo scared: That is the one.
          bertrand sad: The power is out. I have nothing to hum with.
          mayor worried: I could order it back on. It has never listened before.
          * bertrand shiver sad
          ivo calm: Mmmmmm.
          nell calm: Mmmmmmmm.
          mayor proud: Mmm. Mm.
          * bertrand sleep happy`,
      },
      {
        title: "The pillow", cast: ["bertrand", "ivo"], told: "Ivo learned to sleep at home and went back to the café anyway", things: [thing("last-tea", "cup", "red")], feelings: warm("bertrand", "ivo"),
        play: `
          ^ night
          bertrand worried: You did not come. I had put your pillow out.
          ivo proud: I hum to the sea myself now. It dropped off before I did.
          bertrand sad: Then you will not be needing the pillow.
          * ivo look-down worried
          ivo calm: Are you closed?
          bertrand sad: For an hour already.
          ivo happy: Good. One tea, please. The slow kind.
          + last-tea pop-in`,
      },
    ],
  },
  {
    id: "pen-friend", rests: 52 * MINUTES, instalments: [
      {
        title: "Nineteen thousand", cast: ["tobias", "agnes"], told: "Tobias got a letter from nobody, and it had counted his steps", things: [thing("letter", "letter", "yellow")],
        whispers: ["somebody is counting Tobias", "there are nineteen thousand Tobiases"],
        play: `
          + letter drop-in
          tobias scared: This one is for me. I have checked it four times.
          agnes sly: Open it, dear, before I tell you what it says.
          tobias worried: Dear Tobias. You walk nineteen thousand steps a day.
          tobias shocked: And then it says, I thought somebody should know.
          agnes calm: And no name. That is just like him.
          tobias shocked: Like who?
          * agnes work sly
          tobias proud: Nineteen thousand.`,
      },
      {
        title: "Six pages", cast: ["dot", "tobias"], told: "Tobias wrote six pages back and did not know who to bring them to", things: [thing("reply", "letter", "light-blue")], feelings: warm("dot", "tobias"),
        play: `
          tobias proud: I have written back. Six pages, both sides.
          + reply pop-in
          dot calm: There is no address on it.
          tobias worried: That is the only part I could not think of.
          dot sly: Then deliver it the way you deliver everything.
          tobias happy: With care?
          dot calm: To the wrong house.
          * tobias think shocked
          tobias delighted: That could be anybody!
          < tobias`,
      },
      {
        title: "Wrong house", cast: ["gus", "tobias"], told: "Tobias brought his letter to the wrong house and it was the right one", things: [thing("six-pages", "letter", "light-blue")], feelings: [feel("gus", "tobias", 2)],
        whispers: ["Gus is getting somebody else's post", "Gus is somebody else"],
        play: `
          tobias happy: Good morning. This is for whoever has been writing to me.
          + six-pages pop-in
          * gus panic shocked
          gus angry: And why would you bring that here?
          tobias calm: I was aiming for the bakery.
          gus worried: I could keep it. Until somebody comes for it.
          tobias happy: Tell them that I hope it is not too long.
          < tobias
          * gus look-down worried
          gus delighted: Six pages.`,
      },
      {
        title: "Something warm", cast: ["odile", "gus"], told: "Odile helped Gus to write something warm and it came out in loaves", feelings: warm("odile", "gus"),
        whispers: ["Gus has feelings and they are nineteen degrees", "Gus has written to a loaf", "the loaf has not answered"],
        play: `
          gus worried: If somebody had to write something warm. How warm?
          odile happy: Start with how you feel.
          gus calm: Nineteen degrees.
          odile calm: Something from the heart, Gus.
          gus proud: Seventy-two a minute.
          odile sad: Just say how glad you are that he is there.
          gus sad: There is no unit for that.
          * odile think calm
          odile happy: Loaves.
          gus calm work: Four... hundred... loaves.`,
      },
      {
        title: "A box for one", cast: ["gus", "tobias"], told: "Gus had a letterbox ready before Tobias had asked for one", things: [LETTERBOX], keeps: ["letterbox"], feelings: [feel("tobias", "gus", 1)],
        play: `
          tobias delighted: He wrote again! He is four hundred loaves glad of me.
          gus calm: That sounds like a lot.
          tobias worried: I need a letterbox. A small one. I do not want to seem greedy.
          + letterbox slide-in
          tobias shocked: It has my name on it.
          gus worried: I make them all with that name.
          * tobias look-down delighted
          tobias happy: Six pages would fit in there exactly.
          * gus shiver scared`,
      },
      {
        title: "A full confession", cast: ["stoop", "kevin", "tobias"], told: "Kevin confessed to letters that he had not written", feelings: warm("kevin", "tobias"),
        whispers: ["Kevin forges letters", "Kevin forged himself"],
        play: `
          stoop proud: Your letters are full of numbers. And so is this man.
          kevin delighted: I confess!
          tobias shocked: It was you?
          kevin sad: No. But nobody has ever suspected me of being a friend.
          stoop tired: That is not a confession. That is a wish.
          tobias calm: You could still write one. I have a box now.
          * kevin think happy
          kevin calm: Dear Tobias. I am standing next to you.
          * tobias cry delighted`,
      },
      {
        title: "Sevens", cast: ["tobias", "gus"], told: "Tobias recognised a seven on a receipt and did not say so", things: [thing("receipt", "letter", "white", "2 HINGES 7.77")], feelings: warm("tobias", "gus"),
        play: `
          gus calm: Your receipt. Two hinges, for the letterbox.
          + receipt pop-in
          * tobias look-down shocked
          tobias calm: Your sevens wear little hats.
          gus worried: All sevens do.
          tobias calm: My friend's do. I hope I never find out who he is.
          gus sad: No?
          tobias happy: He might stop. If you see him, it was twenty-one degrees today.
          * gus look-up calm
          gus happy: Twenty-one and a half.`,
      },
    ],
  },
  {
    id: "two-towns-over", rests: 64 * MINUTES, instalments: [
      {
        title: "A hilly town", cast: ["nell", "lorna"], told: "Lorna waved at a star and said that it was her aunt", feelings: warm("nell", "lorna"),
        whispers: ["Lorna's aunt is very tall", "Lorna's aunt is on fire", "Lorna's aunt goes out in the daytime"],
        play: `
          ^ night
          * lorna wave happy
          nell sly: You wave at that star every single night.
          lorna worried: My aunt lives in that direction.
          nell sly: Up?
          lorna calm: It is a very hilly town.
          * nell look-up sly
          nell calm: What is your aunt called?
          lorna happy: You would need a second mouth to say it.
          * nell wave calm`,
      },
      {
        title: "A call to Mother", cast: ["lorna", "mayor"], told: "Lorna described the mayor to somebody on the phone and they spared him", things: [thing("phone", "phone", "lime")], feelings: [feel("mayor", "lorna", 1)],
        whispers: ["Lorna's mother has the mayor's measurements", "Lorna's mother is coming, and there are nine of her"],
        play: `
          + phone pop-in
          lorna calm: Day ninety. They burn their bread on purpose. Then they butter it.
          lorna calm: The leader wears a tall hat, so that nobody steps on him.
          mayor sly: Who is that you are talking to?
          lorna worried: My mother.
          mayor proud: Tell her that I am also very modest.
          lorna calm: He wishes to be known as modest.
          * lorna nod calm
          lorna delighted: She says that you will be spared!
          mayor delighted: What a charming woman.`,
      },
      {
        title: "Airmail", cast: ["ivo", "lorna"], told: "Lorna's aunt sent soup and the soup went home again", things: [thing("parcel", "gift", "lime")], feelings: warm("ivo", "lorna"),
        whispers: ["Lorna's soup has a return ticket", "the soup left because of something Ivo said"],
        play: `
          ^ night
          + parcel drop-in
          * ivo fall-over shocked
          lorna happy: Airmail. My aunt has sent soup.
          + parcel shake
          ivo scared: It is breathing!
          lorna calm: It keeps better that way.
          + parcel fly-away
          ivo shocked: Where is it going?
          lorna sad: Home. Soup gets homesick very easily.
          * ivo look-up sad`,
      },
      {
        title: "It will keep", cast: ["lorna", "bertrand"], told: "Lorna was called home and Bertrand offered to pack her a lunch", feelings: warm("lorna", "bertrand"),
        play: `
          lorna sad: I have been called back. On Friday.
          bertrand calm: It is only two towns over.
          lorna worried: They are not next to each other.
          bertrand worried: How long is the journey?
          lorna sad: Four hundred years. There is a change halfway.
          * bertrand look-up shocked
          * bertrand look-down sad
          bertrand calm: I will pack you a lunch. It will keep.`,
      },
      {
        title: "Knitted double", cast: ["agnes", "lorna"], told: "Agnes knitted Lorna something for minus two hundred and seventy", things: [thing("wool", "ball", "lavender")], feelings: warm("agnes", "lorna"),
        whispers: ["Agnes is knitting a coat for a planet", "the planet wanted a different colour"],
        play: `
          + wool pop-in
          agnes calm: And how cold does it get, between the towns?
          lorna worried: It can be fresh.
          agnes sly: How fresh?
          lorna calm: Minus two hundred and seventy.
          * agnes work calm
          agnes calm: Then I will do it double.
          lorna scared whisper: Agnes. Do you know where I am from?
          agnes happy: Two towns over, dear. Lift your chin.`,
      },
      {
        title: "The last bus", cast: ["lorna", "bertrand", "ivo", "nell"], told: "Lorna's bus came down from the sky and left without her", things: [thing("bus", "rocket", "purple")], feelings: [...warm("lorna", "ivo"), ...warm("lorna", "nell"), feel("bertrand", "lorna", 1)],
        whispers: ["buses go straight up now", "the bus only stops at the moon, and only if you wave"],
        play: `
          ^ night
          + bus drop-in
          nell shocked: That is a bus?
          lorna sad: It is the express.
          bertrand sad: Your lunch. Do not open it for the first two hundred years.
          ivo sad: You will miss the bit where I pay for my tea.
          * everyone wave sad
          + bus fly-away
          nell shocked: You are still here!
          lorna worried: It was going the wrong way.
          * bertrand cry delighted`,
      },
      {
        title: "Complaints", cast: ["gus", "lorna"], told: "Lorna complained about everything and was taken for a local", things: [thing("telephone", "phone", "lime")], feelings: warm("gus", "lorna"),
        play: `
          lorna angry: It is too warm. And that lamp post was better where it was.
          gus shocked: That is what I have always said.
          lorna angry: And the lemonade was half the price this morning.
          gus proud: You must have grown up here.
          * lorna jump delighted
          < gus
          + telephone pop-in
          lorna calm: Day one hundred and four. They suspect nothing.
          lorna happy: I am not calling to be collected. I am calling to complain.`,
      },
    ],
  },
  {
    id: "surprising-agnes", rests: 45 * MINUTES, instalments: [
      {
        title: "The second oven", cast: ["odile", "nell", "agnes"], told: "Odile and Nell planned a secret party for Agnes with Agnes standing there",
        whispers: ["there is a party and it is not for you", "the party has been arrested"],
        play: `
          odile delighted whisper: A surprise party. For Agnes. On Saturday.
          nell worried whisper: She knows everything. How do we keep it from her?
          agnes calm: The small cake will be plenty.
          * odile panic shocked
          nell shocked: How long have you been standing there?
          agnes calm: You came and stood next to me.
          odile worried: There is no cake!
          agnes happy: Of course not. It is in the second oven, and it is done.`,
      },
      {
        title: "Room for one secret", cast: ["nell", "kevin", "odile"], told: "Kevin was given a secret and it did not fit", feelings: warm("kevin", "nell"),
        whispers: ["Kevin's head is full", "Kevin's head is available to rent"],
        play: `
          nell sly whisper: The party is on Sunday instead. Only you know that, Kevin.
          kevin happy: Thank you. I have never had a secret.
          ~ kevin big-head 1
          odile worried: Is it supposed to do that?
          kevin worried: It is bigger than it sounded.
          ~ kevin big-head 4
          nell worried: Think about something else!
          kevin scared: There is nothing else in here.`,
      },
      {
        title: "Eleven metres", cast: ["agnes", "tobias"], told: "Agnes was about to hear the secret and covered her ears", things: [KNITTING], feelings: [feel("agnes", "tobias", 1)],
        whispers: ["Agnes has run out of ears", "Agnes does not know what day it is, and is delighted"],
        play: `
          agnes worried: Nobody has whispered near me for two days.
          + knitting pop-in
          agnes sad: I knit when I do not know things. That is eleven metres.
          tobias worried: I am not allowed to say anything about Sunday.
          * agnes look-up shocked
          tobias scared: I will tell you! It is a...
          agnes scared: No!
          tobias shocked: You do not want to know?
          agnes worried: I do not know. Is this what it feels like?`,
      },
      {
        title: "Sealed", cast: ["dot", "agnes"], told: "Agnes paid double for a secret so that it would stay shut", things: [thing("envelope", "letter", "white", "SECRET")],
        whispers: ["Dot is selling nothing by the envelope", "Agnes has bought all the nothing in town"],
        play: `
          + envelope pop-in
          dot sly: Everything about Sunday. Five coins.
          agnes worried: I will give you ten to keep it shut.
          dot shocked: Ten? For not telling you?
          agnes proud: I have never owned one I had not read.
          dot sly: You may shake it. That is included.
          * agnes push scared
          + envelope shake
          agnes delighted: I learned nothing!`,
      },
      {
        title: "Practising", cast: ["agnes", "bertrand"], told: "Agnes practised looking surprised in front of a fridge", feelings: warm("agnes", "bertrand"),
        play: `
          agnes calm: They have gone to such trouble. I must look surprised. Watch.
          * agnes look-up shocked
          bertrand calm: That is how people look at the bill.
          * agnes panic delighted
          bertrand worried: Now I am worried about the cake.
          agnes tired: What do you do when you are surprised?
          bertrand calm: My light comes on.
          * agnes think sad
          agnes sad: The last time was forty years ago. It was a goose.`,
      },
      {
        title: "Sunday", cast: ["agnes", "odile", "gus", "stoop"], told: "the whole street knitted for Agnes and she had not known", things: [thing("cake", "cake", "pink"), CARDIGAN], feelings: [feel("agnes", "odile", 2), feel("agnes", "gus", 1), feel("agnes", "stoop", 2)],
        play: `
          > agnes
          + cake pop-in
          odile delighted cheer: Surprise!
          agnes shocked: Goodness. A cake. Who could have guessed.
          stoop sly whisper: She guessed.
          gus proud: There is also this. We all did a bit.
          + cardigan drop-in
          stoop proud: Nobody ever knits for the one who knits. I looked into it.
          * agnes look-down shocked
          agnes sad: It is dreadful.
          * agnes cry delighted
          agnes happy: I had no idea.`,
      },
    ],
  },
  {
    id: "night-breakages", rests: 31 * MINUTES, instalments: [
      {
        title: "Near the edge", cast: ["mayor", "nell"], told: "Nell saw the mayor push over a vase while looking straight at her", things: [thing("vase", "vase", "blue")], feelings: [feel("mayor", "nell", -1)],
        whispers: ["the mayor had a quarrel with a vase", "the vase started it", "the vase was running against him"],
        play: `
          ^ night
          + vase pop-in
          mayor calm: Good evening, Nell. I am inspecting this vase.
          * mayor push calm
          + vase shake
          nell sly: You are pushing it.
          mayor calm: It was near the edge.
          nell worried: There is no edge. It is on the ground.
          * mayor push sly
          + vase break
          mayor calm: As I feared.`,
      },
      {
        title: "The inquiry", cast: ["mayor", "bertrand", "stoop"], told: "the mayor led the inquiry into the broken cups and found a new one", things: [thing("cup", "cup", "teal")], feelings: [feel("stoop", "mayor", 1)],
        whispers: ["the cups are breaking themselves", "the cups want better pay"],
        play: `
          bertrand sad: Eleven cups in eleven nights. Something hates me.
          stoop calm: A strange thief. He takes the cup and leaves the pieces.
          mayor worried: I will lead this inquiry myself.
          + cup pop-in
          stoop proud: The last one stood exactly like this. Then what?
          * mayor look-down sly
          * mayor push sly
          + cup break
          mayor proud: So that is how he does it.`,
      },
      {
        title: "No", cast: ["mayor"], told: "the mayor argued with a cup for a whole evening and lost", things: [thing("cup", "cup", "yellow")],
        whispers: ["the mayor lost a debate to a cup", "the cup will not be taking questions"],
        play: `
          ^ night
          + cup pop-in
          mayor calm: No.
          * mayor look-up calm
          mayor worried: I have a sash. I have a balcony.
          + cup shake
          mayor angry: Do not take that tone with me.
          * mayor refuse proud
          * mayor push calm
          + cup break
          mayor sad: I will start tomorrow.`,
      },
      {
        title: "Something that lasts", cast: ["nell", "mayor"], told: "Nell gave the mayor things that would not break and he was heartbroken", things: [thing("spoon", "spoon"), thing("ball", "ball", "red")], feelings: warm("nell", "mayor"),
        play: `
          nell happy: I brought you a spoon. Nobody can break a spoon.
          + spoon drop-in
          * mayor push calm
          + spoon tip-over
          mayor sad: Ting. Is that all it has to say?
          nell worried: Then try the ball.
          + ball pop-in
          * mayor push worried
          + ball bounce
          mayor shocked: It is coming back! What sort of ending is that?
          nell tired: What is it that you like about the cups?
          mayor calm: The bit just before. When it is still up to me.`,
      },
      {
        title: "The chipped ones", cast: ["mayor", "bertrand"], told: "Bertrand caught the mayor with a cup and put out another one for him", things: [thing("chipped", "cup", "cream")], feelings: warm("mayor", "bertrand"),
        whispers: ["Bertrand feeds cups to something at night", "it has had nine and is still hungry"],
        play: `
          ^ night
          bertrand shocked: I stayed up to catch the thief. And it is you.
          mayor worried: They were near the edge.
          bertrand sad: I thought that somebody did not like me.
          * mayor look-down sad
          mayor sad: I only ever do it to cups I admire.
          + chipped pop-in
          bertrand calm: This one has a chip. It was leaving anyway.
          * mayor push delighted
          + chipped break
          bertrand happy: Saucers are on Thursdays.`,
      },
      {
        title: "True and interesting", cast: ["mayor", "nell"], told: "Nell threw away the best story she ever had and broke a glass", things: [thing("front-page", "letter", "white", "MAYOR UP LATE"), thing("glass", "glass", "light-blue")], feelings: [feel("nell", "mayor", 1), feel("mayor", "nell", 3)],
        whispers: ["Nell is the one who breaks the glasses", "Nell has broken the news and the shelf it was on"],
        play: `
          ^ night
          mayor worried: You had a story that was true and interesting. Is it out?
          + front-page pop-in
          nell calm: I took out the interesting part.
          * mayor look-down shocked
          mayor calm: Wait there. I was saving this one for myself.
          + glass pop-in
          nell tired: I do not do that sort of thing.
          * nell push calm
          + glass break
          nell delighted: It was near the edge.`,
      },
    ],
  },
  {
    id: "swimming-lessons", rests: 58 * MINUTES, instalments: [
      {
        title: "One cloud", cast: ["ivo", "dot"], told: "Dot found Ivo under an umbrella on a dry day", things: [thing("umbrella", "umbrella", "dark-red")], feelings: warm("ivo", "dot"),
        whispers: ["Ivo is hiding from a cloud", "the cloud knows where he lives"],
        play: `
          + umbrella pop-in
          dot calm: It is not raining.
          ivo worried: It is thinking about it.
          * dot look-up sly
          dot sly: You are a pirate and you are afraid of water.
          * ivo panic scared
          ivo scared whisper: What does it cost for nobody to hear that?
          dot calm: One story a day. With a whale in it.
          ivo worried: How wet is the whale?`,
      },
      {
        title: "The dry whale", cast: ["dot", "ivo"], told: "Ivo told Dot about a whale that came over a hill", feelings: [feel("dot", "ivo", 1), feel("ivo", "dot", 1)],
        whispers: ["a whale is coming over the hill", "the whale has asked for directions to the bakery"],
        play: `
          ivo proud: And then the whale came over the hill.
          dot calm: Over the what?
          ivo worried: It was a short cut.
          dot sly: Have you ever been to sea?
          * ivo look-down sad
          ivo sad: I got as far as the beach. They let me keep the hat.
          * dot think calm
          dot calm: What did the whale do on the hill?`,
      },
      {
        title: "Lesson one: a spoon", cast: ["dot", "ivo"], told: "Ivo moved the water in a spoon with his own finger", things: [thing("spoonful", "spoon")], feelings: [feel("ivo", "dot", 1)],
        whispers: ["Ivo was attacked by cutlery", "Ivo has moved the sea and will not say where"],
        play: `
          dot proud: Lesson one. There are nine drops of water on this spoon.
          + spoonful pop-in
          ivo scared: They have seen me.
          dot calm: Poke them.
          * ivo push scared
          + spoonful shake
          ivo shocked: It moved!
          dot calm: You moved it.
          * ivo stand proud
          ivo proud: I have moved the sea.`,
      },
      {
        title: "Lesson two: a bowl", cast: ["ivo", "kevin", "dot"], told: "Ivo put a finger in a bowl first so that Kevin would not have to", things: [thing("bowl", "bowl", "light-blue")], feelings: [...warm("ivo", "kevin"), feel("kevin", "dot", 1)],
        play: `
          dot proud: Lesson two. We have a new pupil.
          kevin worried: Is this the class for people who would rather not?
          + bowl slide-in
          ivo proud: Stay behind me. I have handled a spoon.
          kevin scared: What does it do?
          ivo calm: At first, nothing. That is how it gets you.
          * kevin shiver scared
          ivo worried: I will go first.
          * ivo push scared
          ivo shocked: It is only cold.
          kevin delighted: Like Bertrand!`,
      },
      {
        title: "Lesson three: a bath", cast: ["dot", "ivo", "stoop"], told: "Ivo swam in a dry bath and Officer Stoop left in a hurry", things: [thing("bath", "bathtub", "white")],
        whispers: ["the police are looking for a bath", "the bath is looking for the police"],
        play: `
          + bath drop-in
          dot proud: Lesson three. There is no water in it yet.
          * ivo swim proud
          stoop angry: What is going on here?
          ivo calm: A bath, officer.
          * stoop shiver scared
          stoop scared: Who is it for?
          dot sly: Why? Is somebody due one?
          < stoop
          ivo delighted: So it is not only me.`,
      },
      {
        title: "Between the lamp posts", cast: ["ivo", "dot"], told: "Ivo showed Dot where he keeps the dark", feelings: [feel("dot", "ivo", 2)],
        play: `
          ^ night
          ivo calm: You have been standing under that lamp for an hour.
          dot worried: I am guarding it.
          ivo sly: From the dark?
          * dot look-down scared
          dot scared whisper: What does it cost for nobody to hear that?
          ivo calm: Shut your eyes. What do you see?
          dot worried: Dark.
          ivo happy: That one is yours. I drink my tea in mine.
          < dot`,
      },
      {
        title: "The deep end", cast: ["dot", "ivo"], told: "Ivo jumped into a puddle on purpose", things: [PUDDLE], keeps: ["puddle"], feelings: warm("ivo", "dot"),
        whispers: ["Ivo has crossed an ocean outside the shops", "Ivo has discovered a new sea and it is a centimetre deep"],
        play: `
          + puddle pop-in
          ivo worried: How deep is it?
          dot calm: One centimetre. You do not have to.
          * ivo look-up scared
          * ivo jump scared
          + puddle shake
          ivo shocked: It is wet all the way down.
          dot happy: And the whale?
          ivo proud: The whale came over the hill. And I said, move over.
          * everyone jump delighted`,
      },
    ],
  },
  {
    id: "winding-kevin", rests: 41 * MINUTES, instalments: [
      {
        title: "Lost property", cast: ["kevin", "stoop"], told: "Kevin handed in a key that had been behind him all week", things: [thing("key", "key")],
        whispers: ["Kevin has been followed by a key", "the key knows where he lives"],
        play: `
          kevin tired: I would like to hand in a key. It was lying behind me.
          + key pop-in
          stoop sly: Did you see who dropped it?
          * kevin refuse tired
          kevin tired: I turned round to look. It took most of Tuesday.
          stoop worried: You do seem slow. Since when?
          kevin tired: Since the key.
          stoop angry: One thing at a time. We are talking about the key.`,
      },
      {
        title: "The key to the town", cast: ["mayor", "gus"], told: "the mayor tried to unlock the town and learned that it was wound up", things: [thing("town-key", "key")],
        whispers: ["the town has a hole in the back", "the town runs down on Thursday", "somebody has been winding the hills"],
        play: `
          mayor proud: Every town has a key. The police have found ours.
          + town-key pop-in
          gus calm: Four centimetres. It opens something small.
          mayor calm: Then I shall start with a small part of the town.
          * mayor push proud
          gus sly: That is not for opening. That is for winding up.
          mayor shocked: The town is clockwork?
          * everyone look-down worried
          gus worried whisper: When was it last done?`,
      },
      {
        title: "Lemonade with", cast: ["kevin", "dot", "lorna"], told: "Kevin stopped in the middle of a sentence and Lorna found the hole for the key", things: [thing("found-key", "key")], feelings: warm("dot", "lorna"),
        whispers: ["Kevin has a door in him", "there is a smaller accountant behind the door"],
        play: `
          kevin tired: One lemonade, please. I would like it with
          dot calm: With what?
          * dot look-up worried
          dot worried: Kevin?
          lorna calm: He has a little hole at the back. Is that not usual here?
          + found-key pop-in
          * lorna work calm
          + found-key spin
          kevin delighted: Ice. Why is everybody behind me?`,
      },
      {
        title: "What to say", cast: ["dot", "lorna", "agnes"], told: "Dot, Lorna and Agnes agreed on what to say while winding Kevin", things: [thing("rota", "book", "blue", "ROTA")], feelings: warm("agnes", "dot"),
        play: `
          + rota pop-in
          dot proud: Eight turns, every morning at eight. And he must not find out.
          lorna worried: He will ask what we are doing back there.
          dot sly: Wasps.
          agnes calm: We will say that it is a hug.
          lorna worried: What is a hug?
          agnes calm: You put both arms round somebody. And then you wind.
          * lorna think calm
          lorna delighted: So that is what they are for!`,
      },
      {
        title: "Sixteen turns", cast: ["odile", "kevin", "gus"], told: "Kevin was wound up twice and finished every year there is", feelings: [feel("gus", "kevin", 1), feel("odile", "kevin", 1)],
        whispers: ["there are nine Kevins and they all agree", "one of the Kevins has already retired"],
        play: `
          odile happy: I hugged Kevin at eight.
          gus worried: I hugged Kevin at eight.
          ~ kevin copies 2
          kevin delighted run: Good morning! I have finished the accounts for this year!
          ~ kevin copies 4
          kevin delighted run: And next year! Odile, you will sell nine hundred loaves!
          odile sad: All of them? Did they say goodbye?
          * kevin dance delighted
          odile worried: Should we not hold on to him?
          gus calm: In a minute. He has not done my taxes yet.`,
      },
      {
        title: "I was just going to", cast: ["bertrand", "kevin", "dot"], told: "Bertrand waited all night for the end of Kevin's sentence", things: [thing("morning-key", "key")], feelings: [feel("bertrand", "kevin", 2), feel("dot", "bertrand", 2)],
        play: `
          ^ night
          kevin tired: Good evening, Bertrand. I was just going to
          dot shocked: He has run down! The key is at home. Stay with him.
          < dot
          bertrand worried: Take your time, Kevin.
          * bertrand sit calm
          ^ sunset
          bertrand tired: I am still listening.
          ^ day
          + morning-key slide-in
          * bertrand work worried
          kevin happy: say good night.
          bertrand delighted: Good night, Kevin.`,
      },
      {
        title: "Eight o'clock", cast: ["kevin", "agnes", "dot", "odile"], told: "Kevin found out what everybody was up to at eight and got it wrong", feelings: [feel("kevin", "agnes", 1), feel("kevin", "dot", 1), feel("kevin", "odile", 1), feel("dot", "kevin", 2)],
        play: `
          kevin calm: I know what you are all doing at eight o'clock.
          * dot panic shocked
          dot scared: Wasps!
          kevin worried: Every morning, one of you comes and holds on to me.
          agnes worried: And do you mind, dear?
          kevin sad: I had no idea that you were all so lonely.
          * agnes look-down shocked
          kevin proud: So I have told the bank that I start at nine.
          * odile cry delighted`,
      },
    ],
  },
];
