import { deed, open, place, read, type Written } from "../guide.ts";

export const PLACES_IN_TOWN: readonly Written[] = [
  {
    id: "the-square", question: "What is there on the square?", presses: [place("fountain"), place("bandstand"), read("the-story")],
    answer: "The fountain with the brass goose, the bandstand, the town bell, an ice cart, a pie cart and a few things that somebody invented. It lies at the left end of Main Street. Every hour the town’s story goes on here, and weddings are held here, too, so it pays to turn up early.",
    asks: ["where is the square", "town square", "go to the square", "what happens on the square", "the middle of the town", "centre of town", "center of the town", "where is the fountain", "plaza", "how do i get to the square"],
  },
  {
    id: "on-main-street", question: "What is there on Main Street?", presses: [open("map"), place("lemonade"), place("dance-floor")],
    answer: "The houses and shops of the first twelve: the bakery, the hardware shop, the town hall, the café, the newspaper, the police, the bank and the post office. Along the front stand the things to play with, from the duck pond to the telescope. It is the first street of the road, and the busiest.",
    asks: ["main street", "where is main street", "shops", "which shops are there", "where is the bakery", "where is the bank", "where is the town hall", "where is the police station", "where is the post office", "buildings", "where is the cafe", "the hardware shop"],
  },
  {
    id: "find-a-place", question: "How do I find a place?", presses: [open("things"), open("map")],
    answer: "Type what it is in here, such as “trampoline”, and press the button that takes you there. You can also pick what you want to do from the full list, and your character finds the way without being told. They know the town better than either of us.",
    asks: ["where is it", "find something", "where do i find things", "how do i get to a place", "directions", "take me there", "list of places", "all the places", "locations", "which places are there", "where is everything in town", "places to visit", "sights", "landmarks"],
  },
  {
    id: "somewhere-to-play", question: "Is there a playground?", presses: [place("swings"), place("trampoline"), place("seesaw")],
    answer: "It is spread along the front of Main Street. There are swings, a sandpit, a seesaw, a trampoline and a hopscotch that goes round in a ring. Some of them are partly occupied, by a bear or a goose, and you will have to work round that.",
    asks: ["playground", "where can i play", "swing", "slide", "sandbox", "things for children", "play area", "something to climb", "park", "toys", "where are the swings", "play in the sand"],
  },
  {
    id: "the-mountain", question: "How do I get up the mountain?", presses: [place("bobble"), place("snore"), open("map")],
    answer: "Behind the square, take the path beside the sign that says “Up, eventually”. It winds past a large foot, an alarm clock and a cave that snores, and it takes half a minute if you run. The fast way back is the slide at the top: walk onto it, and you are down on the lawn before you have thought about it. Then you will want to go up again.",
    asks: ["mountain", "the late riser", "late riser", "climb", "climb the mountain", "where is the mountain", "hill", "summit", "the top of the mountain", "snow on the mountain", "sledging", "sledge down", "slide down the mountain", "nightcap", "why does the mountain snore", "who is snoring", "giant foot", "cable car", "how do i get down"],
  },
  {
    id: "go-fishing", question: "What can I catch in the pond?", presses: [deed("fish"), place("pond")],
    answer: "Fish, mostly, and those bring a few coins. The pond also returns umbrellas and bottles that somebody has lost. Now and then there is a crown in it, which is worth the wet feet.",
    asks: ["fishing", "how do i fish", "catch a fish", "go fishing", "the pond", "what is in the pond", "how do i get the crown", "why did i catch an umbrella", "fishing rod", "catch something", "where can i fish", "are there rare fish"],
  },
  {
    id: "play-music", question: "How do I play music?", presses: [deed("busk"), place("piano"), deed("air-guitar")],
    answer: "Play the bandstand on the square, and people throw a few coins. There is a street piano on Main Street, too, which plays by itself when nobody looks. Anywhere else there is singing and the air guitar, and nobody pays for either.",
    asks: ["music", "play an instrument", "play the guitar", "play the piano", "be in a band", "concert", "perform on stage", "sing a song", "make music", "busking", "be a musician", "drums", "where is the stage", "play a song"],
  },
  {
    id: "toss-a-coin", question: "What does the fountain do?", presses: [deed("wish"), read("find-secrets")],
    answer: "It takes a coin for what you want most. Usually that is all it does. About one time in five it throws twelve back, and the goose on top looks as if it had nothing to do with it.",
    asks: ["fountain", "make a wish", "toss a coin", "throw a coin in the fountain", "do wishes come true", "wishing well", "does the fountain give money", "the goose on the fountain", "why is there a goose", "is the fountain worth it"],
  },
  {
    id: "box-in-the-ring", question: "How does boxing work?", presses: [deed("box"), place("ring"), read("win-a-fight")],
    answer: "Choose “Box in the ring” with somebody, and you both turn up at the ring on Main Street. Three rounds, one bell, and five coins for whoever is left standing. Who that is, is luck, whatever the trainer says.",
    asks: ["boxing", "box somebody", "boxing match", "where is the boxing ring", "how do i box", "prize fight", "wrestling", "is there a tournament", "boxing prize", "fight for money", "fight in the ring"],
  },
  {
    id: "play-games", question: "Are there games to play?", presses: [deed("chess"), deed("race"), place("hopscotch")],
    answer: "Small ones, and the town plays them out for you. There is chess at the table on Main Street, races to the corner, boxing, arm wrestling and hopscotch. You choose who and what, and luck chooses the winner.",
    asks: ["games", "mini games", "minigames", "play chess", "chess", "board games", "how do i play chess", "sports", "football", "is there a game in the game", "play a game with somebody", "competition", "hopscotch", "contest"],
  },
  {
    id: "see-the-stars", question: "Where can I look at the stars?", presses: [deed("stargaze"), place("telescope"), read("who-passes-by")],
    answer: "Through the telescope, at the right end of Main Street. The sky itself is best after dark, over the roofs. If something moves up there, press it before it is gone.",
    asks: ["stars", "telescope", "see the moon", "look at the sky", "moon", "stargazing", "space", "night sky", "planets", "astronomy", "where is the telescope", "shooting star", "make a wish on a star"],
  },
  {
    id: "somewhere-quiet", question: "Where can I sit down?", presses: [deed("rest"), deed("campfire"), place("bench")],
    answer: "On the bench on Main Street, which has heard everything, or by the campfire near the duck pond. Both are free. The smoke goes to whoever is best dressed.",
    asks: ["sit", "sit down", "how do i sit", "relax", "rest", "take a break", "bench", "campfire", "warm up", "somewhere quiet", "chill", "where is the fire", "tell a story by the fire", "i am tired"],
  },
  {
    id: "letters", question: "Can I get post?", presses: [deed("post"), place("letter-box")],
    answer: "There is a letter box on Main Street, and it usually has something with your name on it, more or less. Nobody in particular has written it. Tobias, the postman, would like one of his own.",
    asks: ["mail", "letter", "letters", "post", "send a letter", "letter box", "mailbox", "get a letter", "postman", "who wrote me", "check my mail", "write a letter to somebody", "parcel", "post office"],
  },
];
