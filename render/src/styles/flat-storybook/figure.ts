/** Puts one performer on the page: joints go where the scene has them, so that hands meet what they touch, and the body is drawn flat between them. */
import { COLORS as C } from "../../colors.ts";
import { faceSpotOf, type ThingDesign } from "../../design/thing.ts";
import type { Performer } from "../../director.ts";
import { add, apply, clamp, dot, lerp, normalize, sub, type Transform, type Vec2, type Vec3 } from "../../geometry.ts";
import { armTransform, bodyTransform, CROUCH_DEPTH, handAt, headTransform } from "../../pose.ts";
import type { Character } from "../../story-spec.ts";
import { drawBack, drawHand, drawLeg, drawTorso, FORM, hasBack, shoeColor, STORYBOOK_PHYSIQUE, torsoColor, type Grip, type Torso } from "./body.ts";
import { band, createBrush, limb, oval, type Brush, type Paints, type Pen } from "./brush.ts";
import type { Cutout } from "./cutouts.ts";
import { drawFace, FEATURES } from "./face.ts";
import { drawBehindHead, drawHead, hairFallsBehind, seatOn, type Portrait, type Turn } from "./head.ts";
import type { Lens } from "./lens.ts";
import type { StorybookPose } from "./manner.ts";
import type { Piece } from "./order.ts";
import { mixed } from "./tones.ts";

export interface Drawn extends Piece { readonly draw: () => void }
/** Some of the cutouts a thing is made of. Those that end up next to each other are painted together, inside one contour. */
export interface CutPiece extends Piece { readonly cutouts: readonly Cutout[]; readonly paint: (cutouts: readonly Cutout[]) => void }
export interface Studio {
  readonly pen: Pen; readonly lens: Lens; readonly t: number;
  readonly paints: Omit<Paints, "contour">;
  /** The blocks of a living thing, drawn as part of its owner. */ readonly cutouts: (design: ThingDesign, at: Transform, owner: number, rank: number) => readonly CutPiece[];
  /** Where a point on a thing ends up on the page. */ readonly spotOn: (design: ThingDesign, at: Transform, point: Vec3) => Vec2;
  /** The highest surface below `height` at a spot in the scene. */ readonly floorUnder: (x: number, z: number, height: number) => number;
  /** What a hand is on, if anything, and whether it is small enough to close the fingers around. */ readonly heldAt: (performer: Performer, side: -1 | 1, hand: Vec3) => { readonly owner: number; readonly small: boolean; } | undefined;
  /** Whether a hand has gone through something on its way from the shoulder, such as the back of a sofa. */ readonly isBlocked: (shoulder: Vec3, hand: Vec3) => boolean;
}

const { hip: HIP, neck: NECK } = STORYBOOK_PHYSIQUE;
const SIDES = [-1, 1] as const;
export const contourAt = (pixelsPerMetre: number) => clamp(pixelsPerMetre * 0.0125, 1.8, 9);

/** Draws in its own units with y up, at a spot on the page. */
const framed = ({ pen, paints }: Studio, [x, y]: Vec2, [ux, uy]: Vec2, scale: number, contour: number, draw: (brush: Brush) => void) => {
  pen.save();
  pen.transform(-uy * scale, ux * scale, ux * scale, uy * scale, x, y);
  draw(createBrush(pen, { ...paints, contour: contour / scale }));
  pen.restore();
};
const directionOn = (from: Vec2, to: Vec2, fallback: Vec2): Vec2 => { const [dx, dy] = [to[0] - from[0], to[1] - from[1]]; const far = Math.hypot(dx, dy); return far < 1e-3 ? fallback : [dx / far, dy / far]; };
const axesOf = (at: Transform) => [0, 1, 2].map((i) => normalize([at[i]!, at[4 + i]!, at[8 + i]!])) as unknown as readonly [Vec3, Vec3, Vec3];
/** How somebody is turned, as the viewer sees it. */
const turnOf = (at: Transform, { eye }: Lens): Turn => {
  const [right, up, forward] = axesOf(at);
  const towards = normalize(sub(eye, [at[3]!, at[7]!, at[11]!]));
  return { around: Math.atan2(dot(towards, right), dot(towards, forward)), above: Math.asin(clamp(dot(towards, up), -1, 1)) };
};

