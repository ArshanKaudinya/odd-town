/** What is let off with things from the shop: where it flies, and whom it hits. Everybody works it out for themselves from what others are seen to do. */
import { chanceFor } from "../src/chance.ts";
import type { Gesture } from "../src/footing.ts";
import type { BelongingId } from "../src/shop.ts";
import type { Effect3 } from "../world/effects.ts";

export interface User { readonly id: string; readonly nth: number; readonly toy: BelongingId; /** Seconds since they began. */ readonly since: number; readonly x: number; readonly y: number; readonly z: number; readonly heading: number }
export interface Bystander { readonly id: string; readonly x: number; readonly y: number; readonly z: number }
export type LetOff = "confetti" | "bubbles" | "jet" | "fireworks" | "splash";
interface Shot { readonly key: string; readonly burst: LetOff; readonly at: Effect3["at"]; readonly heading: number; readonly size?: number; readonly began: number }

/** Seconds until it goes off, and in metres ahead of and above whoever has it. */
const GOES_OFF: Readonly<Partial<Record<BelongingId, { readonly burst: LetOff; readonly after: number; readonly ahead: number; readonly up: number }>>> = {
  "confetti-popper": { burst: "confetti", after: 0.35, ahead: 0.6, up: 1.3 }, "bubble-wand": { burst: "bubbles", after: 0.3, ahead: 0.55, up: 1.5 },
  "water-pistol": { burst: "jet", after: 0.15, ahead: 0.6, up: 1.15 }, "pocket-fireworks": { burst: "fireworks", after: 0.4, ahead: 0.5, up: 1.4 },
};
/** Metres, and seconds after the shot. */
const JET = { from: 0.4, reaches: 6, wide: 0.95, high: 1.6, hits: [0.25, 0.8] } as const;
const [REMEMBERED, SHIVERS_FOR] = [8, 2];
const CRIES = ["Brr!", "My good hat!", "I had just dried!", "Right in the ear!", "Oh, you!", "That is cold!"] as const;
/** How far ahead somebody is, if they are in the way. */
const inTheWay = ({ x, y, z, heading }: User, one: Bystander): number | undefined => {
  const [dx, dz] = [one.x - x, one.z - z];
  const [ahead, aside] = [dx * Math.sin(heading) + dz * Math.cos(heading), Math.abs(dx * Math.cos(heading) - dz * Math.sin(heading))];
  return ahead > JET.from && ahead < JET.reaches && aside < JET.wide && Math.abs(one.y - y) < JET.high ? ahead : undefined;
};

export const createToys = (onLetOff: (what: LetOff, at: { readonly x: number; readonly z: number }) => void = () => {}) => {
  let shots: readonly Shot[] = [];
  const letOff = (shot: Shot) => { shots = [...shots, shot]; onLetOff(shot.burst, { x: shot.at[0], z: shot.at[2] }); };
  const soaked = new Map<string, number>();
  return {
    follow: (time: number, users: readonly User[], bystanders: readonly Bystander[]) => {
      shots = shots.filter(({ began }) => time - began < REMEMBERED);
      for (const [id, at] of soaked) if (time - at > SHIVERS_FOR) soaked.delete(id);
      for (const user of users) {
        const { id, nth, toy, since, x, y, z, heading } = user;
        const [key, how] = [`${id}-${toy}-${nth}`, GOES_OFF[toy]];
        if (!how || since < how.after) continue;
        const into = since - how.after;
        const hit = toy === "water-pistol" ? bystanders.filter(({ id: other }) => other !== id).flatMap((one) => { const ahead = inTheWay(user, one); return ahead === undefined ? [] : [{ one, ahead }]; }).toSorted((a, b) => a.ahead - b.ahead)[0] : undefined;
        if (into < 1 && !shots.some((one) => one.key === key)) letOff({ key, burst: how.burst, at: [x + Math.sin(heading) * how.ahead, y + how.up, z + Math.cos(heading) * how.ahead], heading, ...(hit && { size: hit.ahead / JET.reaches }), began: time - into });
        if (!hit || into < JET.hits[0] || into > JET.hits[1] || soaked.has(hit.one.id)) continue;
        const { one } = hit;
        soaked.set(one.id, time);
        letOff({ key: `${one.id}-soaked-${key}`, burst: "splash", at: [one.x, one.y + 0.9, one.z], heading, began: time });
      }
    },
    /** What somebody does who has just been soaked, and for how long they have been doing it. */
    shivering: (id: string, time: number): { readonly gesture: Gesture; readonly since: number } | undefined => {
      const at = soaked.get(id);
      return at === undefined ? undefined : { gesture: { label: "Soaked", seconds: SHIVERS_FOR, mood: "shocked", move: "shiver", says: chanceFor("soaked", id, Math.floor(at)).pick(CRIES) }, since: time - at };
    },
    effects: (time: number): readonly Effect3[] => shots.map(({ key, burst, at, heading, size, began }) => ({ key, burst, at, heading, size, since: time - began })),
  };
};
