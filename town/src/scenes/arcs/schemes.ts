/** Stories about business, contests, committees, the paper, the bank, the post and the police getting out of hand. */
import type { Piece, Thing } from "../../../../render/src/story-spec.ts";
import { cross, feel, MINUTES, warm, type Arc } from "../arc.ts";
import { thing } from "../form.ts";

const piece = (shape: Piece["shape"], color: Piece["color"], [width, height, depth]: readonly [number, number, number], place: Partial<Piece> = {}): Piece => ({ shape, color, width, height, depth, x: 0, y: 0, z: 0, facing: "up", tilt: 0, text: "", ...place });
const built = (id: string, pieces: Piece[]): Thing => ({ id, base: "custom", color: "natural", text: "", pieces });

const SOFA = thing("sofa", "sofa", "dark-green");
const TROLLEY = built("trolley", [piece("box", "blue", [1, 0.12, 0.6], { y: 0.22 }), piece("box", "grey", [0.08, 0.9, 0.5], { x: 0.46, y: 0.3 }), ...[-0.32, 0.32].map((x) => piece("cylinder", "black", [0.24, 0.24, 0.6], { x, facing: "front" }))]);
const ODD_COIN = built("odd-coin", [piece("cylinder", "gold", [0.9, 0.9, 0.12], { facing: "front" }), piece("cylinder", "black", [0.3, 0.3, 0.14], { facing: "front", y: 0.3 })]);
const PARCEL = built("parcel", [piece("box", "tan", [1.35, 0.95, 0.85], { text: "TO WHOM" }), piece("box", "brown", [1.39, 0.1, 0.89], { y: 0.76 })]);
const SMALL_PARCEL = built("small-parcel", [piece("box", "light-blue", [0.85, 0.6, 0.6], { text: "NOT YOU" }), piece("box", "navy", [0.88, 0.07, 0.63], { y: 0.48 })]);
const frontPage = (id: string, headline: string, color: Thing["color"] = "cream") => thing(id, "board", color, headline);

