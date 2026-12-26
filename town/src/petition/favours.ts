/** What each of the twelve wants before they sign, in their own words. */
import type { PlaceId } from "../places.ts";
import { SOCK } from "../socks.ts";
import { SPRINT } from "../sprint.ts";

/** What somebody can do that is no deed. */
export const [CHAT, FIND, BUY, WEAR] = ["chat", "find", "buy", "wear"] as const;
export interface Task {
  /** What to do, as a short order. */ readonly label: string; /** Where or how. */ readonly how: string;
  /** Any of these will do. The first is what one press does, if it is a deed. */ readonly feats: readonly [string, ...string[]];
  /** Which of the twelve it has to be done with. */ readonly with?: string; readonly place?: PlaceId;
  /** Where the page has more to say about it. */ readonly opens?: "race" | "shop" | "secret" | "clothes";
}
/** In the short form of `play.ts`, for whoever is asked. */
type Lines = (me: string) => string;
export interface Favour { readonly who: string; readonly title: string; readonly asks: Lines; readonly tasks: readonly Task[]; readonly thanks: Lines }

const DOT: Favour = {
  who: "dot", title: "Dot’s best customer",
  asks: (me) => `= dot peer
    dot sly: You are new. New people get the new price.
    ${me} worried: What was the old price?
    dot proud: Lower.
    ${me} calm: I came about a signature.
    dot sly: Buy a lemonade. Then tell the whole street how good it was. Then we talk.`,
  tasks: [
    { label: "Buy a lemonade", how: "Dot’s stand is next to the cottage. It costs one coin.", feats: ["lemonade"], place: "lemonade" },
    { label: "Make a speech about it", how: "Anywhere will do. Loud is better.", feats: ["speech"] },
  ],
  thanks: (me) => `dot delighted: Three people looked over. Looking is extra.
    ${me} proud: I said it tasted of lemons.
    dot shocked: You made that up. I like you.
    dot proud: Where do I sign? I charge by the letter.`,
};
const TOBIAS: Favour = {
  who: "tobias", title: "A letter for the postman",
  asks: (me) => `tobias sad: Fourteen letters today. None for me.
    ${me} calm: You could open one of the others.
    tobias shocked: I only read those aloud.
    * tobias look-down sad
    tobias sly: If somebody wrote to me, I would act very surprised.
    ${me} happy: And then you would sign?
    tobias delighted: With both wings.`,
  tasks: [
    { label: "Write something nice", how: "A poem will do. It does not have to rhyme.", feats: ["write"] },
    { label: "Post it", how: "The letter box stands outside the post office.", feats: ["post-to-nobody"], place: "letter-box" },
  ],
  thanks: (me) => `tobias shocked: A letter! For me! Who can it be from?
    ${me} sly: No idea.
    = tobias spin
    tobias delighted: It begins with “Dear postman”. That is me! That is what they call me!
    tobias proud: I will read it aloud. Later. To everybody.`,
};
const KEVIN: Favour = {
  who: "kevin", title: "Kevin is invited",
  asks: (me) => `kevin calm: I have kept Saturday free.
    ${me} happy: What for?
    kevin sad: That is the part I am waiting for.
    ${me} delighted: Then there will be a party. For you.
    ~ kevin float 1
    kevin shocked: Do I bring numbers, or are there numbers there?`,
  tasks: [
    { label: "Get money for the party", how: "The cash machine at the bank pays once an hour. The bandstand pays, too.", feats: ["withdraw", "busk"], place: "cash-machine" },
    { label: "Buy something for the party", how: "Open the shop. The confetti popper costs 10 coins and never runs out.", feats: [BUY, "hold-gift"], opens: "shop" },
    { label: "Dance with Kevin", how: "On the dance floor, which lights up for two.", feats: ["disco-together"], with: "kevin", place: "dance-floor" },
  ],
  thanks: (me) => `kevin delighted: I have been to a party. I counted it. One.
    ${me} happy: How was it?
    kevin proud: Eleven out of ten. I checked twice.
    kevin calm: I sign in ink. The ink is also me.`,
};
const ODILE: Favour = {
  who: "odile", title: "A prize for Margaret",
  asks: (me) => `odile proud: This loaf is called Margaret.
    ${me} calm: She has a good crust.
    odile sad: She has never won anything. Nobody gives out a prize for bread.
    ${me} sly: Somebody could.
    odile shocked: A prize needs a jury. The pigeon knows bread.
    * odile whisper worried
    odile worried: Do not tell Margaret. She gets nervous.`,
  tasks: [
    { label: "Ask the jury", how: "The pigeon waits at the bench by the bank. Feed it.", feats: ["feed-the-pigeon"], place: "bench" },
    { label: "Get hold of a trophy", how: "Whatever you hold stays in your hand.", feats: ["hold-trophy"] },
    { label: "Give it to Odile", how: "Keep the trophy in your hand until you get there.", feats: ["give"], with: "odile" },
  ],
  thanks: (me) => `odile delighted: First prize! She beat everybody!
    ${me} calm: She was the only one.
    odile proud: That is how good she is.
    ! odile hearts
    odile happy: I will sign. She will, too. It may leave crumbs.`,
};
const GUS: Favour = {
  who: "gus", title: "Eleven centimetres",
  asks: (me) => `= gus peer
    gus angry: Eleven centimetres of pavement. Gone.
    ${me} worried: Gone where?
    gus angry: If I knew that, they would not be gone.
    ${me} calm: Have you looked under it?
    gus shocked: Nobody has ever asked me that.`,
  tasks: [
    { label: "Measure it by hopping", how: "The hopscotch is near the far end of the street. Count.", feats: ["hopscotch"], place: "hopscotch" },
    { label: "Push the street back", how: "Anywhere. It only looks stuck.", feats: ["push"] },
    { label: "Dig where the cross is", how: "The sandpit is across the road from the bakery.", feats: ["dig-at-the-cross"], place: "sandpit" },
  ],
  thanks: (me) => `${me} proud: I found them. They were in the sandpit.
    gus shocked: All eleven?
    ${me} calm: One is a bit bent.
    * gus cry delighted
    gus delighted: That one was always bent. Welcome home.`,
};
const AGNES: Favour = {
  who: "agnes", title: "Agnes knows first",
  asks: (me) => `agnes sly: I know why you are here.
    ${me} worried: I have not said anything.
    agnes proud: You see? First.
    * agnes whisper worried
    agnes worried: But the ducks have gone quiet. They know something. I do not.
    agnes angry: That has not happened since the soup.`,
  tasks: [
    { label: "Get the ducks to talk", how: "Feed them at the pond, across from the post office.", feats: ["feed-the-ducks"], place: "pond" },
    { label: "Look where they looked", how: "The telescope is at the end of the street. They were looking out to sea.", feats: ["look-for-whales", "stargaze"], place: "telescope" },
    { label: "Tell Agnes in secret", how: "Whisper it. She will say that she knew.", feats: ["secret"], with: "agnes" },
  ],
  thanks: (me) => `agnes proud: A whale. I knew that.
    ${me} sly: Since when?
    agnes sly: Since just before you said it.
    ${me} calm: And do you know what I want now?
    agnes delighted: I signed it yesterday. Here.`,
};
const STOOP: Favour = {
  who: "stoop", title: "The second officer",
  asks: (me) => `= stoop guard
    stoop angry: Nobody move.
    ${me} worried: I was only standing.
    stoop calm: Good. Carry on.
    stoop sad: Nine years ago somebody took my sandwich.
    ${me} worried: What was in it?
    stoop sad: Cheese. And hope.
    stoop proud: Bring me evidence. Any evidence. I am not fussy any more.`,
  tasks: [
    { label: "Question the duck", how: "The rubber one. It has seen things.", feats: ["ask-the-duck"] },
    { label: "Find some evidence", how: "Play detective. One of the golden socks that lie about would do, too.", feats: ["detective", SOCK] },
    { label: "Compare the cheese", how: "Judge one. Be strict.", feats: ["taste-cheese"] },
  ],
  thanks: (me) => `stoop shocked: A duck’s word, a clue and a cheese.
    ${me} happy: Is the case closed?
    stoop delighted: No! It is far bigger than I thought!
    = stoop salute
    stoop proud: Ten more years at least. Thank you, officer.`,
};
const IVO: Favour = {
  who: "ivo", title: "Ivo and the puddle",
  asks: (me) => `ivo sly: Ask me how many seas I have sailed.
    ${me} happy: How many?
    ivo shocked: Not that loudly.
    * ivo whisper scared
    ivo scared: There is a puddle behind my house. It looked at me.
    ${me} calm: Water is harmless.
    ivo worried: Then you go first.`,
  tasks: [
    { label: "Splash about in the fountain", how: "It is in the middle of the square. Ivo is watching from far away.", feats: ["splash-about"], place: "fountain" },
    { label: "Go for a paddle", how: "At the duck pond. Look relaxed.", feats: ["paddle"], place: "pond" },
    { label: "Do a trust fall with Ivo", how: "You fall, and Ivo catches you. That is the idea.", feats: ["trust-fall"], with: "ivo" },
  ],
  thanks: (me) => `ivo proud: I put a toe in the fountain.
    ${me} shocked: And?
    ivo worried: Wet. As I feared.
    ivo proud: But I looked it in the eye.
    = ivo flex
    ivo happy: Give me that pen. Pirates sign with an X. So do I, because it is short.`,
};
const BERTRAND: Favour = {
  who: "bertrand", title: "A warm fridge",
  asks: (me) => `bertrand sad: They open me. They look in. They close me again.
    ${me} worried: Perhaps they are hungry.
    bertrand angry: And nobody ever says: stay. Nobody says: Bertrand, you are warm.
    ${me} calm: You are a fridge.
    bertrand sad: You see? Straight away with the fridge.`,
  tasks: [
    { label: "Warm yourself up", how: "The campfire is at the start of the street. You will need it.", feats: ["campfire", "toast-something"], place: "campfire" },
    { label: "Have tea with Bertrand", how: "There may be no tea. It is the thought.", feats: ["tea-party"], with: "bertrand" },
    { label: "Hug Bertrand", how: "Long enough to feel the hum.", feats: ["hug"], with: "bertrand" },
  ],
  thanks: (me) => `${me} happy: Bertrand, you are warm.
    ! bertrand hearts
    bertrand delighted: Say it again. And shut the door.
    ${me} delighted: Your light is on.
    bertrand proud: It does that when I am happy. Also when I am open.`,
};
const LORNA: Favour = {
  who: "lorna", title: "One of the locals",
  asks: (me) => `lorna calm: Greetings, other person from this street.
    ${me} happy: Hello, Lorna.
    lorna proud: I, too, enjoy pavement.
    lorna worried: Was that right? I have a list of what locals do. It only says “run” and “trousers”.
    ${me} sly: I can show you.
    lorna delighted: I will take notes. With my hand. I have the usual number.`,
  tasks: [
    { label: "Run the race on Main Street", how: "To the flag and back. The gate is at the start of the street.", feats: [SPRINT], opens: "race" },
    { label: "Change your clothes", how: "Locals do that, too. Anything different will do.", feats: [WEAR], opens: "clothes" },
    { label: "Take a selfie with Lorna", how: "Proof, for the people two towns over.", feats: ["selfie"], with: "lorna" },
  ],
  thanks: (me) => `lorna shocked: Look at this picture. One of us is clearly not from here.
    ${me} worried: Lorna, I can explain.
    lorna happy: It is all right. I will not tell anybody about you.
    * lorna wave happy
    lorna proud: As a local, I sign things all the time.`,
};
const NELL: Favour = {
  who: "nell", title: "True and interesting",
  asks: (me) => `nell worried: I have two headlines. One is true. One is interesting.
    ${me} calm: Can they not be the same one?
    nell shocked: They have never been seen in the same room.
    nell sly: You look like somebody things happen to. Go and happen.
    ${me} worried: What should I do?
    nell delighted: Something I do not have to make up!`,
  tasks: [
    { label: "Fly out of the cannon", how: "It stands at the front of the square, on the left.", feats: ["human-cannon", "confetti-cannon"], place: "cannon" },
    { label: "Find a secret", how: "Something ordinary, done at just the right place. You will know.", feats: [FIND], opens: "secret" },
    { label: "Ring the bell", how: "It is at the back of the square. News needs a bell.", feats: ["ring-the-bell"], place: "clock-tower" },
  ],
  thanks: (me) => `nell delighted: “Local flies out of cannon.” It is true! And I read it twice!
    ${me} proud: Is it on the front page?
    nell proud: It is the front page. There was only room for you.
    = nell write
    nell calm: I have signed. There may be a correction.`,
};
const MAYOR: Favour = {
  who: "mayor", title: "The mayor’s signature",
  asks: (me) => `mayor proud: Eleven names! The statue needs twelve. And the twelfth is mine.
    ${me} happy: So you will sign?
    mayor sly: For a statue of me? Gladly.
    ${me} calm: It is a statue of me.
    * mayor stand shocked
    mayor shocked: Of you? On my pedestal?
    mayor angry: Then show me that you can stand still. I have practised for years.`,
  tasks: [
    { label: "Stand on the pedestal", how: "On the square, on the right. Do not blink.", feats: ["be-a-statue", "unveil"], place: "pedestal" },
    { label: "Out-compliment the mayor", how: "Be nicer than he is. He is not used to it.", feats: ["compliments"], with: "mayor" },
    { label: "Test the confetti", how: "In the cannon. There has to be confetti. It costs two coins.", feats: ["confetti-cannon"], place: "cannon" },
  ],
  thanks: (me) => `mayor sad: I had already chosen my trousers for it.
    ${me} worried: I am sorry, Mayor Plum.
    mayor calm: You stood well. You did not blink. I blinked twice, only watching.
    * mayor look-up proud
    mayor proud: Give me the pen. It is a good street that has somebody to put on a stone.
    mayor delighted: Everybody to the square!`,
};
/** Three at a time. The next three wait until these have signed. */
export const CHAPTERS: readonly { readonly title: string; readonly favours: readonly [Favour, Favour, Favour] }[] = [
  { title: "New in town", favours: [DOT, TOBIAS, KEVIN] }, { title: "Known by name", favours: [ODILE, GUS, AGNES] },
  { title: "Almost a local", favours: [STOOP, IVO, BERTRAND] }, { title: "The talk of the town", favours: [LORNA, NELL, MAYOR] },
];
export const FAVOURS: readonly Favour[] = CHAPTERS.flatMap(({ favours }) => favours);
