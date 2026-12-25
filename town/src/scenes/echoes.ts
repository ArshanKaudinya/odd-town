/** Scenes about what has already happened: gossip that drifts from the truth, and things that are still lying around. */
import type { Mood } from "../../../render/src/story-spec.ts";
import { HOUR, MINUTE } from "../clock.ts";
import type { Resident } from "../residents.ts";
import type { Step } from "../script.ts";
import type { Scene } from "../town.ts";
import type { Form } from "./form.ts";

const say = (who: Resident, mood: Mood, text: string, action?: "whisper" | "think" | "shrug" | "nod" | "point" | "look-down"): Step => ({ kind: "say", who: who.id, mood, text, ...(action && { action }) });
const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

const OPENERS = ["Have you heard?", "You did not hear this from me.", "I am not one to talk.", "Sit down. Or stand. It is short.", "I promised not to tell anyone, so quickly.", "Do not write this down."];
const DOUBTS = ["Who told you that?", "Were you there?", "That is not what I heard.", "Are you sure?", "Is that legal?", "Again?"];
const PROOFS = ["Somebody who knows somebody.", "I was nearly there.", "It is all over the street.", "I worked it out myself.", "The person I made it up with.", "My eyes. Later on."];
const ENDINGS = ["I will tell everybody.", "I had better sit with this.", "Then I must move house.", "I always said so. From now on.", "That explains the smell.", "Good for them."];

/** Somebody who heard it tells somebody who has not, and gets it a little more wrong. */
const gossip: Form = {
  id: "gossip", rests: 4 * MINUTE, weight: 6,
  write: ({ town, free, chance, time }) => {
    const chains = town.rumours.filter(({ scene, told, last }) => { const about = town.log.find(({ id }) => id === scene); return about && told < about.whispers.length && time - last > 2 * MINUTE; }).flatMap((rumour) => {
      const claim = town.log.find(({ id }) => id === rumour.scene)!.whispers[rumour.told]!;
      /** Nobody spreads a story about themselves, nor to the person it is about. */
      const others = free.filter(({ name }) => !claim.toLowerCase().includes(name.split(" ")[0]!.toLowerCase()));
      const tellers = others.filter(({ id }) => rumour.knownTo.includes(id));
      const listeners = others.filter(({ id }) => !rumour.knownTo.includes(id));
      return tellers.length && listeners.length ? [{ rumour, tellers, listeners }] : [];
    });
    if (!chains.length) return undefined;
    const fromViewers = chains.filter(({ rumour }) => town.log.find(({ id }) => id === rumour.scene)!.byViewer);
    const { rumour, tellers, listeners } = chance.pick(fromViewers.length ? fromViewers : chains);
    const about = town.log.find(({ id }) => id === rumour.scene)!;
    const [teller, listener] = [chance.pick(tellers), chance.pick(listeners)];
    const claim = capital(about.whispers[rumour.told]!);
    return {
      title: "Word gets around", told: `${teller.name} told ${listener.name} that ${about.whispers[rumour.told]}`, whispers: [], because: [about.id], feelings: [{ who: listener.id, about: teller.id, by: 0.5 }], keeps: [], settles: [],
      script: { cast: [teller.id, listener.id], things: [], newcomers: [], steps: [
        say(teller, "sly", chance.pick(OPENERS)), say(teller, "sly", `${claim}.`, "whisper"),
        { kind: "act", who: listener.id, action: "look-up", mood: "shocked" },
        say(listener, "worried", chance.pick(DOUBTS)), say(teller, "proud", chance.pick(PROOFS)), say(listener, "calm", chance.pick(ENDINGS), "nod"),
      ] },
    };
  },
};

const LOOKS = ["It is still here.", "I walked past it four times to be sure.", "Somebody should move that.", "I have started saying good morning to it."];
const REASONS = ["It was here first, now.", "I am not touching it. I know what happened.", "I thought it was yours.", "The mayor says it is art."];
const SETTLED = ["I would miss it.", "Give it a week and it can vote.", "It makes the street look lived in.", "At least it is quiet."];
/** Whatever a scene leaves behind stays on the street, and people have opinions about it. */
const leftBehind: Form = {
  id: "left-behind", rests: 11 * MINUTE, weight: 4,
  write: ({ town, free, chance, time }) => {
    const relic = town.relics.findLast(({ since }) => time - since > 6 * MINUTE);
    const about = relic && town.log.find(({ id }) => id === relic.scene);
    if (!relic || !about || town.log.filter(({ form, because }) => form === "left-behind" && because.includes(about.id)).length > 1) return undefined;
    const [one, other] = chance.shuffled(free);
    if (!one || !other) return undefined;
    return {
      title: "Still there", told: `${one.name} and ${other.name} stood around looking at what was left`, whispers: [], because: [about.id], feelings: [], keeps: [], settles: [],
      script: { cast: [one.id, other.id], things: [], newcomers: [], steps: [
        { kind: "act", who: one.id, action: "look-down", mood: "calm" }, say(one, "worried", chance.pick(LOOKS), "point"),
        say(other, "calm", `This is from when ${about.told}.`), say(one, "shocked", chance.pick(REASONS)), say(other, "happy", chance.pick(SETTLED), "shrug"),
      ] },
    };
  },
};

const agoInWords = (seconds: number) => (seconds < HOUR ? "just now" : seconds < 5 * HOUR ? "earlier" : "the other day");
/** People bring up something a viewer made happen, as part of their own lives. */
const remembering: Form = {
  id: "remembering", rests: 9 * MINUTE, weight: 5,
  write: ({ town, free, chance, time }) => {
    const mentions = (scene: Scene) => town.log.filter(({ form, because }) => form === "remembering" && because.includes(scene.id)).length;
    const about = town.log.findLast((scene) => scene.byViewer && time - scene.until > 5 * MINUTE && mentions(scene) < 3 && scene.script.cast.some((who) => free.some(({ id }) => id === who)));
    if (!about) return undefined;
    const witness = free.find(({ id }) => about.script.cast.includes(id))!;
    const other = chance.pick(free.filter(({ id }) => id !== witness.id));
    const first = mentions(about) === 0;
    return {
      title: first ? "The day after, already" : "It keeps coming up", told: `${witness.name} was still talking about how ${about.told}`, whispers: [], because: [about.id], feelings: [], keeps: [], settles: [],
      script: { cast: [witness.id, other.id], things: [], newcomers: [], steps: [
        say(other, "calm", chance.pick(["You are very quiet.", "You look different.", "What is wrong with your face?"])),
        say(witness, "worried", `I was there ${agoInWords(time - about.until)} when ${about.told}.`), say(other, "shocked", chance.pick(["All of it?", "On a weekday?", "And you just stood there?"])),
        say(witness, "proud", chance.pick(["I waved.", "I am having a badge made.", "Nobody asked me to leave.", "I have not blinked since."])),
        say(other, "sad", chance.pick(["I was in the bath.", "I miss everything.", "I was counting spoons."]), "look-down"),
      ] },
    };
  },
};
export const echoes: readonly Form[] = [gossip, leftBehind, remembering];
