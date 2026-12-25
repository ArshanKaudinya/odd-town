/** Rivalries, alliances and petty wars. */
import type { Color } from "../../../../render/src/colors.ts";
import type { Piece, Thing } from "../../../../render/src/story-spec.ts";
import { cross, feel, MINUTES, warm, type Arc } from "../arc.ts";
import { thing } from "../form.ts";

const piece = (shape: Piece["shape"], color: Color, [width, height, depth]: readonly [number, number, number], y = 0, text = ""): Piece => ({ shape, color, width, height, depth, x: 0, y, z: 0, facing: "up", tilt: 0, text });
const built = (id: string, ...pieces: Piece[]): Thing => ({ id, base: "custom", color: "natural", text: "", pieces });

const loaf = (id: string) => built(id, piece("ball", "tan", [0.9, 0.5, 0.5]));
const HAT = built("hat", piece("cylinder", "dark-red", [0.9, 0.1, 0.9]), piece("cylinder", "black", [0.6, 0.5, 0.6], 0.1));
const TOWN_HAT = built("town-hat", piece("cylinder", "black", [2.6, 0.2, 1.6]), piece("cylinder", "purple", [1.7, 0.6, 1.1], 0.2), piece("cylinder", "black", [1.7, 2.6, 1.1], 0.8));
const ICE = built("ice", piece("box", "light-blue", [0.8, 0.6, 0.6]));
const PUDDLE = built("puddle", piece("cylinder", "light-blue", [1.4, 0.05, 1]));
const COSY = built("cosy", piece("box", "lavender", [2.4, 0.5, 1.2]), piece("box", "pink", [2.4, 0.4, 1.2], 0.5), piece("box", "lavender", [2.4, 0.5, 1.2], 0.9), piece("ball", "pink", [0.5, 0.5, 0.5], 1.4));
const HOVER_CAR = built("hover-car", piece("cylinder", "lavender", [2.6, 0.3, 1.4], 0.8), piece("ball", "light-blue", [1.3, 0.9, 1.1], 1));
const EGG = built("noon-egg", piece("ball", "cream", [1.4, 1.8, 1.4]));
const HANDPRINT = built(
  "handprint", piece("box", "cream", [1.1, 1.2, 0.06]), { ...piece("ball", "dark-red", [0.42, 0.42, 0.1], 0.2), z: 0.05 },
  ...[-0.21, -0.07, 0.07, 0.21].map((x) => ({ ...piece("cylinder", "dark-red", [0.1, 0.36, 0.08], 0.54), x, z: 0.05 })), { ...piece("cylinder", "dark-red", [0.1, 0.3, 0.08], 0.32), x: 0.29, z: 0.05, tilt: -45 },
);
const scarf = (id: string, text: string) => built(id, piece("box", "pink", [2.4, 0.15, 0.12], 0.5), piece("box", "cream", [2.4, 0.5, 0.12], 0.65, text), piece("box", "pink", [2.4, 0.15, 0.12], 1.15));

