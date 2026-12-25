import { read, type Written } from "../guide.ts";

export const SCREEN: readonly Written[] = [
  {
    id: "turn-sound-off", question: "How do I turn the sound off?", presses: [read("no-sound"), read("what-they-say")],
    answer: "Press the loudspeaker among the camera buttons. The town remembers it for next time. It also goes quiet by itself when you look at another tab.",
    asks: ["mute", "sound off", "turn off the music", "stop the music", "too loud", "silence", "volume", "no music", "sound", "quiet", "how do i mute", "music is annoying", "turn it down", "make it quiet", "stop the noise", "audio"],
  },
  {
    id: "no-sound", question: "Why can I not hear anything?", presses: [read("turn-sound-off")],
    answer: "Browsers keep a page silent until you have pressed something in it, so press the picture once. If the loudspeaker among the camera buttons is off, turn it on. After that it is up to your own device: a phone on silent stays silent.",
    asks: ["no sound", "sound does not work", "i can not hear anything", "there is no music", "turn the sound on", "sound on", "audio not working", "why is it silent", "i hear nothing", "music not playing", "speaker", "unmute"],
  },
  {
    id: "what-they-say", question: "Why do they mumble?", presses: [read("how-to-talk")],
    answer: "It is how people here talk, and every one of them has a voice of their own. What they mean stands in the bubble over their head. After a day or two you start to understand the mumbling, which is when most people take a short walk.",
    asks: ["what language do they speak", "i do not understand them", "voices", "why do they talk like that", "gibberish", "mumbling", "speech bubbles", "subtitles", "captions", "can they speak english", "what are they saying", "read the bubbles"],
  },
  {
    id: "full-screen", question: "How do I get it on the whole screen?", presses: [read("zoom"), read("on-a-phone")],
    answer: "On a computer, press the button with the four corners among the camera buttons. Press it again, or Escape, to come back. On a phone the picture has the whole page anyway.",
    asks: ["full screen", "fullscreen", "bigger picture", "whole screen", "maximise", "maximize", "leave full screen", "make the window bigger", "exit fullscreen", "watch on tv", "larger", "enlarge"],
  },
  {
    id: "on-a-phone", question: "Does it work on a phone?", presses: [read("walk-on-a-phone"), read("too-slow")],
    answer: "Yes, and on a tablet. Press the ground to walk, press anything else to see what it is good for, and use two fingers to come closer. Panels slide up from the bottom, and pressing the picture puts them away again.",
    asks: ["phone", "mobile", "tablet", "ipad", "iphone", "android", "can i play on my phone", "is there a mobile version", "small screen", "touch screen", "play on a tablet", "does it work on mobile", "close the panel on a phone", "chromebook"],
  },
  {
    id: "which-browser", question: "Which browser do I need?", presses: [read("too-slow"), read("black-screen")],
    answer: "Any that has been updated in the last year or two. The town is drawn in 3D, so the browser has to be allowed to use the graphics of your device, and nearly all of them are. There is nothing to install.",
    asks: ["browser", "chrome", "safari", "firefox", "edge", "supported browsers", "system requirements", "does it run on my computer", "webgl", "old computer", "graphics card", "requirements", "windows", "linux", "is my computer good enough"],
  },
  {
    id: "too-slow", question: "It is too slow. What can I do?", presses: [read("which-browser"), read("black-screen")],
    answer: "Give it a moment first: the town makes its own picture simpler when your device has trouble keeping up. Then close other tabs, plug in the laptop and try a smaller window. Switching off the power saver of a phone helps as well.",
    asks: ["slow", "lag", "laggy", "it lags", "it is slow", "stutters", "choppy", "low fps", "frame rate", "freezes", "it is freezing", "performance", "takes long to load", "my computer gets hot", "battery", "fan is loud", "make it faster", "jerky", "loading forever", "glitchy", "crashes", "quality settings", "low graphics", "phone gets hot"],
  },
  {
    id: "black-screen", question: "The picture does not come up. What now?", presses: [read("which-browser"), read("contact")],
    answer: "Load the page again, which is the oldest trick and still the best. If that does not help, try another browser, or restart this one, because sometimes it has run out of room for pictures. Your character is not affected. They have not noticed a thing.",
    asks: ["black screen", "white screen", "blank page", "it does not load", "nothing loads", "stuck loading", "page is broken", "error", "something went wrong", "not working", "it does not work", "does not start", "broken", "bug", "i found a bug", "the picture is gone", "can not open the town", "offline", "no connection", "internet"],
  },
  {
    id: "too-much-movement", question: "The movement makes me dizzy. Can I calm it?", presses: [read("follow-somebody"), read("turn-the-camera")],
    answer: "Yes. Turn on “reduce motion” in the settings of your device, and load the page again. The camera then stops swaying and flying about, and the buttons stop bouncing. The people keep moving, as nobody has managed to talk them out of it.",
    asks: ["reduced motion", "reduce motion", "motion sickness", "makes me sick", "i feel dizzy", "less animation", "turn off animations", "camera moves too much", "stop the camera from moving", "stop the swaying", "seasick", "too much going on", "accessibility", "flashing", "epilepsy"],
  },
  {
    id: "screen-reader", question: "Can I use it with a screen reader?", presses: [read("all-keys"), read("everything-list")],
    answer: "In parts. The buttons and lists have names, what people say is read out, and this help works with the keyboard alone. The street itself is a picture, though, and you would have to take our word for the hats. The history has it all in writing.",
    asks: ["blind", "voiceover", "talkback", "keyboard only", "without a mouse", "assistive technology", "a11y", "is it accessible", "deaf", "hard of hearing", "colour blind", "color blind", "large text", "disability"],
  },
  {
    id: "hide-the-buttons", question: "Can I put the panels away?", presses: [read("the-ring"), read("full-screen")],
    answer: "Press Escape, the cross in the corner of a panel, or the same button that opened it. A ring round somebody goes when you press the ground. The few buttons along the edge stay, so that you find your way back.",
    asks: ["close the panel", "close the window", "how do i close this", "hide the menu", "too many buttons", "remove the buttons", "hide the interface", "clean picture", "it covers the picture", "menu is in the way", "get rid of the panel", "hide ui"],
  },
];
