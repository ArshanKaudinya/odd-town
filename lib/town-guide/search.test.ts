import { describe, expect, test } from "vitest";
import { articleCalled, searchGuide } from "./index.ts";

/** As people put it, and what has to be among the first two answers. */
const QUESTIONS: readonly (readonly [string, string])[] = [
  ["how do i get married?", "how-to-marry"], ["can i mary my freind", "how-to-marry"], ["i want a wedding with cake", "how-to-marry"], ["how 2 propose to somebody", "how-to-marry"],
  ["can i fight kevin", "can-i-fight"], ["how to fite", "can-i-fight"], ["punching people", "can-i-fight"], ["how do you win at fighting", "win-a-fight"],
  ["where is the money", "get-money"], ["how do i get more monney", "get-money"], ["im broke", "get-money"], ["HOW TO GET RICH", "get-money"], ["is the money real", "real-money"], ["bank says come back later", "bank-is-empty"], ["can someone steal my coins", "lose-coins"], ["what do i spend my coins on", "what-costs"],
  ["it is too slow", "too-slow"], ["so laggy", "too-slow"], ["the game keeps freezing", "too-slow"], ["my laptop gets really hot", "too-slow"], ["black screen", "black-screen"], ["page wont load", "black-screen"],
  ["how do i move", "how-to-walk"], ["wasd", "how-to-walk"], ["how do i walk on my phone", "walk-on-a-phone"], ["my guy is stuck", "will-not-walk"], ["arrow keys dont work", "will-not-walk"], ["turn camera", "turn-the-camera"], ["how can I rotate the veiw", "turn-the-camera"], ["zoom out", "zoom"], ["where am i", "back-to-mine"], ["i lost my character on the map", "back-to-mine"], ["keyboard shortcuts", "all-keys"],
  ["why did i fly out of a cannon", "the-cannon"], ["can i go in my house", "go-inside"], ["how do i decorate my house", "furnish-my-room"], ["are there quests", "what-are-odd-jobs"], ["how do i teleport", "use-odd-things"], ["how do i get the pocket door", "job-door"], ["when is the sock shower", "sock-shower"], ["why am i tiny", "town-events"], ["where is the goose", "catch-the-goose"], ["what is in the wrong woods", "new-land"], ["can you jump", "run-and-jump"],
  ["change my cloths", "change-clothes"], ["how do i put on a hat", "change-clothes"], ["can i change my hair colour", "change-clothes"], ["can i be a cat", "which-animals"], ["i want to be a dinosaur", "which-animals"], ["change name", "change-name"], ["can i rename my charakter", "change-name"], ["can i have 2 characters", "second-character"], ["start over with a new character", "second-character"], ["why is my name not allowed", "name-refused"],
  ["my character is gone!!", "forgot-my-character"], ["can i play on my ipad and my computer", "on-another-device"], ["why is he sleeping", "sleeping"], ["paint my house pink", "change-the-house"], ["sign on my house", "put-up-a-sign"], ["can i move to another street", "choose-plot"],
  ["how do i make friends", "make-friends"], ["nobody likes me", "be-liked"], ["she said no", "they-said-no"], ["how to divorce", "break-up"], ["can i write a message to someone", "type-messages"], ["how do i talk to people", "how-to-talk"], ["are these real people?", "person-or-town"], ["can i play with my sister", "play-with-a-friend"], ["somebody punched me", "others-to-mine"], ["why is everyone gone", "nobody-about"],
  ["how do i make him stop dancing", "how-to-stop"], ["dance forever", "keep-doing-it"], ["drop the umbrella", "put-it-down"], ["can i have a dog", "have-a-pet"], ["watch the wedding again", "watch-again"], ["im hungry", "eat-and-drink"],
  ["how do i fly", "can-i-fly"], ["where do i buy wings", "what-costs"], ["water gun", "what-costs"], ["can i have 2 houses", "second-character"], ["tutorial", "first-steps"], ["easter eggs", "find-secrets"], ["tell me all the secrets", "just-tell-me"], ["whats the book for", "what-are-finds"], ["when do the ducks come", "missed-visitor"], ["what are quests", "can-i-win"],
  ["when is the next chaptr", "the-next-chapter"], ["how do i vote", "how-to-vote"], ["can i change my vote", "change-my-vote"], ["what is the story about", "the-story"], ["who writes the story", "own-story"],
  ["why is it so dark", "why-is-it-dark"], ["what time is it there", "what-time-is-it"], ["make it snow", "the-weather"], ["who made this game", "who-made-this"], ["is this ai?", "is-there-ai"], ["are you chatgpt", "is-there-ai"],
  ["mute", "turn-sound-off"], ["i cant hear anything", "no-sound"], ["full screen", "full-screen"], ["does it work on android", "on-a-phone"], ["this makes me feel sick", "too-much-movement"],
  ["is it safe for my kid", "safe-for-children"], ["someone has a rude name", "report-somebody"], ["delete my acount", "delete-account"], ["what data do you collect", "what-is-stored"], ["do you use cookies", "about-cookies"], ["can people see my email", "who-can-see-me"], ["why should i log in", "what-signing-in-does"],
  ["what is this", "what-is-this"], ["how do u play", "first-steps"], ["im bored", "what-can-i-do"], ["do i have to pay", "does-it-cost"], ["can i just watch", "just-watch"], ["how do i win", "can-i-win"], ["where can i type", "typing-wishes"], ["does it save my progress", "when-i-leave"],
  ["who is kevin?", "person-kevin"], ["who is the baker", "person-odile"], ["wheres dot", "person-dot"], ["officer stoop", "person-stoop"], ["trampolin", "place-trampoline"], ["where is the telescope", "place-telescope"], ["moonwalk", "deed-moonwalk"], ["high five", "deed-high-five"], ["hold a baloon", "hold-things"], ["breakdancing", "deed-breakdance"],
];
const firstTwo = (text: string) => searchGuide(text).answers.slice(0, 2).map(({ id }) => id);

