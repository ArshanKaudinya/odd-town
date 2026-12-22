/** Stages any valid story: who and what stands where, how they move, and what the camera sees. */
import { act, carrying, chatter, SEATED, spring, type Cue } from "./acting.ts";
import { partAt } from "./beats.ts";
import { BYSTANDERS } from "./bystanders.ts";
import { frameSubject, keepingInSight, steered, type Camera, type Head, type Subject } from "./camera.ts";
import { buildPlace, type PlaceDesign } from "./design/place.ts";
import { createThings, type ThingDesign } from "./design/thing.ts";
import type { Speech } from "./speech.ts";
import { bodyUnder, copiesOf, copyReach, pileCount, pileSway } from "./effect.ts";
import { apply, clamp, compose, lerp, rotateY, rotateZ, scale, smooth, translate, type Transform } from "./geometry.ts";
import type { Manner, Moment } from "./manner.ts";
import { move } from "./motion.ts";
import { castRole, handAt, headCenter, headTop, headTransform, STANDING, type Build, type Physique, type Pose, type Role } from "./pose.ts";
import { timedShots, type Production, type TimedShot } from "./production.ts";
import type { Beat, BodyPart, CastMember, Exhibit, Mood, Motion, ThingPart } from "./story-spec.ts";

export interface Performer { readonly role: Role; readonly pose: Pose; readonly mood: Mood }
export interface StagedThing { readonly design: ThingDesign; readonly at: Transform; /** Seconds since it broke apart; 0 while whole. */ readonly broken: number }
/** One moment of a reel, before any style has drawn it. */
export interface Staged { readonly t: number; readonly camera: Camera; readonly place: PlaceDesign; readonly performers: readonly Performer[]; readonly things: readonly StagedThing[]; readonly speech?: Speech }
type Company = Pick<Staged, "performers" | "things" | "speech">;

const PERSONAL_SPACE = 0.14;
/** A bubble waits for the cut to settle. While it is new, its speaker's mouth moves. */
const SPEECH_DELAY = 0.15;
const SPEAKING_SECONDS = 1.3;
const HAND_SIZE = [0.32, 0.56] as const;
const EXHIBIT_SIZE = { withCast: [0.9, 2.6], alone: [1.5, 2.9], onTop: [0.45, 1.2] } as const;
const CROWD_SIZE = 3;
/** Tall enough to look over any row of houses, whoever it is. */
const GIANT_HEIGHT = 14.4;

type StagedCue = Omit<Cue, "partner" | "seed"> & { readonly sinceWord: (word: number) => number; readonly moment: Moment };

const DEGREES = Math.PI / 180;
/** Beats this far over count as lying down, so the camera makes room. */
const TIPPED_OVER = 60;
const fallsOver = ({ action, beats = [] }: CastMember) => action === "fall-over" || beats.some(({ part, to }) => part === "tip" && Math.abs(to) >= TIPPED_OVER);
const trembling = (t: number, amount: number, seed: number) => Math.sin(t * 47 + seed) * 0.03 * amount;
const biggest = ({ beats = [] }: { readonly beats?: readonly Beat<string>[] }) => Math.max(1, ...beats.filter(({ part }) => part === "size").map(({ to }) => to / 100));