type Joints = readonly [hip: Vec3, knee: Vec3, ankle: Vec3];
const ANKLE = 0.05;
const LEG = HIP - ANKLE;
const HIP_APART = 0.088;
const SEATED = 1.1;
/** Legs swung this far forward belong to somebody sitting: they hang over an edge if there is one, or else fold up underneath. */
const seatedLeg = (standing: Transform, side: -1 | 1, floorUnder: Studio["floorUnder"], size: number): Joints => {
  const hip: Vec3 = [side * HIP_APART, HIP, 0];
  const seat = apply(standing, hip);
  const edge = apply(standing, [side * 0.12, HIP, 0.42]);
  if (seat[1] - floorUnder(edge[0], edge[2], seat[1]) > 0.26 * size) return [hip, [side * 0.13, HIP - 0.01, 0.31], [side * 0.12, HIP - 0.31, 0.35]];
  return [hip, [side * 0.3, HIP - 0.02, 0.14], [side * -0.03, HIP - 0.085, 0.25 + (side > 0 ? 0.04 : 0)]];
};
/** The foot stays where it was planted, and a crouch folds the knee forwards and outwards. */
const standingLeg = (side: -1 | 1, swing: number, crouch: number): Joints => {
  const hip: Vec3 = [side * HIP_APART, HIP * (1 - CROUCH_DEPTH * crouch), 0];
  const ankle: Vec3 = [side * (HIP_APART + 0.012 + crouch * 0.05), HIP - Math.cos(swing) * LEG, Math.sin(swing) * LEG];
  const [reach, middle] = [sub(ankle, hip), add(hip, ankle).map((v) => v / 2) as unknown as Vec3];
  const bend = Math.sqrt(Math.max(0, (LEG / 2) ** 2 - dot(reach, reach) / 4));
  const outward = normalize([side * 0.5, 0.12, 0.85]);
  return [hip, [middle[0] + outward[0] * bend, middle[1] + outward[1] * bend, middle[2] + outward[2] * bend], ankle];
};

/** Clothes that leave the forearms bare. */
const SHORT_SLEEVED: ReadonlySet<Character["outfit"]> = new Set(["apron", "dress", "overalls", "plain", "backpack"]);
const sleeveOf = (character: Character) => (character.outfit === "coat" ? C[character.accent] : torsoColor(character));
const ROOM = 0.2;
/** Where the arm of a living thing comes out: the spot on its body nearest to the shoulder, a little inside. */
const socketOn = ({ blocks }: ThingDesign, [x, y]: Vec2): Vec2 => {
  const spots = blocks.map((b): Vec2 => {
    const [middle, half, up] = [b.y + b.height / 2, b.width / 2, clamp((y - b.y) / b.height, 0, 1)];
    if (b.shape === "ball") { const [dx, dy] = [(x - b.x) / half, (y - middle) / (b.height / 2)]; const out = Math.max(1, Math.hypot(dx, dy)); return [b.x + (dx / out) * half * 0.8, middle + (dy / out) * (b.height / 2) * 0.8]; }
    const reach = half * (b.shape === "cone" || b.shape === "roof" ? 1 - up : 1) * 0.88;
    return [clamp(x, b.x - reach, b.x + reach), b.y + b.height * clamp(up, 0.08, 0.92)];
  });
  const far = ([sx, sy]: Vec2) => Math.hypot(sx - x, sy - y);
  return spots.reduce((nearest, spot) => (far(spot) < far(nearest) ? spot : nearest));
};

