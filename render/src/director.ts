/** Stages any valid story: who and what stands where, how they move, and what the camera sees. */
import { act, carrying, SEATED, spring, type Cue } from "./acting.ts";
import { BYSTANDERS } from "./bystanders.ts";
import { frameSubject, type Camera, type Subject } from "./camera.ts";
import { buildPlace, type PlaceDesign } from "./design/place.ts";
import { createThings, type ThingDesign } from "./design/thing.ts";
import { bodyUnder, copiesOf, copyReach, pileCount, pileSway } from "./effect.ts";
import { apply, clamp, compose, lerp, rotateY, rotateZ, scale, smooth, translate, type Transform } from "./geometry.ts";
import { move } from "./motion.ts";
import { armTransform, castRole, headCenter, headTop, headTransform, STANDING, type Build, type Physique, type Pose, type Role } from "./pose.ts";
import { timedShots, type Production, type TimedShot } from "./production.ts";
import type { CastMember, Exhibit, Mood } from "./story-spec.ts";

export interface Performer { readonly role: Role; readonly pose: Pose; readonly mood: Mood }
export interface StagedThing { readonly design: ThingDesign; readonly at: Transform; /** Seconds since it broke apart; 0 while whole. */ readonly broken: number }
/** One moment of a reel, before any style has drawn it. */
export interface Staged { readonly t: number; readonly camera: Camera; readonly place: PlaceDesign; readonly performers: readonly Performer[]; readonly things: readonly StagedThing[] }
type Company = Pick<Staged, "performers" | "things">;

const PERSONAL_SPACE = 0.3;
const HAND_SIZE = [0.32, 0.56] as const;
const EXHIBIT_SIZE = { withCast: [0.95, 2.9], alone: [1.5, 2.9], onTop: [0.45, 1.2] } as const;
const CROWD_SIZE = 3;
/** Tall enough to look over any row of houses, whoever it is. */
const GIANT_HEIGHT = 14.4;

interface Body { readonly headScale: number; readonly size: number; readonly y: number; readonly top: number; readonly headCenter: number; readonly halfWidth: number }
interface Spot { readonly x: number; readonly z: number; readonly yaw: number; readonly partner: -1 | 0 | 1 }
interface Stand { readonly design: ThingDesign; readonly size: number; readonly halfWidth: number; readonly top: number; readonly perch: number; readonly perchDepth: number }

const sizeWithin = ({ width, height }: ThingDesign, [least, most]: readonly [number, number]) => { const natural = Math.max(width, height); return clamp(natural, least, most) / natural; };

