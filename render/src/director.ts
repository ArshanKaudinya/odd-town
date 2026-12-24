/** Stages any valid story: who and what stands where, how they move, and what the camera sees. */
import { act, carrying, chatter, SEATED, spring, striding, type Cue } from "./acting.ts";
import { partAt } from "./beats.ts";
import { BYSTANDERS } from "./bystanders.ts";
import { aboveFloor, anglesFor, areaOf, arriving, between, frameSubject, keepingInSight, PICTURE, shareWithin, shaken, steered, type Camera, type Head, type Subject } from "./camera.ts";
import { coverFrameOf } from "./cover.ts";
import { buildPlace, type PlaceDesign } from "./design/place.ts";
import { createThings, shattered, type ThingDesign } from "./design/thing.ts";
import type { Speech } from "./speech.ts";
import { bodyUnder, copiesOf, copyReach, pileCount, pileSway } from "./effect.ts";
import { apply, clamp, compose, lerp, rotateY, rotateZ, scale, scaleVec, smooth, sub, translate, type Transform, type Vec3 } from "./geometry.ts";
import { placementAt, SLIDE, type Placement } from "./journey.ts";
import type { Manner, Moment } from "./manner.ts";
import { landingsIn } from "./landings.ts";
import { move } from "./motion.ts";
import { castRole, handAt, headCenter, headTop, headTransform, STANDING, type Build, type Physique, type Pose, type Role } from "./pose.ts";
import { approaching, handFor, reaching, type Side } from "./reach.ts";
import { biggest, layOutScenes, type Item, type Scene, type Spot, type TimedAct } from "./scene.ts";
import { secondsIn, timedShots, type Production, type TimedShot } from "./production.ts";
import type { BodyPart, CastMember, Deed, Mood, Motion, ThingPart } from "./story-spec.ts";
import { FPS } from "./timing.ts";

export interface Performer { readonly role: Role; readonly pose: Pose; readonly mood: Mood }
export interface StagedThing { readonly design: ThingDesign; readonly at: Transform; /** Seconds since it broke apart; 0 while whole. */ readonly broken: number; /** The hand it is in, if any. */ readonly inHand?: { readonly performer: Performer; readonly side: Side } }
/** One moment of a reel, before any style has drawn it. */
export interface Staged { readonly t: number; readonly camera: Camera; readonly place: PlaceDesign; readonly performers: readonly Performer[]; readonly things: readonly StagedThing[]; readonly speech?: Speech }
type Company = Pick<Staged, "performers" | "things" | "speech">;

interface Grip { readonly design: ThingDesign; readonly at: Placement; readonly side: Side }

/** A bubble waits for the cut to settle. While it is new, its speaker's mouth moves. */
const SPEECH_DELAY = 0.15;
const SPEAKING_SECONDS = 1.3;
const CROWD_SIZE = 3;
/** Tall enough to look over any row of houses, whoever it is. */
const GIANT_HEIGHT = 14.4;
/** How far a picture of people from the waist up widens for a thing next to them. */
const ROOM_FOR_THINGS = 1.1;

/** Clear of the face, for whatever is as tall as its holder. */
const HELD_ASIDE: Pose["leftArm"] = [0.35, 0.95];

type StagedCue = Omit<Cue, "partner" | "seed"> & { readonly sinceWord: (word: number) => number; readonly moment: Moment; readonly scene: Scene };

const DEGREES = Math.PI / 180;
/** Beats this far over count as lying down, so the camera makes room. */
const TIPPED_OVER = 60;
const fallsOver = ({ action, beats = [] }: CastMember) => action === "fall-over" || beats.some(({ part, to }) => part === "tip" && Math.abs(to) >= TIPPED_OVER);
const trembling = (t: number, amount: number, seed: number) => Math.sin(t * 47 + seed) * 0.03 * amount;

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
export const headOf = ({ role: { build }, pose }: Pick<Performer, "role" | "pose">): Head => ({ at: apply(headTransform(build, pose), [0, build.headHeight / 2, 0]), radius: (Math.max(build.headHeight, build.headWidth) / 2) * pose.headScale * pose.size });

interface Bulk { readonly headScale: number; readonly size: number; readonly y: number; readonly top: number; readonly headCenter: number; readonly halfWidth: number }

/** How far a hand sets out before it gets there, and how long it stays. */
const REACH_SECONDS = 0.5;
const HELD_BACK = 0.12;
const STAYS: Partial<Record<Deed, number>> = { "push-off": SLIDE, tap: 0.1, smash: 0.12, "pick-up": 0.04, "put-down": 0.08, give: 0.12, throw: 0.05, drop: 0.1, eat: 0.95, touch: Infinity, "point-at": Infinity };
const RELEASES: ReadonlySet<Deed> = new Set(["give", "drop", "throw"]);
const SURPRISES: ReadonlySet<Deed> = new Set(["push-off", "drop", "smash", "throw"]);
const FURTHEST_STEP = { floor: 1.1, on: 0.3, behind: 0.35 } as const;
const [ENTER_SECONDS, LEAVE_SECONDS, JUMP_SECONDS] = [0.75, 0.9, 0.42];
const OFFSTAGE = 2.6;
/** The camera makes room for whoever comes in from just before they set out until just before they are there. */
const ROOM_FOR_ARRIVAL = { ahead: 0.35, seconds: 0.8 } as const;
/** The camera stays with whoever throws a thing at nobody, and lets it fly. */
const thrownAwayAt = ({ happenings }: Item) => happenings.find(({ does, to }) => does === "throw" && !to)?.at ?? Infinity;
const HAND_HEIGHT = 0.6;
const LONGEST_HELD = 1.5;
const LONG_IN_HAND = 0.75;
const MOST_IN_PROFILE = 0.7;

