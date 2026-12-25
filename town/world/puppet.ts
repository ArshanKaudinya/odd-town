/** A body as one surface that joints bend, and the way its loose parts swing along. */
import * as THREE from "three";
import { clamp, smooth, type Vec3 } from "../../render/src/geometry.ts";
import type { Pose } from "../../render/src/pose.ts";
import { Solids, type Tie } from "./solids.ts";

export type Joint = THREE.Bone;
/** How somebody moves at this moment, for whatever hangs loose on them. */
export interface Motion {
  readonly time: number; readonly pose: Pose;
  /** Where loose things are left behind, in metres and as the body sees it: to its left, up, and forward. */ readonly drag: Vec3;
  /** How far loose things are still behind when the head or body turns, in radians: nodding, turning, tipping. */ readonly twist: Vec3;
  /** From 0 to 1 when somebody sits on the ground, where nothing can hang down any more. */ readonly seated: number;
}
const LONGEST_DRAG = 0.42;
const [STIFFNESS, FRICTION] = [95, 8.5];
const LONGEST_GAP = 0.25;
const STEP = 1 / 60;

/** A weight on a spring for each number it follows: late, a little past its goal, and then still. It is still at once whenever time jumps. */
class Followers {
  private readonly place: number[] = [];
  private readonly speed: number[] = [];
  private last = Number.NaN;
  follow(goals: readonly number[], time: number, isJump: (away: readonly number[]) => boolean) {
    const gap = time - this.last;
    this.last = time;
    if (!(gap >= 0 && gap < LONGEST_GAP) || isJump(goals.map((goal, i) => goal - this.place[i]!))) goals.forEach((goal, i) => { this.place[i] = goal; this.speed[i] = 0; });
    else for (let left = gap; left > 0; left -= STEP) {
      const step = Math.min(STEP, left);
      goals.forEach((goal, i) => { this.speed[i]! += ((goal - this.place[i]!) * STIFFNESS - this.speed[i]! * FRICTION) * step; this.place[i]! += this.speed[i]! * step; });
    }
    return goals.map((goal, i) => this.place[i]! - goal);
  }
}

export class Puppet {
  readonly root = new THREE.Group();
  /** What leans, squashes and falls over. The root only stands somewhere. */
  readonly body = new THREE.Bone();
  readonly solids: Solids;
  private readonly joints: { readonly joint: Joint; readonly rest: Vec3 }[] = [];
  private readonly movers: ((motion: Motion) => void)[] = [];
  private readonly followers = new Followers();
  constructor(isCloseUp: boolean) { this.solids = new Solids({ isCloseUp }); this.root.add(this.body); this.joints.push({ joint: this.body, rest: [0, 0, 0] }); }

  /** A joint that hangs on another one, `at` as that one sees it. */
  joint(parent: Joint, [x, y, z]: Vec3): Joint {
    const [px, py, pz] = this.restOf(parent);
    const joint = new THREE.Bone();
    joint.position.set(x, y, z);
    parent.add(joint);
    this.joints.push({ joint, rest: [px + x, py + y, pz + z] });
    return joint;
  }
  /** A joint of the ground somebody stands on. */
  jointBeside(at: Vec3): Joint {
    const joint = new THREE.Bone();
    joint.position.set(...at);
    this.root.add(joint);
    this.joints.push({ joint, rest: at });
    return joint;
  }
  numberOf(joint: Joint) { return this.joints.findIndex((one) => one.joint === joint); }
  /** Where a joint is while everything hangs straight down. */
  restOf(joint: Joint): Vec3 { return this.joints[this.numberOf(joint)]!.rest; }
  /** Solids placed as a joint sees them. They bend with it, or with whichever joints `tie` names. Its points are those of the whole body at rest. */
  on(joint: Joint, tie: Tie | number = this.numberOf(joint)) { return this.solids.on({ at: new THREE.Matrix4().makeTranslation(...this.restOf(joint)), tie }); }
  moves(mover: (motion: Motion) => void) { this.movers.push(mover); }

  /** Several joints in a row, from the first point to the last. Whatever is hung on them bends smoothly. */
  chain(parent: Joint, points: readonly Vec3[]) {
    const start = this.restOf(parent);
    const joints = points.reduce<Joint[]>((row, [x, y, z], i) => { const [bx, by, bz] = i ? points[i - 1]! : [0, 0, 0]; return [...row, this.joint(row.at(-1) ?? parent, [x - bx, y - by, z - bz])]; }, []);
    const spots = points.map(([x, y, z]): Vec3 => [x + start[0], y + start[1], z + start[2]]);
    const numbers = joints.map((joint) => this.numberOf(joint));
    const tie: Tie = (x, y, z) => {
      /** How far along the row a point is: a whole number is right at a joint. */
      let [nearest, along] = [Infinity, 0];
      for (let i = 0; i < spots.length - 1; i++) {
        const [a, b] = [spots[i]!, spots[i + 1]!];
        const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const k = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz));
        const away = Math.hypot(a[0] + dx * k - x, a[1] + dy * k - y, a[2] + dz * k - z);
        if (away < nearest - 1e-6) [nearest, along] = [away, i + k];
      }
      const middle = clamp(along - 0.5, 0, numbers.length - 1);
      const first = Math.min(numbers.length - 1, Math.floor(middle));
      const second = Math.min(numbers.length - 1, first + 1);
      return second === first ? [[numbers[first]!, 1]] : [[numbers[first]!, 1 - (middle - first)], [numbers[second]!, middle - first]];
    };
    return { joints, tie };
  }

  finish() {
    const skeleton = new THREE.Skeleton(this.joints.map(({ joint }) => joint), this.joints.map(({ rest: [x, y, z] }) => new THREE.Matrix4().makeTranslation(-x, -y, -z)));
    const { group, showAs } = this.solids.doneOn(skeleton);
    this.root.add(group);
    return showAs;
  }
  move(pose: Pose, time: number) {
    const [size, turned] = [pose.size || 1, pose.yaw];
    const [x, y, z, nod, turn, tip, yaw] = this.followers.follow([pose.x, pose.y, pose.z, pose.headPitch + pose.lean, pose.headYaw, pose.headRoll + pose.roll, turned], time, ([dx, dy, dz, , , , dyaw]) => Math.hypot(dx!, dy!, dz!) > 1.5 || Math.abs(dyaw!) > 2.5) as [number, number, number, number, number, number, number];
    const held = (value: number, most: number) => most * Math.tanh(value / most);
    const [c, s] = [Math.cos(turned), Math.sin(turned)];
    const drag: Vec3 = [held((x * c - z * s) / size, LONGEST_DRAG), held(y / size, LONGEST_DRAG), held((x * s + z * c) / size, LONGEST_DRAG)];
    const motion: Motion = { time, pose, drag, twist: [held(nod, 0.5), held(turn + yaw, 0.6), held(tip, 0.5)], seated: smooth((Math.min(...pose.legs) - 1) / 0.4) };
    for (const mover of this.movers) mover(motion);
  }
}