export const createDirector = (production: Production, physique: Physique) => {
  const { story, timing } = production;
  const things = createThings(story);
  const places = new Map(story.places.map((place) => [place.id, buildPlace(place, things)]));
  const roles = new Map([...story.characters, ...BYSTANDERS].map((character, i) => [character.id, castRole(physique, character, i + 1, things)]));
  const roleOf = (id: string) => roles.get(id)!;
  const shots = timedShots(production);
  const narratingAt = (t: number) => timing.lines.some((line) => t >= line.start && t <= line.end);

  const pileThing = (name: string, { headWidth }: Build) => { const design = things(name); return { design, size: Math.min((headWidth * 1.15) / design.width, 0.5 / design.height) }; };
  const bodyOf = ({ who, effect, pileOf }: CastMember, level: number): Body => {
    const { character, build } = roleOf(who);
    const under = bodyUnder(effect, level, physique);
    const size = under.size * character.height;
    const pile = effect === "pile" ? pileThing(pileOf, build) : undefined;
    return {
      headScale: under.headScale, size, y: under.y,
      top: under.y + size * (headTop(build, under.headScale) + (pile ? pileCount(effect, level) * pile.design.height * pile.size : 0)),
      headCenter: under.y + size * headCenter(build, under.headScale),
      halfWidth: size * Math.max(build.shoulder, (build.headWidth / 2) * under.headScale + 0.1),
    };
  };

  const standsFor = ({ exhibits, cast }: TimedShot["shot"]): Stand[] => {
    const stands: Stand[] = [];
    for (const { thing, onTop } of exhibits) {
      const design = things(thing);
      const base = onTop ? stands[0] : undefined;
      const size = sizeWithin(design, base ? EXHIBIT_SIZE.onTop : cast.length ? EXHIBIT_SIZE.withCast : EXHIBIT_SIZE.alone);
      const perch = base ? base.top : 0;
      stands.push({ design, size, perch, perchDepth: base ? base.design.depth * base.size : 0, halfWidth: (design.width * size) / 2, top: perch + design.height * size });
    }
    return stands;
  };

  /** The first of the cast and exhibits stands in the middle; the others stand beside it, with room for their biggest moment. */
  const spotsFor = (shot: TimedShot["shot"], stands: readonly Stand[], mirror: 1 | -1) => {
    const people = shot.cast.map((m) => Math.max(bodyOf(m, m.level).halfWidth, bodyOf(m, m.levelAfter).halfWidth));
    const onFloor = stands.filter((_, e) => !shot.exhibits[e]!.onTop);
    const widths = [...people, ...onFloor.map((s) => s.halfWidth)];
    const reached = { 1: widths[0]!, [-1]: widths[0]! };
    const spots = widths.map((halfWidth, i): Spot => {
      const alone = widths.length === 1;
      if (i === 0) return { x: 0, z: 0, yaw: alone ? 0.12 * mirror : widths.length === 2 ? 0.28 * mirror : 0, partner: alone ? 0 : mirror };
      const side = (i % 2 ? mirror : -mirror) as 1 | -1;
      const x = side * (reached[side] + halfWidth + PERSONAL_SPACE);
      reached[side] = Math.abs(x) + halfWidth;
      return { x, z: widths.length === 2 ? 0.12 : -0.35, yaw: -0.5 * side, partner: -side as 1 | -1 };
    });
    const floorSpots = spots.slice(people.length);
    return { cast: spots.slice(0, people.length), stands: stands.map((_, e) => floorSpots[shot.exhibits[e]!.onTop ? 0 : Math.min(e, floorSpots.length - 1)]!) };
  };
  type Spots = ReturnType<typeof spotsFor>;

  const subjectFor = ({ shot, hitAt }: TimedShot, stands: readonly Stand[], spots: Spots, t: number): Subject => {
    const settle = smooth((t - hitAt) / 0.45);
    const bodies = shot.cast.map((m) => bodyOf(m, lerp(m.level, m.levelAfter, settle)));
    const lead = bodies[0];
    const falling = shot.cast.some((m) => m.action === "fall-over");
    if (shot.framing === "close" && lead && !falling) {
      const half = lead.size * lead.headScale * roleOf(shot.cast[0]!.who).build.headHeight * 0.85;
      const lowered = SEATED.has(shot.cast[0]!.action) ? physique.hip * 0.78 * lead.size : 0;
      const center = lead.headCenter - lowered;
      return { x: 0, z: 0, top: clamp(lead.top - lowered, center + half, center + half * 3), bottom: center - half, halfWidth: lead.halfWidth * 0.85 };
    }
    const reach = shot.cast[0]?.effect === "copies" ? copyReach(lerp(shot.cast[0].level, shot.cast[0].levelAfter, settle)) : 0;
    const extents = [
      ...bodies.map((b, i) => ({ x: spots.cast[i]!.x, halfWidth: Math.max(b.halfWidth, shot.cast[i]!.action === "fall-over" ? b.top * 1.05 * settle : 0), top: b.top })),
      ...stands.map((s, i) => ({ x: spots.stands[i]!.x, halfWidth: s.halfWidth, top: s.top })),
    ];
    const left = Math.min(...extents.map((e) => e.x - e.halfWidth), -reach);
    const right = Math.max(...extents.map((e) => e.x + e.halfWidth), reach);
    const waist = stands.length || falling || !bodies.length ? 0 : Math.min(...bodies.map((b) => b.y + b.size * 0.5));
    return { x: (left + right) / 2, z: 0, top: Math.max(...extents.map((e) => e.top)), bottom: shot.framing === "medium" ? waist : 0, halfWidth: (right - left) / 2 };
  };

  /** A performer with whatever they hold and carry on their head. */
  const equipped = (member: Pick<CastMember, "who" | "mood" | "holds" | "effect" | "pileOf">, pose: Pose, level: number, t: number): Company => {
    const role = roleOf(member.who);
    const { build } = role;
    const carried: StagedThing[] = [];
    if (member.holds) {
      const design = things(member.holds);
      const size = pose.size * sizeWithin(design, HAND_SIZE);
      const hand = apply(armTransform(build, pose, 1), [0, -build.armLength, 0]);
      carried.push({ design, broken: 0, at: compose(translate(...hand), rotateY(pose.yaw), scale(size), translate(0, -design.height * 0.3, design.depth / 2 + 0.06 / size)) });
    }
    const count = pileCount(member.effect, level);
    if (count > 0) {
      const { design, size } = pileThing(member.pileOf, build);
      const head = headTransform(build, pose);
      const step = design.height * size;
      for (let i = 0; i < Math.ceil(count); i++) {
        const sway = pileSway(t, i);
        carried.push({ design, broken: 0, at: compose(head, translate(sway, build.headHeight * build.crown + 0.01 + i * step, 0), rotateZ(-sway * 0.5), rotateY(i ? i * 0.7 - (i % 2) * 0.4 : 0), scale(size * clamp(count - i, 0.01))) });
      }
    }
    return { performers: [{ role, pose, mood: member.mood }], things: carried };
  };
  const together = (companies: readonly Company[]): Company => ({ performers: companies.flatMap((c) => c.performers), things: companies.flatMap((c) => c.things) });

  const person = (member: CastMember, spot: Spot, cue: Omit<Cue, "partner" | "seed">): Company => {
    const { character, seed } = roleOf(member.who);
    const level = lerp(member.level, member.levelAfter, spring(cue.sinceHit));
    const reacting = member.level !== member.levelAfter && cue.sinceHit < 0;
    const mood = reacting ? "calm" : member.mood;
    const acting = act(member.action, mood, { ...cue, seed, partner: spot.partner });
    const under = bodyUnder(member.effect, level, physique);
    const size = under.size * character.height;
    const hover = under.y > 0 ? Math.sin(cue.t * 2.3 + seed) * 0.07 : 0;
    const sunk = SEATED.has(member.action) ? physique.hip * 0.78 * size : 0;
    const pose: Pose = {
      ...STANDING, ...acting, x: spot.x + (acting.x ?? 0), z: spot.z, y: under.y + hover - sunk + (acting.y ?? 0) * size, yaw: spot.yaw, headScale: under.headScale, size,
      ...(member.holds ? { rightArm: carrying(acting.rightArm ?? STANDING.rightArm) } : {}),
    };
    return together([pose, ...(member.effect === "copies" ? copiesOf(pose, level, cue.t) : [])].map((p) => equipped({ ...member, mood }, p, level, cue.t)));
  };

  const exhibit = ({ motion }: Exhibit, stand: Stand, { x, z, partner }: Spot, cue: Omit<Cue, "partner" | "seed">): StagedThing => {
    const { design, size, perch, perchDepth } = stand;
    const side = partner === 0 ? 1 : (-partner as 1 | -1);
    const movement = move(motion, { ...cue, perch, perchDepth, side, height: design.height * size });
    return {
      design, broken: movement.broken,
      at: compose(translate(x + movement.x, perch + movement.y, z + movement.z - Math.max(0, ((perchDepth || design.depth * size) / 2) - 0.35)), rotateY(movement.yaw + (perch ? 0 : x === 0 ? 0.22 : -0.16 * Math.sign(x))), rotateZ(movement.roll), scale(size * movement.scale)),
    };
  };

  const idle = (who: string, mood: Mood, pose: Pose, t: number) => equipped({ who, mood, holds: "", effect: "none", pileOf: "" }, pose, 0, t);
  /** Passers-by stroll along the lane behind the cast. */
  const crowd = ({ shot, from, index }: TimedShot, place: PlaceDesign, indoors: boolean, t: number): Company => together(shot.crowd ? Array.from({ length: CROWD_SIZE }, (_, i) => {
    const { character } = roleOf(BYSTANDERS[(index + i) % BYSTANDERS.length]!.id);
    const side = (i + index) % 2 ? 1 : -1;
    const strolling = act(indoors ? "stand" : "walk", "happy", { t: t + i, since: 0, sinceHit: 0, narrating: false, seed: i + 3, partner: 0 });
    const x = side * (2 + i * 0.8) - (indoors ? 0 : side * (t - from) * 0.5);
    return idle(character.id, "happy", { ...STANDING, ...strolling, x, z: place.lane - (i % 2) * 0.25, yaw: indoors ? -side * 0.4 : -side * 1.3, size: character.height }, t);
  }) : []);

  /** The lead towers over the place while others look up. */
  const giant = ({ shot, from, hitAt }: TimedShot, place: PlaceDesign, t: number, progress: number) => {
    const lead = shot.cast[0]!;
    const { seed, build } = roleOf(lead.who);
    const fullSize = GIANT_HEIGHT / (build.neck + build.headHeight);
    const rise = spring((t - from) * 0.42);
    const acting = act(lead.action, lead.mood, { t, since: t - from, sinceHit: t - hitAt, narrating: narratingAt(t), seed, partner: 0 });
    const pose: Pose = {
      ...STANDING, ...acting, x: 0, y: 0, z: place.giantAt, size: fullSize * lerp(0.36, 1, rise), headPitch: 0.16, headRoll: (acting.headRoll ?? 0) * 0.5,
      expression: { ...acting.expression, gaze: [Math.sin(t * 1.6) * 0.5, -0.8] },
    };
    const onlookers = [...shot.cast.slice(1).map((m) => m.who), ...BYSTANDERS.map(({ id }) => id)].slice(0, 2).map((who, i) => {
      const body = act(i ? "panic" : "point", "shocked", { t, since: t - from, sinceHit: 0, narrating: false, seed: i, partner: 0 });
      return idle(who, "shocked", { ...STANDING, ...body, x: i ? 1.35 : -1.25, z: i ? 0.9 : 1.6, yaw: Math.PI + (i ? 0.3 : -0.25), headPitch: -0.3, size: roleOf(who).character.height }, t);
    });
    const camera: Camera = { eye: [0.4, 1.35, lerp(6.6, 7.6, smooth(progress))], target: [0, 6, -9], fovDegrees: 58, roll: Math.exp(-3 * (t - from)) * Math.sin(t * 40) * 0.012 };
    return { camera, ...together([equipped(lead, pose, lead.levelAfter, t), ...onlookers]) };
  };

  const stage = (timed: TimedShot, t: number, progress: number): Company & { readonly camera: Camera } => {
    const { shot, index, from, hitAt } = timed;
    const place = places.get(shot.place)!;
    if (shot.framing === "giant") return giant(timed, place, t, progress);
    const stands = standsFor(shot);
    const spots = spotsFor(shot, stands, index % 2 ? -1 : 1);
    const cue = { t, since: t - from, sinceHit: t - hitAt, narrating: narratingAt(t) };
    const { indoors } = story.places.find(({ id }) => id === shot.place)!;
    return {
      camera: frameSubject(shot.framing, subjectFor(timed, stands, spots, t), index, progress),
      ...together([
        ...shot.cast.map((m, i) => person(m, spots.cast[i]!, cue)),
        { performers: [], things: shot.exhibits.map((e, i) => exhibit(e, stands[i]!, spots.stands[i]!, cue)) },
        crowd(timed, place, indoors, t),
      ]),
    };
  };

  /** Characters may hold a pose while the camera keeps gliding, as in stop motion. */
  const stageAt = (t: number, poseTime = t): Staged => {
    const timed = shots.findLast((s) => t >= s.from) ?? shots[0]!;
    const progress = clamp((t - timed.from) / (timed.until - timed.from));
    const { performers, things: staged } = stage(timed, Math.max(poseTime, timed.from), progress);
    return { t, place: places.get(timed.shot.place)!, camera: stage(timed, t, progress).camera, performers, things: staged };
  };
  return { shots, stageAt };
};
export type Director = ReturnType<typeof createDirector>;
