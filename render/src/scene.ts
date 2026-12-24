/** Lays out every shot of a reel: who stands where, what lies where, and who does what to it. What happened in a place stays true there. */
import { clamp, type Vec3 } from "./geometry.ts";
import { inHandOf, placementAt, resting, type Body, type Happening, type Placement } from "./journey.ts";
import { FRAGILE, LAID_DOWN, SURFACES } from "./design/ready-made.ts";
import { hoverUnder, sizeUnder } from "./effect.ts";
import { resized, type ThingDesign, type Things } from "./design/thing.ts";
import type { TimedShot } from "./production.ts";
import { DEEDS_TO_THINGS, thingNamed, type Act, type Beat, type CastMember, type Exhibit, type Shot, type Story, type Thing, type Where } from "./story-spec.ts";

export interface Spot { readonly x: number; readonly y: number; readonly z: number; readonly yaw: number; readonly partner: -1 | 0 | 1 }
export interface Item {
  readonly name: string; readonly design: ThingDesign; readonly body: Body;
  /** Where it starts out in this place, and where it goes when it is put down. */ readonly slot: Vec3;
  readonly start: Placement; readonly happenings: readonly Happening[];
  /** How a thing that is only in this shot moves by itself. */ readonly exhibit?: Exhibit;
  /** Height and depth of what it rests on. */ readonly perch: number; readonly perchDepth: number;
  /** The most it is ever enlarged. */ readonly growth: number;
}
/** An act, at the second it lands. */
export interface TimedAct extends Act { readonly time: number; /** Where the hands are as something changes hands or is let go. */ readonly release: Vec3 }
export interface Centre { readonly name: string; readonly design: ThingDesign; readonly height: number; readonly forward: number; readonly exhibit?: Exhibit }
export interface Scene { readonly timed: TimedShot; readonly centre?: Centre; readonly items: readonly Item[]; readonly spots: readonly Spot[]; readonly acts: readonly TimedAct[] }
/** How tall a character of height 1 stands, near enough, in every style. */
export const STATURE = 1.87;
/** How much room a body takes up, at its largest. */
export interface Extent { readonly halfWidth: number; readonly top: number }

const PERSONAL_SPACE = 0.14;
/** Nobody can do a thing before the picture has been seen, nor two things at once. */
const SETTLING = 0.35;
const BETWEEN_ACTS = 0.55;
/** Whoever comes in is already on the way when the word is said. */
const HEAD_START = 0.3;
/** From the edge of the furniture to whatever stands on it. */
const MARGIN = 0.06;
const GAPS = [0.1, 0.24] as const;
/** Things this close to each other only touch. */
const CLOSE = 0.01;
const STEP_BACK = 0.28;
/** Things lie a little nearer to the viewer than people sit. */
const IN_FRONT = 0.06;
/** Long furniture pushes everybody to the sides of a tall picture, so it is built only as long as those on it need. */
const BUILT_TO_FIT: ReadonlySet<Thing["base"]> = new Set(["table", "desk", "counter", "sofa", "bench"]);
const WIDTHS_AT_CENTRE = [1.35, 2.8] as const;

/** Whether a fall shatters it. */
export const shatters = (story: Story, name: string) => { const thing = thingNamed(story, name); return thing?.breaks ?? (thing !== undefined && thing.base !== "custom" && FRAGILE.has(thing.base)); };
/** When an act happens, given when its word is said. */
export const actedAt = (does: Act["does"], spoken: number, from: number, previous = -Infinity) =>
  does === "enter" ? Math.max(from, spoken - HEAD_START) : does === "leave" ? spoken : Math.max(spoken, from + SETTLING, previous + BETWEEN_ACTS);

/** Longer than this, a thing beside the furniture makes sense; anything smaller belongs on it. */
const TOO_BIG_FOR_THE_TOP = 0.65;
/** Whoever works behind furniture up to this height stands high enough for their hands to be seen over it. */
const LOW_ENOUGH_TO_WORK_AT = 1.2;
const HANDS_AT = 0.58;
/** The most a body or a thing is ever enlarged by its own beats. */
export const biggest = ({ beats = [] }: { readonly beats?: readonly Beat<string>[] }) => Math.max(1, ...beats.filter(({ part }) => part === "size").map(({ to }) => to / 100));
/** Someone new, so whatever happened to the last one does not matter. */
const ARRIVALS: ReadonlySet<Exhibit["motion"]> = new Set(["pop-in", "drop-in", "slide-in"]);

