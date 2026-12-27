import { FURNITURE_IDS } from "../../../town/src/room.ts";
import { ODD_JOBS, PAYS_A_JOB } from "../../../town/src/odd-jobs.ts";
import { OCCASIONS } from "../../../town/src/occasions.ts";
import { MINUTE } from "../../../town/src/clock.ts";
import { open, place, read, type Written } from "../guide.ts";

const { shower, goose } = OCCASIONS;
const minutes = ({ lasts }: { readonly lasts: number }) => lasts / MINUTE;
export const ODD: readonly Written[] = [
  {
    id: "what-are-odd-jobs", question: "What are the odd jobs?", presses: [open("finds"), read("get-odd-things"), read("follow-the-trail")],
    answer: `Small favours for ${ODD_JOBS.length} things that can not walk, such as a lighthouse that is afraid of the dark. Each takes a minute or two and pays ${PAYS_A_JOB} coins and something no shop has. The next one is offered by itself. For another, open your finds and press “Help”, or walk up to whoever has a white glove waving over them. The map shows the gloves too.`,
    asks: ["quests", "missions", "tasks", "odd job", "odd jobs", "quest", "mini quest", "side quest", "mission", "is there a quest", "who needs help", "help somebody with something", "favours", "errands", "adventure", "where are the quests", "what is my goal", "give me a mission"],
  },
  {
    id: "get-odd-things", question: "How do I get the things that are not for sale?", presses: [open("shop"), open("finds"), read("use-odd-things")],
    answer: "Each of them is thanks for one odd job. The end of the shop shows all of them, and “Earn it” starts the job that leads there. Once you have one, it is yours for good.",
    asks: ["not for sale", "special items", "rare items", "secret items", "magic items", "interesting items", "how do i get items", "unlock items", "free items", "earn an item", "item list", "all items", "rewards", "loot", "my items"],
  },
  {
    id: "use-odd-things", question: "What do the odd things do?", presses: [open("shop"), read("get-odd-things")],
    answer: "The pocket door takes you anywhere, the lighthouse sweeps a beam, a biscuit makes you small and the magnet draws golden socks. Each gets a pink button over the bar and a key: T, I, N and M. The sheet lets you walk through houses, the slippers take you over the roofs, the bush hides you and the cloud rains on you, for as long as you wear them.",
    asks: ["teleport", "fast travel", "shrink", "how do i teleport", "walk through walls", "be a ghost", "become small", "get small", "turn invisible", "hide from people", "hide in a bush", "my own cloud", "why is it raining on me", "sock magnet does nothing", "how do i use the pocket door", "how do i use the biscuits", "moon jump", "jump over a house"],
  },
  {
    id: "follow-the-trail", question: "Where do I go for an odd job?", presses: [read("what-are-odd-jobs"), open("finds")],
    answer: "Follow the trail that starts at your feet. The card at the top says what to do and how far it is, and “Take me there” walks for you. “Leave it” puts the job away for as long as you like. Whatever you need is picked up as you pass it. Some of it runs away a few times before it gives up.",
    asks: ["lost in a quest", "where is the next step", "i do not know where to go", "i am lost", "show me the way", "the trail", "what is the trail", "arrows on the ground", "quest marker", "it runs away from me", "the cloud runs away", "can not catch the doorbell", "stop the odd job"],
  },
  {
    id: "during-an-odd-job", question: "What happens during an odd job?", presses: [read("what-are-odd-jobs"), read("follow-the-trail")],
    answer: "Things talk back, and most of them turn out to be something else. Some only come once you stand still, some take to their heels when you run, and some have to be carried without spilling. Now and then one asks you something. No answer is wrong, but yours is remembered. What you did for them stays done, and shows in town for you.",
    asks: ["it wants me to stand still", "it asks me something", "which answer is right", "wrong answer", "can i fail an odd job", "it does not come out", "the mountain stopped snoring", "where are the sheep", "how do i carry it", "it spills", "something follows me", "who is following me", "the lighthouse talks", "do my answers matter", "does anything change"],
  },
  {
    id: "sock-shower", question: "What is the golden sock shower?", presses: [read("town-events"), read("golden-socks")],
    answer: `On every full hour it rains golden socks on every street and the square, for ${minutes(shower)} minutes. Run over one before it goes off and it pays ${shower.pays.each} coins, up to ${shower.pays.each * shower.pays.most} each time. The sock magnet draws them to you.`,
    asks: ["golden sock shower", "golden stock shower", "sock rain", "raining socks", "socks fall from the sky", "socks from the sky", "when does it rain socks", "how many coins from the shower", "shower", "coin rain", "falling socks", "catch falling socks"],
  },
  {
    id: "town-events", question: "When is the next event?", presses: [read("sock-shower"), read("catch-the-goose")],
    answer: "There is one every half hour, for everybody at once. The full hour brings the golden sock shower, and the half hour a loose goose, a day without gravity or a small hour in which everybody shrinks. A card at the top counts down shortly before, and the town’s news lists the next few.",
    asks: ["events", "event", "timed event", "limited time", "what time is the event", "special event", "event schedule", "gravity day off", "no gravity", "why is everybody small", "why am i small", "the small hour", "why do i float", "why do i jump so high"],
  },
  {
    id: "catch-the-goose", question: "How do I catch the goose?", presses: [read("town-events"), read("run-and-jump")],
    answer: `Run into it, or press After it on the card at the top. It is loose for ${minutes(goose)} minutes, on Main Street and the square, and it pays ${goose.pays.each} coins to be let go, up to ${goose.pays.most} times. It stops for breath now and then, and it is on its guard for a while after you had it.`,
    asks: ["goose", "the goose", "loose goose", "the goose is loose", "where is the goose", "goose is too fast", "catch a goose", "why does the goose run", "goose chase", "goose got away", "angry goose", "chase the goose"],
  },
  {
    id: "new-land", question: "What is beyond Main Street?", presses: [place("mushroom-ring"), place("lighthouse"), read("the-mountain")],
    answer: "The Wrong Woods, left of the square, where a tree grows upside down and four mushrooms avoid a meeting. At the other end lies Nearly Point, with a lighthouse, a lost property office and a door without a house. Behind the square sleeps the Late Riser, which is a mountain. You can walk to all three, and the map shows them.",
    asks: ["explore", "wrong woods", "the woods", "nearly point", "the point", "what is behind the square", "end of main street", "is there more map", "bigger map", "exploring", "where can i explore", "new area", "new places", "how big is the map", "lighthouse", "upside down tree", "edge of the map", "forest"],
  },
  {
    id: "furnish-my-room", question: "How do I furnish my house?", presses: [open("inside"), read("go-inside"), read("get-money")],
    answer: `Press your house and go in, then press “Decorate”. There are ${FURNITURE_IDS.length} pieces to put wherever you like, and wallpaper and floors cost nothing. What you buy is yours for good, and every odd job also leaves you a piece that is not for sale. Everybody can come in and look.`,
    asks: ["decorate my house", "furniture", "decorate the inside", "decorate my room", "interior", "interior design", "wallpaper", "carpet", "buy furniture", "put a sofa in my house", "move furniture", "my room", "build my house", "rooms", "bed", "piano in my house", "sell furniture", "how do i place furniture"],
  },
];