export const figure = (performer: Performer, owner: number, studio: Studio): (Drawn | CutPiece)[] => {
  const { role: { character, build, alive, seed }, mood } = performer;
  const pose: StorybookPose = performer.pose;
  const { lens, t, floorUnder, heldAt, isBlocked } = studio;
  const { trailing: loose = [0, 0], hands: gestures } = pose;
  const root = bodyTransform(build, pose);
  const standing = bodyTransform(build, { ...pose, crouch: 0 });
  const headAt = headTransform(build, pose);
  const middle = apply(root, [0, (HIP + NECK) / 2, 0]);
  const depth = lens.depthOf(middle);
  if (depth < 0.5) return [];
  const scale = lens.scaleAt(depth) * pose.size;
  const contour = contourAt(scale);
  const slim = alive ? 0.72 : 1;
  const skin = C[character.skin];

  const [hips, neck] = [lens.place(apply(root, [0, HIP, 0])), lens.place(apply(root, [0, NECK, 0]))];
  /** Limbs are drawn in metres from the hips. */
  const [ox, oy] = hips;
  const flat = (point: Vec3): Vec2 => { const [x, y] = lens.place(point); return [(x - ox) / scale, (oy - y) / scale]; };
  const inMetres = (draw: (brush: Brush) => void) => framed(studio, hips, [0, -1], scale, contour, draw);
  const depthsOf = (points: readonly Vec3[]) => { const depths = points.map(lens.awayOf); return { near: Math.min(...depths) - 0.04 * pose.size, far: Math.max(...depths) + 0.04 * pose.size }; };
  const pieceOf = (rank: number, points: readonly Vec3[], room: number, draw: () => void, over?: number, upright = room): Drawn => {
    const [placed, heights, around, beyond] = [points.map(lens.place), points.map(([, y]) => y), room * scale, upright * scale];
    const [xs, ys] = [placed.map(([x]) => x), placed.map(([, y]) => y)];
    return {
      owner, rank, draw, over, ...depthsOf(points), low: Math.min(...heights), high: Math.max(...heights),
      left: Math.min(...xs) - around, right: Math.max(...xs) + around, top: Math.min(...ys) - beyond, bottom: Math.max(...ys) + beyond,
    };
  };

  const turn = turnOf(root, lens);
  const facing = -turn.around;
  const [c, s] = [Math.cos(facing), Math.sin(facing)];
  const facingUs = c > -0.15;
  const seated = Math.min(...pose.legs) > SEATED;
  const hang = seated ? 0.12 : 1 - 0.62 * pose.crouch;
  const bodyUp = directionOn(hips, neck, [0, -1]);
  const tall = clamp(Math.hypot(neck[0] - hips[0], neck[1] - hips[1]) / ((NECK - HIP) * scale), 0.55, 1.5);
  /** The body keeps its width when it leans towards us, but not its height. */
  const clothed = (draw: (torso: Torso) => void) => framed(studio, hips, bodyUp, scale, contour, (brush) => {
    brush.pen.scale(1 / Math.sqrt(1 + pose.stretch), tall);
    brush.pen.translate(0, -FORM.hip);
    const wide = Math.abs(c) + 0.72 * Math.abs(s);
    draw({ brush, top: torsoColor(character), accent: C[character.accent], skin, species: character.species, wide, front: Math.max(0.3, Math.abs(c)), middle: s * 0.1 * Math.sign(c || 1), facingUs, trailing: [loose[0] * 0.45, loose[1] * 0.4], hang });
  });

  const legs = SIDES.map((side) => {
    const swing = pose.legs[side < 0 ? 0 : 1];
    const joints = (seated ? seatedLeg(standing, side, floorUnder, pose.size) : standingLeg(side, swing, pose.crouch)).map((joint) => apply(standing, joint)) as unknown as Joints;
    const [hip, knee, ankle] = joints.map(flat) as unknown as [Vec2, Vec2, Vec2];
    /** Toes point the way the body faces, and outwards when it faces us. */
    const toe: Vec2 = [clamp(s * 0.13 + side * 0.055 * Math.max(0.15, c), -0.13, 0.13) * slim, c > 0 ? -0.012 : 0.012];
    const color = C[character.legs];
    return { depth: lens.depthOf(joints[1]), joints, draw: () => inMetres((brush) => drawLeg(brush, [hip, knee, ankle], limb(hip, knee, ankle, [0.08 * slim, 0.058 * slim, 0.042 * slim]), toe, { leg: color, shoe: shoeColor(color) }, slim)) };
  }).sort((a, b) => b.depth - a.depth);

  const headMiddle = apply(headAt, [0, build.headHeight / 2, 0]);
  const headDepth = lens.depthOf(headMiddle);
  const arms = SIDES.map((side) => {
    const shoulder = armTransform(build, pose, side);
    const [jointX, jointY] = build.armJoint;
    const socket = alive && socketOn(alive, [side * jointX, jointY - build.neck]);
    const [from, elbow, hand] = [socket ? apply(headAt, [...socket, 0]) : apply(shoulder, [0, 0, 0]), apply(shoulder, [0, -build.armLength / 2, 0]), handAt(build, pose, side)];
    const [a, b, h] = [flat(from), flat(elbow), flat(hand)];
    const [handDepth, elbowDepth] = [lens.depthOf(hand), lens.depthOf(elbow)];
    const [before, faceHigh] = [(depth - (handDepth + elbowDepth) / 2) / pose.size, hand[1] > apply(headAt, [0, 0, 0])[1] - 0.1 * pose.size];
    const rank = alive ? (before > 0.22 ? 4 : 2) : !facingUs ? (before > 0.12 ? 4 : 2) : before < -0.1 ? 2 : faceHigh && headDepth - handDepth > 0.08 * pose.size ? 7 : 4;
    const blocked = isBlocked(from, hand);
    const held = blocked ? undefined : heldAt(performer, side, hand);
    const grip: Grip = held?.small ? "fist" : gestures?.[side < 0 ? 0 : 1] ?? "relaxed";
    const away = directionOn(b, h, [0, -1]);
    const wrist: Vec2 = [h[0] - away[0] * 0.035, h[1] - away[1] * 0.035];
    const inward = (Math.sign(-side * c) || 1) as 1 | -1;
    const sleeve = sleeveOf(character);
    const [short, cuff] = [SHORT_SLEEVED.has(character.outfit) && !alive, mixed(sleeve, "#fff4e0", 0.35)];
    const pieces = [
      pieceOf(rank, [from, elbow, hand], 0.09, () => inMetres((brush) => {
        const whole = limb(a, b, wrist, [0.058 * slim, 0.045 * slim, 0.034 * slim]);
        if (short) {
          brush.mass([{ path: whole, color: skin, shade: 0.016 }]);
          brush.mass([{ path: limb(a, b, [lerp(b[0], wrist[0], 0.12), lerp(b[1], wrist[1], 0.12)], [0.062, 0.053, 0.052]), color: sleeve, shade: 0.02 }]);
        } else brush.mass([{ path: whole, color: alive ? skin : sleeve, shade: 0.02 * slim }]);
        if (alive) return;
        /** A sleeve runs on into the shirt, so no line goes round the shoulder. */
        if (rank === 4) brush.fill(oval(a[0] - side * Math.sign(c) * 0.026, a[1] - 0.008, 0.05, 0.058), sleeve);
        const [dx, dy] = directionOn(b, wrist, [0, -1]);
        if (!short) brush.mass([{ path: band([[wrist[0] - dx * 0.045, wrist[1] - dy * 0.045], [wrist[0] - dx * 0.01, wrist[1] - dy * 0.01]], () => 0.042), color: cuff }], 0.7);
      }), held?.small ? held.owner : undefined),
      pieceOf(rank + 0.5, [hand], 0.1, () => inMetres((brush) => drawHand(brush, h, away, inward, grip, skin, slim)), held?.owner),
    ];
    return blocked ? pieces.map((piece) => ({ ...piece, ...depthsOf([from]) })) : pieces;
  }).flat();

  const chin = apply(headAt, [0, 0, 0]);
  const headScale = lens.scaleAt(headDepth) * pose.size * pose.headScale;
  const headUp = directionOn(lens.place(chin), lens.place(apply(headAt, [0, build.headHeight, 0])), bodyUp);
  const headTurn = turnOf(headAt, lens);
  const reaches = [chin, apply(headAt, [0, build.headHeight * build.crown, 0])];
  const legPieces = legs.map(({ joints, draw }, i) => pieceOf(1 + i * 0.1, joints, 0.12, draw));
  if (alive) return [...legPieces, ...arms, ...livingThing(alive, headAt, performer, owner, studio, headTurn, contour)];

  const portrait: Portrait = { character, expression: pose.expression, mood, turn: headTurn, trailing: loose, t: t + seed };
  const onNeck = (draw: (brush: Brush) => void) => framed(studio, lens.place(chin), headUp, headScale * build.headHeight, contourAt(headScale), draw);
  const torsoAt = [apply(root, [0, HIP - 0.04, 0]), apply(root, [0, NECK, 0])];
  const hairFalls = Math.abs(headTurn.around) < Math.PI / 2;
  const back = () => clothed((torso) => drawBack(torso, character));
  return [
    ...(hasBack(character) ? [pieceOf(facingUs ? 0 : 5, [...torsoAt, apply(root, [0, HIP * (1 - 0.6 * hang), -0.1])], ROOM + 0.25, back)] : []),
    ...(hairFallsBehind(character) ? [pieceOf(hairFalls ? 0.5 : 6.5, reaches, ROOM + 0.2, () => onNeck((brush) => drawBehindHead(brush, portrait)))] : []),
    ...legPieces,
    pieceOf(3, torsoAt, ROOM, () => clothed((torso) => drawTorso(torso, character))),
    ...arms,
    pieceOf(6, reaches, (build.headWidth / 2 + 0.16) * pose.headScale, () => onNeck((brush) => drawHead(brush, portrait)), undefined, 0.04),
  ];
};

