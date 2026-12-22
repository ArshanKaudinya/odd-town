/** The person behind the camera: how steady their hand is and how they react depends on whose shot it is. */
import type { Camera } from "../../camera.ts";
import { add, lerpVec, noise, smooth, sub, scaleVec, type Vec3 } from "../../geometry.ts";
import type { Moment } from "../../manner.ts";
import type { Mood } from "../../story-spec.ts";
import { sinceImpact } from "./impact.ts";
import { click, clicks, ring, swell, wave } from "./rhythm.ts";

/** How far the camera is moved: `closer` as a share of the distance, the rest in radians, or in distances for `across` and `up`. */
interface Move { readonly closer?: number; readonly across?: number; readonly up?: number; readonly roll?: number }
interface Hand { /** While the mood lasts. */ readonly holding: (felt: number, t: number, progress: number) => Move; /** As the mood takes over on the hit word. */ readonly catching: (felt: number) => Move }
const STILL = (): Move => ({});

const HANDS: Record<Mood, Hand> = {
  happy: { holding: (_, t) => ({ across: 0.006 * wave(t, 0.3), up: 0.004 * wave(t, 0.43) }), catching: (felt) => ({ up: 0.012 * ring(felt, 3, 6) }) },
  calm: { holding: STILL, catching: STILL },
  delighted: { holding: (_, t) => ({ up: 0.008 * Math.abs(wave(t, 0.8)), roll: 0.012 * wave(t, 0.4) }), catching: (felt) => ({ closer: 0.09 * swell(felt, 0, 0.14, 0.6), roll: 0.05 * ring(felt, 2.4, 4) }) },
  proud: { holding: (_, __, progress) => ({ up: -0.05 * smooth(progress) }), catching: (felt) => ({ closer: -0.06 * smooth(felt / 0.9) }) },
  sly: { holding: (_, __, progress) => ({ roll: 0.07 * smooth(progress), closer: 0.06 * smooth(progress) }), catching: (felt) => ({ roll: 0.05 * smooth(felt / 1.1) }) },
  shocked: { holding: STILL, catching: (felt) => ({ closer: 0.2 * click(felt - 0.05, 0.2), roll: 0.016 * ring(felt - 0.1, 8, 8) }) },
  worried: { holding: (_, t) => ({ across: 0.009 * clicks(t, 0.6, 3, 0.7), up: 0.006 * clicks(t, 0.8, 8, 0.7) }), catching: (felt) => ({ closer: 0.08 * smooth(felt / 1.4) }) },
  scared: { holding: (_, t) => ({ across: 0.008 * wave(t, 1.7) + 0.004 * wave(t, 4.1), up: 0.006 * wave(t, 2.3), roll: 0.012 * wave(t, 1.1) }), catching: (felt) => ({ closer: -0.14 * click(felt, 0.35), roll: 0.03 * ring(felt, 5, 5) }) },
  sad: { holding: (_, __, progress) => ({ closer: -0.1 * smooth(progress), up: 0.012 * smooth(progress) }), catching: STILL },
  angry: { holding: (felt, t) => ({ closer: 0.05 * smooth(felt / 1.6), across: 0.003 * wave(t, 7), up: 0.003 * wave(t, 9.3) }), catching: (felt) => ({ closer: 0.1 * click(felt, 0.16), up: 0.03 * ring(felt, 7, 7) }) },
  tired: { holding: (_, t) => ({ up: -0.014 * smooth((t % 3.7) / 3) * (1 - smooth(((t % 3.7) - 3.2) / 0.2)), roll: 0.022 * wave(t, 0.13) }), catching: STILL },
};

const LOWEST_EYE = 0.25;
/** A block head is wide: any nearer, and a tilt pushes its face out of the picture. */
const NEAREST = 1.08;
export const operated = (camera: Camera, { t, since, sinceHit, progress, shot, shotIndex }: Moment): Camera => {
  const [lead] = shot.cast;
  const impact = sinceImpact(shot, sinceHit);
  const moves: Move[] = [];
  if (lead) {
    const later = lead.moodAfter && sinceHit >= 0 ? lead.moodAfter : undefined;
    const taken = later ? smooth(sinceHit / 0.4) : 0;
    const steadied = (move: Move, share: number): Move => ({ closer: (move.closer ?? 0) * share, across: (move.across ?? 0) * share, up: (move.up ?? 0) * share, roll: (move.roll ?? 0) * share });
    moves.push(steadied(HANDS[lead.mood].holding(since, t, progress), 1 - taken));
    if (later) moves.push(steadied(HANDS[later].holding(sinceHit, t, progress), taken), HANDS[later].catching(sinceHit));
  }
  if (impact !== undefined) moves.push({ up: -0.035 * ring(impact, 6, 6), roll: 0.02 * ring(impact - 0.03, 5, 6) });
  const total = (key: keyof Move) => moves.reduce((sum, move) => sum + (move[key] ?? 0), 0);
  const tilting = noise(shotIndex + 0.5) > 0.5 ? 1 : -1;
  const { eye, target } = camera;
  const away = sub(eye, target);
  const distance = Math.hypot(...away);
  const closer = 1 - Math.max(NEAREST, distance * (1 - total("closer"))) / distance;
  const flat = Math.hypot(away[0], away[2]) || 1;
  const slide: Vec3 = add(scaleVec([away[2] / flat, 0, -away[0] / flat], total("across") * distance), [0, total("up") * distance, 0]);
  const [x, y, z] = add(lerpVec(eye, target, closer), slide);
  return { ...camera, eye: [x, Math.max(Math.min(LOWEST_EYE, eye[1]), y), z], target: add(target, scaleVec(slide, 0.6)), roll: camera.roll + tilting * total("roll") };
};
