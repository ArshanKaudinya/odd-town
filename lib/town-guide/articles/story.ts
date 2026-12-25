import { CHAPTERS_IN_A_SAGA } from "../../../town/src/sagas/saga.ts";
import { MOST_CHOICES, SAGAS_KEPT } from "../../../town/src/story.ts";
import { open, read, type Written } from "../guide.ts";

const NUMBERS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"];

export const STORY: readonly Written[] = [
  {
    id: "the-story", question: "What is the town’s story?", presses: [open("story"), read("how-to-vote"), read("the-next-chapter")],
    answer: `Something that happens to the whole town at once, such as an egg nobody ordered. It has ${NUMBERS[CHAPTERS_IN_A_SAGA]} chapters, one every hour on the square, and everybody sees the same one. Between two chapters the town decides how it goes on. When it is over, another one turns up.`,
    asks: ["story", "the story", "what is the story about", "plot", "what is happening on the square", "chapter", "chapters", "what is that egg", "town story", "explain the story", "is there a story", "events", "special events", "what happens every hour", "show me the story"],
  },
  {
    id: "the-next-chapter", question: "When is the next chapter?", presses: [open("story"), read("missed-chapter")],
    answer: "On every full hour. The card at the top says how long that is from now. People gather on the square a little before that. If nobody at all has been looking at the town for a few hours, the story waits until somebody does.",
    asks: ["next chapter", "when does the story go on", "when does it start", "how long until the next chapter", "what time is the story", "when does the show start", "countdown", "every hour", "how long do i have to wait for the story", "when is the event", "the story does not go on"],
  },
  {
    id: "how-to-vote", question: "How do I vote?", presses: [open("story"), read("change-my-vote"), read("shared-task")],
    answer: `After a chapter, up to ${NUMBERS[MOST_CHOICES]} signs stand on the square, each with another way to go on. Press one, there or on the card at the top, and your character goes and stands by it. That is the whole vote: standing there. You need a character for it, since somebody has to do the standing.`,
    asks: ["vote", "voting", "how to vote", "choose a sign", "what are the signs on the square", "signs", "decide how the story goes", "change the story", "make a choice", "choose what happens next", "why can i not vote", "stand by a sign", "election", "my vote", "poll"],
  },
  {
    id: "change-my-vote", question: "Can I change my vote?", presses: [open("story")],
    answer: "Yes, until the signs come down, which is shortly before the next chapter. Press another sign and your character walks over to it. Everybody has one vote, and it is wherever they stand last.",
    asks: ["vote again", "i voted for the wrong one", "change my choice", "take back my vote", "vote twice", "switch sign", "undo my vote", "how many votes do i have", "until when can i vote", "is it too late to vote", "signs are gone"],
  },
  {
    id: "who-wins-the-vote", question: "Which sign wins?", presses: [open("story"), read("how-to-vote")],
    answer: "The one with the most people at it. If two are level, or nobody has come, it is the first of them. The next chapter shows what the town has let itself in for.",
    asks: ["how is the vote counted", "what if it is a draw", "tie", "nobody voted", "does my vote count", "who decides the story", "who wins the vote", "results of the vote", "does voting change anything", "do i really decide"],
  },
  {
    id: "shared-task", question: "What is the task everybody does together?", presses: [open("story"), read("how-to-vote")],
    answer: "Something small that the whole town has to do often enough before the next chapter, such as hugs, letters or dances. The card at the top shows it, how far along it is, and a button for lending a hand. The more people are about, the more it takes. Whether it works out matters for the story.",
    asks: ["shared task", "community task", "help the town", "team task", "everybody together", "what is the bar on the story card", "how do i help", "how do i help with the story", "lend a hand", "goal of the town", "what does 3 of 5 mean", "meter", "group goal", "what if we fail the task"],
  },
  {
    id: "missed-chapter", question: "I missed a chapter. Can I catch up?", presses: [open("story"), open("history")],
    answer: `Yes. Open the story, and all chapters so far are there in a few lines each, with what the town chose. The history plays recent ones again. Of the stories that are over, the last ${NUMBERS[SAGAS_KEPT]} are kept, with how they ended.`,
    asks: ["what happened so far", "catch up", "previous chapters", "old stories", "past stories", "read the story from the beginning", "summary of the story", "how did the last story end", "what did i miss in the story", "watch the chapter again", "earlier chapters", "recap"],
  },
  {
    id: "be-in-the-story", question: "Can my character be in the story?", presses: [open("story"), read("shared-task")],
    answer: "In the crowd, yes. Stand by a sign or help with the task, and you are part of how it goes on. The big speeches go to the people of Main Street, who have been practising.",
    asks: ["star in the story", "be the hero", "main character", "take part in the story", "join the story", "can i be in it", "why am i not in the story", "how do i take part", "get a role", "play a part"],
  },
  {
    id: "own-story", question: "Can I write a chapter?", presses: [read("how-to-vote"), read("other-things-here")],
    answer: "No, the stories are written already, with a few ways through each. You decide which way the town takes. If you have a whole story in you, the front page of Oddtown turns ideas into cartoon reels.",
    asks: ["write a story", "suggest a story", "my own story", "send a story idea", "write the next chapter", "i have an idea for the story", "who writes the story", "make up a story", "add my idea", "propose a chapter"],
  },
];