/** The face of a living thing is flat on its front, and gone once that has turned this far. */
const FACE_LOST = 1.35;
const livingThing = (alive: ThingDesign, headAt: Transform, { role: { character }, pose, mood }: Performer, owner: number, studio: Studio, turn: Turn, contour: number): (Drawn | CutPiece)[] => {
  const { lens } = studio;
  const spot = faceSpotOf(alive);
  const body = studio.cutouts(alive, headAt, owner, 3);
  /** How far the middle of the face can move sideways before it hangs over the edge. */
  const play = Math.max(0, (spot.edge - Math.abs(spot.x)) * 0.7 - spot.size * 0.5);
  const at = studio.spotOn(alive, headAt, [spot.x, spot.y, Math.min(spot.z, play / Math.sin(FACE_LOST))]);
  const size = spot.size * lens.scaleAt(lens.depthOf(apply(headAt, [0, 0, 0]))) * pose.size * pose.headScale;
  const up = directionOn(lens.place(apply(headAt, [0, 0, 0])), lens.place(apply(headAt, [0, alive.height, 0])), [0, -1]);
  const least = (part: "near" | "low" | "left" | "top") => Math.min(...body.map((piece) => piece[part]));
  const most = (part: "far" | "high" | "right" | "bottom") => Math.max(...body.map((piece) => piece[part]));
  if (Math.abs(turn.around) > FACE_LOST) return [...body];
  return [...body, {
    owner, rank: 3.99, near: least("near"), low: least("low"), left: least("left"), top: least("top"), far: most("far"), high: most("high"), right: most("right"), bottom: most("bottom"), draw: () => framed(studio, at, up, size * 1.18, contour * 0.9, (brush) => {
      brush.pen.scale(Math.cos(turn.around), 1);
      brush.pen.translate(0, -0.47);
      drawFace(brush, { expression: pose.expression, mood, skin: spot.color, features: FEATURES, seat: seatOn({ around: 0, above: turn.above * 0.4 }), brows: mixed(C[character.hairColor], "#2b1628", 0.5), hidesMouth: false });
    }),
  }];
};
