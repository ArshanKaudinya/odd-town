/** Which moment of a reel makes its cover: early, so it gives nothing away, and with a face on it. */
import { timedShots, type Production, type TimedShot } from "./production.ts";
import type { Action, Deed, Framing } from "./story-spec.ts";
import { FPS } from "./timing.ts";

/** Asked for this frame, a renderer draws the cover: the picture of one moment with only the title over it. */
export const COVER = -1;

/** By now the face has changed to what the hit word made of it. */
const AFTER_HIT = 0.4;
const BEFORE_CUT = 0.1;
const NEAR: ReadonlySet<Framing> = new Set(["medium", "close"]);
const EYES_SHUT: ReadonlySet<Action> = new Set(["sleep", "cry"]);
const ON_THE_MOVE: ReadonlySet<Deed> = new Set(["enter", "leave"]);
/** Degrees beyond which a face is lost from sight. */
const TURNED_AWAY = 60;

const showsLead = ({ shot: { framing, focus, cast: [lead], acts = [] } }: TimedShot) =>
  lead !== undefined && framing !== "giant" && (framing !== "close" || !focus || focus === lead.who) && lead.action !== "fall-over" && !EYES_SHUT.has(lead.action)
  && !acts.some(({ who, does }) => who === lead.who && ON_THE_MOVE.has(does)) && !(lead.beats ?? []).some(({ part, to }) => (part === "turn" || part === "tip") && Math.abs(to) >= TURNED_AWAY);

/** The frame the cover is of, give or take a blink. A reel without a good look at anybody shows its last shot, the payoff. */
export const coverFrameOf = (production: Production) => {
  const shots = timedShots(production);
  const { from, hitAt, until } = shots.find((timed) => showsLead(timed) && NEAR.has(timed.shot.framing)) ?? shots.find(showsLead) ?? shots.at(-1)!;
  return Math.max(Math.ceil(from * FPS), Math.floor(Math.min(hitAt + AFTER_HIT, until - BEFORE_CUT) * FPS));
};
