/** A paper person: printed pieces pinned together. The pieces stand at their true depth, so hands reach over a table and feet stay on the floor. */
import * as THREE from "three";
import { COLORS as C } from "../../colors.ts";
import { faceSpotOf } from "../../design/thing.ts";
import type { Performer } from "../../director.ts";
import { HEIGHT } from "../../timing.ts";
import { add, apply, clamp, cross, dot, length, lerpVec, normalize, scaleVec, smooth, sub, type Vec3 } from "../../geometry.ts";
import { armTransform, bodyTransform, handAt, headTransform, type Pose, type Role } from "../../pose.ts";
import { drawHand, drawLimb, drawShoe, drawTail, drawTorso, HAND_EXTENT, hasTail, LIMB, limbExtent, SHOE_EXTENT, TAIL_EXTENT, TAIL_ROOT, topInk, TORSO_EXTENT, TOY_PHYSIQUE, type Grasp, type LimbPiece, type ShoeView } from "./bodies.ts";
import { drawFace, FACE_EXTENT, faceOf, keyOf, settled } from "./faces.ts";
import { flipped, headTurn, wrapped } from "./flip.ts";
import { drawHead, headExtent, skinInk } from "./heads.ts";
import { darker, INK, mix, PAPER } from "./ink.ts";
import { Model } from "./models.ts";
import { paperOf } from "./paper-pose.ts";
import { LAID_OVER, plain } from "./shading.ts";
import { densityFor, Piece, type Print, type PrintShop, type Stand, type Stock } from "./sheet.ts";

const HEAD_STOCK: Stock = { metres: TOY_PHYSIQUE.headWidth, line: 0.021, dot: 0.021, edge: 0.042 };
const FACE_STOCK: Stock = { metres: TOY_PHYSIQUE.headWidth, line: 0.018, dot: 0.018, edge: 0 };
const BODY_STOCK: Stock = { metres: 1, line: 0.0145, dot: 0.0155, edge: 0.026 };
const LIMB_STOCK: Stock = { ...BODY_STOCK, edge: 0.014 };

const SIDES = [-1, 1] as const;
const column = (t: readonly number[], i: 0 | 1 | 2): Vec3 => [t[i]!, t[4 + i]!, t[8 + i]!];
/** Pieces lie on each other in this order, and each a paper's width nearer to the lens than the one below. */
const LAYERS = { tail: -4, farArm: -2, leg: -1, torso: 0, nearArm: 3, head: 5, face: 6, raised: 8, lap: 3 } as const;
const THICKNESS = 0.007;
const ORDERS = 100;

/** How far a face can slide over its head before what is printed on it would stick out. */
const SLIDE = 0.12;
const WIDE_FACED: ReadonlySet<string> = new Set(["robot", "dinosaur", "monkey", "cow"]);
const slideOf = ({ character: { species, face } }: Role) => (WIDE_FACED.has(species) || face !== "none" ? SLIDE * 0.35 : SLIDE);
/** A head never tips so far forwards or back that its face is lost. */
const NOD = 0.35;
/** A resting hand lies this far above what it rests on, or half of it would sink in. */
const PALM = 0.075;

const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
/** The dark patch that holds somebody to the floor. */
class Contact {
  readonly mesh = new THREE.Mesh(flat, plain({ strength: { value: 0 } }, "uniform float strength; void main() { float r = length(at - 0.5) * 2.0; gl_FragColor = vec4(0.05, 0.02, 0.05, strength * pow(max(0.0, 1.0 - r), 1.3)); }", LAID_OVER));
  constructor() { this.mesh.renderOrder = 1; }
  show(x: number, height: number, z: number, width: number) {
    const near = clamp(1 - Math.max(0, height) / 1.6);
    this.mesh.position.set(x, 0.022, z);
    this.mesh.scale.set(width * (0.75 + 0.25 * near), 1, width * 0.5);
    this.mesh.material.uniforms.strength!.value = 0.75 * near;
    return this.mesh;
  }
}

/** The side of something that stands in the set. */
export interface Wall { readonly left: number; readonly right: number; readonly bottom: number; readonly top: number; readonly back: number }
/** Feet stay this far behind a wall that is in their way. */
const TOE_ROOM = 0.09;
/** Something somebody has in a hand: how far its front is in front of the hand. */
export interface Held { readonly side: -1 | 1; readonly front: number }

export interface Surroundings { readonly lens: THREE.PerspectiveCamera; readonly held: readonly Held[]; readonly walls: readonly Wall[]; /** Counts from the furthest of the cast to the nearest. */ readonly depthOrder: number }