export const SCHEMES: readonly Arc[] = [
  {
    id: "queue", rests: 34 * MINUTES, instalments: [
      {
        title: "What is it for?", cast: ["dot", "tobias", "gus"], told: "Dot started a queue for nothing and Gus paid to be at the front of it", feelings: [...cross("tobias", "gus"), feel("gus", "dot", 1)],
        whispers: ["there is a queue and nobody will say what for", "the queue is for free houses", "the houses are very small and already full"], things: [thing("sign", "signpost", "red", "QUEUE HERE"), thing("takings", "money-bag")], keeps: ["sign"],
        play: `
          + sign drop-in
          tobias calm: What is this queue for?
          dot calm: You are first. Congratulations.
          * tobias stand proud
          gus worried: What does he know that I do not?
          gus sly whisper: How much to stand in front of him?
          + takings pop-in
          tobias sad: I was first for nearly a minute.`,
      },
      {
        title: "The better queue", cast: ["mayor", "dot", "bertrand"], told: "the mayor paid to wait in a separate queue with nobody else in it", feelings: [feel("mayor", "dot", -1)],
        whispers: ["the mayor has a private queue", "the mayor is last in it"], things: [thing("private", "signpost", "gold", "NOT A QUEUE")],
        play: `
          mayor proud: I am the mayor. I do not stand in Dot's queue.
          dot calm: Of course not. You stand in this one.
          + private drop-in
          mayor happy: Is it faster?
          dot proud: Slower. It is a much better class of waiting.
          bertrand sad: We never knew there was a better one.
          * mayor stand proud
          mayor worried: There is nobody behind me.
          dot calm: That is what you paid for.`,
      },
      {
        title: "The broom is me until four", cast: ["agnes", "gus", "kevin"], told: "everybody left things to keep their places in the queue, except Kevin, who stayed", feelings: [feel("kevin", "gus", 1), feel("kevin", "agnes", 1)],
        whispers: ["Kevin has made friends with a broom", "the broom does not feel the same way"], things: [thing("wool", "ball", "pink"), thing("broom", "broom")],
        play: `
          + wool pop-in
          agnes calm: My wool will keep my place.
          + broom slide-in
          gus proud: The broom is me until four.
          < agnes
          < gus
          kevin delighted: I have never been in the middle of a group before.
          + broom tip-over
          kevin worried: Go and lie down. I will keep your place.`,
      },
      {
        title: "One person, one place", cast: ["lorna", "stoop", "dot"], told: "Lorna stood in the queue nine times at once", feelings: [feel("stoop", "lorna", -1), feel("dot", "lorna", 1)],
        whispers: ["Lorna has eight sisters", "the sisters share one birthday and one coat"],
        play: `
          lorna proud: I am queueing. I hear all locals enjoy it.
          stoop angry: One person, one place. That is the rule.
          lorna calm: I am one person.
          ~ lorna copies 4
          * stoop fall-over shocked
          lorna worried: What is the usual number?
          dot sly: Nine places. Nine coins.
          lorna happy: One of us has change.`,
      },
      {
        title: "The price of the front", cast: ["kevin", "gus", "dot"], told: "Gus was rich until he sneezed", feelings: [feel("gus", "kevin", -1)],
        whispers: ["Gus lost a fortune through his nose", "Gus sneezed and a bank fell down"], things: [thing("price", "board", "dark-green", "FRONT: 200")],
        play: `
          + price drop-in
          kevin proud: Gus, the front of the queue is worth two hundred coins.
          gus delighted cheer: I am rich!
          dot calm: Only while you stand there.
          * gus shiver worried
          gus scared: I am going to sneeze.
          * everyone panic scared
          * gus jump shocked
          + price tip-over
          kevin sad: Three coins. And somebody should sweep it.`,
      },
      {
        title: "The door opens", cast: ["dot", "gus", "tobias", "bertrand"], told: "the front of the queue turned out to be a door to the back of the queue", feelings: [feel("bertrand", "dot", -1)],
        whispers: ["there is a door and people come out changed", "whoever goes in comes out behind Bertrand"], things: [thing("way-in", "door", "purple")],
        play: `
          gus tired: Six days at the front. Six.
          + way-in drop-in
          dot happy present: Thank you for waiting. In you go.
          < gus
          * bertrand stand scared
          tobias shocked point: He has come out at the back of the queue!
          bertrand worried: How does he look?
          tobias calm: Proud. He is telling the others what to expect.`,
      },
      {
        title: "The wool says no", cast: ["dot", "kevin", "gus"], told: "Dot had to join her own queue and lost a negotiation with a ball of wool", feelings: [feel("dot", "kevin", -1), ...warm("gus", "kevin")],
        whispers: ["Dot was beaten by some wool", "the wool now owns the lemonade stand"], things: [thing("firm-wool", "ball", "pink")],
        play: `
          dot calm: Excuse me. My lemonade stand is behind you.
          kevin happy: Lovely. The back is that way.
          dot shocked: I invented this queue!
          gus proud: Then you know how it works.
          + firm-wool pop-in
          gus calm: You are after the wool.
          dot sly whisper: Wool. Two coins for your place. Three.
          * dot sulk angry
          kevin calm: It is waiting for a serious offer.`,
      },
    ],
  },
  {
    id: "committee-sofa", rests: 41 * MINUTES, instalments: [
      {
        title: "Somebody left a sofa", cast: ["gus", "mayor", "nell"], told: "somebody left a sofa in the road and the mayor gave it a committee", feelings: cross("gus", "mayor"),
        whispers: ["there is a sofa in the road", "the road is being moved to make room for the sofa"], things: [SOFA],
        play: `
          + sofa drop-in
          gus calm: Somebody left a sofa. I can move it in four minutes.
          mayor proud: Or we could form a committee.
          gus tired: It needs one trolley.
          mayor delighted: A trolley department! Write that down.
          nell sly: How long will all this take?
          mayor calm: We will first agree on what a week is.
          * mayor sit happy
          gus worried: Five minutes.`,
      },
      {
        title: "The committee reports", cast: ["mayor", "agnes", "gus"], told: "the committee declared a sofa from Tuesday to be historic", feelings: [feel("mayor", "agnes", 1), feel("gus", "mayor", -1)],
        whispers: ["the sofa is a thousand years old", "the street was built around the sofa"], things: [SOFA, TROLLEY, thing("plaque", "signpost", "gold", "SINCE TUESDAY")], keeps: ["plaque"],
        play: `
          mayor proud present: After two days of study, we can confirm it is a sofa.
          + sofa pop-in
          + trolley slide-in
          gus tired: I am standing here with the trolley.
          agnes calm: I knew it when it was an armchair.
          mayor shocked: Then it is historic! Take that trolley away!
          + plaque drop-in
          * everyone look-down proud
          gus tired: It is Thursday.`,
      },
      {
        title: "Post for the sofa", cast: ["tobias", "kevin"], told: "the sofa in the road was invited to dinner and Kevin was not", feelings: [feel("kevin", "tobias", 1)],
        whispers: ["the sofa has more friends than Kevin", "the sofa is a very good dancer"], things: [SOFA, thing("invitation", "letter", "pink", "DINNER")],
        play: `
          tobias happy: Morning, sofa. You have post.
          + sofa pop-in
          kevin calm: Sofas do not get post.
          tobias proud: This one is historic. It has an address.
          + invitation pop-in
          tobias delighted: It is invited to dinner! It must bring a chair!
          * kevin look-down sad
          kevin sad: It does not have a chair.
          kevin sly whisper: Sofa. I have a chair.`,
      },
      {
        title: "Guest of honour", cast: ["bertrand", "odile", "kevin"], told: "a sofa came to dinner and lost a cake and a chair down its back", feelings: [...warm("kevin", "bertrand"), feel("odile", "kevin", 1)],
        whispers: ["the sofa ate a chair", "the sofa ate a chair that was its cousin"], things: [SOFA, thing("cake", "cake", "pink"), thing("seat", "chair", "green")],
        play: `
          + sofa slide-in
          bertrand happy present: Our guest of honour. Please, do not get up.
          + cake drop-in
          + cake vanish
          odile delighted: It had the whole cake! Nobody ever has the whole cake!
          kevin proud: We came together. I brought the chair.
          + seat slide-in
          + seat vanish
          * bertrand look-down shocked
          kevin worried whisper: Do not stare. This is its first dinner.`,
      },
      {
        title: "Furnished", cast: ["mayor", "dot"], told: "the mayor tried to tax a sofa and Dot sent him a bill for looking at it", feelings: cross("mayor", "dot"),
        whispers: ["the sofa has hired Dot", "the sofa is suing the mayor", "the mayor may not look left until spring"], things: [SOFA, thing("bill", "letter", "yellow", "BILL")],
        play: `
          mayor angry: Somebody here has not paid any tax.
          + sofa pop-in
          dot calm: I speak for the sofa.
          mayor proud: Then tell it that empty property pays double.
          dot sly: It has a cake and a chair in it. That is furnished.
          * mayor look-down shocked
          + bill pop-in
          dot happy: Two coins. It is historic, and you looked.
          * mayor look-up scared`,
      },
      {
        title: "Four minutes", cast: ["gus", "stoop", "kevin", "mayor"], told: "Gus finally moved the sofa and was charged with knocking down a building", feelings: [feel("kevin", "gus", -1), ...cross("gus", "stoop")],
        whispers: ["Gus has made somebody disappear", "she was historic and had lovely cushions"], things: [SOFA, TROLLEY],
        play: `
          gus sly whisper: No committee in sight. Four minutes.
          + sofa pop-in
          + trolley slide-in
          + sofa vanish
          gus proud: Gone. I even had time to sweep.
          stoop angry: You have removed a historic building.
          kevin sad: We had plans for Thursday.
          gus scared: I can get you another sofa!
          mayor calm: The committee will need to see three.`,
      },
    ],
  },
  {
    id: "best-neighbour", rests: 47 * MINUTES, instalments: [
      {
        title: "A cup for kindness", cast: ["mayor", "agnes", "odile", "gus"], told: "the mayor offered a cup for the kindest neighbour and a fight broke out", feelings: [...cross("odile", "gus"), feel("agnes", "gus", -1)],
        whispers: ["there is a cup for being nice", "somebody was hurt being nice", "it is safest to stay in until the nice people have gone"], things: [thing("kind-cup", "trophy", "gold")],
        play: `
          mayor proud: Whoever is kindest to the neighbours wins this.
          + kind-cup drop-in
          gus happy: Agnes, I have mended your gate.
          agnes worried: It was not broken.
          gus proud: It was when I started.
          odile angry: I baked her a cake! I baked her six!
          ~ agnes pile 3 cake
          * gus push angry
          mayor delighted: So much kindness! Somebody hold them back!`,
      },
      {
        title: "Across the road", cast: ["agnes", "tobias", "stoop"], told: "Agnes was helped across the road fourteen times and only wanted an egg", feelings: [...cross("tobias", "stoop"), feel("agnes", "tobias", -1), feel("agnes", "stoop", -1)],
        whispers: ["Agnes cannot decide on a side", "Agnes was last seen halfway"], things: [thing("getaway", "bicycle", "purple")],
        play: `
          tobias happy: Let me help you across the road, Agnes.
          agnes calm: I live on this side.
          * tobias push happy
          stoop proud: Careful, madam! I will help you back.
          * stoop push proud
          agnes tired: That is fourteen times. I came out for an egg.
          + getaway slide-in
          < agnes
          stoop sad: I had her booked until noon.`,
      },
      {
        title: "After you", cast: ["bertrand", "kevin", "lorna"], told: "three people were too polite to go through a door first and it got dark", feelings: [...warm("kevin", "bertrand"), feel("lorna", "kevin", 1)],
        whispers: ["three people are stuck outside a door", "the door is winning"], things: [thing("polite-door", "door", "teal")],
        play: `
          + polite-door drop-in
          bertrand happy: After you.
          kevin happy: No, no. After you.
          lorna proud: After both of you. I have practised this.
          ^ sunset
          * bertrand shrug tired
          ^ night
          * kevin sleep calm
          lorna worried whisper: What is in there?
          bertrand tired: My café. They have been waiting for lunch.`,
      },
      {
        title: "A kind burglar", cast: ["ivo", "stoop"], told: "somebody broke into Ivo's house, washed up and ran him a bath", feelings: [feel("ivo", "stoop", 1)],
        whispers: ["a burglar is cleaning people's houses", "the burglar does windows", "leave your door open and your oven dirty"], things: [thing("bath", "bathtub", "light-blue")],
        play: `
          ivo scared: Officer! Somebody broke in and washed my dishes!
          stoop worried: Did they take anything?
          ivo sad: The dust. I had known that dust for years.
          stoop angry: The fourth kind burglary this week. What else?
          ivo worried whisper: They ran me a bath.
          + bath drop-in
          * ivo fall-over scared
          stoop sly: Still warm. They cannot be far.`,
      },
      {
        title: "Nobody left to help", cast: ["tobias", "odile", "dot"], told: "the street ran out of people to help, so Dot cried for money", feelings: [...cross("tobias", "odile"), feel("dot", "odile", 1)],
        whispers: ["Dot is very sad at one coin a minute", "you can book her for parties"], things: [thing("earnings", "money-bag")],
        play: `
          tobias worried: I have run out of people. Everybody has been helped.
          odile tired: I carried a man's shopping home. It was his bin.
          * dot cry sad
          odile delighted: A child in tears! Mine!
          tobias angry: I heard her first!
          dot calm: One coin to ask me what is wrong.
          + earnings pop-in
          odile happy: What is wrong, little one?
          dot sad: I have this heavy bag, and it keeps getting heavier.`,
      },
      {
        title: "And the winner is", cast: ["mayor", "agnes", "gus", "odile"], told: "everybody was so kind about the cup that it broke, and things went back to normal", feelings: [...warm("odile", "gus"), feel("agnes", "mayor", 1)],
        whispers: ["kindness is over", "you may be rude again from Monday"], things: [thing("kind-cup", "trophy", "gold")],
        play: `
          + kind-cup pop-in
          mayor proud: The winner is Agnes, who survived all of it.
          agnes calm: I could not possibly. Give it to Gus.
          gus sly: No. Odile was far kinder.
          odile angry push: How dare you. You take it.
          + kind-cup break
          * everyone look-down shocked
          gus worried: Odile. Your doorstep is on my pavement.
          odile delighted: Oh, thank goodness.`,
      },
    ],
  },
  {
    id: "extra-coin", rests: 52 * MINUTES, instalments: [
      {
        title: "One too many", cast: ["kevin", "mayor"], told: "Kevin found one coin too many in the bank and could not stop shaking", feelings: [feel("kevin", "mayor", -1)],
        whispers: ["the bank has the wrong amount of money", "somebody has been breaking in and leaving coins"], things: [ODD_COIN],
        play: `
          kevin scared: Something terrible has happened at the bank.
          mayor worried: Are we robbed?
          + odd-coin pop-in
          kevin scared: We have one coin too many.
          mayor sly: How awful. I could take it away for you.
          kevin worried: Is it yours?
          mayor proud: In spirit.
          * kevin shiver worried
          mayor worried: Kevin, you are rattling.
          kevin sad: That is the guilt.`,
      },
      {
        title: "Describe the coin", cast: ["kevin", "ivo", "agnes", "dot"], told: "three people described the lost coin and only Agnes said it had a hole in it", feelings: [feel("kevin", "agnes", 1), feel("dot", "kevin", -1)],
        whispers: ["the coin has a hole in it", "somebody lives in the hole"],
        play: `
          kevin calm: One lost coin. Describe it and it is yours.
          ivo proud: Round. Gold. It would know my voice.
          agnes calm: It has a hole in the middle.
          kevin worried: Coins do not have holes.
          agnes sly: That one does, dear. Do stop rattling.
          dot calm: Mine was lying next to it.
          kevin shocked: There was nothing next to it!
          dot shocked: Then I have been robbed.`,
      },
      {
        title: "The usual interest", cast: ["kevin", "lorna"], told: "Lorna told Kevin that money usually doubles at every lunch", feelings: warm("kevin", "lorna"),
        whispers: ["money doubles if you feed it", "Lorna's money has teeth"], things: [ODD_COIN],
        play: `
          + odd-coin pop-in
          kevin worried: Nobody has claimed it, so it must earn interest. How much?
          lorna worried: The usual. It doubles.
          kevin calm: Doubles every year?
          lorna calm: Every... lunch.
          ~ kevin pile 2 money-bag
          kevin proud: It has had two lunches.
          ~ kevin pile 4 money-bag
          lorna calm: Slow. At home it would have legs by now.
          kevin scared: And Bertrand has started doing brunch.`,
      },
      {
        title: "An important coin", cast: ["stoop", "mayor", "odile"], told: "the mayor bowed to a coin and it turned its back on him", feelings: [feel("odile", "mayor", -1)],
        whispers: ["a coin was rude to the mayor", "the coin is thinking of moving to a better street"], things: [ODD_COIN, thing("gift", "gift", "pink")],
        play: `
          + odd-coin drop-in
          stoop angry: Stand back! That is the richest coin in town!
          mayor delighted: Your roundness. Welcome.
          + gift slide-in
          odile happy: I baked it something. Does it eat?
          mayor sly whisper: Does it vote?
          + odd-coin spin
          stoop calm: It has turned its back on you, sir.
          * mayor cry sad
          odile worried: Which side is the back?`,
      },
      {
        title: "Kevin's new boss", cast: ["nell", "kevin"], told: "the coin bought the bank and became Kevin's boss", feelings: warm("nell", "kevin"),
        whispers: ["Kevin works for a coin", "the coin shouts at him in the evenings"], things: [ODD_COIN],
        play: `
          nell sly: Kevin, who owns the bank these days?
          + odd-coin drop-in
          kevin worried whisper: The coin. It bought us after lunch.
          kevin proud: Sir, may I have an afternoon off?
          + odd-coin still
          kevin calm: It is thinking about it. It has been thinking since Friday.
          * kevin dance delighted
          nell worried: Kevin, why do you lean to the left?
          kevin happy: Something fell out of me last week. I feel much lighter.
          * nell look-down shocked`,
      },
      {
        title: "Size nine", cast: ["gus", "kevin", "dot"], told: "the richest coin in town turned out to be a bit of Kevin's knee", feelings: [...warm("gus", "kevin"), feel("dot", "kevin", -1)],
        whispers: ["Kevin's knee owns the bank", "the other knee is jealous", "the elbows are asking for a loan"], things: [ODD_COIN],
        play: `
          + odd-coin pop-in
          gus calm: That is no coin. That is a washer. Size nine.
          kevin shocked: Please. That is my employer.
          gus sly: Which knee rattles?
          * gus work calm
          + odd-coin vanish
          kevin delighted jump: I am level!
          dot angry: Then your knee owns the bank!
          * kevin sit calm
          kevin proud: It has given me the afternoon off.`,
      },
    ],
  },
  {
    id: "crime-target", rests: 38 * MINUTES, instalments: [
      {
        title: "No crime at all", cast: ["mayor", "stoop"], told: "the mayor said the police would be closed unless there was a crime by Friday", feelings: cross("mayor", "stoop"),
        whispers: ["the police need a crime by Friday", "the police will pay for a crime", "the mayor's hat is wanted"], things: [thing("score", "board", "navy", "CRIMES: 0")],
        play: `
          + score drop-in
          mayor happy: Not one crime all year. So we can close the police.
          stoop shocked: I prevented them!
          mayor calm: Which ones?
          stoop proud: Exactly.
          mayor calm: One crime by Friday, or the station becomes a hat shop.
          * stoop think sly
          stoop sly: Nice hat, sir. Do you have the receipt?
          < mayor`,
      },
      {
        title: "May I steal your spoon?", cast: ["stoop", "ivo", "bertrand"], told: "Ivo tried to steal a spoon and Bertrand gave him a pan as well", feelings: [...warm("ivo", "bertrand"), feel("stoop", "ivo", -1)],
        whispers: ["Ivo robbed the café politely", "Ivo has left the café with nothing but the walls"], things: [thing("spoon", "spoon"), thing("pan", "pan")],
        play: `
          stoop worried whisper: You were a pirate. Steal something. I need a crime.
          ivo worried: With you standing there?
          * stoop look-up calm
          ivo scared: Bertrand. May I steal your spoon?
          + spoon pop-in
          bertrand delighted: You like my spoon? Take the pan!
          + pan pop-in
          stoop tired: Those are presents, Ivo.
          < ivo
          bertrand happy wave: Come back for the plates!`,
      },
      {
        title: "One coin per crime", cast: ["dot", "stoop"], told: "Officer Stoop bought a crime from Dot and got a receipt", feelings: cross("stoop", "dot"),
        whispers: ["Dot sells crimes", "the big crimes are half price on Sunday"], things: [thing("prices", "book", "dark-red", "CRIMES"), thing("payment", "money-bag"), thing("receipt", "letter", "white", "PAID")],
        play: `
          + prices pop-in
          dot calm: Small crimes, one coin. What did you have in mind?
          stoop sly: Something the mayor will notice.
          dot happy: I could overcharge somebody. That is forty coins.
          stoop shocked: Forty? For one crime?
          + payment pop-in
          stoop delighted point: Ha! Overcharging! You are under arrest!
          + receipt pop-in
          dot sly: Read the bottom. You signed that it was a bargain.`,
      },
      {
        title: "Everybody confesses", cast: ["stoop", "agnes", "kevin", "tobias"], told: "three people confessed to taking a chair that Officer Stoop had moved herself", feelings: [feel("stoop", "kevin", 1), feel("stoop", "tobias", 1), feel("stoop", "agnes", 1)],
        whispers: ["the chair was taken by a gang", "Kevin runs the gang", "the gang meets on the chair"], things: [thing("seat", "chair", "red")],
        play: `
          stoop delighted: My chair is gone! A real crime! Who did it?
          agnes happy: I did, dear.
          tobias proud: No, me. I flew off with it.
          kevin delighted jump: And I also did it, separately!
          stoop angry: There was one chair!
          + seat slide-in
          agnes calm: You left it at the café on Monday.
          * stoop look-down shocked
          stoop sad: Then it was me.
          kevin happy: Welcome!`,
      },
      {
        title: "A difficult suspect", cast: ["stoop", "nell"], told: "Officer Stoop arrested herself and did not believe a word she said", feelings: [feel("nell", "stoop", 1)],
        whispers: ["there are two Officer Stoops", "one of them is good", "nobody knows which one has the keys"],
        play: `
          nell delighted: You are arresting whom?
          stoop proud: Myself. I moved a police chair without permission.
          ~ stoop copies 1
          stoop angry: Where were you on Monday?
          stoop worried: With you.
          nell sly: Do you believe her?
          stoop sly: No. She was very nervous when I mentioned ham.
          * stoop look-down shocked`,
      },
      {
        title: "Model prisoner", cast: ["mayor", "stoop", "kevin"], told: "Officer Stoop was both the prisoner and the police, and Kevin asked to join her", feelings: [...warm("stoop", "kevin")],
        whispers: ["the police are in prison", "it is nice in there", "there is a cake on Thursdays"], things: [thing("bars", "fence", "dark-grey")],
        play: `
          + bars drop-in
          mayor happy: One crime, one prisoner. The station stays open.
          stoop happy: Thank you, sir. I cannot come out.
          mayor worried: Then who is the police?
          stoop calm: I have an hour for exercise. I will do it then.
          kevin sly: What does a person have to do to be invited in?
          * kevin think scared
          kevin scared: I once rounded up.
          * mayor fall-over shocked
          stoop delighted: Bring a cushion.`,
      },
      {
        title: "Fully booked", cast: ["mayor", "bertrand", "stoop"], told: "prison became so popular that the mayor had to join a waiting list", feelings: [feel("mayor", "stoop", 1), ...warm("bertrand", "stoop")],
        whispers: ["everybody is in prison and having a lovely time", "the prison has been given four stars", "it lost one for the pillows"], things: [thing("score", "board", "navy", "CRIMES: 11"), thing("soup", "bowl", "orange")],
        play: `
          + score drop-in
          mayor angry: Eleven crimes since breakfast! Where is everybody?
          stoop tired: In the cell. There is singing.
          + soup pop-in
          bertrand proud: I served this without a spoon. They gave me the window bed.
          mayor worried: So nobody is left out here?
          * mayor look-down sad
          mayor sly: I never paid for this hat.
          stoop calm: We know, sir. You are twelfth.`,
      },
    ],
  },
  {
    id: "front-page", rests: 44 * MINUTES, instalments: [
      {
        title: "A misprint", cast: ["nell", "mayor", "agnes"], told: "the paper said by mistake that the mayor sings, so he sang", feelings: [...cross("nell", "mayor")],
        whispers: ["the mayor sings", "the mayor cannot stop", "the birds have moved away"], things: [frontPage("news", "MAYOR SINGS")],
        play: `
          + news drop-in
          nell worried: It is a misprint. It should say that the mayor signs.
          agnes happy: It says he sings. I have brought my good ears.
          mayor scared: But it is in the paper.
          nell calm: You do not have to do it.
          * mayor think worried
          mayor proud cheer: La! Town hall! La! Drains!
          * agnes shiver scared
          nell sly: It was wrong this morning. Now it is news.`,
      },
      {
        title: "Gus is charming", cast: ["gus", "nell", "odile"], told: "Nell printed that Gus was charming and he had to keep it up all week", feelings: [feel("gus", "nell", -1), feel("odile", "gus", 1)],
        whispers: ["Gus is being nice to people", "Gus wants to borrow something large", "Gus wants to borrow the bakery for a weekend"], things: [frontPage("news", "GUS CHARMING")],
        play: `
          * nell work sly
          + news drop-in
          gus shocked: Charming? Me? Since when?
          nell calm: Since page one.
          * gus think worried
          gus happy present: Odile. What a... level doorstep.
          * odile panic scared
          odile scared: What does he want?
          gus tired: How long do I have to do this?
          nell happy: It is a weekly paper.`,
      },
      {
        title: "Facts, made to order", cast: ["mayor", "nell", "ivo"], told: "Nell printed that the mayor was tall and he grew", feelings: [feel("mayor", "nell", 2), feel("ivo", "nell", 1)],
        whispers: ["the mayor is growing", "the mayor can see into upstairs windows", "the mayor has weather around his hat"], things: [frontPage("news", "MAYOR IS TALL")],
        play: `
          mayor sly: Print that I am tall.
          nell tired: I print facts.
          mayor calm: You print things. Then they are facts.
          + news drop-in
          ~ mayor size 2
          * nell fall-over shocked
          mayor delighted: I can see my own roof! It is filthy!
          ivo sly whisper: Miss. Could you print that the sea is closed?`,
      },
      {
        title: "Nothing happens today", cast: ["nell", "tobias", "odile", "kevin"], told: "the paper said nothing would happen, so nobody dared to move", feelings: [feel("kevin", "nell", 1), feel("odile", "nell", -1)],
        whispers: ["it is forbidden to do anything", "Tobias blinked and had to apologise"], things: [frontPage("news", "NOTHING TODAY")],
        play: `
          nell tired: I need a rest. So today I printed this.
          + news drop-in
          * everyone stand scared
          nell happy: Lovely. Tobias, is that my post?
          tobias scared whisper: I cannot give it to you. That would be something.
          odile worried whisper: My oven is on fire. Does that count?
          * nell look-up scared
          kevin delighted whisper: I have never done nothing with so many people.`,
      },
      {
        title: "The other paper", cast: ["dot", "gus", "nell"], told: "Dot's new paper said Gus was rude while Nell's said he was charming", feelings: [...cross("nell", "dot"), feel("gus", "dot", -1)],
        whispers: ["there are two Guses", "the rude one is winning"], things: [frontPage("rival", "GUS IS RUDE", "yellow")],
        play: `
          dot proud: I have my own newspaper now. It has one page.
          + rival drop-in
          nell angry: Mine says that he is charming!
          * gus panic worried
          gus happy present: What a beautiful coat, Nell.
          gus angry point: Shame that you are in it.
          gus happy: But what a face.
          gus tired: Please. Which one of you is printed last?
          dot sly: I am starting an evening edition.`,
      },
      {
        title: "The weather war", cast: ["nell", "dot", "agnes"], told: "two newspapers fought about the weather until Agnes floated off", feelings: [...cross("nell", "dot"), feel("agnes", "nell", -1)],
        whispers: ["the weather is printed wrong", "Agnes was seen passing the moon", "the moon has asked her to keep it down"],
        play: `
          nell proud: Front page. Glorious sunset.
          ^ sunset
          dot calm: Evening edition. Storm.
          ^ storm
          nell angry: Late edition! Midnight!
          ^ night
          dot sly: Extra late edition. Outer space.
          ^ space
          ~ agnes float 4
          agnes calm: I would like to stop my subscription.`,
      },
      {
        title: "Gus buys milk", cast: ["dot", "nell", "gus"], told: "the paper said Gus bought milk, and he had bought eggs", feelings: [...warm("nell", "dot"), feel("nell", "gus", 1)],
        whispers: ["Gus disobeyed a newspaper", "Gus has a secret egg"], things: [frontPage("news", "GUS BUYS MILK"), thing("egg", "egg", "white"), thing("milk", "bottle", "white", "MILK")],
        play: `
          nell tired: Peace. One small story. Nobody gets hurt.
          + news drop-in
          > gus
          + egg pop-in
          gus calm: I bought eggs.
          * nell cheer delighted
          nell delighted: It is wrong! The paper is wrong! We are free!
          dot happy: Print a correction!
          + milk pop-in
          gus worried: I went back for milk. I did not want any trouble.`,
      },
    ],
  },
  {
    id: "concerned", rests: 58 * MINUTES, instalments: [
      {
        title: "To whom it may concern", cast: ["tobias", "agnes", "odile"], told: "a parcel came for whoever was most concerned and everybody tried to be", feelings: cross("agnes", "odile"),
        whispers: ["there is a parcel for the most worried person", "the parcel is worried too"], things: [PARCEL], keeps: ["parcel"],
        play: `
          + parcel drop-in
          tobias proud: One parcel. To whom it may concern.
          agnes calm: That is me. I have been concerned for days.
          tobias worried: It came just now.
          agnes sly: I started early.
          * odile shiver worried
          odile worried: Look at my paws! I am far more concerned!
          tobias calm: It goes to the most concerned person. That is the law.
          * everyone panic scared`,
      },
      {
        title: "Measuring the frowns", cast: ["gus", "mayor", "agnes", "kevin"], told: "Gus measured everybody's frown to see who should get the parcel", feelings: [feel("mayor", "gus", -1), feel("agnes", "kevin", -1)],
        whispers: ["Gus is collecting frowns", "Kevin's head is full of steam"],
        play: `
          gus proud: The deepest frown gets the parcel. Mayor, begin.
          * mayor think worried
          gus calm: Two centimetres. I have seen deeper spoons.
          * agnes cry sad
          gus happy: Four, with tears. Hard to beat.
          kevin happy: What are we worried about?
          agnes sly whisper: Nobody knows, dear.
          ~ kevin big-head 4
          * kevin panic scared
          gus shocked: I need the long tape.`,
      },
      {
        title: "Kevin wins the parcel", cast: ["tobias", "kevin", "lorna"], told: "Kevin won the parcel and was too concerned to open it", feelings: [...warm("kevin", "tobias"), feel("tobias", "lorna", -1)],
        whispers: ["the parcel moves at night", "the parcel is Lorna's cousin"], things: [PARCEL],
        play: `
          + parcel slide-in
          tobias happy: You won, Kevin. Open it.
          kevin worried: I cannot. What if it is bad?
          tobias calm: And if it is good?
          kevin scared: Then I would have to write a thank-you letter.
          + parcel shake
          * everyone jump shocked
          lorna worried: Oh no. Is it one of mine?
          tobias shocked: One of your what?
          lorna calm: Parcels.`,
      },
      {
        title: "Shake once for yes", cast: ["stoop", "ivo"], told: "Officer Stoop questioned a parcel and it said it was a sandwich", feelings: [feel("ivo", "stoop", -1)],
        whispers: ["the parcel has confessed", "the parcel is on rye"], things: [PARCEL],
        play: `
          + parcel drop-in
          stoop angry: Shake once for yes. Is anybody in there?
          + parcel still
          ivo scared: It is being brave. I have seen it before, in barrels.
          stoop sly: Did the frog send you?
          + parcel still
          * ivo stand proud
          stoop worried: Are you... a sandwich?
          + parcel shake
          * stoop fall-over shocked`,
      },
      {
        title: "Not concerned at all", cast: ["stoop", "dot", "kevin", "tobias"], told: "Dot opened the parcel and the one inside was for whoever did not care", feelings: [...cross("stoop", "dot"), feel("tobias", "dot", 1)],
        whispers: ["there is a parcel inside the parcel", "it is parcels all the way to the post office"], things: [PARCEL, SMALL_PARCEL],
        play: `
          + parcel drop-in
          stoop scared: Nobody touch it! We are all far too concerned!
          dot calm: I am not.
          + parcel break
          + small-parcel pop-in
          tobias shocked: To whom it does not concern.
          dot proud: Finally. Some post for me.
          stoop sly shrug: I hardly care about it either.
          * kevin shiver scared
          kevin scared: I have never been so relaxed.`,
      },
      {
        title: "The bottom of the parcel", cast: ["dot", "tobias", "nell"], told: "the parcel held a letter for Tobias from people who wanted the box back", feelings: [...warm("tobias", "nell"), feel("tobias", "dot", 1)],
        whispers: ["somebody wrote to Tobias", "somebody is coming for the box", "do not answer the door if you have ever had a box"], things: [SMALL_PARCEL, thing("thanks", "letter", "pink", "TOBIAS")],
        play: `
          + small-parcel pop-in
          dot tired: All that paper, and only a letter. It is not even mine.
          + thanks pop-in
          * tobias jump delighted
          tobias delighted: Dear postman. Thank you for carrying this.
          * nell cry happy
          dot sly point: There is more on the back.
          tobias worried: Please return the big box. We are very concerned about it.
          nell worried: Where is the big box?
          dot calm: Which piece?`,
      },
    ],
  },
];