/** In seconds. Longer than any shot. */
const LONG_AGO = 60;

interface Stage {
  readonly story: Story; readonly things: Things; readonly shots: readonly TimedShot[];
  readonly secondOf: (timed: TimedShot, word: number) => number;
  readonly extentOf: (member: CastMember) => Extent;
  /** The middle of a piece of scenery. */ readonly landmarkOf: (place: string, name: string) => Vec3 | undefined;
}

export const layOutScenes = ({ story, things, shots, secondOf, extentOf, landmarkOf }: Stage): Scene[] => {
  const orderOf = (who: string) => story.characters.findIndex(({ id }) => id === who);
  const inOrder = (cast: readonly CastMember[]) => cast.map((member, i) => ({ member, i })).sort((a, b) => orderOf(a.member.who) - orderOf(b.member.who));
  /** How high somebody reaches at one level of their effect. No style has a say in it: what they let go of falls from there, and the sound of its landing is mixed without knowing the style. */
  const heightAt = (member: CastMember, level: number) => hoverUnder(member.effect, level) + sizeUnder(member.effect, level) * biggest(member) * STATURE * story.characters[orderOf(member.who)]!.height;
  const tallest = (member: CastMember) => Math.max(heightAt(member, member.level), heightAt(member, member.levelAfter));
  const whereabouts = ({ where = "beside" }: CastMember): Where => where;
  const bodyOf = (name: string, { width, height }: ThingDesign): Body => ({ width, height, breaks: shatters(story, name) });

  /** Long thin things lie on their side, out of everybody's face. */
  const liesDown = (name: string) => { const base = thingNamed(story, name)?.base; const { width, height } = things(name); return base === "custom" ? height > 0.4 && height > 2 * width : base !== undefined && LAID_DOWN.has(base); };
  const widthOnTop = (name: string) => { const { width, height } = things(name); return liesDown(name) ? height : width; };

  /** Everybody who is ever on the centre piece of a place, with the room they need. */
  const climbersIn = (place: string) => story.characters.flatMap(({ id }) => {
    const halves = shots.filter(({ shot }) => shot.place === place).flatMap(({ shot }) => shot.cast.filter((m) => m.who === id && whereabouts(m) === "on").map((m) => extentOf(m).halfWidth));
    return halves.length ? [{ name: id, width: 2 * Math.max(...halves) }] : [];
  });

  const centreOf = (shot: Shot): Centre | undefined => {
    const standing = story.places.find(({ id }) => id === shot.place)?.centre;
    const under = shot.exhibits.some(({ onTop }) => onTop) ? shot.exhibits[0] : undefined;
    const name = standing || under?.thing;
    if (!name) return undefined;
    const base = thingNamed(story, name)?.base;
    const needed = climbersIn(shot.place).reduce((sum, { width }) => sum + width + GAPS[0], 2 * MARGIN);
    const design = base && BUILT_TO_FIT.has(base) ? resized(things(name), clamp(needed, ...WIDTHS_AT_CENTRE)) : things(name);
    const surface = base && base !== "custom" ? SURFACES[base] : undefined;
    return { name, design, height: surface?.height ?? design.height, forward: surface?.forward ?? 0, exhibit: standing ? undefined : under };
  };

  /** Sides are given out per place, so that nobody changes sides at a cut. */
  const sideIn = (place: string, who: string): -1 | 1 => {
    const beside = [...new Set(shots.filter(({ shot }) => shot.place === place).flatMap(({ shot }) => shot.cast.filter((m) => whereabouts(m) === "beside").map((m) => m.who)))].sort((a, b) => orderOf(a) - orderOf(b));
    return beside.indexOf(who) % 2 ? 1 : -1;
  };
  const atCentre = (shot: Shot, member: CastMember, { name, design, height, forward }: Centre): Spot => {
    const { halfWidth } = extentOf(member);
    const where = whereabouts(member);
    const alike = inOrder(shot.cast).filter((one) => whereabouts(one.member) === where);
    const rank = alike.findIndex((one) => one.member.who === member.who);
    if (where === "on") return { x: onTopOf(shot.place, { design, height, forward, name }).get(member.who)?.x ?? 0, y: height, z: forward, yaw: 0.14, partner: 1 };
    const spread = (rank - (alike.length - 1) / 2) * (2 * halfWidth + PERSONAL_SPACE);
    if (where === "behind") return { x: spread, y: height <= LOW_ENOUGH_TO_WORK_AT ? Math.max(0, height - HANDS_AT * tallest(member)) : 0, z: -design.depth / 2 - 0.26, yaw: alike.length > 1 ? -0.25 * Math.sign(spread) : 0.1, partner: alike.length > 1 ? (-Math.sign(spread) as -1 | 0 | 1) : 1 };
    const side = sideIn(shot.place, member.who);
    /** Whoever shares a side stands further out. */
    const inside = alike.slice(0, rank).filter((one) => sideIn(shot.place, one.member.who) === side).reduce((sum, one) => sum + 2 * extentOf(one.member).halfWidth + PERSONAL_SPACE, 0);
    return { x: side * (design.width / 2 + halfWidth * 0.85 + 0.05 + inside), y: 0, z: inside ? 0.3 : 0.12, yaw: -0.5 * side, partner: -side as 1 | -1 };
  };

  /** Everybody and everything that is ever on top of a centre piece, side by side, so that nothing hides anything and all of it stays where it is from shot to shot. Where it gets crowded, taller things stand `back` behind the shorter ones they would run into. */
  const onTopOf = (place: string, centre: Centre): ReadonlyMap<string, { readonly x: number; readonly back: number }> => {
    const here = shots.filter(({ shot }) => shot.place === place).map(({ shot }) => shot);
    const names = [...new Set([
      ...(story.places.find(({ id }) => id === place)?.props ?? []),
      ...here.flatMap(({ exhibits, acts = [] }) => [...exhibits.filter(({ thing, onTop }) => onTop || Math.max(things(thing).width, things(thing).height) < TOO_BIG_FOR_THE_TOP).map(({ thing }) => thing).filter((name) => name !== centre.name), ...acts.filter(({ does }) => does === "put-down").map(({ thing }) => thing)]),
    ])];
    /** Whoever is first to handle a thing has it close by. */
    const handlerOf = (name: string) => { const act = here.flatMap(({ acts = [] }) => acts).find(({ thing, does }) => thing === name && does !== "look-at"); return act && here.flatMap(({ cast }) => cast).find(({ who }) => who === act.who); };
    const rank = (name: string) => {
      const handler = handlerOf(name);
      if (handler && whereabouts(handler) === "beside") return sideIn(place, handler.who) < 0 ? 0 : 4;
      return handler ? 2 : 3;
    };
    const loads = [...climbersIn(place).map((one) => ({ ...one, rank: 1 })), ...names.map((name) => ({ name, width: widthOnTop(name), rank: rank(name) }))].sort((a, b) => a.rank - b.rank);
    const room = centre.design.width - 2 * MARGIN;
    const filled = loads.reduce((sum, { width }) => sum + width, 0);
    const gap = loads.length > 1 ? Math.min(GAPS[1], (room - filled) / (loads.length - 1)) : 0;
    const span = filled + gap * (loads.length - 1);
    const spare = Math.max(0, room - span);
    /** Whatever only a neighbour handles is at that neighbour's edge; the rest leans towards the far one. */
    let left = -room / 2 + spare * (loads[0]?.rank === 0 ? 0 : loads.at(-1)?.rank === 4 ? 1 : loads.length > 1 ? 0.6 : 0.5) - Math.max(0, span - room) / 2;
    const row = loads.map(({ name, width }) => { const x = left + width / 2; left += width + gap; return { name, width, x }; });
    const isThing = (name: string) => names.includes(name);
    /** Whatever rises behind the seat of a sofa ends the room there is. */
    const rear = Math.max(-centre.design.depth / 2, ...centre.design.blocks.filter(({ y, height, z, depth }) => y + height > centre.height + CLOSE && z + depth / 2 < centre.forward).map(({ z, depth }) => z + depth / 2));
    const roomBehind = (name: string) => clamp(centre.forward + IN_FRONT - things(name).depth / 2 - rear, 0, STEP_BACK);
    const hides = (one: (typeof row)[number]) => row.some((other) => isThing(other.name) && Math.abs(one.x - other.x) < (one.width + other.width) / 2 - CLOSE && things(other.name).height < things(one.name).height);
    return new Map(row.map((one) => [one.name, { x: one.x, back: isThing(one.name) && hides(one) ? roomBehind(one.name) : 0 }]));
  };

  /** Without a centre piece the cast stands in a row, with small things in front of it and large ones behind. */
  const inARow = (shot: Shot, floor: readonly { readonly design: ThingDesign; readonly growth: number }[]) => {
    const row = inOrder(shot.cast);
    const extents = row.map(({ member }) => extentOf(member));
    const standing = extents.length ? extents : floor.map(({ design }) => ({ halfWidth: design.width / 2, top: design.height }));
    if (!standing.length) return { spots: [], floor: [] };
    const reached = { 1: standing[0]!.halfWidth, [-1]: standing[0]!.halfWidth };
    const alone = standing.length === 1;
    const places = standing.map(({ halfWidth }, i): Spot => {
      if (i === 0) return { x: 0, y: 0, z: 0, yaw: alone && !floor.length ? 0.12 : standing.length <= 2 ? 0.28 : 0, partner: alone && !floor.length ? 0 : 1 };
      const side = (i % 2 ? 1 : -1) as 1 | -1;
      const x = side * (reached[side] + halfWidth + PERSONAL_SPACE);
      reached[side] = Math.abs(x) + halfWidth;
      return { x, y: 0, z: standing.length === 2 ? 0.12 : -0.35, yaw: -0.5 * side, partner: -side as 1 | -1 };
    });
    if (!extents.length) return { spots: [], floor: places };
    const between = (places[1]?.x ?? 0) / 2;
    const shortest = Math.min(...extents.map(({ top }) => top));
    return {
      spots: row.map((_, i) => places[row.findIndex((one) => one.i === i)]!),
      floor: floor.map(({ design, growth }, e): Spot => {
        const side = (e % 2 ? -1 : 1) as 1 | -1;
        const low = design.height * growth < shortest * 0.62;
        const halfWidth = design.width / 2;
        const x = extents.length > 1 ? (e ? -between + side * halfWidth : between) : side * (extents[0]!.halfWidth * 0.55 + halfWidth + (low ? 0.16 : 0));
        return { x, y: 0, z: low ? 0.35 + extents.length * 0.1 : -0.35 - (design.depth * growth) / 2, yaw: 0, partner: -side as 1 | -1 };
      }),
    };
  };

  const chestOf = ({ shot, hitAt }: TimedShot, spots: readonly Spot[], who: string, time: number): Vec3 => {
    const i = shot.cast.findIndex((member) => member.who === who);
    const { x, y, z, yaw } = spots[i]!;
    const member = shot.cast[i]!;
    const top = heightAt(member, time < hitAt ? member.level : member.levelAfter);
    return [x + Math.sin(yaw) * 0.3 * top, y + 0.5 * top, z + Math.cos(yaw) * 0.22 * top];
  };
  /** Halfway to whoever takes it, or out in front on the open side. */
  const releaseOf = (timed: TimedShot, spots: readonly Spot[], { who, to, does }: Act, time: number): Vec3 => {
    const { shot } = timed;
    const [x, y, z] = chestOf(timed, spots, who, time);
    if (does === "give" && to && to !== who) { const [tx, ty, tz] = chestOf(timed, spots, to, time); return [(x + tx) / 2, Math.min(y, ty) + 0.05, Math.max(z, tz) + 0.05]; }
    const i = shot.cast.findIndex((member) => member.who === who);
    return [x + (spots[i]!.partner || 1) * extentOf(shot.cast[i]!).halfWidth * 0.7, y + 0.08, z];
  };

  /** What became of the things of each place so far, once all of it has come to rest. */
  const remembered = new Map<string, Map<string, Placement>>();
  return shots.map((timed): Scene => {
    const { shot, from, until } = timed;
    const centre = centreOf(shot);
    const place = story.places.find(({ id }) => id === shot.place);
    const memory = remembered.get(shot.place) ?? new Map<string, Placement>();
    remembered.set(shot.place, memory);

    const props = place?.props ?? [];
    const exhibits = shot.exhibits.filter((exhibit) => exhibit !== centre?.exhibit && !props.includes(exhibit.thing));
    const held = shot.cast.filter(({ holds }) => holds && !props.includes(holds) && !exhibits.some(({ thing }) => thing === holds)).map(({ holds }) => holds);
    const present = [
      ...props.map((name, i) => ({ name, onTop: true, index: i, exhibit: undefined })),
      ...exhibits.map((exhibit, i) => ({ name: exhibit.thing, onTop: exhibit.onTop, index: props.length + i, exhibit })),
      ...held.map((name) => ({ name, onTop: true, index: props.length, exhibit: undefined })),
    ].map((one) => {
      const natural = things(one.name);
      const small = Math.max(natural.width, natural.height) < TOO_BIG_FOR_THE_TOP;
      const growth = (one.exhibit?.motion === "grow" ? 1.4 : 1) * biggest(one.exhibit ?? {});
      return { ...one, onTop: one.onTop || (!!centre && small), design: natural, growth, holder: shot.cast.find(({ holds }) => holds === one.name)?.who };
    });

    const onFloor = present.filter(({ onTop, holder }) => !holder && !(centre && onTop));
    const row = centre ? undefined : inARow(shot, onFloor);
    const spots = centre ? shot.cast.map((member) => atCentre(shot, member, centre)) : row!.spots;
    const onTop = centre && onTopOf(shot.place, centre);
    const slotOf = ({ name, design, onTop: rests, index: i, holder }: (typeof present)[number]): Vec3 => {
      if (centre && rests) { const { x, back } = onTop!.get(name) ?? { x: centre.design.width / 2 - design.width / 2, back: 0 }; return [x, centre.height, centre.forward + IN_FRONT - back]; }
      if (centre) return [(i % 2 ? -1 : 1) * (centre.design.width / 2 + design.width / 2 + 0.2), 0, design.height < 0.7 ? centre.design.depth / 2 + 0.3 : -0.2];
      const spot = row!.floor[onFloor.findIndex((one) => one.name === name)];
      const nearby = spots[shot.cast.findIndex(({ who }) => who === holder)];
      return spot ? [spot.x, 0, spot.z] : [(nearby?.x ?? 0) + 0.4, 0, 0.4];
    };

    let last = new Map<string, number>();
    const acts = [...(shot.acts ?? [])].sort((a, b) => a.at - b.at).map((act): TimedAct => {
      const spoken = secondOf(timed, act.at);
      const time = actedAt(act.does, spoken, from, last.get(act.who));
      last = new Map([...last, [act.who, time]]);
      return { ...act, time, release: releaseOf(timed, spots, act, time) };
    }).sort((a, b) => a.time - b.time);

    /** Everything on top that a pushed thing could run into. */
    const slots = [...(onTop ?? [])].filter(([name]) => !memory.get(name)?.moved).map(([name, { x }]) => ({ name, x }));
    const catcherOf = (to: string, time: number): Happening["catcher"] => {
      if (!to) return undefined;
      if (shot.cast.some(({ who }) => who === to)) return { at: chestOf(timed, spots, to, time), person: true };
      const other = present.find(({ name }) => name === to);
      const [x, y, z] = other ? slotOf(other) : [0, 0, 0];
      const at: Vec3 | undefined = other ? [x, y + other.design.height * 0.6, z] : centre?.name === to ? [0, centre.height * 0.8, 0] : landmarkOf(shot.place, to);
      return at && { at, person: false };
    };
    const isHere = (who: string) => shot.cast.some((member) => member.who === who);
    const isNeeded = (name: string) => shot.focus === name || acts.some(({ thing, to }) => thing === name || to === name);
    const items = present.map((one): Item => {
      const { name, design, growth, exhibit, holder, onTop: rests } = one;
      const lying = !!centre && rests && liesDown(name);
      const [atX, atY, atZ] = slotOf(one);
      const slot: Vec3 = lying ? [atX - design.height / 2, atY + design.width / 2, atZ] : [atX, atY, atZ];
      const slotRoll = lying ? -Math.PI / 2 : 0;
      const left = exhibit && ARRIVALS.has(exhibit.motion) ? undefined : memory.get(name);
      /** Whoever carried a thing off keeps it, until a shot without them is about it: by then they have put it back. */
      const before = left?.holder && !isHere(left.holder) && (exhibit || isNeeded(name)) ? undefined : left;
      const start = holder ? inHandOf(holder) : before ?? resting(slot, slotRoll);
      const body = bodyOf(name, design);
      const perch = centre && rests ? centre.height : 0;
      const happenings: Happening[] = [];
      for (const { who, does, to, time, release } of acts.filter(({ thing, does: deed }) => thing === name && DEEDS_TO_THINGS.has(deed))) {
        const now = placementAt(start, happenings, body, time);
        const spot = spots[shot.cast.findIndex((member) => member.who === who)]!;
        const [dx, dz] = [now.x - spot.x, now.z - spot.z];
        const distance = Math.hypot(dx, dz) || 1;
        const away = [dx / distance, dz / distance] as const;
        const [halfWidth, front] = centre ? [centre.design.width / 2, centre.design.depth / 2] : [0, 0];
        /** The easiest edge to push it over: near, and roughly the way the push goes. */
        const inTheWay = (side: -1 | 1) => (slots.some(({ name: other, x }) => other !== name && (x - now.x) * side > 0.05) ? 2 : 0);
        const exits = [
          { ease: away[0] - inTheWay(1) - 1.2 * (halfWidth - now.x), edge: [halfWidth, now.y, now.z] as Vec3, way: [1, 0] as const },
          { ease: -away[0] - inTheWay(-1) - 1.2 * (halfWidth + now.x), edge: [-halfWidth, now.y, now.z] as Vec3, way: [-1, 0] as const },
          { ease: away[1] - 1.2 * (front - now.z), edge: [now.x, now.y, front] as Vec3, way: [0.12, 1] as const },
        ];
        const exit = exits.reduce((best, one) => (one.ease > best.ease ? one : best));
        const aside = to ? away : [Math.sign(spot.partner || 1), 0] as const;
        happenings.push({ at: time, does, who, to, slot, slotRoll, edge: exit.edge, away: does === "push-off" && perch ? exit.way : does === "throw" ? aside : away, release, catcher: catcherOf(to, time) });
      }
      return { name, design, body, slot, start, happenings, exhibit, perch, perchDepth: perch && centre ? centre.design.depth : 0, growth };
    });

    for (const { name, start, happenings, body, exhibit, slot } of items) {
      const [x, , z] = slot;
      const ended = placementAt(start, happenings, body, until + LONG_AGO);
      /** What it did by itself only counts if nobody handled it. */
      const toppled = ended.moved ? undefined : exhibit?.motion === "break" || (exhibit?.motion === "fall-off" && body.breaks) ? { ...resting([x, 0, z + (exhibit.motion === "fall-off" ? 0.7 : 0)]), broken: LONG_AGO, landed: LONG_AGO }
        : exhibit?.motion === "fall-off" || exhibit?.motion === "tip-over" ? { ...resting([x, body.width / 2, z + (exhibit.motion === "fall-off" ? 0.7 : 0)]), roll: -Math.PI / 2, landed: LONG_AGO } : undefined;
      if (toppled) memory.set(name, { ...toppled, moved: true });
      else if (ended.moved) memory.set(name, ended);
      else memory.delete(name);
    }
    return { timed, centre, items, spots, acts };
  });
};
