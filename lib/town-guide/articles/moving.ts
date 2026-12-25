import { open, read, type Written } from "../guide.ts";

export const MOVING: readonly Written[] = [
  {
    id: "how-to-walk", question: "How do I walk?", presses: [read("walk-on-a-phone"), read("turn-the-camera"), read("will-not-walk")],
    answer: "With the arrow keys, or with W, A, S and D. Or press the ground, and your character goes there. Both work at any time, and what they were doing by themselves can wait.",
    asks: ["how to move", "how do i move", "move my character", "walk around", "walking", "movement", "controls", "wasd", "arrow keys", "go somewhere", "go left", "go right", "how do i go there", "how do i get around", "steer", "make him walk", "make her walk", "make them move", "click to move", "wander"],
  },
  {
    id: "walk-on-a-phone", question: "How do I walk on a phone?", presses: [read("zoom"), read("on-a-phone")],
    answer: "Press the ground where you want to be, and your character walks there. Press a person or a thing instead, and you see what can be done with it. There is no joystick to get in the way of the picture.",
    asks: ["move on mobile", "walk on mobile", "touch controls", "tap to walk", "tap the ground", "joystick", "no keyboard", "how to move on ipad", "move on a tablet", "phone controls", "walk with my finger", "move with touch", "how do i walk on my phone"],
  },
  {
    id: "turn-the-camera", question: "How do I turn the camera?", presses: [read("zoom"), read("look-around")],
    answer: "With the keys Q and E. With a mouse, drag the picture. With fingers, drag as well, or turn two of them round each other. While you follow somebody, the view goes round them.",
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
    answer: "Press the little person among the camera buttons, and the view goes back to them. They have their name over their head, too. At night they may be in bed, and a closed door is all there is to see of them.",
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
    answer: "They may be in the middle of something with somebody, and finish that first. If you have just typed in here, press the picture once, so that the keys belong to the town again. And without a character of your own there is nobody to walk: then you are only watching.",
    asks: ["i can not move", "can not walk", "my character is stuck", "stuck", "it does not move", "keys do not work", "arrow keys not working", "wasd not working", "keyboard is not working", "my character will not listen", "does not do what i say", "nothing happens when i press", "not responding", "frozen character", "why won't he move", "it ignores me", "buttons do not work"],
  },
  {
    id: "the-cannon", question: "Why was I shot out of a cannon?", presses: [read("how-far"), open("map")],
    answer: "Because it was a long way and you were expected. When somebody has further to go than they could run in time, the town helps. Everybody lands on their feet, and nobody has asked for the bus since.",
    asks: ["cannon", "why did i fly", "flying through the air", "why is somebody flying", "teleport", "fast travel", "somebody was shot", "how do i fly", "can i fly", "travel quickly", "get there faster", "why am i in the air"],
  },
  {
    id: "how-far", question: "How far can I walk?", presses: [open("map"), read("the-square"), read("street-names")],
    answer: "Anywhere outdoors: the whole road, both sides of it, and the square at the left end of Main Street. The sea is for looking at. It is quite a long road, so the map is quicker for a look and the arrow keys are better for the gossip.",
    asks: ["where can i go", "how big is the world", "edge of the town", "end of the road", "can i leave the town", "can i leave town", "outside the town", "invisible wall", "can i go to the sea", "explore", "is there more", "other towns", "open world", "how long is the road", "can i go into the water"],
  },
  {
    id: "go-inside", question: "Can I go into a house?", presses: [read("change-the-house"), read("how-far")],
    answer: "Your character does, to work and to sleep, but nobody can look in after them. What goes on behind a door stays there. Everything there is to do is out on the street, where people can see it.",
    asks: ["enter a house", "go inside", "open the door", "go into the bakery", "go in the shop", "inside of my house", "interior", "furniture", "can i go home", "enter a building", "decorate the inside", "knock on a door", "see inside", "rooms"],
  },
  {
    id: "run-and-jump", question: "Can I run or jump?", presses: [{ kind: "deed", id: "bounce" }, { kind: "deed", id: "star-jump" }, { kind: "deed", id: "race" }],
    answer: "People hurry by themselves when there is far to go. For running with a reason, race somebody to the corner. For jumping there are star jumps, backflips and the trampoline, in rising order of regret.",
    asks: ["run", "how do i run", "sprint", "go faster", "walk faster", "jump", "how do i jump", "how do i hop", "space bar", "crouch", "my character is too slow", "speed up walking", "hurry"],
  },
  {
    id: "all-keys", question: "Which keys are there?", presses: [read("how-to-walk"), read("with-a-trackpad")],
    answer: "Arrow keys or W, A, S and D walk. Q and E turn the camera, plus and minus zoom, and the numbers 1 to 5 press what the bar at the bottom offers. The key / opens this help, and Escape closes whatever is open.",
    asks: ["keyboard shortcuts", "shortcuts", "keys", "hotkeys", "keyboard", "key bindings", "list of keys", "what does the q key do", "controls list", "which buttons on the keyboard", "escape key", "keyboard controls", "cheat sheet"],
  },
];
