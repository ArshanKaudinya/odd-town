import { timedShots, type Production } from "./production.ts";
import type { Motion } from "./story-spec.ts";

export type SoundName = "grow" | "shrink" | "thud" | "whoosh" | "rise";
export interface SoundEvent { readonly at: number; readonly sound: SoundName; readonly pitch: number }

/** The sound a thing makes, and how long after the hit word. */
const MOTION_SOUNDS: Partial<Record<Motion, readonly [sound: SoundName, delay: number]>> = {
  "pop-in": ["grow", 0], "drop-in": ["thud", 0], "slide-in": ["whoosh", -0.35], "tip-over": ["thud", 0.4], "fall-off": ["thud", 0.4],
  "fly-away": ["whoosh", 0], grow: ["grow", 0], shrink: ["shrink", 0], break: ["thud", 0], vanish: ["shrink", 0],
};

export const soundEvents = (production: Production): SoundEvent[] => timedShots(production).flatMap(({ shot, from, until, hitAt }): SoundEvent[] => {
  if (shot.framing === "giant") return [{ at: from, sound: "rise", pitch: 1 }];
  const moving = shot.cast.some((m) => m.action === "run" || m.action === "walk-in");
  const changes = shot.cast.filter((m) => m.level !== m.levelAfter).map((m, i): SoundEvent =>
    ({ at: hitAt + i * 0.12, sound: m.levelAfter > m.level ? "grow" : "shrink", pitch: 0.8 + 0.2 * Math.abs(m.levelAfter) + i * 0.15 }));
  const motions = shot.exhibits.flatMap(({ motion }, i): SoundEvent[] => {
    const made = MOTION_SOUNDS[motion];
    return made ? [{ at: Math.min(until, Math.max(from, hitAt + made[1])) + i * 0.12, sound: made[0], pitch: 1 + i * 0.2 }] : [];
  });
  const falls = shot.cast.some((m) => m.action === "fall-over") ? [{ at: hitAt + 0.35, sound: "thud" as const, pitch: 0.8 }] : [];
  const landed = [...changes, ...motions, ...falls];
  return [
    ...(moving ? [{ at: from, sound: "whoosh" as const, pitch: 1 }] : []),
    ...landed,
    ...(shot.sticker && !landed.length ? [{ at: hitAt, sound: "thud" as const, pitch: 1 }] : []),
  ];
});
