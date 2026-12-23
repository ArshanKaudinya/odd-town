import { timedShots, type Production } from "./production.ts";
import { landsAfter } from "./journey.ts";
import { actedAt, shatters } from "./scene.ts";
import type { Act, BodyPart, Deed, Motion } from "./story-spec.ts";

export type SoundName = "grow" | "shrink" | "thud" | "whoosh" | "rise" | "pop" | "step" | "rattle" | "tap" | "smash";
export interface SoundEvent { readonly at: number; readonly sound: SoundName; readonly pitch: number }

/** The sound a thing makes, and how long after the hit word. */
const MOTION_SOUNDS: Partial<Record<Motion, readonly [sound: SoundName, delay: number]>> = {
  "pop-in": ["grow", 0], "drop-in": ["thud", 0], "slide-in": ["whoosh", -0.35], "tip-over": ["thud", 0.4], "fall-off": ["thud", 0.4],
  "fly-away": ["whoosh", 0], grow: ["grow", 0], shrink: ["shrink", 0], break: ["thud", 0], vanish: ["shrink", 0],
};

/** Movement big and sudden enough to be heard. */
const BEAT_SOUNDS: Partial<Record<BodyPart, readonly [sound: SoundName, least: number]>> = {
  tip: ["thud", 45], up: ["whoosh", 0.4], sideways: ["whoosh", 0.8], crouch: ["thud", 60], stretch: ["grow", 20], turn: ["whoosh", 90], tremble: ["rattle", 50],
  "near-arm-forward": ["whoosh", 80], "far-arm-forward": ["whoosh", 80], "near-arm-out": ["whoosh", 90], "far-arm-out": ["whoosh", 90],
};
/** What a deed sounds like as it happens. Whatever falls is also heard when it lands. */
const DEED_SOUNDS: Partial<Record<Deed, SoundName>> = { tap: "tap", "pick-up": "tap", "put-down": "tap", give: "pop", throw: "whoosh", eat: "tap", enter: "whoosh", leave: "whoosh", "jump-on": "whoosh", "jump-off": "whoosh" };
/** From a table top or a hand to the floor. */
const USUAL_FALL = 0.8;
const STEPS_AT_MOST = 6;
const LOUDEST_BEATS = 2;

export const soundEvents = (production: Production): SoundEvent[] => timedShots(production).flatMap(({ shot, line, from, until, hitAt }): SoundEvent[] => {
  if (shot.framing === "giant") return [{ at: from, sound: "rise", pitch: 1 }];
  const moving = shot.cast.some((m) => m.action === "run" || m.action === "walk-in");
  const changes = shot.cast.filter((m) => m.level !== m.levelAfter).map((m, i): SoundEvent =>
    ({ at: hitAt + i * 0.12, sound: m.levelAfter > m.level ? "grow" : "shrink", pitch: 0.8 + 0.2 * Math.abs(m.levelAfter) + i * 0.15 }));
  const motions = shot.exhibits.flatMap(({ motion }, i): SoundEvent[] => {
    const made = MOTION_SOUNDS[motion];
    return made ? [{ at: Math.min(until, Math.max(from, hitAt + made[1])) + i * 0.12, sound: made[0], pitch: 1 + i * 0.2 }] : [];
  });
  const falls = shot.cast.some((m) => m.action === "fall-over") ? [{ at: hitAt + 0.35, sound: "thud" as const, pitch: 0.8 }] : [];
  const spoken = shot.cast.some((m) => m.says) ? [{ at: from + 0.15, sound: "pop" as const, pitch: 1 }] : [];
  const { words } = production.timing.lines[line]!;
  const beats = shot.cast.flatMap((m) => m.beats ?? []);
  const startOf = (word: number) => (word <= shot.startWord ? from : words[Math.min(word, words.length - 1)]!.start);
  const heard = beats.flatMap(({ at, part, to, pace, repeats }): SoundEvent[] => {
    const made = BEAT_SOUNDS[part];
    const sudden = pace === "snap" || pace === "springy" || pace === "heavy";
    return made && sudden && !repeats && Math.abs(to) >= made[1] ? [{ at: startOf(at) + (pace === "heavy" ? 0.4 : 0), sound: made[0], pitch: 1.1 }] : [];
  }).filter(({ at }) => at < until).slice(0, LOUDEST_BEATS);
  const previous = new Map<string, number>();
  const deeds = [...(shot.acts ?? [])].sort((a, b) => a.at - b.at).flatMap(({ at, who, does, thing }: Act): SoundEvent[] => {
    const time = actedAt(does, startOf(at), from, previous.get(who));
    previous.set(who, time);
    const [made, landing] = [DEED_SOUNDS[does], landsAfter(does, USUAL_FALL)];
    return [
      ...(made ? [{ at: time, sound: made, pitch: 1 }] : []),
      ...(landing === undefined ? [] : [{ at: time + landing, sound: shatters(production.story, thing) || does === "smash" ? "smash" as const : "thud" as const, pitch: 1.2 }]),
    ];
  }).filter(({ at }) => at < until);
  const walking = beats.find(({ part, repeats }) => part === "near-leg" && repeats > 0);
  const steps = walking ? Array.from({ length: STEPS_AT_MOST }, (_, i): SoundEvent => ({ at: startOf(walking.at) + (i + 0.5) / (walking.repeats * 2), sound: "step", pitch: i % 2 ? 0.9 : 1 })).filter(({ at }) => at < until) : [];
  const landed = [...changes, ...motions, ...falls];
  return [
    ...(moving ? [{ at: from, sound: "whoosh" as const, pitch: 1 }] : []),
    ...spoken, ...landed, ...heard, ...deeds, ...steps,
    ...(shot.sticker && !landed.length ? [{ at: hitAt, sound: "thud" as const, pitch: 1 }] : []),
  ];
});
