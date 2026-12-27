/** What is let off with things from the shop: where it flies, and whom it hits. Everybody works it out for themselves from what others are seen to do. */
import { chanceFor } from "../src/chance.ts";
import { BEAM, beamAt, type Doorway } from "../src/contraptions.ts";
import type { Gesture } from "../src/footing.ts";
import type { BelongingId } from "../src/shop.ts";
import type { Effect3 } from "../world/effects.ts";

export interface User { readonly id: string; readonly nth: number; readonly toy: BelongingId; /** Seconds since they began. */ readonly since: number; readonly x: number; readonly y: number; readonly z: number; readonly heading: number; /** Times as tall as somebody of height 1. */ readonly size?: number }
export interface Bystander { readonly id: string; readonly x: number; readonly y: number; readonly z: number }
export type LetOff = "confetti" | "bubbles" | "jet" | "fireworks" | "splash" | "crumbs" | "poof" | "beam" | "glint" | "magnet" | "sheep" | "wave-back" | Doorway;
interface Shot { readonly key: string; readonly burst: LetOff; readonly at: Effect3["at"]; readonly heading: number; readonly size?: number; readonly began: number }

/** Seconds until it goes off, and in metres ahead of, above and to the left of whoever has it. */
interface GoingOff { readonly burst: LetOff; readonly after: number; readonly ahead: number; readonly up: number; readonly aside?: number; /** It stays with them wherever they go. */ readonly isHeld?: boolean }
const GOES_OFF: Readonly<Partial<Record<BelongingId, readonly GoingOff[]>>> = {
  "confetti-popper": [{ burst: "confetti", after: 0.35, ahead: 0.6, up: 1.3 }], "bubble-wand": [{ burst: "bubbles", after: 0.3, ahead: 0.55, up: 1.5 }],
  "water-pistol": [{ burst: "jet", after: 0.15, ahead: 0.6, up: 1.15 }], "pocket-fireworks": [{ burst: "fireworks", after: 0.4, ahead: 0.5, up: 1.4 }],
  biscuits: [{ burst: "crumbs", after: 0.4, ahead: 0.45, up: 1.35 }, { burst: "poof", after: 0.9, ahead: 0, up: 0.8 }],
  "pocket-lighthouse": [{ burst: "beam", after: 0.2, ahead: 0.46, up: BEAM.up, aside: 0.17, isHeld: true }], "sock-magnet": [{ burst: "magnet", after: 0.1, ahead: 0.46, up: 1.3, aside: 0.17, isHeld: true }],
  "spare-sheep": [{ burst: "sheep", after: 0.5, ahead: 0, up: 0 }],
  "pocket-door": [{ burst: "door", after: 0.35, ahead: 0, up: 0 }], "other-glove": [{ burst: "wave-back", after: 0.9, ahead: 0, up: 1.7, aside: 1.5 }],
};
const placeOf = ({ x, y, z, heading, size = 1 }: Pick<User, "x" | "y" | "z" | "heading" | "size">, { ahead, up, aside = 0 }: Pick<GoingOff, "ahead" | "up" | "aside">): Effect3["at"] =>
  [x + (Math.sin(heading) * ahead + Math.cos(heading) * aside) * size, y + up * size, z + (Math.cos(heading) * ahead - Math.sin(heading) * aside) * size];
/** Metres, and seconds after the shot. */
const JET = { from: 0.4, reaches: 6, wide: 0.95, high: 1.6, hits: [0.25, 0.8] } as const;
const [REMEMBERED, SHIVERS_FOR] = [8, 2];
const CRIES = ["Brr!", "My good hat!", "I had just dried!", "Right in the ear!", "Oh, you!", "That is cold!"] as const;
/** Metres from the lamp to the closest who are lit up, how much wider than the beam somebody is, and seconds until it comes by again. */
const LIT = { from: 0.8, wide: 0.2, again: 1 } as const;
const FACE_UP = 1.5;
const seenFrom = (x: number, z: number, heading: number, one: Bystander) => { const [dx, dz] = [one.x - x, one.z - z]; return { ahead: dx * Math.sin(heading) + dz * Math.cos(heading), aside: Math.abs(dx * Math.cos(heading) - dz * Math.sin(heading)) }; };
/** How far ahead somebody is, if they are in the way. */
const inTheWay = ({ x, y, z, heading }: User, one: Bystander): number | undefined => {
  const { ahead, aside } = seenFrom(x, z, heading, one);
  return ahead > JET.from && ahead < JET.reaches && aside < JET.wide && Math.abs(one.y - y) < JET.high ? ahead : undefined;
};