describe("what people ask", () => {
  test.each(QUESTIONS)("%s", (question, answer) => { expect(firstTwo(question)).toContain(answer); });
  test("is a wide enough range of it", () => { expect(QUESTIONS.length).toBeGreaterThan(80); });
});

describe("while somebody is typing", () => {
  test("the start of a word is enough", () => {
    expect(firstTwo("tramp")).toContain("place-trampoline");
    expect(firstTwo("moonw")).toContain("deed-moonwalk");
    expect(firstTwo("how do i get marr")).toContain("how-to-marry");
  });
  test("there is an answer at every letter", () => {
    const question = "how do i get married to kevin";
    for (let end = 1; end <= question.length; end++) expect(searchGuide(question.slice(0, end)).answers.length, question.slice(0, end)).toBeGreaterThan(0);
  });
  test("it takes less than a frame", () => {
    searchGuide("warm up");
    /** The quickest one, because a busy machine says nothing about the search. */
    const took = Array.from({ length: 20 }, () => { const from = performance.now(); searchGuide("why does my charakter not want to marry kevin"); return performance.now() - from; });
    expect(Math.min(...took)).toBeLessThan(16);
  });
});

describe("names", () => {
  test("whoever is named is who it is done with", () => {
    const { answers } = searchGuide("fight kevin");
    expect(answers[0]!.presses).toContainEqual({ kind: "deed", id: "fight", other: expect.objectContaining({ id: "kevin" }) });
  });
  test("neighbours who moved in later count, too", () => {
    const biscuit = { id: "abc", name: "Biscuit" };
    const { answers } = searchGuide("can i marry biscuit", { people: [biscuit] });
    expect(answers[0]!.id).toBe("how-to-marry");
    expect(answers[0]!.presses).toContainEqual({ kind: "deed", id: "propose", other: biscuit });
  });
  test("nobody is meant unless they are named", () => {
    expect(searchGuide("fight").answers.flatMap(({ presses }) => presses).filter((one) => one.kind === "deed" && one.other)).toEqual([]);
  });
});

describe("secrets", () => {
  test("a find keeps its title until it has been found", () => {
    const texts = (found: ReadonlySet<string>) => searchGuide("snail with the parcel", { found }).answers.map(({ question }) => question);
    expect(texts(new Set())).not.toContain("The snail with the parcel");
    expect(texts(new Set(["meet-snail"]))[0]).toBe("The snail with the parcel");
  });
});

describe("what nobody has written about", () => {
  test.each(["", "?!", "qwrtzpl", "blorp zindle", "ünïcödé 漢字"])("%s still has answers, as guesses", (text) => {
    const { answers, isGuess } = searchGuide(text);
    expect(answers.length).toBeGreaterThan(0);
    expect(isGuess).toBe(true);
  });
  test("they are there to be read", () => { for (const { id } of searchGuide("").answers) expect(articleCalled(id)).toBeDefined(); });
});