export class Puppet {
  private readonly role: Role;
  private readonly pieces: Piece[] = [];
  private used = 0;
  private readonly contact = new Contact();
  private readonly shop: PrintShop;
  private readonly body: Model | undefined;
  private readonly skin: string;
  constructor(role: Role, shop: PrintShop) {
    this.role = role;
    this.shop = shop;
    this.body = role.alive && new Model(role.alive);
    this.skin = role.alive ? faceSpotOf(role.alive).color : skinInk(role.character.skin, role.character.species);
  }
  private lay(print: Print, stand: Stand, order: number) {
    const piece = (this.pieces[this.used++] ??= new Piece());
    return piece.place(print, stand, order);
  }

  perform(performer: Performer, { lens, held, walls, depthOrder }: Surroundings): THREE.Object3D[] {
    this.used = 0;
    const { character, build, alive } = this.role;
    const { pose } = performer;
    const { spin, face: mood, hands, wag } = paperOf(performer);
    const { size } = pose;
    const eye: Vec3 = [lens.position.x, lens.position.y, lens.position.z];
    const toLens = (from: Vec3) => normalize(sub(eye, from));
    const lensAngle = Math.atan2(eye[0] - pose.x, eye[2] - pose.z);
    const turn = wrapped(pose.yaw - lensAngle);
    const base = ORDERS * (depthOrder + 1) + 10;
    /** How many pixels a metre of this person fills in the picture. */
    const magnified = (HEIGHT * size) / (2 * Math.tan(THREE.MathUtils.degToRad(lens.fov) / 2) * length(sub(eye, [pose.x, pose.y + build.neck * size, pose.z])));
    const [bodyDensity, headDensity] = [densityFor(magnified), densityFor(magnified * pose.headScale)];
    const limbPrint = (piece: LimbPiece, color: string) => this.shop.cutOut(`${piece}|${color}`, limbExtent(piece), LIMB_STOCK, bodyDensity, (press) => drawLimb(press, piece, color));

    const nearer = (at: Vec3, layer: number): Vec3 => add(at, scaleVec(toLens(at), layer * THICKNESS * size));
    const place = (print: Print, { at, across, up }: Stand, layer: number) => this.lay(print, { at: nearer(at, layer), across, up }, base + layer);
    const shown = alive ? { angle: turn, back: Math.cos(turn) < 0 } : flipped(turn);
    const facing: Pose = { ...pose, yaw: lensAngle + shown.angle };
    const frame = bodyTransform(build, facing);
    const mirror = shown.back ? -1 : 1;
    const parts: THREE.Object3D[] = [this.contact.show(pose.x, pose.y, pose.z, size * (alive ? alive.width * 1.3 : 0.95))];

    /** A strip of paper from one joint to the next, always flat towards the lens. */
    const strip = (print: Print, nominal: number, from: Vec3, to: Vec3, layer: number) => {
      const along = sub(to, from);
      const sideways = cross(along, toLens(from));
      const across = length(sideways) < 1e-4 ? [1, 0, 0] as Vec3 : normalize(sideways);
      parts.push(place(print, { at: from, across: scaleVec(across, size), up: scaleVec(along, 1 / nominal) }, layer));
    };

    const trousers = alive ? darker(this.skin, 0.4) : C[character.legs];
    const shoes = mix(trousers, INK, 0.6);
    const seat = apply(frame, [0, build.hip, 0]);
    const grounded = bodyTransform(build, { ...pose, crouch: 0 });
    /** What somebody with stretched legs sits on. */
    let seatedOn = -Infinity;
    const toppled = smooth((Math.abs(pose.roll) - 0.6) / 0.6);
    for (const [i, side] of SIDES.entries()) {
      const swing = pose.legs[i as 0 | 1];
      const reach = (LIMB.thigh + LIMB.shin) * (build.hip / 0.5);
      const from = apply(frame, [side * 0.088, build.hip + 0.015, 0]);
      const spread = side * (0.092 + 0.1 * pose.crouch + 0.09 * smooth((swing - 0.8) / 0.4));
      const stretched = apply(grounded, [spread, build.hip - Math.cos(swing) * (build.hip - 0.035), Math.sin(swing) * reach]);
      const inTheWay = swing > 0.8 ? walls.filter(({ left, right, bottom, top, back }) => stretched[0] > left && stretched[0] < right && stretched[1] > bottom - 0.05 && stretched[1] < top && back > from[2] && back - TOE_ROOM * size < stretched[2]).map(({ back }) => back - TOE_ROOM * size) : [];
      const foot: Vec3 = [stretched[0], stretched[1], Math.min(stretched[2], ...inTheWay)];
      if (swing > 0.8) seatedOn = Math.max(seatedOn, foot[1] - 0.035 * size);
      const along = sub(foot, from);
      const bone = (reach / 2) * size;
      const slack = Math.sqrt(Math.max(0, bone ** 2 - (Math.min(length(along), bone * 2) / 2) ** 2));
      const forward: Vec3 = [Math.sin(pose.yaw), 0, Math.cos(pose.yaw)];
      const outward = scaleVec(normalize(column(frame, 0)), side);
      /** Where legs have no room, knees go up. */
      const wanted = add(inTheWay.length ? [0, 1.6, 0] : scaleVec(forward, 0.8), outward);
      const bend = sub(wanted, scaleVec(along, dot(wanted, along) / (dot(along, along) || 1)));
      const knee = add(lerpVec(from, foot, 0.5), scaleVec(normalize(bend), slack));
      /** Legs that stretch out towards the lens lie over whatever is worn above them. */
      const layer = dot(sub(foot, from), toLens(from)) > 0.22 * size ? LAYERS.lap : LAYERS.leg;
      strip(limbPrint("shin", trousers), LIMB.shin, knee, foot, layer);
      strip(limbPrint("thigh", trousers), LIMB.thigh, from, knee, layer);
      const sideways = Math.abs(Math.sin(turn)) > 0.5;
      const view: ShoeView = sideways ? "side" : "front";
      const shin = normalize(sub(knee, foot));
      const kicked = Math.max(toppled, smooth((Math.abs(swing) - 0.6) / 0.5) * Math.abs(Math.sin(turn)));
      const up = normalize(lerpVec([0, 1, 0], shin, kicked));
      const right = normalize(cross(up, toLens(foot)));
      const points = sideways ? Math.sign(Math.sin(turn)) : side * mirror;
      parts.push(place(this.shop.cutOut(`${view}|${shoes}`, SHOE_EXTENT, LIMB_STOCK, bodyDensity, (press) => drawShoe(press, view, shoes)), { at: foot, across: scaleVec(right, size * points), up: scaleVec(up, size) }, layer + 1));
    }

    const spine = column(frame, 1);
    if (!alive) {
      const across = scaleVec(column(frame, 0), mirror);
      const feet = sub(seat, scaleVec(spine, build.hip));
      const key = [character.outfit, character.top, character.accent, character.skin, character.species, shown.back].join("|");
      parts.push(place(this.shop.cutOut(`torso|${key}`, TORSO_EXTENT, BODY_STOCK, bodyDensity, (press) => drawTorso(press, character, shown.back)), { at: feet, across, up: spine }, LAYERS.torso));
      if (hasTail(character.species)) {
        const way = (pose.yaw < 0 ? 1 : -1) * mirror;
        const [c, s] = [Math.cos(wag), Math.sin(wag)];
        const root = add(feet, add(scaleVec(across, TAIL_ROOT[0] * way), scaleVec(spine, TAIL_ROOT[1])));
        parts.push(place(this.shop.cutOut(`tail|${character.species}|${character.skin}`, TAIL_EXTENT, BODY_STOCK, bodyDensity, (press) => drawTail(press, character)), { at: root, across: add(scaleVec(across, c * way), scaleVec(spine, s)), up: add(scaleVec(across, -s * way), scaleVec(spine, c)) }, shown.back ? LAYERS.torso + 1 : LAYERS.tail));
      }
    }

    const sleeve = alive ? darker(this.skin, 0.4) : darker(topInk(character), 0.1);
    const glove = alive ? PAPER : this.skin;
    const chin = apply(frame, [0, build.neck, 0]);
    for (const [i, side] of SIDES.entries()) {
      const { armJoint: [x, y], armLength } = build;
      const upper = armTransform(build, pose, side);
      const [handX, handY, handZ] = handAt(build, pose, side);
      const grip = held.find((one) => one.side === side);
      const reach: Vec3 = [handX, grip ? handY : Math.max(handY, seatedOn + PALM * size), handZ];
      const [joint, bentAt, hand] = [apply(upper, [0, 0, 0]), apply(upper, [0, -armLength / 2, 0]), reach];
      const shoulder = alive ? apply(frame, [side * (x - 0.12), y, 0]) : apply(frame, [side * x, y, 0]);
      const slack = 1 - clamp(pose.elbows[i as 0 | 1] / 0.8);
      const sag: Vec3 = scaleVec(add(scaleVec(normalize(column(frame, 0)), side * 0.03), [0, -0.012, 0]), slack * size);
      const elbow = add(add(bentAt, scaleVec(sub(shoulder, joint), 0.5)), sag);
      const ahead = dot(sub(hand, shoulder), toLens(shoulder)) / size;
      const raised = hand[1] > chin[1] - 0.05 * size && ahead > 0.12;
      const layer = ahead < -0.06 ? LAYERS.farArm : raised ? LAYERS.raised : LAYERS.nearArm;
      strip(limbPrint("upper", sleeve), LIMB.upper, shoulder, elbow, layer);
      const along = normalize(sub(hand, elbow));
      const flat = cross(along, toLens(hand));
      const across = length(flat) < 0.25 ? normalize(cross([0, 1, 0], toLens(hand))) : normalize(flat);
      const up = length(flat) < 0.25 ? cross(toLens(hand), across) : normalize(cross(toLens(hand), across));
      const thumb = -side * mirror * (up[1] < -0.2 ? -1 : 1);
      const front = grip ? grip.front : 0.012;
      /** An arm goes round what it carries, so that the hand in front never floats alone. */
      const around = (at: Vec3) => add(at, scaleVec(toLens(at), grip ? front : 0));
      strip(limbPrint("lower", sleeve), LIMB.lower, around(elbow), around(lerpVec(elbow, hand, 0.92)), layer + 1);
      const grasp: Grasp = grip ? "fist" : hands[i as 0 | 1];
      const print = this.shop.cutOut(`${grasp}|${glove}`, HAND_EXTENT, LIMB_STOCK, bodyDensity, (press) => drawHand(press, grasp, glove));
      parts.push(this.lay(print, { at: add(hand, scaleVec(toLens(hand), front + layer * THICKNESS * size)), across: scaleVec(across, size * thumb), up: scaleVec(up, size) }, base + layer + 2));
    }

    const look = settled(faceOf(character, mood, pose.expression, this.skin, pose.yaw < 0 ? -1 : 1));
    const printFace = () => this.shop.onClear(keyOf(look), FACE_EXTENT, FACE_STOCK, headDensity, (press) => drawFace(press, look));
    if (alive && this.body) {
      const at = headTransform(build, pose);
      parts.push(this.body.show({ at, broken: 0 }));
      const spot = faceSpotOf(alive);
      const unit = spot.size / 0.88;
      const [across, up, out] = [scaleVec(column(at, 0), unit), scaleVec(column(at, 1), unit), column(at, 2)];
      if (dot(out, sub(eye, seat)) > 0) parts.push(this.lay(printFace(), { at: add(apply(at, [spot.x, spot.y, spot.z + 0.025]), scaleVec(up, -0.38)), across, up }, base + LAYERS.face));
      return parts;
    }

    const gazing = headTurn(turn, pose.headYaw) + spin;
    const sheet = flipped(gazing);
    const head = headTransform(build, { ...facing, headYaw: sheet.angle - shown.angle });
    const outwards: Vec3 = [Math.sin(lensAngle + sheet.angle), 0, Math.cos(lensAngle + sheet.angle)];
    const front = scaleVec(outwards, sheet.back ? -1 : 1);
    const tall = column(head, 1);
    const upright = normalize(sub(tall, scaleVec(front, dot(tall, front) * (1 - NOD))));
    const [wide, high] = [length(column(head, 0)) * build.headWidth, length(tall) * build.headWidth];
    const [across, up] = [scaleVec(normalize(cross(upright, front)), wide), scaleVec(upright, high)];
    const at = apply(head, [0, 0, 0]);
    const headKey = [character.species, character.skin, character.hair, character.hairColor, character.hat, character.accent, sheet.back, "head"].join("|");
    parts.push(place(this.shop.cutOut(headKey, headExtent(character), HEAD_STOCK, headDensity, (press) => drawHead(press, character, sheet.back)), { at, across, up }, LAYERS.head));
    if (!sheet.back) {
      const slide = Math.sin(clamp(gazing, -1.4, 1.4)) * slideOf(this.role);
      const nod = clamp(-(pose.headPitch + pose.lean * 0.3) * 0.16, -0.05, 0.06);
      parts.push(place(printFace(), { at: add(at, add(scaleVec(across, slide), scaleVec(up, nod))), across, up }, LAYERS.face));
    }
    return parts;
  }
}