export const createToys = (onLetOff: (what: LetOff, at: { readonly x: number; readonly z: number }) => void = () => {}) => {
  let shots: readonly Shot[] = [];
  const letOff = (shot: Shot) => { shots = [...shots, shot]; onLetOff(shot.burst, { x: shot.at[0], z: shot.at[2] }); };
  const soaked = new Map<string, number>();
  /** Whoever stands in the way of a jet is wet. */
  const squirt = (key: string, user: User, others: readonly Bystander[], into: number, time: number) => {
    const hit = others.flatMap((one) => { const ahead = inTheWay(user, one); return ahead === undefined ? [] : [{ one, ahead }]; }).toSorted((a, b) => a.ahead - b.ahead)[0];
    if (hit && into >= JET.hits[0] && into <= JET.hits[1] && !soaked.has(hit.one.id)) {
      const { one } = hit;
      soaked.set(one.id, time);
      letOff({ key: `${one.id}-soaked-${key}`, burst: "splash", at: [one.x, one.y + 0.9, one.z], heading: user.heading, began: time });
    }
    return hit && hit.ahead / JET.reaches;
  };
  /** Whoever the beam of a lighthouse passes over shines for a moment, every time it comes round. */
  const lightUp = ({ key, at: [x, , z], heading, size = 1, began }: Shot, others: readonly Bystander[], y: number, time: number) => {
    if (time - began >= BEAM.lasts) return;
    const now = beamAt(heading, time - began).heading;
    for (const one of others) {
      const { ahead, aside } = seenFrom(x, z, now, one);
      const isLit = ahead > LIT.from * size && ahead < BEAM.reaches * size && aside < (ahead / BEAM.reaches) * BEAM.wide + LIT.wide && Math.abs(one.y - y) < JET.high;
      const litKey = `${one.id}-lit-${key}`;
      if (isLit && !shots.some((shot) => shot.key.startsWith(litKey) && time - shot.began < LIT.again)) letOff({ key: `${litKey}-${time}`, burst: "glint", at: [one.x, one.y + FACE_UP, one.z], heading: now, began: time });
    }
  };
  return {
    follow: (time: number, users: readonly User[], bystanders: readonly Bystander[]) => {
      shots = shots.filter(({ began }) => time - began < REMEMBERED);
      for (const [id, at] of soaked) if (time - at > SHIVERS_FOR) soaked.delete(id);
      for (const user of users) for (const [i, how] of (GOES_OFF[user.toy] ?? []).entries()) {
        const { id, nth, toy, since, heading, size } = user;
        const [key, into] = [`${id}-${toy}-${nth}-${i}`, since - how.after];
        if (into < 0 || into > REMEMBERED) continue;
        const others = bystanders.filter((one) => one.id !== id);
        const reached = how.burst === "jet" ? squirt(key, user, others, into, time) : undefined;
        const before = shots.find((one) => one.key === key);
        if (!before && into < 1) letOff({ key, burst: how.burst, at: placeOf(user, how), heading, size: reached ?? size, began: time - into });
        if (!before || !how.isHeld) continue;
        const held = { ...before, at: placeOf(user, how) };
        shots = shots.map((one) => (one === before ? held : one));
        if (how.burst === "beam") lightUp(held, others, user.y, time);
      }
    },
    /** Out of a small door: it stands around them for a moment, and leaves them there. */
    arrive: ({ id, nth, x, y, z, heading, size }: Omit<User, "toy" | "since">, time: number) => {
      const key = `${id}-arrives-${nth}`;
      if (!shots.some((one) => one.key === key)) letOff({ key, burst: "door-out", at: [x, y, z], heading, size, began: time });
    },
    /** What somebody does who has just been soaked, and for how long they have been doing it. */
    shivering: (id: string, time: number): { readonly gesture: Gesture; readonly since: number } | undefined => {
      const at = soaked.get(id);
      return at === undefined ? undefined : { gesture: { label: "Soaked", seconds: SHIVERS_FOR, mood: "shocked", move: "shiver", says: chanceFor("soaked", id, Math.floor(at)).pick(CRIES) }, since: time - at };
    },
    effects: (time: number): readonly Effect3[] => shots.map(({ key, burst, at, heading, size, began }) => ({ key, burst, at, heading, size, since: time - began })),
  };
};