/** What shows behind a thing distracts from it, but less than what hides it. */
const SEEN_BEHIND = 0.3;
/** A blink closes the eyes further than any mood does, and is over within this many frames. */
const EYES_OPEN = 0.3;
const LONGEST_BLINK = 12;

export const createDirector = (production: Production, physique: Physique, manner: Manner) => {
  const { story, timing } = production;
  const things = createThings(story);
  const places = new Map(story.places.map((place) => [place.id, buildPlace(place, things)]));
  const roles = new Map([...story.characters, ...BYSTANDERS].map((character, i) => [character.id, castRole(physique, character, i + 1, things)]));
  const roleOf = (id: string) => roles.get(id)!;
  const shots = timedShots(production);
  const narratingAt = (t: number) => timing.lines.some((line) => t >= line.start && t <= line.end);
  const secondOf = secondsIn(production);

  const pileThing = (name: string, { headWidth }: Build) => { const design = things(name); return { design, size: Math.min((headWidth * 1.15) / design.width, 0.5 / design.height) }; };
  const bulkOf = (member: CastMember, level: number): Bulk => {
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
  const extentOf = (member: CastMember) => {
    const [before, after] = [bulkOf(member, member.level), bulkOf(member, member.levelAfter)];
    return { halfWidth: Math.max(before.halfWidth, after.halfWidth), top: Math.max(before.top, after.top) };
  };
  const scenes = layOutScenes({ story, things, shots, secondOf, extentOf, landmarkOf: (place, name) => places.get(place)!.landmarks.get(name)?.at });
  const landings = landingsIn(production);

  const placed = ({ start, happenings, body }: Item, t: number) => placementAt(start, happenings, body, t);
  const itemOf = ({ items }: Scene, name: string) => items.find((item) => item.name === name);
  const heldBy = (scene: Scene, who: string, t: number) => scene.items.find((item) => { const { holder, scale: left } = placed(item, t); return holder === who && left > 0.01; });
  const middleOf = ({ x, y, z, roll }: Placement, height: number): Vec3 => [x - Math.sin(roll) * height * 0.5, y + Math.cos(roll) * height * 0.5, z];
  const faceOf = (scene: Scene, who: string): Vec3 => {
    const i = scene.timed.shot.cast.findIndex((member) => member.who === who);
    const member = scene.timed.shot.cast[i]!;
    const { x, y, z } = spotAfterMoves(scene, i);
    return [x, y + bulkOf(member, member.level).headCenter - loweredBy(member), z];
  };
  const loweredBy = ({ action, who }: CastMember) => (SEATED.has(action) ? physique.hip * 0.78 * roleOf(who).character.height : 0);
  const onFoot = ({ centre, timed: { shot } }: Scene, i: number, spot: Spot): Spot => (centre && shot.cast[i]!.where === "on" ? { ...spot, x: spot.x - Math.sign(spot.partner || 1) * (centre.design.width / 2 + 0.4), y: 0, z: 0.2 } : spot);
  const spotAfterMoves = (scene: Scene, i: number): Spot => {
    const spot = scene.spots[i]!;
    return scene.acts.some(({ who, does }) => does === "jump-off" && who === scene.timed.shot.cast[i]!.who) ? onFoot(scene, i, spot) : spot;
  };

  /** What the camera has to show, and where it is. Whoever is still absent does not count. */
  const subjectFor = (scene: Scene, t: number, absent: ReadonlySet<string> = new Set()): Subject => {
    const { timed: { shot, hitAt }, items, centre, acts } = scene;
    const settle = smooth((t - hitAt) / 0.45);
    const focusItem = shot.focus ? itemOf(scene, shot.focus) : undefined;
    if (focusItem && shot.framing === "close") {
      const { width, height } = focusItem.design;
      const at = placed(focusItem, t);
      const half = Math.max(0.24, height * 0.8, width * 0.7);
      const middle = at.holder ? handPoint(scene, at.holder, t) : middleOf(at, height);
      return { x: middle[0], z: middle[2], top: middle[1] + half, bottom: middle[1] - half, halfWidth: half * 0.9 };
    }
    const landmark = shot.framing === "close" && shot.focus ? places.get(shot.place)!.landmarks.get(shot.focus) : undefined;
    if (landmark) {
      const { at: [x, y, z], width, height, depth } = landmark;
      return { x, z: z + depth / 2, top: y + height * 0.55, bottom: y - height * 0.55, halfWidth: width * 0.55 };
    }
    if (centre && shot.focus === centre.name && shot.framing === "close") {
      const { width, height, depth } = centre.design;
      return { x: 0, z: depth / 2, top: height, bottom: Math.max(0, height - Math.max(0.7, width)), halfWidth: width * 0.5 };
    }
    const bodies = shot.cast.map((m) => bulkOf(m, lerp(m.level, m.levelAfter, settle)));
    const leading = Math.max(0, shot.cast.findIndex(({ who }) => who === shot.focus));
    const lead = bodies[leading];
    const falling = shot.cast.some(fallsOver);
    /** What only gets a glance, somewhere on the floor, does not have to be in the picture. */
    const farOff = ({ start: { x, y, holder } }: Item) => !holder && y < 0.2 && Math.abs(x) > (centre?.design.width ?? 0) / 2 + 0.9;
    const handled = items.filter((item) => item.name === shot.focus || acts.some(({ thing, does }) => thing === item.name && (does !== "look-at" || !farOff(item))));
    if (shot.framing === "close" && lead && !falling) {
      const member = shot.cast[leading]!;
      const { x, y, z } = spotAfterMoves(scene, leading);
      const half = lead.size * lead.headScale * roleOf(member.who).build.headHeight * 0.85;
      const center = y + lead.headCenter - loweredBy(member);
      const face = { x, z, top: clamp(y + lead.top - loweredBy(member), center + half, center + half * 3), bottom: center - half, halfWidth: lead.halfWidth * 0.85 };
      const touched = handled.filter(({ name, start }) => !start.holder && acts.some(({ who, thing }) => who === member.who && thing === name));
      return touched.reduce((box, { start, design }) => {
        const [left, right] = [Math.min(box.x - box.halfWidth, start.x - design.width / 2), Math.max(box.x + box.halfWidth, start.x + design.width / 2)];
        return { ...box, x: (left + right) / 2, halfWidth: (right - left) / 2, bottom: Math.min(box.bottom, start.y - 0.04), top: Math.max(box.top, start.y + design.height) };
      }, face);
    }
    const reach = shot.cast[0]?.effect === "copies" ? copyReach(lerp(shot.cast[0].level, shot.cast[0].levelAfter, settle)) : 0;
    /** Where each thing is once this shot has played out. */
    const endOf = ({ start, happenings, body }: Item) => placementAt(start, happenings, body, Math.max(scene.timed.until, ...happenings.map(({ at }) => at + 2)));
    const crashing = items.some((item) => thrownAwayAt(item) === Infinity && !item.start.broken && item.start.y + (item.start.holder ? 1 : 0) > 0.05 && item.happenings.length > 0 && !endOf(item).holder && endOf(item).y < 0.2);
    const waisted = shot.framing === "medium" && !falling && !crashing;
    interface Extents { readonly left: number; readonly right: number; readonly top: number; readonly bottom: number; readonly leaving: boolean }
    const everybody = bodies.map((b, i): Extents => {
      const { x, y } = spotAfterMoves(scene, i);
      const halfWidth = Math.max(b.halfWidth, fallsOver(shot.cast[i]!) ? b.top * 1.05 * settle : 0);
      const seated = loweredBy(shot.cast[i]!);
      const waist = y > 0 ? y - 0.08 : shot.cast[i]!.where === "behind" && centre ? centre.height - 0.1 : b.y + b.size * 0.5;
      return { left: x - halfWidth, right: x + halfWidth, top: y + b.top - seated, bottom: waisted ? waist : 0, leaving: false };
    });
    const people = everybody.filter((_, i) => !absent.has(shot.cast[i]!.who));
    const looming = lead && shot.framing === "low" && shot.focus ? leading : -1;
    const shown = centre ? items.filter((item) => item.exhibit || handled.includes(item)) : items;
    const props = shown.filter((item) => !endOf(item).holder && thrownAwayAt(item) === Infinity).map((item): Extents => {
      const { design, growth, start, exhibit, perch } = item;
      const to = endOf(item);
      const from = start.holder ? to : start;
      const half = (design.width * growth * (bodies.length ? 0.85 : 1)) / 2;
      const [furthestLeft, furthestRight] = waisted && people.length ? [Math.min(...people.map(({ left }) => left)) - ROOM_FOR_THINGS, Math.max(...people.map(({ right }) => right)) + ROOM_FOR_THINGS] : [-Infinity, Infinity];
      return { left: Math.max(furthestLeft, Math.min(from.x, to.x) - half), right: Math.min(furthestRight, Math.max(from.x, to.x) + half), top: from.y + design.height * growth, bottom: waisted ? (perch ? perch - 0.08 : bodies.length ? 0.1 : 0) : 0, leaving: !!exhibit && LEAVING.has(exhibit.motion) };
    });
    const furniture: Extents[] = centre && !(waisted && people.length) ? [{ left: -centre.design.width / 2, right: centre.design.width / 2, top: centre.design.height, bottom: 0, leaving: false }] : [];
    const boxAround = (extents: readonly Extents[]) => ({ left: Math.min(-reach, ...extents.map((e) => e.left)) , right: Math.max(reach, ...extents.map((e) => e.right)), top: Math.max(...extents.map((e) => e.top)), bottom: Math.min(...extents.map((e) => e.bottom)) });
    /** Looking up at one person, nothing else has to fit. */
    const everyone = looming >= 0 ? [{ ...everybody[looming]!, bottom: spotAfterMoves(scene, looming).y + bodies[looming]!.size * 0.45 }] : [...people, ...props, ...furniture];
    if (!everyone.length) return { x: 0, z: 0, top: 1.8, bottom: 0, halfWidth: 1 };
    const around = (extents: readonly Extents[]) => { const box = boxAround(extents); return reach ? box : { ...box, left: Math.min(...extents.map((e) => e.left)), right: Math.max(...extents.map((e) => e.right)) }; };
    const everything = around(everyone);
    /** Nobody frames an empty space: things count once they are here, and until they are gone. */
    const staying = everyone.filter(({ leaving }) => !leaving);
    const remaining = people.length && staying.length ? around(staying) : everything;
    const [left, right, top] = [lerp(everything.left, remaining.left, settle), lerp(everything.right, remaining.right, settle), lerp(everything.top, remaining.top, settle)];
    return { x: (left + right) / 2, z: 0, top, bottom: everything.bottom, halfWidth: (right - left) / 2 };
  };

  /** How badly one angle shows a close-up of a thing at the hit word: neighbours in its way, and faces cut in two by the edge of the picture. */
  const clutterOf = (scene: Scene, thing: { readonly middle: Vec3; readonly width: number; readonly height: number }, angle: number) => {
    const { timed: { shot, hitAt }, items } = scene;
    const camera = frameSubject("close", subjectFor(scene, hitAt), angle, 0.5, 0);
    const shown = areaOf(camera, thing.middle, thing.width, thing.height);
    if (!shown) return Infinity;
    const neighbours = [
      ...shot.cast.map((member, i) => { const [{ x, y, z }, { halfWidth, top }] = [spotAfterMoves(scene, i), extentOf(member)]; const height = top - loweredBy(member); return { at: [x, y + height / 2, z] as Vec3, width: halfWidth * 2, height }; }),
      ...items.filter(({ name }) => name !== shot.focus).map((item) => ({ item, now: placed(item, hitAt) })).filter(({ now }) => !now.holder && now.scale > 0.01).map(({ item: { design: { width, height } }, now }) => ({ at: middleOf(now, height), width, height })),
    ];
    const faces = shot.cast.map((member) => { const across = bulkOf(member, member.level).halfWidth * 2; return areaOf(camera, faceOf(scene, member.who), across, across); });
    const awayFrom = ([x, , z]: Vec3) => Math.hypot(x - camera.eye[0], z - camera.eye[2]);
    const covered = neighbours.reduce((sum, { at, width, height }) => { const area = areaOf(camera, at, width, height); return sum + (area ? shareWithin(shown, area) * (awayFrom(at) < awayFrom(thing.middle) ? 1 : SEEN_BEHIND) : 0); }, 0);
    const cut = faces.reduce((sum, face) => { const inside = face ? shareWithin(face, PICTURE) : 0; return sum + 2 * Math.min(inside, 1 - inside); }, 0);
    return covered + cut;
  };
  const angles = anglesFor(scenes.map((scene) => {
    const { shot, hitAt } = scene.timed;
    if (shot.framing !== "close" || !shot.focus) return undefined;
    const item = itemOf(scene, shot.focus);
    const landmark = places.get(shot.place)!.landmarks.get(shot.focus);
    const at = item && placed(item, hitAt);
    const thing = item && at && !at.holder ? { ...item.design, middle: middleOf(at, item.design.height) } : landmark && { ...landmark, middle: landmark.at };
    return thing && ((angle: number) => clutterOf(scene, thing, angle));
  }));

  /** A performer with whatever they hold and carry on their head. */
  const equipped = (member: Pick<CastMember, "who" | "mood" | "effect" | "pileOf">, pose: Pose, level: number, t: number, grip?: Grip): Company => {
    const role = roleOf(member.who);
    const { build } = role;
    const performer: Performer = { role, pose, mood: member.mood };
    const carried: StagedThing[] = [];
    if (grip) {
      const { design, at: { x, y, z, scale: left, heldFor }, side } = grip;
      const size = left * Math.min(1, LONGEST_HELD / Math.max(design.width, design.height));
      const long = design.height * size > LONG_IN_HAND;
      const [hx, hy, hz] = handAt(build, pose, side);
      /** Long things are held by the middle, but never through the floor. */
      const under = long ? Math.min(design.height * size * 0.55, hy - 0.02) : design.height * size * 0.3;
      const inHand = compose(translate(hx, hy - under, hz), rotateY(pose.yaw), translate(0, 0, long ? 0.04 : (design.depth * size) / 2 + 0.05), scale(size));
      const arrived = smooth(heldFor / 0.14);
      /** It leaves its place smoothly, rather than jumping into the hand. */
      const jump: Vec3 = arrived < 1 ? sub([x, y, z], apply(inHand, [0, 0, 0])) : [0, 0, 0];
      carried.push({ design, broken: 0, at: compose(translate(...scaleVec(jump, 1 - arrived)), inHand), inHand: { performer, side } });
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
    return { performers: [performer], things: carried };
  };
  const together = (companies: readonly Company[]): Company => ({ performers: companies.flatMap((c) => c.performers), things: companies.flatMap((c) => c.things), speech: companies.find((c) => c.speech)?.speech });

  /** Which hand somebody holds things in: the one they took it with, or else the one away from everybody. */
  const gripSideOf = ({ acts, spots, timed: { shot }, items }: Scene, who: string, t: number): Side => {
    const spot = spots[shot.cast.findIndex((member) => member.who === who)]!;
    const taken = acts.findLast(({ who: by, to, does, time }) => time <= t && ((does === "pick-up" && by === who) || ((does === "give" || does === "throw") && to === who)));
    if (!taken) return spot.partner > 0 ? -1 : 1;
    const from = taken.does === "pick-up" ? items.find(({ name }) => name === taken.thing)?.start : undefined;
    return handFor({ ...STANDING, ...spot }, from && !from.holder ? [from.x, from.y, from.z] : taken.release);
  };
  const gripOf = (scene: Scene, who: string, t: number): Grip | undefined => {
    const item = heldBy(scene, who, t);
    return item && { design: item.design, at: placed(item, t), side: gripSideOf(scene, who, t) };
  };

  /** Where an act puts the hand, or what it is about. */
  const targetOf = (scene: Scene, { does, thing, to, who, time, release }: TimedAct, t: number): Vec3 => {
    if (RELEASES.has(does)) return release;
    const item = itemOf(scene, thing);
    const spot = scene.spots[scene.timed.shot.cast.findIndex((member) => member.who === who)]!;
    if (item) {
      const { width, height, depth } = item.design;
      if (does === "put-down") return [item.slot[0], item.slot[1] + height * 0.35, item.slot[2] - 0.05];
      const watching = does === "look-at" || does === "point-at";
      const at = placed(item, watching ? t : Math.min(t, time + (does === "push-off" ? SLIDE : 0)));
      if (at.holder) return at.holder === who ? release : faceOf(scene, at.holder);
      if (watching) return middleOf(at, height);
      const [dx, dz] = [at.x - spot.x, at.z - spot.z];
      const far = Math.hypot(dx, dz) || 1;
      return [at.x - (dx / far) * width * 0.5, at.y + Math.min(height * 0.62, 1), at.z - (dz / far) * depth * 0.5];
    }
    const person = [thing, to].find((name) => scene.timed.shot.cast.some((member) => member.who === name));
    if (person) { const [x, y, z] = faceOf(scene, person); return does === "touch" ? [x, y - 0.35 * roleOf(person).character.height, z + 0.12] : [x, y, z]; }
    const landmark = places.get(scene.timed.shot.place)!.landmarks.get(thing);
    if (landmark) { const { at: [x, y, z], width, height, depth } = landmark; return does === "look-at" || does === "point-at" ? [x, y, z] : [clamp(spot.x, x - width / 2, x + width / 2), Math.min(y + height * 0.2, 1.1), z + depth / 2]; }
    const { centre } = scene;
    if (centre && thing === centre.name && centre.design.height > 1.2) return does === "look-at" || does === "point-at" ? [0, centre.design.height * 0.7, 0] : [clamp(spot.x, -centre.design.width * 0.42, centre.design.width * 0.42), 1.05, centre.design.depth / 2];
    if (centre && thing === centre.name) return [clamp(spot.x, -centre.design.width / 2, centre.design.width / 2), centre.height, centre.design.depth / 4];
    return release;
  };

  const HANDS_ON = (does: Deed) => STAYS[does] !== undefined;
  /** How much a hand belongs to an act at `t`: it sets out early, waits a breath just short of it, and lets go afterwards. */
  const holdOf = ({ acts, timed: { from } }: Scene, act: TimedAct, t: number) => {
    const out = Math.max(from - 0.1, act.time - REACH_SECONDS);
    const next = acts.find(({ who, time, does }) => who === act.who && time > act.time && HANDS_ON(does));
    const until = Math.min(act.time + STAYS[act.does]!, next ? next.time - REACH_SECONDS : Infinity);
    const waiting = act.does === "tap" || act.does === "push-off" || act.does === "touch" ? 0.82 : 1;
    const there = waiting * smooth((t - out) / Math.max(0.12, act.time - out - HELD_BACK)) + (1 - waiting) * smooth((t - act.time + 0.09) / 0.09);
    return there * (1 - smooth((t - until) / 0.3));
  };
  const stepOf = ({ centre }: Scene, { where = "beside" }: CastMember) => (centre && where !== "beside" ? FURTHEST_STEP[where] : centre ? 0.45 : FURTHEST_STEP.floor);

  /** Coming, going, climbing, and bending towards what the hands are about to touch. */
  const moving = (scene: Scene, i: number, pose: Pose, t: number): Pose => {
    const member = scene.timed.shot.cast[i]!;
    const { build } = roleOf(member.who);
    const spot = scene.spots[i]!;
    let moved = pose;
    for (const act of scene.acts.filter(({ who, to, does }) => who === member.who || (does === "give" && to === member.who))) {
      const { does, time } = act;
      const since = t - time;
      if (does === "enter" || does === "leave") {
        const side = Math.sign(spot.x) || -1;
        const seconds = does === "enter" ? ENTER_SECONDS : LEAVE_SECONDS;
        const k = clamp(since / seconds);
        const gone = does === "enter" ? 1 - (1 - (1 - k) ** 2) : k ** 2;
        const running = k > 0 && k < 1;
        moved = { ...moved, x: moved.x + side * OFFSTAGE * gone, ...(running ? { ...striding(t, 17, 0.8), yaw: (does === "enter" ? -side : side) * 0.9, lean: 0.14 } : {}) };
      } else if (does === "jump-on" || does === "jump-off") {
        const ground = onFoot(scene, i, spot);
        const k = does === "jump-on" ? smooth(since / JUMP_SECONDS) : 1 - smooth(since / JUMP_SECONDS);
        const arc = Math.sin(Math.PI * clamp(since / JUMP_SECONDS)) * 0.35;
        const crouched = 0.7 * smooth((since + 0.25) / 0.2) * (1 - smooth(since / 0.08)) + 0.5 * smooth((since - JUMP_SECONDS) / 0.05) * (1 - smooth((since - JUMP_SECONDS - 0.08) / 0.2));
        moved = { ...moved, x: moved.x + (ground.x - spot.x) * (1 - k), y: moved.y + (ground.y - spot.y) * (1 - k) + arc, z: moved.z + (ground.z - spot.z) * (1 - k), crouch: Math.max(moved.crouch, crouched) };
      } else if (HANDS_ON(does) && does !== "point-at" && does !== "eat") {
        const near = approaching(moved, build, targetOf(scene, act, t), stepOf(scene, member), holdOf(scene, act, t));
        /** Nobody backs into the backrest of what they sit on. */
        moved = member.where === "on" ? { ...near, z: Math.max(near.z, moved.z) } : near;
      }
    }
    return looking(scene, i, moved, t);
  };

  /** Eyes go first and the head follows. People watch what they do, and anybody watches a thing that falls. */
  const looking = (scene: Scene, i: number, pose: Pose, t: number): Pose => {
    const { who } = scene.timed.shot.cast[i]!;
    const noticed = scene.acts.flatMap((act) => {
      const [own, about] = [act.who === who, act.to === who || act.thing === who];
      if (!own && !about && !SURPRISES.has(act.does)) return [];
      if (!own && about && act.does !== "give" && act.does !== "throw") return [];
      if (act.does === "enter" || act.does === "leave" || act.does === "jump-on" || act.does === "jump-off") return [];
      const watching = act.does === "look-at" || act.does === "point-at";
      const item = itemOf(scene, act.thing);
      const at = (): Vec3 => { if (!item) return targetOf(scene, act, t); const now = placed(item, t); return now.holder ? (now.holder === who ? act.release : faceOf(scene, now.holder)) : middleOf(now, item.design.height); };
      return [{ from: act.time + (own ? (watching ? 0 : -0.6) : 0.15), at }];
    }).sort((a, b) => a.from - b.from);
    const { build } = roleOf(who);
    return noticed.reduce((looked, { from, at }) => {
      if (t <= from) return looked;
      const [eyes, head] = [smooth((t - from) / 0.14), smooth((t - from - 0.07) / 0.28)];
      const [x, y, z] = at();
      const [dx, dy, dz] = [x - looked.x, y - (looked.y + headCenter(build, looked.headScale) * looked.size), z - looked.z];
      /** The eyes can go further than the head, which never turns so far that its face is lost. */
      const wanted = Math.atan2(dx, Math.max(0.05, dz + 0.35));
      const yaw = clamp(wanted, -MOST_IN_PROFILE, MOST_IN_PROFILE) - looked.yaw;
      const pitch = clamp(-Math.atan2(dy, Math.hypot(dx, dz) + 0.25), -0.4, 0.5);
      return {
        ...looked, headYaw: lerp(looked.headYaw, yaw, head), headPitch: lerp(looked.headPitch, pitch * 0.75, head),
        expression: { ...looked.expression, gaze: [lerp(looked.expression.gaze[0], clamp((wanted - looked.yaw) * 1.6, -1, 1), eyes), lerp(looked.expression.gaze[1], clamp(-pitch * 2, -1, 1), eyes)] },
      };
    }, pose);
  };

  /** The hands go last, on top of whatever the style did to the body, so that they land exactly. */
  const handling = (scene: Scene, i: number, pose: Pose, t: number): Pose => {
    const { who } = scene.timed.shot.cast[i]!;
    const { build } = roleOf(who);
    return scene.acts.filter(({ who: by, to, does }) => HANDS_ON(does) && (by === who || (does === "give" && to === who))).reduce((handled, act) => {
      const k = holdOf(scene, act, t);
      if (k <= 0) return handled;
      const { does, time } = act;
      if (does === "eat") {
        const mouth = apply(headTransform(build, handled), [0, build.headHeight * 0.12, build.headWidth * 0.55]);
        return reaching(handled, build, gripSideOf(scene, who, t), mouth, k);
      }
      const target = targetOf(scene, act, t);
      const side = RELEASES.has(does) && act.who === who || does === "put-down" ? gripSideOf(scene, who, time - 0.01) : handFor(handled, target);
      const wound = does === "throw" ? Math.sin(Math.PI * clamp((t - time + 0.45) / 0.45)) * 0.4 : 0;
      return reaching(handled, build, side, [target[0] - wound * 0.5, target[1] + wound, target[2]], k);
    }, pose);
  };
  const handPoint = (scene: Scene, who: string, t: number): Vec3 => {
    const i = scene.timed.shot.cast.findIndex((member) => member.who === who);
    const { x, y, z } = scene.spots[i] ?? { x: 0, y: 0, z: 0 };
    const top = i < 0 ? 1 : extentOf(scene.timed.shot.cast[i]!).top;
    return [x + gripSideOf(scene, who, t) * 0.25 * top, y + HAND_HEIGHT * top, z + 0.2];
  };

  /** Nobody speaks before they have come in. */
  const speaksAt = ({ acts, timed: { from } }: Scene, { who }: CastMember) => {
    const entering = acts.find((act) => act.who === who && act.does === "enter");
    return Math.max(from + SPEECH_DELAY, entering ? entering.time + ENTER_SECONDS * 0.8 : 0);
  };

  /** Whoever has run out of the picture takes their words along. */
  const hasLeft = ({ acts }: Scene, { who }: CastMember, t: number) => acts.some((act) => act.who === who && act.does === "leave" && t > act.time + LEAVE_SECONDS * 0.6);

  /** The mood and pose the story asks for at one moment. */
  const directed = (member: CastMember, spot: Spot, cue: StagedCue) => {
    const { character, seed } = roleOf(member.who);
    const level = lerp(member.level, member.levelAfter, spring(cue.sinceHit));
    const reacting = member.level !== member.levelAfter && cue.sinceHit < 0;
    const mood = member.moodAfter ? (cue.sinceHit < 0 ? member.mood : member.moodAfter) : reacting ? "calm" : member.mood;
    const spoken = member.says ? cue.t - speaksAt(cue.scene, member) : -1;
    const acted = act(member.action, mood, { ...cue, seed, partner: spot.partner });
    const acting = spoken > 0 && spoken < SPEAKING_SECONDS ? { ...acted, expression: { ...acted.expression, mouthOpen: chatter(cue.t, seed) } } : acted;
    const under = bodyUnder(member.effect, level, physique);
    const size = under.size * character.height;
    const hover = under.y > 0 ? Math.sin(cue.t * 2.3 + seed) * 0.07 : 0;
    const sunk = SEATED.has(member.action) ? physique.hip * 0.78 * size : 0;
    const i = cue.scene.timed.shot.cast.indexOf(member);
    const grip = gripOf(cue.scene, member.who, cue.t);
    const carryingArm = grip && (grip.side < 0 ? "leftArm" : "rightArm");
    const pose: Pose = {
      ...STANDING, ...acting, x: spot.x + (acting.x ?? 0), z: spot.z, y: spot.y + under.y + hover - sunk + (acting.y ?? 0) * size, yaw: spot.yaw, headScale: under.headScale, size,
      ...(carryingArm ? { [carryingArm]: grip.design.height > LONG_IN_HAND ? HELD_ASIDE : carrying(acting[carryingArm] ?? STANDING[carryingArm]) } : {}),
    };
    return { level, mood, grip, pose: moving(cue.scene, i, choreographed(pose, member, spot.partner, cue), cue.t) };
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
    const { level, mood, grip } = directed(member, spot, cue);
    const i = cue.scene.timed.shot.cast.indexOf(member);
    const poseBefore = (seconds: number) => { const at = shifted(cue, -seconds); return handling(cue.scene, i, inManner(member, (when) => directed(member, spot, when), at), at.t); };
    const pose = poseBefore(0);
    const company = together([pose, ...(member.effect === "copies" ? copiesOf(poseBefore, level) : [])].map((p) => equipped({ ...member, mood }, p, level, cue.t, grip)));
    return member.says && !hasLeft(cue.scene, member, cue.t) ? { ...company, speech: { text: member.says, since: cue.t - speaksAt(cue.scene, member), at: apply(headTransform(role.build, pose), [0, role.build.headHeight * role.build.crown, 0]) } } : company;
  };

  /** A thing that nobody holds, moving by itself if the shot says so. */
  const standing = (item: Item, cue: StagedCue): StagedThing[] => {
    const { design, exhibit, perch, perchDepth, growth } = item;
    const { x, y, z, roll, scale: left, broken, holder, moved } = placed(item, cue.t);
    if (holder || left < 0.01) return [];
    const { motion = "still", beats = [] } = exhibit ?? {};
    if (moved) return [{ design: broken ? shattered(design) : design, broken, at: compose(translate(x, y, z), rotateZ(roll), scale(left)) }];
    const side = x < 0 ? -1 : 1;
    const movement = move(motion, { ...cue, perch, perchDepth: Math.max(0, perchDepth / 2 - z) * 2, side, height: design.height });
    const at = (part: ThingPart, resting: number) => partAt(beats, part, resting, cue.sinceWord);
    const size = Math.max(0.001, (movement.scale * at("size", 100)) / 100);
    return [{
      design: movement.broken ? shattered(design) : design, broken: movement.broken,
      at: compose(translate(x + movement.x - side * at("sideways", 0) + trembling(cue.t, at("tremble", 0) / 100, x), y + movement.y + at("up", 0), z + movement.z + at("forward", 0) - (perch ? 0 : Math.max(0, (design.depth * growth) / 2 - 0.35))), rotateY(movement.yaw - side * at("turn", 0) * DEGREES), rotateZ(roll + movement.roll + side * at("tip", 0) * DEGREES), scale(size)),
    }];
  };
  const furniture = ({ centre }: Scene): StagedThing[] => (centre ? [{ design: centre.design, broken: 0, at: translate(0, 0, 0) }] : []);

  /** Someone with nothing in their hands or on their head. */
  const idle = (who: string, mood: Mood, pose: Pose, t: number) => equipped({ who, mood, effect: "none", pileOf: "" }, pose, 0, t);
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
      const { pose, ...rest } = directed(lead, { x: 0, y: 0, z: place.giantAt, yaw: 0, partner: 0 }, at);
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
    ].slice(0, 2).map(({ lookingUp }, i) => lookingUp({ x: i ? 1.35 : -1.25, y: 0, z: i ? 0.9 : 1.6, yaw: Math.PI + (i ? 0.3 : -0.25), partner: 0 }));
    const camera: Camera = { eye: [0.4, 1.35, lerp(6.6, 7.6, smooth(cue.moment.progress))], target: [0, 6, -9], fovDegrees: 58, roll: Math.exp(-3 * cue.since) * Math.sin(cue.t * 40) * 0.012 };
    const { mood, level, grip } = towering(cue);
    return { camera, ...together([equipped({ ...lead, mood }, inManner(lead, towering, cue), level, cue.t, grip), ...onlookers]) };
  };

  /** Whose face must stay in the picture: everybody's, but in a close-up only that of whoever it is of. */
  const inSight = ({ timed: { shot }, acts }: Scene, { who }: CastMember) => {
    if (acts.some((act) => act.who === who && act.does === "leave")) return false;
    const alone = shot.framing === "close" || (shot.framing === "low" && shot.focus);
    return !alone || who === (shot.focus || shot.cast[0]?.who);
  };
  /** Whoever comes in while others are already there. Until then the picture is of the others. */
  const arrivalsIn = ({ acts, timed: { shot } }: Scene) => {
    const entering = acts.filter(({ does }) => does === "enter");
    const ofOne = shot.framing === "close" || (shot.framing === "low" && shot.focus);
    return ofOne || entering.length >= shot.cast.length ? [] : entering;
  };
  const stage = (timed: TimedShot, t: number, progress: number): Company & { readonly camera: Camera } => {
    const { shot, index, from, hitAt } = timed;
    const place = places.get(shot.place)!;
    const scene = scenes[index]!;
    const sinceWord = (word: number) => t - secondOf(timed, word);
    const moment: Moment = { t, since: t - from, sinceHit: t - hitAt, progress, shot, shotIndex: index };
    const cue: StagedCue = { t, since: t - from, sinceHit: t - hitAt, narrating: narratingAt(t), sinceWord, moment, scene };
    if (shot.framing === "giant") return giant(timed, place, cue);
    const { indoors } = story.places.find(({ id }) => id === shot.place)!;
    const actors = shot.cast.map((m, i) => person(m, scene.spots[i]!, cue));
    /** The camera follows where people are going, not how a manner takes them there, which would make it shake. */
    const headsWithout = (absent: ReadonlySet<string>) => shot.cast.map((m, i) => ({ m, i })).filter(({ m }) => inSight(scene, m) && !absent.has(m.who)).map(({ m, i }) => scene.acts.some(({ who, does }) => who === m.who && does === "enter") ? { at: faceOf(scene, m.who), radius: bulkOf(m, m.level).halfWidth } : headOf({ role: roleOf(m.who), pose: directed(m, scene.spots[i]!, cue).pose }));
    /** Things people handle stay in the picture, until they are thrown away. */
    const closeOn = shot.framing === "close" ? shot.focus || shot.cast[0]?.who : undefined;
    const handled = shot.framing === "low" && shot.focus ? [] : scene.items.filter(({ name, perch }) => perch > 0 && scene.acts.some(({ thing, who }) => thing === name && (!closeOn || who === closeOn))).map((item) => ({ item, at: placed(item, Math.min(t, thrownAwayAt(item) - 1 / FPS)) }))
      .filter(({ at }) => !at.holder).map(({ item: { design }, at }): Head => ({ at: middleOf(at, design.height), radius: design.width / 2 + 0.04 }));
    const { framing } = shot;
    const cameraWithout = (absent: ReadonlySet<string>) =>
      keepingInSight(manner.camera(steered(frameSubject(framing, subjectFor(scene, t, absent), angles[index]!, progress, t - hitAt), shot.camera, t, sinceWord), moment), headsWithout(absent), handled);
    const arrivals = arrivalsIn(scene);
    const stillAway = (arrived: number) => new Set(arrivals.slice(arrived).map(({ who }) => who));
    const framed = arrivals.reduce((camera, { time }, i) => {
      const k = smooth((t - time + ROOM_FOR_ARRIVAL.ahead) / ROOM_FOR_ARRIVAL.seconds);
      return k > 0 ? between(camera, cameraWithout(stillAway(i + 1)), k) : camera;
    }, cameraWithout(stillAway(0)));
    const settled = index ? framed : arriving(framed, t);
    return {
      camera: aboveFloor(landings.filter(({ shotIndex }) => shotIndex === index).reduce((camera, { at, weight }) => shaken(camera, t - at, weight), settled)),
      ...together([
        ...actors,
        { performers: [], things: [...furniture(scene), ...scene.items.flatMap((item) => standing(item, cue))] },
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
  /** The first frame from the cover's moment on in which nobody it is about is blinking. */
  const coverFrame = () => {
    const first = coverFrameOf(production);
    const { shot, until } = shots.findLast(({ from }) => first / FPS >= from) ?? shots[0]!;
    const awake = (frame: number) => stageAt(frame / FPS).performers.every(({ role, pose }) => role.character.id !== shot.cast[0]?.who || pose.expression.eyeOpen > EYES_OPEN);
    for (let frame = first; frame < Math.min(first + LONGEST_BLINK, until * FPS); frame++) if (awake(frame)) return frame;
    return first;
  };
  return { shots, stageAt, coverFrame };
};
export type Director = ReturnType<typeof createDirector>;
