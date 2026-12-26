/** Getting somebody to sign, and getting the statue. What is said depends on how far along the favour is. */
import { keepsake } from "../keepsakes.ts";
import { lifeOf } from "../lives.ts";
import { FAVOUR, favourOf, signedBy, FAVOURS, stageOf, UNVEILING } from "../petition.ts";
import { fact, warmly, type Between, type Deed, type Enacted } from "./deed.ts";

const PEN = keepsake("giant-pencil");
const chatOf = ({ me, them }: Between, title: string, told: string, play: string): Enacted => ({ title, told: `${me.name} ${told} ${them.name}`, play });
const favourPlayed = (between: Between): Enacted => {
  const { me, them, town, chance } = between;
  const favour = favourOf(them.id);
  const stage = favour && stageOf(lifeOf(town, me.id), favour);
  switch (stage?.kind) {
    case "unasked": return { ...chatOf(between, favour!.title, "asked for a signature from", favour!.asks(me.id)), feelings: warmly(me, them) };
    case "owed": return {
      ...chatOf(between, `${them.name} signs`, "got a signature from", `${favour!.thanks(me.id)}\n$ ${them.id} ${PEN.id}\n= ${them.id} write\n! ${them.id} confetti\n= ${me.id} tada`),
      things: [PEN], feelings: warmly(me, them, 2), leaves: [fact(me, `Has the signature of ${them.name}.`)],
    };
    case "doing": return { ...chatOf(between, "What was it again?", "forgot what was wanted by", `${me.id} worried: ${chance.pick(["What was it again?", "Remind me.", "I had it a minute ago."])}\n${them.id} calm: ${stage.task.label}. ${stage.task.how}`), isInVain: true };
    case "signed": return { ...chatOf(between, "It has been signed", "said thank you again to", `${me.id} happy: Thank you for signing.\n${them.id} ${chance.pick(["proud: I practised it at home.", "happy: I would do it again. For the same price.", "sly: Do not spell me wrong."])}`), isInVain: true };
    default: return { ...chatOf(between, "Not yet", "asked too early for a signature from", `${me.id} happy: Would you sign this?\n${them.id} ${chance.pick(["calm: Who else has signed? I never go first.", "worried: Ask the others. Then ask me again.", "sly: I only sign things that are nearly full."])}`), isInVain: true };
  }
};
const unveiled = (between: Between): Enacted => {
  const { me, them, town } = between;
  if (signedBy(lifeOf(town, me.id)).length < FAVOURS.length) return { ...chatOf(between, "Not enough names", "wanted a statue too early from", `${me.id} happy: Is it time?\n${them.id} worried: There are names missing. I counted, and Kevin counted me.`), isInVain: true };
  return {
    ...chatOf(between, "The statue", "was unveiled on the square by", `${them.id} proud: People of this street! For years, that pedestal has been empty.
      ${them.id} calm: I offered to help out. Often.
      * everyone laugh happy
      ${them.id} proud: But twelve of us have signed, and one of us can count.
      ${me.id} worried: Do I have to say something?
      ${them.id} happy: You moved here with nothing. You bought a lemonade. You hugged a fridge.
      ${them.id} delighted: And now you are made of stone!
      ! ${me.id} fireworks
      * everyone cheer delighted
      = ${me.id} tada
      ! ${them.id} confetti
      ${me.id} delighted: I would like to thank the pigeon.
      * everyone dance delighted
      ! ${me.id} fireworks`),
    feelings: warmly(me, them, 2), leaves: [fact(me, "Is the statue on the square.")],
  };
};
/** On no list, because the page says when it is time for them. */
export const PETITION: readonly Deed[] = [
  { id: FAVOUR, group: "petition", label: "Ask for a signature", about: "They want something for it. They always do.", words: [], needs: "somebody", enact: favourPlayed },
  { id: UNVEILING, group: "petition", label: "Unveil your statue", about: "Everybody comes to watch.", words: [], place: "pedestal", needs: "somebody", isFeast: true, enact: unveiled },
];
