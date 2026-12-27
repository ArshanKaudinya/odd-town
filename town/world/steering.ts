/** Who has the camera: the director, somebody who is followed, or a hand. It changes from one to the next without a jump, and a hand always wins. */
import { createFollower, DOWN_THE_SLIDE, type Camera, type Followed, type Watching } from "./camera.ts";
import type { Controls, Held, Spot } from "./controls.ts";
import type { Shot } from "./directing.ts";

/** Between two shots the camera walks up to what is near, and cuts to what is further away than this. */
const [CUTS_FROM, CUTS_FROM_TURN] = [15, 0.8];
const [CALM, WITH_SOMEBODY, WITH_A_FLIER, BY_HAND] = [2.2, 4, 7, 14];
/** What a key does in a second: for each metre away, in radians, and how many times closer. */
const KEYS = { slides: 0.8, turns: 1.7, tilts: 0.9, zooms: 3.2 } as const;
/** How fast a held key gets going, and stops again. */
const KEYS_EASE = 9;
type Eased = Omit<Held, "runs">;
const NOTHING_HELD: Eased = { across: 0, back: 0, round: 0, up: 0, closer: 0 };
/** From where somewhere new is looked at. */
const [LOOKS_AT, LOOKS_DOWN] = [1.6, 0.34];
const [CLOSER_ON_TWO_PRESSES, CLOSE_ENOUGH] = [0.45, 9];

interface Place { readonly x: number; readonly z: number }
type Hand = Pick<Controls, "touch" | "letGo" | "goesRound" | "drag" | "turn" | "pinch">;
export const createSteering = (camera: Camera, { still, onWatching }: { readonly still: boolean; readonly onWatching: (watching: Watching) => void }) => {
  let watching: Watching = { kind: "action" };
  const follower = createFollower();
  /** The middle of the map. */
  let mapped = 0;
  let steady = NOTHING_HELD;
  const isSame = (next: Watching) => next.kind === watching.kind && (next.kind !== "person" || (watching.kind === "person" && next.who === watching.who));
  const change = (next: Watching) => { if (isSame(next)) return; watching = next; onWatching(next); };
  const isFollowing = () => watching.kind === "person";
  const watch = (next: Watching) => {
    if (next.kind === "free") { if (!isSame(next)) camera.takeOver(); }
    else if (next.kind !== "action" || !isSame(next)) {
      camera.depart(!still);
      if (next.kind === "person") camera.aim(follower.begin(camera.now().yaw));
      if (next.kind === "map") mapped = camera.now().z;
    }
    change(next);
  };
  const take = () => { if (watching.kind !== "free" || camera.isTravelling()) camera.takeOver(); change({ kind: "free" }); };
  const zoom = (by: number, from?: Spot, to?: Spot) => { if (isFollowing()) follower.zoom(by, camera.furthest()); else { take(); camera.zoom(by, from, to); } };
  const turn = (yaw: number, pitch: number) => { if (isFollowing()) follower.choose(pitch !== 0); else take(); camera.turn(yaw, pitch); };
  const goTo = ({ x, z }: Place, distance: number, pitch = LOOKS_DOWN, yaw = 0) => { camera.depart(!still); change({ kind: "free" }); camera.aim({ x, y: LOOKS_AT, z, distance, pitch, yaw }); };
  const hand: Hand = {
    touch: camera.grasp, letGo: camera.letGo, goesRound: isFollowing, turn,
    drag: (from, to) => { take(); camera.drag(from, to); },
    pinch: (by, angle, from, to) => {
      if (isFollowing()) { if (angle) follower.choose(false); camera.twist(angle); } else { take(); camera.twist(angle, from); }
      zoom(by, from, to);
    },
  };
  return {
    hand, watch, goTo, zoom, isFollowing, watching: () => watching,
    /** To what was pressed twice. */
    comeCloser: (place: Place) => { const { distance, yaw, pitch } = camera.now(); goTo(place, Math.max(Math.min(distance, CLOSE_ENOUGH), distance * CLOSER_ON_TWO_PRESSES), Math.min(pitch, 0.5), yaw); },
    /** Moves the view for the next picture. */
    byKeys: (held: Held, seconds: number) => {
      const k = 1 - Math.exp(-seconds * KEYS_EASE);
      const eased = (way: keyof Eased) => { const by = steady[way] + (held[way] - steady[way]) * k; return Math.abs(by) < 0.01 && !held[way] ? 0 : by; };
      steady = { across: eased("across"), back: eased("back"), round: eased("round"), up: eased("up"), closer: eased("closer") };
      const { across, back, round, up, closer } = steady;
      const [aside, tilted] = isFollowing() ? [round + across, up - back] : [round, up];
      if (aside || tilted) turn(-aside * KEYS.turns * seconds, tilted * KEYS.tilts * seconds);
      if ((across || back) && !isFollowing()) { take(); camera.slide(across * KEYS.slides * seconds, back * KEYS.slides * seconds); }
      if (closer) zoom(KEYS.zooms ** (-closer * seconds));
    },
    film: ({ aim, eagerness }: Shot, seconds: number) => {
      const from = camera.wanted();
      const turned = Math.abs(Math.sin((aim.yaw - from.yaw) / 2)) * 2;
      if (Math.hypot(aim.x - from.x, aim.z - from.z) > CUTS_FROM || turned > CUTS_FROM_TURN) camera.depart(camera.isTravelling());
      camera.aim(aim);
      camera.move(seconds, eagerness);
    },
    /** `isClear` tells whether the camera can stand there without a house around it. */
    follow: (somebody: Followed, seconds: number, isClear?: (place: Place) => boolean) => {
      const eagerness = somebody.isFlying ? WITH_A_FLIER : WITH_SOMEBODY;
      camera.goAloft(somebody.isFlying);
      if (somebody.isSliding) camera.lookDown(DOWN_THE_SLIDE);
      const { yaw, pitch } = camera.wanted();
      camera.aim(follower.next(somebody, { frame: camera.frame(), yaw, pitch, seconds, still, eagerness, isClear }));
      camera.move(seconds, eagerness, BY_HAND);
    },
    overlook: (seconds: number) => { camera.aim(camera.overTown(mapped)); camera.move(seconds, CALM); },
    glide: (seconds: number) => camera.move(seconds, BY_HAND),
  };
};
