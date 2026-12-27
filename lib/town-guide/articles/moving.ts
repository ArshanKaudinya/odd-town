import { open, read, type Written } from "../guide.ts";

export const MOVING: readonly Written[] = [
  {
    id: "how-to-walk", question: "How do I walk?", presses: [read("walk-on-a-phone"), read("turn-the-camera"), read("will-not-walk")],
    answer: "With W, A, S and D, or with the arrow keys. Hold Shift to run, and press the space bar to jump. Or press the ground, and your character finds the way there round the houses. All of it works at any time, even in the middle of something.",
    asks: ["how to move", "how do i move", "move my character", "walk around", "walking", "movement", "controls", "wasd", "arrow keys", "go somewhere", "go left", "go right", "how do i go there", "how do i get around", "steer", "make him walk", "make her walk", "make them move", "click to move", "wander"],
  },
  {
    id: "walk-on-a-phone", question: "How do I walk on a phone?", presses: [read("zoom"), read("on-a-phone")],
    answer: "Put your thumb on the round stick at the bottom left and push it the way you want to go. All the way out, they run. Or press the ground, and your character walks there by themselves.",
    asks: ["move on mobile", "walk on mobile", "touch controls", "tap to walk", "tap the ground", "joystick", "no keyboard", "how to move on ipad", "move on a tablet", "phone controls", "walk with my finger", "move with touch", "how do i walk on my phone"],
  },
  {
    id: "turn-the-camera", question: "How do I turn the camera?", presses: [read("zoom"), read("look-around")],
    answer: "With the keys Q and E. With a mouse, drag the picture. With fingers, drag as well, or turn two of them round each other. It also comes round behind your character by itself while they turn, and leaves you alone for a moment after you have turned it.",
    asks: ["rotate the camera", "turn the view", "rotate", "turn around the camera", "look around", "move the camera", "camera controls", "change the angle", "see from the other side", "camera", "q and e", "look behind", "spin the camera", "i can not see behind the house", "view from the side", "turn the picture"],
  },
  {
    id: "zoom", question: "How do I zoom?", presses: [read("turn-the-camera"), open("map")],
    answer: "With the keys plus and minus, with the wheel of a mouse, or by pinching with two fingers. Pressing the same spot twice takes you closer to it. For a look from far above, open the map.",
    asks: ["zoom in", "zoom out", "get closer", "go closer", "come nearer", "too far away", "too close", "everything is too small", "everything is tiny", "make it bigger", "plus and minus", "pinch", "scroll", "mouse wheel", "see more", "see further", "magnify", "it is so small", "i can not see anything"],
  },
  {
    id: "with-a-trackpad", question: "How does it work with a trackpad?", presses: [read("turn-the-camera"), read("all-keys")],
    answer: "Slide two fingers up or down to come closer or go back, or pinch, which does the same. Slide them sideways to move the view. Everything else is a press, and the keys do the walking.",
    asks: ["trackpad", "touchpad", "macbook", "laptop without a mouse", "two fingers", "no mouse", "laptop", "scroll with two fingers", "gestures", "track pad"],
  },
  {
    id: "look-around", question: "Can I look somewhere without walking there?", presses: [open("map"), read("back-to-mine")],
    answer: "Yes. Choose the camera that looks around freely, with the four arrows on it, and drag the picture wherever you like. Your character stays behind and minds their own business. The map also takes you to any street with one press.",
    asks: ["free camera", "look around freely", "fly around", "look at another street", "move the picture without walking", "drag the map", "see the rest of the town", "explore without walking", "what do the camera buttons do", "camera modes", "detach the camera", "see other streets"],
  },
  {
    id: "back-to-mine", question: "I have lost my character. Where are they?", presses: [open("map"), read("forgot-my-character")],
    answer: "Press the little person among the camera buttons, and the view goes back to them. They have a pink “You” over their head, too. When you come back after a while, they wait for you where the town had them last.",
    asks: ["where am i", "where is my character", "find my character", "i can not find myself", "go back to my character", "i lost myself", "which one is me", "which one am i", "who am i", "center on me", "find me", "camera lost", "i lost my guy", "back to me", "where did my character go", "can not see my character"],
  },
  {
    id: "follow-somebody", question: "Can I follow somebody else?", presses: [read("back-to-mine"), read("follow-the-action")],
    answer: "Yes. Press them, look at what there is to know about them, and choose to follow. The camera then stays with them wherever they go, including to the bakery for the fourth time. They do not mind.",
    asks: ["follow a person", "follow kevin", "watch somebody", "stalk", "spy on somebody", "keep the camera on somebody", "stay with somebody", "stop following", "unfollow", "follow another character", "watch another character"],
  },
  {
    id: "follow-the-action", question: "Can the camera find what is going on by itself?", presses: [open("story"), open("history")],
    answer: "Yes. There is a camera for the action, and it goes wherever something happens. It is a good one for leaving on while you have your tea. One press on the little person brings you back to your own character.",
    asks: ["follow the action", "automatic camera", "where is everybody", "where is something happening", "show me something interesting", "nothing is happening", "what is happening right now", "director", "autopilot", "watch like tv", "where is the action", "find something happening"],
  },
  {
    id: "will-not-walk", question: "Why does my character not walk?", presses: [read("back-to-mine"), read("make-character"), read("too-slow")],
    answer: "If you have just typed in here, press the picture once, so that the keys belong to the town again. And without a character of your own there is nobody to walk: then you are only watching.",
    asks: ["i can not move", "can not walk", "my character is stuck", "stuck", "it does not move", "keys do not work", "arrow keys not working", "wasd not working", "keyboard is not working", "my character will not listen", "does not do what i say", "nothing happens when i press", "not responding", "frozen character", "why won't he move", "it ignores me", "buttons do not work"],
  },
  {
    id: "the-cannon", question: "Why was I shot out of a cannon?", presses: [read("how-far"), open("map")],
    answer: "It happens to people who are expected somewhere further off than they could run in time. The town helps, and everybody lands on their feet. While you walk your character yourself, only the cannon on the square does it, and only if you ask.",
    asks: ["cannon", "why did i fly", "flying through the air", "why is somebody flying", "somebody was shot", "can i fly", "travel quickly", "get there faster", "why am i in the air"],
  },
  {
    id: "how-far", question: "How far can I walk?", presses: [open("map"), read("the-square"), read("street-names")],
    answer: "Every street, the square, the lawn, the beach and the pier to its very end, and past both ends of Main Street into the Wrong Woods and out to Nearly Point. Behind the square a path goes up the Late Riser, all the way to its nightcap. The sea is for looking at. On the map, the button beside each of these walks you there. For the rest, your own feet are better for the gossip.",
    asks: ["where can i go", "how big is the world", "edge of the town", "end of the road", "can i leave the town", "can i leave town", "outside the town", "invisible wall", "can i go to the sea", "is there more", "other towns", "open world", "how long is the road", "can i go into the water"],
  },
  {
    id: "go-inside", question: "Can I go into a house?", presses: [open("inside"), read("furnish-my-room")],
    answer: "Yes. Press any house where somebody lives and choose “Go in”, or press your own. Inside you can walk about and try out whatever stands there. Only the owner can move things, and people still say hello to you on the doorstep.",
    asks: ["enter a house", "go inside", "open the door", "go into the bakery", "go in the shop", "inside of my house", "can i go home", "enter a building", "knock on a door", "see inside", "visit somebody at home", "look into a house"],
  },
  {
    id: "run-and-jump", question: "Can I run or jump?", presses: [open("shop"), { kind: "deed", id: "bounce" }, { kind: "deed", id: "race" }],
    answer: "Yes. Hold Shift to run and press the space bar to jump, also while you walk. On a phone, push the stick all the way, and press “Jump”. Rocket skates and jumping boots from the shop take you further.",
    asks: ["run", "how do i run", "sprint", "go faster", "walk faster", "jump", "how do i jump", "how do i hop", "space bar", "crouch", "my character is too slow", "speed up walking", "hurry"],
  },
  {
    id: "run-a-race", question: "How does the race work?", presses: [read("run-and-jump"), open("shop"), read("get-money")],
    answer: "Press the gate that says RACE, in the middle of the main road. Your character walks to the line, and after three, two, one you run: to the flag and back over the line, holding Shift or with the stick pushed all the way. It pays coins, more if you beat your own best and most for the best in town. Skates are allowed, wings are not.",
    asks: ["race track", "racing", "where is the race", "start the race", "run a race", "how do i race", "best time", "best times", "fastest runner", "record in the race", "race against my friend", "the flag", "what is the gate for", "finish line", "beat the record"],
  },
  {
    id: "all-keys", question: "Which keys are there?", presses: [read("how-to-walk"), read("with-a-trackpad")],
    answer: "W, A, S and D or the arrow keys walk, Shift runs and the space bar jumps. H says hello, F says follow me, G dances and L laughs. Q and E turn the camera, plus and minus zoom, and 1 to 5 press what the bar offers. The key / opens this help, and Escape closes whatever is open.",
    asks: ["keyboard shortcuts", "shortcuts", "keys", "hotkeys", "keyboard", "key bindings", "list of keys", "what does the q key do", "controls list", "which buttons on the keyboard", "escape key", "keyboard controls", "cheat sheet"],
  },
  {
    id: "can-i-fly", question: "Can I fly?", presses: [open("shop"), read("get-money"), read("use-what-i-bought")],
    answer: "Yes, with wings or a jetpack from the shop. “Fly” or R takes you over the roofs. Hold it, or the space bar, to go higher, hold “Down” or C to sink, and let go to stay where you are. “Land” or V brings you down wherever there is room to stand. You can fly out to sea, too.",
    asks: ["fly", "flying", "how do i fly", "can my character fly", "fly like a bird", "how do i get wings", "go up in the air", "how do i land", "come down again", "i am stuck in the air", "fly higher", "fly over the houses", "go down while flying", "go lower", "can i fly to the sea", "stop flying"],
  },
];