/** Plays a member's own beats over the pose their action gives them. */
const choreographed = (pose: Pose, { beats = [] }: CastMember, partner: Spot["partner"], { t, sinceWord }: StagedCue): Pose => {
  if (!beats.length) return pose;
  const towards = partner || 1;
  const [near, far] = towards > 0 ? [1, 0] as const : [0, 1] as const;
  const at = (part: BodyPart, resting: number, unit = 1) => partAt(beats, part, resting / unit, sinceWord) * unit;
  const arms = [pose.leftArm, pose.rightArm] as const;
  const arm = (side: 0 | 1): Pose["leftArm"] => { const name = side === near ? "near" : "far"; return [at(`${name}-arm-forward`, arms[side][0], DEGREES), at(`${name}-arm-out`, arms[side][1], DEGREES)]; };
  const pair = ([left, right]: Pose["legs"], nearPart: BodyPart, farPart: BodyPart): Pose["legs"] => [at(near === 0 ? nearPart : farPart, left, DEGREES), at(near === 1 ? nearPart : farPart, right, DEGREES)];
  const { expression } = pose;
  const [across, up] = expression.gaze;
  return {
    ...pose, leftArm: arm(0), rightArm: arm(1), elbows: pair(pose.elbows, "near-elbow", "far-elbow"), legs: pair(pose.legs, "near-leg", "far-leg"),
    crouch: at("crouch", pose.crouch, 0.01), stretch: at("stretch", pose.stretch, 0.01), lean: at("lean", pose.lean, DEGREES),
    roll: -towards * at("tip", -towards * pose.roll, DEGREES), yaw: towards * at("turn", towards * pose.yaw, DEGREES),
    headYaw: towards * at("head-turn", towards * pose.headYaw, DEGREES), headRoll: -towards * at("head-tilt", -towards * pose.headRoll, DEGREES), headPitch: at("head-nod", pose.headPitch, DEGREES),
    x: pose.x + towards * at("sideways", 0) + trembling(t, at("tremble", 0, 0.01), far), z: pose.z + at("forward", 0), y: pose.y + at("up", 0), size: pose.size * at("size", 1, 0.01),
    expression: {
      ...expression, gaze: [towards * at("look-sideways", towards * across, 0.01), at("look-up", up, 0.01)],
      browRaise: at("brows", expression.browRaise, 0.01), eyeOpen: expression.eyeOpen <= 0.05 ? 0.05 : Math.max(0.05, at("eyes-open", expression.eyeOpen, 0.01)), mouthOpen: at("mouth-open", expression.mouthOpen, 0.01),
    },
  };
};

const LEAVING: ReadonlySet<Motion> = new Set(["fly-away", "vanish", "fall-off", "break"]);
const headOf = ({ role: { build }, pose }: Pick<Performer, "role" | "pose">): Head => ({ at: apply(headTransform(build, pose), [0, build.headHeight / 2, 0]), radius: (Math.max(build.headHeight, build.headWidth) / 2) * pose.headScale * pose.size });

interface Body { readonly headScale: number; readonly size: number; readonly y: number; readonly top: number; readonly headCenter: number; readonly halfWidth: number }
interface Spot { readonly x: number; readonly z: number; readonly yaw: number; readonly partner: -1 | 0 | 1 }
interface Stand { readonly design: ThingDesign; readonly size: number; readonly halfWidth: number; readonly top: number; readonly perch: number; readonly perchDepth: number; /** The most it is ever enlarged. */ readonly growth: number }

const sizeWithin = ({ width, height }: ThingDesign, [least, most]: readonly [number, number]) => { const natural = Math.max(width, height); return clamp(natural, least, most) / natural; };

