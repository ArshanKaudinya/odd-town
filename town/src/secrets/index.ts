/** All secrets, in the order in which they are tried: those that need more come first. */
import type { Moment, Secret } from "../secrets.ts";
import { ANYWHERE } from "./anywhere.ts";
import { BEHIND_THEIR_BACKS, WITH_SOMEBODY } from "./people.ts";
import { AT_THE_RIGHT_PLACE } from "./places.ts";

/** Whoever knows a secret can see it again as often as they like, but it only pays them once. */
const payingOnce = (secret: Secret): Secret => ({
  ...secret,
  enact: (moment: Moment) => {
    const enacted = secret.enact(moment);
    return moment.life.done[secret.id] ? { ...enacted, leaves: enacted.leaves?.filter((one) => one.kind !== "coins" || one.by < 0) } : enacted;
  },
});
export const SECRET_DEEDS: readonly Secret[] = [...WITH_SOMEBODY, ...BEHIND_THEIR_BACKS, ...AT_THE_RIGHT_PLACE, ...ANYWHERE].map(payingOnce);