export const FEUDS: readonly Arc[] = [
  {
    id: "bread-prize", rests: 36 * MINUTES, instalments: [
      {
        title: "A prize for bread", cast: ["bertrand", "odile"], told: "Bertrand announced a bread prize and made himself the judge", things: [thing("bread-cup", "trophy")], feelings: [feel("odile", "bertrand", 1)],
        whispers: ["there is finally a bread prize", "the bread prize comes with a castle", "bread is now compulsory"],
        play: `
          + bread-cup drop-in
          bertrand proud present: I am giving out a prize. For bread.
          * odile shiver shocked
          odile delighted: I have been ready since I was a cub.
          bertrand calm: The judge must be fair, so it is me.
          odile happy: And what do you look for in a loaf?
          bertrand proud: Coldness.
          * odile look-down worried`,
      },
      {
        title: "A late entry", cast: ["odile", "bertrand"], told: "Bertrand let a block of ice into the bread competition", things: [loaf("winifred"), ICE], feelings: cross("odile", "bertrand"),
        whispers: ["a block of ice is favourite to win the bread prize", "the ice trained abroad", "the ice has a wife and two trays"],
        play: `
          odile proud: This is Winifred. She spent the night on the windowsill.
          + winifred pop-in
          bertrand calm nod: Chilly. Very promising. But there is one other entry.
          + ice slide-in
          odile shocked: That is ice.
          bertrand happy: Look at that crust.
          odile angry: Who entered it?
          bertrand sly: Please do not put pressure on the judge.`,
      },
      {
        title: "The winner's speech", cast: ["bertrand", "odile", "mayor"], told: "the ice won the bread prize and melted during the applause", things: [ICE, thing("bread-cup", "trophy"), loaf("winifred")], feelings: cross("odile", "bertrand"),
        whispers: ["the winner of the bread prize has disappeared", "the winner ran away with the mayor's coat", "the winner is in the drains, planning"],
        play: `
          + ice slide-in
          + bread-cup pop-in
          mayor proud: First prize goes to a newcomer with very clean edges.
          * everyone clap calm
          + ice shrink
          bertrand worried: It is overcome. Give it a moment.
          + ice vanish
          * bertrand cry sad
          + winifred slide-in
          odile sly: Second place is still here.`,
      },
      {
        title: "An independent judge", cast: ["dot", "odile", "bertrand"], told: "Dot judged the bread by eating all of it at one coin a bite", things: [loaf("winifred")], feelings: [feel("odile", "dot", -1), ...cross("odile", "bertrand")],
        whispers: ["Dot has eaten the evidence", "Dot has eaten Winifred, who was somebody's aunt"],
        play: `
          + winifred pop-in
          dot calm: I am the new judge. One coin a bite.
          * dot eat calm
          dot calm: Hard to say. Again.
          ~ dot size 1
          + winifred vanish
          * odile wave sad
          bertrand angry: That was nineteen bites! Who won?
          dot proud: I did. Nineteen coins to nothing.`,
      },
      {
        title: "Toast", cast: ["odile", "bertrand", "kevin"], told: "Odile parked a hot stove outside the café and Bertrand liked it", things: [thing("toaster", "stove", "red")], feelings: [feel("kevin", "odile", 1), feel("odile", "bertrand", -1)],
        whispers: ["Bertrand is seeing a stove", "Bertrand and the stove have set a date", "they are having a toaster"],
        play: `
          + toaster slide-in
          odile sly: Hot toast! Right outside your café. Pure chance.
          bertrand angry: Take that thing away from my door!
          * bertrand push angry
          + toaster shake
          bertrand shocked: Oh. It is lovely.
          * bertrand sit delighted
          kevin worried: Bertrand, your milk is turning into cheese.
          bertrand delighted: Let it.`,
      },
      {
        title: "A warm man", cast: ["bertrand", "odile", "ivo"], told: "Bertrand sat by a stove all night and leaked across the pavement", things: [PUDDLE], feelings: warm("odile", "bertrand"),
        whispers: ["Bertrand has sprung a leak", "the café is now a harbour", "Bertrand has gone out with the tide"],
        play: `
          + puddle pop-in
          + puddle grow
          ivo scared: It has found me! After all these years!
          < ivo
          odile worried: Bertrand, that puddle is you.
          bertrand proud: I sat by the stove all night. Feel me. Am I warm?
          * odile think worried
          odile sad: You are nearly a cupboard.`,
      },
      {
        title: "First and second", cast: ["bertrand", "odile"], told: "Odile won the bread prize and was furious with whoever came second", things: [thing("bread-cup", "trophy"), thing("first-place", "signpost", "gold", "1. ODILE"), thing("second-place", "signpost", "grey", "2. ODILE")], keeps: ["second-place"], feelings: warm("odile", "bertrand"),
        whispers: ["there is a second Odile", "the second Odile is the nice one"],
        play: `
          + bread-cup pop-in
          bertrand happy: You packed me in frozen peas. The prize is yours.
          odile proud refuse: I do not want a present. I want to beat somebody.
          + first-place drop-in
          bertrand calm: You did. It was very close.
          + second-place drop-in
          * odile look-down shocked
          odile angry: She copied my crust.`,
      },
    ],
  },
  {
    id: "half-a-cottage", rests: 29 * MINUTES, instalments: [
      {
        title: "Down the middle", cast: ["dot", "agnes"], told: "Dot divided the cottage in two and forgot about the kettle", things: [thing("wool", "ball", "pink"), thing("dots-half", "signpost", "red", "DOT'S HALF")], keeps: ["dots-half"], feelings: cross("dot", "agnes"),
        whispers: ["the cottage has been sawn in half", "Agnes got the half without a floor"],
        play: `
          + wool drop-in
          + wool grow
          dot angry: Your wool has taken my bed.
          agnes calm: It needed the rest.
          + dots-half drop-in
          dot proud: That side is yours. This side is mine.
          agnes sly: Then I have the kettle.
          * dot look-down worried
          dot worried: What do I have?
          agnes happy: The draught.`,
      },
      {
        title: "Use of door", cast: ["agnes", "dot"], told: "Agnes left the cottage by umbrella to avoid a toll of two coins", things: [thing("way-out", "umbrella", "purple")], feelings: [feel("dot", "agnes", -1)],
        whispers: ["Agnes can fly but keeps it to herself", "Agnes was seen over the harbour, heading south"],
        play: `
          dot calm: The front door is in my half. Two coins.
          agnes calm: Then I will use the window.
          dot sly: You would land on my half.
          agnes happy: Would I?
          + way-out pop-in
          ~ agnes float 4
          * dot look-up shocked
          dot worried: I do not have a price for that.`,
      },
      {
        title: "The lodger", cast: ["dot", "agnes", "ivo"], told: "Ivo rented half a cottage from Dot for almost a minute", things: [thing("bath", "bathtub")], feelings: [feel("dot", "agnes", -1), feel("ivo", "dot", -1)],
        whispers: ["Ivo was attacked by a bath", "the bath was waiting for him", "the bath has done this before"],
        play: `
          dot proud: I have let my half. He paid for a year.
          > ivo
          ivo happy: Dry walls. Dry floor. I shall grow very old here.
          agnes calm: Mind the bath, dear.
          + bath slide-in
          * ivo panic scared
          < ivo
          dot angry: That bath has been broken since spring!
          agnes sly work: I mended it when I heard his boots.`,
      },
      {
        title: "It looked cold", cast: ["tobias", "dot", "agnes"], told: "Agnes knitted a cosy over the lemonade stand with the shop still open", things: [COSY], feelings: [...cross("dot", "agnes"), feel("tobias", "agnes", -1)],
        whispers: ["the lemonade stand has grown fur", "the lemonade stand is hibernating", "it bit a postman"],
        play: `
          tobias happy: One lemonade, please.
          + cosy drop-in
          * everyone jump shocked
          dot angry: That is my stand! I was open!
          agnes calm: It looked cold.
          dot angry: How do I get it off?
          agnes sly: You find the loose end and pull.
          * tobias work proud
          tobias worried: Found it. That was my sleeve.`,
      },
      {
        title: "Eight years of soup", cast: ["dot", "agnes", "kevin"], told: "Agnes sent Dot a bill for eight years of soup", things: [thing("receipt", "letter", "cream"), HANDPRINT], feelings: warm("dot", "agnes"),
        whispers: ["Dot owes eleven thousand coins", "Dot has been sold to a soup company"],
        play: `
          dot proud: You owe me forty coins. Door, stairs and general standing.
          agnes calm: You owe me for soup. Eight years of it.
          ~ kevin pile 4 receipt
          kevin worried: Eleven thousand coins. I have not started on the plasters.
          dot sly: I was a baby. I never signed anything.
          + handprint drop-in
          * dot look-down shocked
          dot worried: That is jam.
          agnes happy: It is your hand.`,
      },
      {
        title: "Sole owner", cast: ["dot", "agnes", "gus"], told: "Dot finally owned the whole cottage, including the roof", things: [thing("front-key", "key")], feelings: [feel("agnes", "dot", 1), feel("gus", "dot", 1)],
        whispers: ["Agnes sold the cottage for a biscuit", "Agnes sold the cottage twice"],
        play: `
          + front-key pop-in
          agnes happy: My half is yours, dear. We are square.
          dot delighted cheer: All of it! I own all of it!
          ^ storm
          * everyone look-up worried
          gus calm: That roof wants four hundred nails.
          dot shocked: Agnes! It is raining on the stairs!
          agnes calm sit: How dreadful. Somebody should tell the owner.`,
      },
    ],
  },
  {
    id: "postman-chase", rests: 45 * MINUTES, instalments: [
      {
        title: "A perfect record", cast: ["stoop", "tobias", "kevin"], told: "Officer Stoop chased the postman off for the four thousandth time", feelings: cross("stoop", "tobias"),
        whispers: ["the postman attacks the station every morning", "the postman is after the station's gold"],
        play: `
          tobias happy: Morning! One letter.
          stoop angry run: Away! Away from that door!
          < tobias
          stoop proud: Four thousand mornings. He runs every time.
          kevin calm: I think he has simply finished.
          stoop sly: Look behind you, Kevin.
          * kevin look-up worried
          stoop proud: Station is still there. You are welcome.`,
      },
      {
        title: "The one who stayed", cast: ["tobias", "stoop"], told: "Tobias sat down in the middle of being chased", things: [thing("stool", "chair", "brown")], feelings: [feel("stoop", "tobias", 1)],
        whispers: ["the postman has taken the police station", "the postman is the police now"],
        play: `
          * stoop run angry
          stoop angry: Away from that door!
          + stool pop-in
          * tobias sit tired
          tobias calm: I have a bad knee and forty minutes.
          * stoop panic worried
          stoop scared: Nobody has ever stayed. What do I do with you?
          tobias calm: Most people put the kettle on.
          stoop worried: And then I bite you?
          tobias calm: See how you feel.`,
      },
      {
        title: "Nine miles an hour", cast: ["stoop", "tobias"], told: "Tobias got a speeding fine and was the happiest man on the street", things: [thing("fine", "letter", "yellow", "FINE")], feelings: [feel("tobias", "stoop", 2)],
        whispers: ["the police are writing to Tobias", "it is love, and it is two coins"],
        play: `
          stoop proud: You ran away from me at nine miles an hour.
          + fine pop-in
          tobias shocked: Is that a letter?
          stoop angry: It is a fine. It is addressed to you personally.
          * tobias dance delighted
          stoop worried: It is supposed to hurt.
          tobias delighted: You dotted both the i's in Tobias.
          stoop calm: There is only one.
          tobias happy: You were thinking of me.`,
      },
      {
        title: "Correspondence", cast: ["tobias", "nell", "stoop"], told: "Tobias collected so many fines that he wore them", things: [thing("fine", "letter", "yellow", "FINE")], feelings: [feel("stoop", "tobias", -1), feel("tobias", "stoop", 1)],
        whispers: ["Tobias is the most wanted man in the country", "Tobias is wanted in countries that do not exist yet"],
        play: `
          * tobias run delighted
          ~ tobias pile 4 fine
          nell shocked: Eleven fines in one morning! Have you no shame?
          tobias proud: I have a pen friend.
          stoop tired: My hand hurts. I have written him more than my own mother.
          tobias calm: She says so too.
          stoop shocked: Who does?
          tobias calm: Your mother. I read her postcards out. I give her a deep voice.`,
      },
      {
        title: "The replacement", cast: ["kevin", "stoop", "agnes"], told: "Kevin did the post for a day and was too calm to be chased", things: [thing("post-sack", "money-bag")], feelings: [feel("stoop", "tobias", 2)],
        whispers: ["the new postman feels no fear", "the new postman was built in a laboratory to stand still"],
        play: `
          + post-sack pop-in
          kevin happy: Tobias is on holiday. I am the post.
          stoop angry run: Away from that door!
          kevin calm: Certainly. How far?
          * stoop look-down shocked
          stoop worried: You have to want to go.
          kevin happy: I do not mind either way.
          * stoop cry sad
          agnes calm: Leave her, dear. Tobias used to shriek.`,
      },
      {
        title: "Somebody else's postman", cast: ["lorna", "tobias", "stoop"], told: "Officer Stoop caught Lorna chasing her postman", feelings: [feel("stoop", "lorna", -2), ...warm("stoop", "tobias")],
        whispers: ["Tobias was chased twice before lunch", "Tobias has a second station in another town"],
        play: `
          * tobias run scared
          * lorna run delighted
          lorna proud: I am chasing the postman. As a local does.
          * stoop stand shocked
          tobias worried: Stoop! I was going to tell you.
          stoop sad: I was only at lunch.
          tobias sad: It was one lamp post. It meant nothing.
          stoop calm: Did you shriek?
          * tobias look-down worried`,
      },
      {
        title: "The nine o'clock", cast: ["dot", "stoop", "tobias"], told: "Tobias had to chase Officer Stoop because of her foot", things: [thing("showtime", "signpost", "yellow", "CHASE 9:00")], keeps: ["showtime"], feelings: [...warm("stoop", "tobias"), feel("dot", "tobias", 1)],
        whispers: ["the police were seen running from a bird", "the bird is now in charge"],
        play: `
          + showtime drop-in
          dot calm: Two coins for the chase. Three to stand near the shrieking.
          tobias proud: I have been stretching since five.
          stoop sad: I have hurt my foot. I can hardly run.
          tobias calm: Then you go in front. I will be gentle.
          * stoop walk worried
          tobias angry: Away from that door!
          * stoop jump delighted
          stoop delighted: So this is what they all see in it!`,
      },
    ],
  },
  {
    id: "air-above-gus", rests: 53 * MINUTES, instalments: [
      {
        title: "Parked overhead", cast: ["gus", "lorna"], told: "Lorna parked above the hardware shop and gave Gus an idea", things: [HOVER_CAR], feelings: cross("gus", "lorna"),
        whispers: ["Lorna parks on the roof", "Gus is charging the clouds by the hour"],
        play: `
          + hover-car drop-in
          * gus look-up angry
          gus angry: Your car is hovering over my shop.
          lorna happy: It is not touching anything.
          gus proud: This is my land. It goes down to the middle of the earth.
          lorna calm: Yes, I have been. And how far up?
          * gus look-up shocked
          gus sly: Nobody has ever asked me about up.`,
      },
      {
        title: "Up", cast: ["gus", "stoop", "lorna"], told: "Gus climbed a ladder to find out where his property stopped", things: [thing("long-ladder", "ladder")], feelings: [feel("stoop", "gus", -1)],
        whispers: ["Gus has been to the top of the sky", "there is a gate at the top and Gus has the key"],
        play: `
          + long-ladder drop-in
          ~ gus float 4
          stoop angry: Gus! What are you doing up there?
          gus delighted: Measuring! It is mine as far as I can reach!
          lorna calm: It goes on a while. There is a nice part near the end.
          stoop worried: Who lives there?
          lorna worried: No one. Quiet people. They go to bed early.
          * everyone look-up shocked
          gus sly: Tenants.`,
      },
      {
        title: "Rent on the moon", cast: ["gus", "mayor", "lorna"], told: "Gus sent a bill for the moon and Lorna knew who it was for", things: [thing("low-moon", "moon")], feelings: [feel("mayor", "lorna", -1), feel("mayor", "gus", 1)],
        whispers: ["Gus owns the moon", "Gus is having the moon carpeted"],
        play: `
          ^ night
          + low-moon slide-in
          gus proud point: Every night that moon crosses my shop. It owes me rent.
          mayor calm: You cannot charge a moon. There is nobody on it.
          * lorna look-down worried
          gus sly: Then whoever is using it.
          lorna scared: We only use the back.
          * everyone look-up shocked`,
      },
      {
        title: "Paid in full", cast: ["gus", "lorna", "odile"], told: "somebody paid Gus for the moon with a bag that purred", things: [thing("moon-rent", "money-bag")], keeps: ["moon-rent"], feelings: [feel("gus", "lorna", 1), feel("odile", "gus", -1)],
        whispers: ["Gus was paid by the sky", "Gus's money has to be let out at night", "Gus's money has had kittens"],
        play: `
          + moon-rent drop-in
          * everyone jump shocked
          gus delighted: They paid! Who are they?
          lorna worried: Family. I should not have forwarded it.
          lorna scared: Please do not put the rent up.
          gus sly: Double.
          + moon-rent bounce
          odile worried: Gus, your money is purring.
          gus proud: So would I be.`,
      },
      {
        title: "The other bill", cast: ["kevin", "gus", "lorna"], told: "Gus got a bill for all the sunlight he had ever used", things: [thing("sun-bill", "letter", "yellow", "SUNLIGHT")], feelings: cross("gus", "lorna"),
        whispers: ["the sun has sent in its bill", "the sun is taking Gus to court", "the sun has a very good lawyer"],
        play: `
          + sun-bill drop-in
          + sun-bill grow
          kevin calm: Sunlight. Sixty-one years, minus cloudy days. That is generous.
          gus angry: I never ordered any sunlight!
          lorna calm: You stood in it.
          gus proud refuse: I will not pay.
          lorna worried: Then they turn it off.
          gus sly: Let them try.
          ^ night
          * everyone panic scared`,
      },
      {
        title: "Eleven in the morning", cast: ["agnes", "bertrand", "gus", "lorna"], told: "Gus gave back the sky so that the sun would be switched on", feelings: [feel("agnes", "gus", -1), feel("lorna", "gus", 1), feel("gus", "bertrand", 1)],
        whispers: ["Gus forgot to pay for the morning", "Gus has given away the sky and kept the change"],
        play: `
          ^ night
          agnes angry: Eleven in the morning! I have knitted two left sides!
          bertrand happy: I have a light. It only works when I am open.
          * everyone sulk angry
          gus sad: Tell them they can have the sky back.
          lorna calm: All of it?
          gus worried: Down to the gutter.
          ^ day
          * everyone cheer delighted
          gus sly: It used to be further left.`,
      },
    ],
  },
  {
    id: "tall-hats", rests: 33 * MINUTES, instalments: [
      {
        title: "The highest hat", cast: ["mayor", "ivo", "stoop"], told: "the mayor made half the street lie down so that his hat was the tallest", feelings: cross("mayor", "ivo"),
        whispers: ["the mayor has banned standing up", "the mayor has banned stairs", "the mayor has banned Thursday for being too tall"],
        play: `
          mayor proud: The mayor's hat is the tallest on the street. It is the law.
          ivo calm: Mine has two points.
          mayor worried: Sit down.
          * ivo sit calm
          mayor worried: Lower.
          * ivo fall-over tired
          stoop shocked: Mayor! Why is there a pirate on the ground?
          * mayor look-up worried
          mayor worried: How tall are you, Officer?
          * stoop fall-over tired`,
      },
      {
        title: "Spare hats", cast: ["ivo", "nell", "mayor"], told: "Ivo and the mayor wore every hat they owned at the same time", things: [HAT], feelings: [...cross("mayor", "ivo"), feel("nell", "ivo", 1)],
        whispers: ["Ivo keeps a smaller Ivo under each hat", "the hats are in charge of both of them"],
        play: `
          ~ ivo pile 1 hat
          nell delighted: The pirate is wearing two hats!
          mayor calm: How vulgar.
          ~ mayor pile 2 hat
          * nell look-up shocked
          ivo sly: I felt a chill.
          ~ ivo pile 3 hat
          ~ mayor pile 4 hat
          nell happy: Mayor! A word for the paper?
          mayor scared: Nobody breathe.`,
      },
      {
        title: "Four minutes in office", cast: ["mayor", "ivo", "odile"], told: "Odile was mayor for four minutes because of her hat", feelings: [feel("mayor", "odile", -1), feel("ivo", "odile", 1)],
        whispers: ["Odile has overthrown the mayor", "Odile overthrew him with a baguette", "the baguette is acting mayor"],
        play: `
          * ivo point sly
          ivo sly: Hers is taller than both of ours.
          mayor shocked: Madam, what is that hat for?
          odile calm: It keeps my hair out of the bread.
          mayor worried: You are a bear.
          odile calm: That is why it is so big.
          ivo delighted: Tallest hat. By law, she is the mayor.
          odile worried: Do I have to do anything?
          mayor sad: No. That is the lovely part.`,
      },
      {
        title: "Planning permission", cast: ["gus", "mayor", "ivo"], told: "Gus built the mayor a hat with four floors", things: [TOWN_HAT], feelings: [...warm("gus", "mayor"), feel("ivo", "mayor", -1)],
        whispers: ["the mayor lives in his hat", "the hat has a waiting list"],
        play: `
          + town-hat drop-in
          * everyone jump shocked
          gus proud present: One hat. Four floors.
          mayor delighted: It is magnificent. How do I put it on?
          gus calm: You do not. You move in.
          * ivo look-up worried
          ivo worried: What can you see from the top?
          gus calm: Yours.`,
      },
      {
        title: "A bit of wind", cast: ["mayor", "tobias", "ivo"], told: "the wind took the mayor's hat and then came back for Ivo", things: [TOWN_HAT], feelings: [feel("ivo", "mayor", 1)],
        whispers: ["the mayor's hat has left the country", "the mayor's hat was elected somewhere else"],
        play: `
          + town-hat slide-in
          ^ storm
          + town-hat shake
          tobias worried: Is that hat tied to anything?
          mayor proud: It is tied to my office.
          + town-hat fly-away
          mayor shocked: My second floor!
          ivo delighted cheer: Then mine is the tallest! I win!
          ~ ivo float 4
          ivo scared: How do I stop winning?`,
      },
      {
        title: "A flat head", cast: ["bertrand", "mayor", "ivo"], told: "Bertrand found all the lost hats and wore them without swaying", things: [HAT], feelings: [...warm("mayor", "ivo"), feel("bertrand", "mayor", 1), feel("bertrand", "ivo", 1)],
        whispers: ["Bertrand is the mayor of hats", "Bertrand goes all the way up now"],
        play: `
          ~ bertrand pile 4 hat
          bertrand happy: These blew in last night. They looked lost.
          * ivo look-up shocked
          mayor worried: Captain. We are beaten by a kitchen.
          ivo sly whisper: Not if I stand on your shoulders.
          ~ ivo float 2
          mayor tired: Are we taller?
          ivo sad: We are level with the third hat.
          bertrand delighted: Oh, visitors! Would you like one each?
          ~ mayor pile 1 hat`,
      },
    ],
  },
  {
    id: "wool-news", rests: 62 * MINUTES, instalments: [
      {
        title: "The scarf edition", cast: ["nell", "gus", "agnes"], told: "Agnes knitted the news before Nell could print it", things: [scarf("early-scarf", "HAMMER FOUND")], feelings: [...cross("nell", "agnes"), feel("gus", "agnes", 1)],
        whispers: ["the news now comes with sleeves", "the news is itchy on purpose"],
        play: `
          nell delighted present: Read all about it! Gus has lost his hammer!
          gus calm: I know. I had it round my neck at breakfast.
          + early-scarf pop-in
          nell shocked: You are knitting the news?
          agnes calm: People like it to cover the ears.
          nell angry: But this says that the hammer was found!
          gus worried: Was it?
          agnes calm: Under your bed, dear. Go and look surprised.`,
      },
      {
        title: "The last reader", cast: ["nell", "bertrand"], told: "Nell found out that her last reader was a haddock", things: [thing("last-copy", "book", "light-grey", "THE ODD")], feelings: [feel("nell", "bertrand", 1), feel("nell", "agnes", -1)],
        whispers: ["the newspaper is for fish", "a haddock has complained about the crossword", "the haddock is the new editor"],
        play: `
          + last-copy pop-in
          nell delighted: Bertrand! You bought a copy!
          bertrand worried: I needed something to wrap the haddock.
          * nell cry sad
          bertrand worried: He looked at it for a long time.
          * nell look-up shocked
          nell sly: Which page?`,
      },
      {
        title: "A source", cast: ["nell", "kevin", "agnes"], told: "Nell sent Kevin to spy on Agnes and he turned out to be the leak", feelings: [feel("nell", "kevin", 1), ...warm("kevin", "agnes")],
        whispers: ["Kevin is a spy", "Kevin is spying on himself", "Kevin has handed himself in"],
        play: `
          nell sly whisper: Somebody tells Agnes everything. Find out who.
          kevin proud nod: I will be very quiet.
          agnes happy wave: Kevin, dear! How are you?
          kevin delighted: The bank has a mouse, Gus has a rash and Nell sent me!
          * nell panic shocked
          nell angry: It is you! Why would you tell her all that?
          kevin calm: She asks how I am.
          nell sad: I could have asked how you are.
          kevin calm: Yes.`,
      },
      {
        title: "Nell makes one up", cast: ["nell", "agnes"], told: "Nell invented a giant egg to fool Agnes and it landed at noon", things: [EGG], keeps: ["noon-egg"], feelings: [feel("nell", "agnes", -1), feel("agnes", "nell", 1)],
        whispers: ["Nell can lay an egg by writing about it", "the egg has asked for a correction", "the egg is expecting its mother"],
        play: `
          nell sly: I told you a giant egg would land here at noon.
          agnes calm work: I have knitted it.
          nell delighted: I made it up! There is no egg! You are wrong!
          agnes calm: What time is it, dear?
          + noon-egg drop-in
          * nell fall-over shocked
          agnes happy: You are getting good at this.`,
      },
      {
        title: "Thursday's scarf", cast: ["nell", "agnes"], told: "Nell bought her rival more wool to find out how she herself ended", things: [scarf("thursday-scarf", "NELL QUITS..."), thing("more-wool", "ball", "pink")], feelings: [feel("nell", "agnes", -1), feel("agnes", "nell", 1)],
        whispers: ["Nell is finished on Thursday", "Nell is being turned into a cardigan"],
        play: `
          + thursday-scarf slide-in
          * nell look-down shocked
          nell angry: What do I quit? The paper? The street?
          agnes calm: I could not tell you. I ran out of wool.
          * nell think worried
          + more-wool drop-in
          + more-wool grow
          nell tired: That is my whole salary.
          agnes happy: Lovely. Come back on Thursday.`,
      },
      {
        title: "Thursday", cast: ["nell", "gus", "agnes"], told: "Nell waited all week to learn that she had quit sugar", things: [scarf("thursday-scarf", "NELL QUITS..."), scarf("friday-scarf", "...SUGAR")], feelings: warm("nell", "agnes"),
        whispers: ["Nell has quit everything except the paper", "Nell has quit Thursdays"],
        play: `
          + thursday-scarf slide-in
          nell scared: It is Thursday. I have packed my desk. Show me.
          + friday-scarf drop-in
          * everyone look-down shocked
          gus calm: Sugar.
          * nell stand worried
          nell shocked: I only stopped at breakfast! I told nobody but Kevin!
          agnes happy: He is very well. I asked.`,
      },
    ],
  },
  {
    id: "go-between", rests: 41 * MINUTES, instalments: [
      {
        title: "Tell him", cast: ["gus", "kevin", "ivo"], told: "Gus and Ivo stopped speaking and did it through Kevin", things: [thing("lent-ladder", "ladder")], feelings: [...cross("gus", "ivo"), feel("kevin", "gus", 1), feel("kevin", "ivo", 1)],
        whispers: ["Ivo stole a rung from Gus", "Ivo ate the rung", "Ivo is mostly ladder now"],
        play: `
          + lent-ladder drop-in
          gus angry: Kevin, tell him there is a rung missing.
          kevin happy: There is a rung missing.
          ivo angry: Tell him I am standing right here.
          kevin happy: He is standing right here.
          gus angry sulk: Tell him we are not speaking.
          ivo angry sulk: Tell him that suits me.
          * kevin jump delighted
          kevin delighted: I am in the middle of a conversation!`,
      },
      {
        title: "A loose translation", cast: ["ivo", "kevin", "gus"], told: "Kevin improved the insults and Ivo fainted at a compliment", feelings: [feel("gus", "ivo", 1), feel("gus", "kevin", 1)],
        whispers: ["Gus and Ivo are writing poems to each other", "Kevin is marrying them on Saturday"],
        play: `
          ivo angry: Tell him he is a warped old plank.
          kevin happy: He says you remind him of good timber.
          * gus look-down shocked
          gus worried: Nobody has ever... Tell him his boathouse is a dump.
          kevin happy: He says your home is wonderfully close to the water.
          ivo scared: How close?
          kevin proud: He says it comes right up to you.
          * ivo fall-over scared`,
      },
      {
        title: "Kevin has an agent", cast: ["dot", "gus", "kevin", "ivo"], told: "Dot charged Gus and Ivo by the insult", things: [thing("price-list", "board", "natural", "SHOUTING 4")], feelings: [feel("gus", "dot", -1), feel("ivo", "dot", -1), ...warm("dot", "kevin")],
        whispers: ["it now costs four coins to be angry", "Dot has bought all the bad moods"],
        play: `
          + price-list drop-in
          dot proud: Kevin is with me now. Two coins a message. Shouting is four.
          gus angry: Four?
          dot calm: That was four.
          ivo sly whisper: Tell him that he is a thief.
          dot calm: Whispering is six. He has to lean.
          * kevin nod proud
          * ivo sulk angry
          dot sly: Sulking I do by the hour.`,
      },
      {
        title: "Counting the rungs", cast: ["nell", "gus", "ivo", "kevin"], told: "Nell counted the ladder and ended the feud, until Kevin saved it", things: [thing("lent-ladder", "ladder")], feelings: [...warm("gus", "ivo"), feel("kevin", "nell", -1)],
        whispers: ["the missing rung was never born", "Nell brought her own rung"],
        play: `
          + lent-ladder drop-in
          nell calm: Five rungs. How many did it have before?
          * gus think worried
          gus worried: Five.
          ivo delighted: Then it is over! Shake my hand, you old plank!
          * kevin look-down shocked
          kevin worried: Over? No more messages?
          * gus laugh happy
          kevin sly: He also said something about your moustache.`,
      },
      {
        title: "Who said what", cast: ["gus", "ivo", "kevin"], told: "Gus and Ivo compared notes and Kevin became very small", feelings: [feel("gus", "kevin", -2), feel("ivo", "kevin", -2), ...warm("gus", "ivo")],
        whispers: ["Kevin has been writing the whole street", "none of us has ever said anything"],
        play: `
          gus angry: Tell him that my moustache is not a draught excluder!
          ivo shocked: Tell him I never said that!
          gus angry: Tell him I never said that he smells of rope!
          * kevin shiver worried
          ivo calm: Kevin. You have stopped telling.
          ~ kevin size -1
          gus calm: Kevin. Who said it?
          ~ kevin size -2
          kevin sad: Kevin says that he is sorry.`,
      },
      {
        title: "United at last", cast: ["ivo", "gus", "tobias", "kevin"], told: "Gus and Ivo stopped speaking to Kevin and he was thrilled", feelings: [...warm("gus", "ivo"), feel("kevin", "gus", 1), feel("kevin", "ivo", 1)],
        whispers: ["Kevin has two enemies and is having them framed", "Kevin is looking for a third"],
        play: `
          gus angry: Tobias, tell Kevin that we are not speaking to him.
          ivo proud: Together.
          tobias proud: We are not speaking to you! That was both of them, in harmony.
          * kevin look-down sad
          kevin worried: Is this a feud?
          tobias calm: It is. A big one.
          kevin shocked: And I am in it?
          * kevin dance delighted
          kevin delighted: Tell them I would love to!`,
      },
      {
        title: "Supper", cast: ["ivo", "kevin", "gus"], told: "Kevin was asked to supper by two people he was not speaking to", things: [thing("supper", "table")], feelings: [...warm("gus", "kevin"), ...warm("ivo", "kevin")],
        whispers: ["three men ate soup in complete silence", "it was a robbery, and they took soup"],
        play: `
          + supper slide-in
          ivo happy: Kevin, it is finished. We have laid you a place.
          kevin proud refuse: I am sorry. We are not speaking.
          gus worried: It is supper, Kevin. You are invited.
          * kevin shiver shocked
          kevin worried: Can I be invited and not speaking?
          gus calm: That is most suppers.
          * everyone sit calm
          kevin delighted whisper: This is the best silence I have ever been in.`,
      },
    ],
  },
];