export const createDirector = (production: Production, physique: Physique, manner: Manner) => {
  const { story, timing } = production;
  const things = createThings(story);
  const places = new Map(story.places.map((place) => [place.id, buildPlace(place, things)]));
  const roles = new Map([...story.characters, ...BYSTANDERS].map((character, i) => [character.id, castRole(physique, character, i + 1, things)]));
  const roleOf = (id: string) => roles.get(id)!;
  const shots = timedShots(production);
  const narratingAt = (t: number) => timing.lines.some((line) => t >= line.start && t <= line.end);

  const pileThing = (name: string, { headWidth }: Build) => { const design = things(name); return { design, size: Math.min((headWidth * 1.15) / design.width, 0.5 / design.height) }; };
  const bodyOf = (member: CastMember, level: number): Body => {
    const { who, effect, pileOf } = member;
    const largest = biggest(member);
    const { character, build } = roleOf(who);
    const under = bodyUnder(effect, level, physique);
    const size = under.size * character.height * largest;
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
    for (const { thing, onTop, motion, beats } of exhibits) {
      const design = things(thing);
      const base = onTop ? stands[0] : undefined;
      const size = sizeWithin(design, base ? EXHIBIT_SIZE.onTop : cast.length ? EXHIBIT_SIZE.withCast : EXHIBIT_SIZE.alone);
      const perch = base ? base.top : 0;
      stands.push({ design, size, perch, perchDepth: base ? base.design.depth * base.size : 0, growth: (motion === "grow" ? 1.4 : 1) * biggest({ beats }), halfWidth: (design.width * size) / 2, top: perch + design.height * size });
    }
    return stands;
  };

  /**
   * The lead stands in the middle with the others close by. A small exhibit stands in front of them and a large one behind,
   * so that people stay big in a tall picture. With nobody in the shot, the exhibits stand side by side.
   */
  const spotsFor = (shot: TimedShot["shot"], stands: readonly Stand[], mirror: 1 | -1) => {
    const bodies = shot.cast.map((m) => { const [before, after] = [bodyOf(m, m.level), bodyOf(m, m.levelAfter)]; return { halfWidth: Math.max(before.halfWidth, after.halfWidth), top: Math.max(before.top, after.top) }; });
    const onFloor = stands.filter((_, e) => !shot.exhibits[e]!.onTop);
    const standing = bodies.length ? bodies : onFloor;
    const reached = { 1: standing[0]!.halfWidth, [-1]: standing[0]!.halfWidth };
    const alone = standing.length === 1;
    const row = standing.map(({ halfWidth }, i): Spot => {
      if (i === 0) return { x: 0, z: 0, yaw: standing.length + onFloor.length <= 1 ? 0.12 * mirror : alone || standing.length === 2 ? 0.28 * mirror : 0, partner: alone && !onFloor.length ? 0 : mirror };
      const side = (i % 2 ? mirror : -mirror) as 1 | -1;
      const x = side * (reached[side] + halfWidth + PERSONAL_SPACE);
      reached[side] = Math.abs(x) + halfWidth;
      return { x, z: standing.length === 2 ? 0.12 : -0.35, yaw: -0.5 * side, partner: -side as 1 | -1 };
    });
    const between = (row[1]?.x ?? 0) / 2;
    const shortest = Math.min(...bodies.map(({ top }) => top));
    const floorSpots = !bodies.length ? row : onFloor.map(({ design, size, halfWidth, growth }, e): Spot => {
      const side = (e % 2 ? -mirror : mirror) as 1 | -1;
      const low = Math.max(...stands.filter((s) => s.design === design || s.perch > 0).map((s) => s.top * s.growth)) < shortest * 0.62;
      const x = bodies.length > 1 ? (e ? -between + side * halfWidth : between) : side * (bodies[0]!.halfWidth * 0.55 + halfWidth);
      return { x, z: low ? 0.55 + bodies.length * 0.1 : -0.35 - (design.depth * size * growth) / 2, yaw: 0, partner: -side as 1 | -1 };
    });
    return { cast: bodies.length ? row : [], stands: stands.map((_, e) => floorSpots[shot.exhibits[e]!.onTop ? 0 : Math.min(e, floorSpots.length - 1)]!) };
  };
  type Spots = ReturnType<typeof spotsFor>;

  const subjectFor = ({ shot, hitAt }: TimedShot, stands: readonly Stand[], spots: Spots, t: number): Subject => {
    const settle = smooth((t - hitAt) / 0.45);
    const bodies = shot.cast.map((m) => bodyOf(m, lerp(m.level, m.levelAfter, settle)));
    const lead = bodies[0];
    const falling = shot.cast.some(fallsOver);
    if (shot.framing === "close" && lead && !falling) {
      const half = lead.size * lead.headScale * roleOf(shot.cast[0]!.who).build.headHeight * 0.85;
      const lowered = SEATED.has(shot.cast[0]!.action) ? physique.hip * 0.78 * lead.size : 0;
      const center = lead.headCenter - lowered;
      return { x: 0, z: 0, top: clamp(lead.top - lowered, center + half, center + half * 3), bottom: center - half, halfWidth: lead.halfWidth * 0.85 };
    }
    const reach = shot.cast[0]?.effect === "copies" ? copyReach(lerp(shot.cast[0].level, shot.cast[0].levelAfter, settle)) : 0;
    const people = bodies.map((b, i) => ({ x: spots.cast[i]!.x, halfWidth: Math.max(b.halfWidth, fallsOver(shot.cast[i]!) ? b.top * 1.05 * settle : 0), top: b.top }));
    const props = stands.map((s, i) => ({ x: spots.stands[i]!.x, halfWidth: s.halfWidth * (bodies.length ? 0.85 : 1), top: s.top }));
    const boxAround = (extents: typeof people) => ({ left: Math.min(...extents.map((e) => e.x - e.halfWidth), -reach), right: Math.max(...extents.map((e) => e.x + e.halfWidth), reach), top: Math.max(...extents.map((e) => e.top)) });
    const everything = boxAround([...people, ...props]);
    /** Nobody frames an empty space: things count once they are here, and until they are gone. */
    const leaving = people.length > 0 && shot.exhibits.some(({ motion }) => LEAVING.has(motion));
    const remaining = leaving ? boxAround([...people, ...props.filter((_, i) => !LEAVING.has(shot.exhibits[i]!.motion))]) : everything;
    const [left, right, top] = [lerp(everything.left, remaining.left, settle), lerp(everything.right, remaining.right, settle), lerp(everything.top, remaining.top, settle)];
    const waist = falling || !bodies.length ? 0 : stands.length ? 0.2 : Math.min(...bodies.map((b) => b.y + b.size * 0.5));
    return { x: (left + right) / 2, z: 0, top, bottom: shot.framing === "medium" ? waist : 0, halfWidth: (right - left) / 2 };
  };

  /** A performer with whatever they hold and carry on their head. */
  const equipped = (member: Pick<CastMember, "who" | "mood" | "holds" | "effect" | "pileOf">, pose: Pose, level: number, t: number, hand: -1 | 1 = 1): Company => {
    const role = roleOf(member.who);
    const { build } = role;
    const carried: StagedThing[] = [];
    if (member.holds) {
      const design = things(member.holds);
      const size = pose.size * sizeWithin(design, HAND_SIZE);
      carried.push({ design, broken: 0, at: compose(translate(...handAt(build, pose, hand)), rotateY(pose.yaw), scale(size), translate(0, -design.height * 0.3, design.depth / 2 + 0.06 / size)) });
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
  const together = (companies: readonly Company[]): Company => ({ performers: companies.flatMap((c) => c.performers), things: companies.flatMap((c) => c.things), speech: companies.find((c) => c.speech)?.speech });

  /** The mood and pose the story asks for at one moment. */
  const directed = (member: CastMember, spot: Spot, cue: StagedCue) => {
    const { character, seed } = roleOf(member.who);
    const level = lerp(member.level, member.levelAfter, spring(cue.sinceHit));
    const reacting = member.level !== member.levelAfter && cue.sinceHit < 0;
    const mood = member.moodAfter ? (cue.sinceHit < 0 ? member.mood : member.moodAfter) : reacting ? "calm" : member.mood;
    const spoken = member.says ? cue.since - SPEECH_DELAY : -1;
    const acted = act(member.action, mood, { ...cue, seed, partner: spot.partner });
    const acting = spoken > 0 && spoken < SPEAKING_SECONDS ? { ...acted, expression: { ...acted.expression, mouthOpen: chatter(cue.t, seed) } } : acted;
    const under = bodyUnder(member.effect, level, physique);
    const size = under.size * character.height;
    const hover = under.y > 0 ? Math.sin(cue.t * 2.3 + seed) * 0.07 : 0;
    const sunk = SEATED.has(member.action) ? physique.hip * 0.78 * size : 0;
    const hand: -1 | 1 = spot.partner > 0 ? -1 : 1;
    const carryingArm = hand < 0 ? "leftArm" : "rightArm";
    const pose: Pose = {
      ...STANDING, ...acting, x: spot.x + (acting.x ?? 0), z: spot.z, y: under.y + hover - sunk + (acting.y ?? 0) * size, yaw: spot.yaw, headScale: under.headScale, size,
      ...(member.holds ? { [carryingArm]: carrying(acting[carryingArm] ?? STANDING[carryingArm]) } : {}),
    };
    return { level, mood, hand, pose: choreographed(pose, member, spot.partner, cue) };
  };

  /** The same shot `seconds` from now, but never before the cut. */
  const shifted = (cue: StagedCue, seconds: number): StagedCue => {
    const shift = Math.max(-cue.since, seconds);
    const [t, since, sinceHit] = [cue.t + shift, cue.since + shift, cue.sinceHit + shift];
    return { ...cue, t, since, sinceHit, sinceWord: (word) => cue.sinceWord(word) + shift, moment: { ...cue.moment, t, since, sinceHit } };
  };
  /** A planned pose, moved the way the style moves. */
  const inManner = (member: CastMember, planAt: (cue: StagedCue) => { readonly mood: Mood; readonly pose: Pose }, cue: StagedCue): Pose => {
    const { mood, pose } = planAt(cue);
    return manner.pose(pose, { ...cue.moment, role: roleOf(member.who), mood, member, poseIn: (seconds) => planAt(shifted(cue, seconds)).pose });
  };

  const person = (member: CastMember, spot: Spot, cue: StagedCue): Company => {
    const role = roleOf(member.who);
    const { level, mood, hand } = directed(member, spot, cue);
    const poseBefore = (seconds: number) => inManner(member, (at) => directed(member, spot, at), shifted(cue, -seconds));
    const pose = poseBefore(0);
    const company = together([pose, ...(member.effect === "copies" ? copiesOf(poseBefore, level) : [])].map((p) => equipped({ ...member, mood }, p, level, cue.t, hand)));
    return member.says ? { ...company, speech: { text: member.says, since: cue.since - SPEECH_DELAY, at: apply(headTransform(role.build, pose), [0, role.build.headHeight * role.build.crown, 0]) } } : company;
  };

  const exhibit = ({ motion, beats = [] }: Exhibit, stand: Stand, { x, z, partner }: Spot, cue: StagedCue): StagedThing => {
    const { design, size, perch, perchDepth } = stand;
    const side = partner === 0 ? 1 : (-partner as 1 | -1);
    const movement = move(motion, { ...cue, perch, perchDepth, side, height: design.height * size });
    const at = (part: ThingPart, resting: number) => partAt(beats, part, resting, cue.sinceWord);
    return {
      design, broken: movement.broken,
      at: compose(translate(x + movement.x - side * at("sideways", 0) + trembling(cue.t, at("tremble", 0) / 100, x), perch + movement.y + at("up", 0), z + movement.z + at("forward", 0) - Math.max(0, ((perchDepth || design.depth * size) / 2) - 0.35)), rotateY(movement.yaw - side * at("turn", 0) * DEGREES + (perch ? 0 : x === 0 ? 0.22 : -0.16 * Math.sign(x))), rotateZ(movement.roll + side * at("tip", 0) * DEGREES), scale(Math.max(0.001, (size * movement.scale * at("size", 100)) / 100))),
    };
  };

  /** Someone with nothing in their hands or on their head. */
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
  const giant = ({ shot }: TimedShot, place: PlaceDesign, cue: StagedCue): Company & { readonly camera: Camera } => {
    const lead = shot.cast[0]!;
    const { build } = roleOf(lead.who);
    const fullSize = GIANT_HEIGHT / (build.neck + build.headHeight);
    const towering = (at: StagedCue) => {
      const { pose, ...rest } = directed(lead, { x: 0, z: place.giantAt, yaw: 0, partner: 0 }, at);
      return { ...rest, pose: { ...pose, y: 0, size: fullSize * lerp(0.36, 1, spring(at.since * 0.42)), headScale: 1, headPitch: 0.16, headRoll: pose.headRoll * 0.5, expression: { ...pose.expression, gaze: [Math.sin(at.t * 1.6) * 0.5, -0.8] as const } } };
    };
    const onlookers = [
      ...shot.cast.slice(1).map((member) => ({ who: member.who, lookingUp: (spot: Spot): Company => {
        const watching = (at: StagedCue) => { const { mood, pose } = directed(member, spot, at); return { mood, pose: { ...pose, headPitch: -0.3 } }; };
        return idle(member.who, watching(cue).mood, inManner(member, watching, cue), cue.t);
      } })),
      ...BYSTANDERS.map(({ id: who }) => ({ who, lookingUp: ({ x, z, yaw }: Spot): Company => {
        const body = act(x > 0 ? "panic" : "point", "shocked", { ...cue, sinceHit: 0, narrating: false, seed: x, partner: 0 });
        return idle(who, "shocked", { ...STANDING, ...body, x, z, yaw, headPitch: -0.3, size: roleOf(who).character.height }, cue.t);
      } })),
    ].slice(0, 2).map(({ lookingUp }, i) => lookingUp({ x: i ? 1.35 : -1.25, z: i ? 0.9 : 1.6, yaw: Math.PI + (i ? 0.3 : -0.25), partner: 0 }));
    const camera: Camera = { eye: [0.4, 1.35, lerp(6.6, 7.6, smooth(cue.moment.progress))], target: [0, 6, -9], fovDegrees: 58, roll: Math.exp(-3 * cue.since) * Math.sin(cue.t * 40) * 0.012 };
    const { mood, level, hand } = towering(cue);
    return { camera, ...together([equipped({ ...lead, mood }, inManner(lead, towering, cue), level, cue.t, hand), ...onlookers]) };
  };

  const stage = (timed: TimedShot, t: number, progress: number): Company & { readonly camera: Camera } => {
    const { shot, index, from, hitAt } = timed;
    const place = places.get(shot.place)!;
    const stands = standsFor(shot);
    const spots = spotsFor(shot, stands, index % 2 ? -1 : 1);
    const { words } = timing.lines[timed.line]!;
    const sinceWord = (word: number) => t - (word <= shot.startWord ? from : words[Math.min(word, words.length - 1)]!.start);
    const moment: Moment = { t, since: t - from, sinceHit: t - hitAt, progress, shot, shotIndex: index };
    const cue: StagedCue = { t, since: t - from, sinceHit: t - hitAt, narrating: narratingAt(t), sinceWord, moment };
    if (shot.framing === "giant") return giant(timed, place, cue);
    const { indoors } = story.places.find(({ id }) => id === shot.place)!;
    const actors = shot.cast.map((m, i) => person(m, spots.cast[i]!, cue));
    /** The camera follows where people are going, not how a manner takes them there, which would make it shake. */
    const heads = (shot.framing === "close" ? shot.cast.slice(0, 1) : shot.cast).map((m, i) => headOf({ role: roleOf(m.who), pose: directed(m, spots.cast[i]!, cue).pose }));
    return {
      camera: keepingInSight(manner.camera(steered(frameSubject(shot.framing, subjectFor(timed, stands, spots, t), index, progress, t - hitAt), shot.camera, t, sinceWord), moment), heads),
      ...together([
        ...actors,
        { performers: [], things: shot.exhibits.map((e, i) => exhibit(e, stands[i]!, spots.stands[i]!, cue)) },
        crowd(timed, place, indoors, t),
      ]),
    };
  };

  /** Characters may hold a pose while the camera keeps gliding, as in stop motion. */
  const stageAt = (t: number, poseTime = t): Staged => {
    const timed = shots.findLast((s) => t >= s.from) ?? shots[0]!;
    const progress = clamp((t - timed.from) / (timed.until - timed.from));
    const { performers, things: staged, speech } = stage(timed, Math.max(poseTime, timed.from), progress);
    return { t, place: places.get(timed.shot.place)!, camera: stage(timed, t, progress).camera, performers, things: staged, speech };
  };
  return { shots, stageAt };
};
export type Director = ReturnType<typeof createDirector>;
