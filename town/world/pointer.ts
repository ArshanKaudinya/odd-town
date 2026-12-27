/** Shows the way to one spot: a few chevrons on the ground from one's own feet, and a column of light where it ends. */
import * as THREE from "three";
import { clamp } from "../drawing/geometry.ts";
import { stopwatch } from "./amusement.ts";
import { createBeams } from "./beams.ts";
import { discard, INK, Solids } from "./solids.ts";

/** In metres on the map, with the ground there as `y`. */
export interface Waypoint { readonly x: number; readonly y: number; readonly z: number }
type HeightAt = (at: { readonly x: number; readonly z: number }) => number;

const GOLD = "#ffc93c";
const CHEVRONS = 4;
/** Metres from the middle of the character to the first chevron, and from there to where the last one fades. */
const [STARTS_AT, REACHES] = [1, 2.7];
/** Metres. From nearer than this there is nothing left to show the way to. */
const NEAR = 2.2;
/** Seconds that one takes from the feet to where it fades. */
const TAKES = 2.6;
/** How quickly they turn when the way goes round a corner. */
const TURNS = 7;
const CLEAR_OF_GROUND = 0.075;
/** Half as wide as it is, how far its tip is ahead of its ends, how thick its arms are along the way, and how broad the dark edge around it. */
const CHEVRON = { half: 0.33, tip: 0.31, thick: 0.21, edge: 0.03 } as const;
const COLUMN = { count: 1, radius: 0.5, height: 3.4, color: GOLD } as const;
/** Metres over the ground at which the arrow hangs, well over everybody's head, and how far it bobs. */
const [HANGS_AT, BOBS] = [3.5, 0.22];
/** Metres from the character at which the arrow is as large as it is made. Further away it has to be larger. */
const LARGE_ENOUGH_AT = 15;
/** The column is out of the way of whoever gets there: gone at the first distance, all there at the second. */
const [FADES_AT, SHINES_FROM] = [1.6, 6];

/** Flat on the ground, towards z. */
const chevronShape = () => {
  const { half, tip, thick, edge } = CHEVRON;
  const arms = (grown: number, y: number) => {
    const [x, more] = [half + grown, (grown * Math.hypot(half, tip)) / half];
    const [front, back] = [(at: number) => tip * (1 - at / half) + more, (at: number) => tip * (1 - at / half) - thick - more];
    const corners = [[-x, front(x)], [-x, back(x)], [0, back(0)], [0, front(0)], [x, front(x)], [x, back(x)]] as const;
    return [[0, 3, 2], [0, 2, 1], [3, 4, 2], [4, 5, 2]].flat().flatMap((i) => { const [cx, cz] = corners[i]!; return [cx, y, cz]; });
  };
  const [ink, gold] = [new THREE.Color(INK), new THREE.Color(GOLD)];
  const [under, over] = [arms(edge, 0), arms(0, 0.012)];
  const shape = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([...under, ...over], 3));
  return shape.setAttribute("color", new THREE.Float32BufferAttribute([...under.map((_, i) => ink.toArray()[i % 3]!), ...over.map((_, i) => gold.toArray()[i % 3]!)], 3));
};

export const createPointer = () => {
  const [root, beams, arrow] = [new THREE.Group(), createBeams(COLUMN), new THREE.Group()];
  const chevrons = new THREE.InstancedMesh(chevronShape(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), CHEVRONS);
  chevrons.frustumCulled = false;
  arrow.add(new Solids().cone(GOLD, [0.34, 0.6, 4], [0, 0, 0], { turn: [Math.PI, 0, 0] }).done(false));
  root.add(chevrons, beams.root, arrow);
  const passedBy = stopwatch();
  const [at, spot, turn, size] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()];
  /** Round the way it goes first, and then up or down with the ground. */
  const lies = new THREE.Euler(0, 0, 0, "YXZ");
  let yaw: number | undefined;

  const lead = (t: number, passed: number, still: boolean, heightAt: HeightAt, from: Waypoint | undefined, to: Waypoint | undefined) => {
    const away = from && to ? Math.hypot(to.x - from.x, to.z - from.z) : 0;
    chevrons.visible = away > NEAR;
    if (!chevrons.visible) { yaw = undefined; return; }
    const wanted = Math.atan2(to!.x - from!.x, to!.z - from!.z);
    yaw = yaw === undefined || still ? wanted : yaw + Math.atan2(Math.sin(wanted - yaw), Math.cos(wanted - yaw)) * (1 - Math.exp(-passed * TURNS));
    /** They never go past what they lead to. */
    const reach = Math.min(REACHES, away - STARTS_AT);
    for (let i = 0; i < CHEVRONS; i++) {
      const k = (((still ? 0.12 : t / TAKES) + i / CHEVRONS) % 1);
      const out = STARTS_AT + k * reach;
      const groundAfter = (more: number) => heightAt({ x: from!.x + Math.sin(yaw!) * (out + more), z: from!.z + Math.cos(yaw!) * (out + more) });
      const [behind, ahead] = [groundAfter(-CHEVRON.tip), groundAfter(CHEVRON.tip)];
      spot.set(from!.x + Math.sin(yaw) * out, (behind + ahead) / 2 + CLEAR_OF_GROUND, from!.z + Math.cos(yaw) * out);
      turn.setFromEuler(lies.set(-Math.atan2(ahead - behind, 2 * CHEVRON.tip), yaw, 0));
      chevrons.setMatrixAt(i, at.compose(spot, turn, size.setScalar(Math.min(1, k * 5, (1 - k) * 3) + 1e-3)));
    }
    chevrons.instanceMatrix.needsUpdate = true;
  };
  const mark = (t: number, still: boolean, from: Waypoint | undefined, goal: Waypoint | undefined) => {
    beams.root.visible = arrow.visible = goal !== undefined;
    if (!goal) return;
    const away = from ? Math.hypot(goal.x - from.x, goal.z - from.z) : LARGE_ENOUGH_AT;
    const large = clamp(away / LARGE_ENOUGH_AT, 0.7, 2.6);
    beams.place(0, goal.x, goal.y, goal.z, 1);
    beams.shine(clamp((away - FADES_AT) / (SHINES_FROM - FADES_AT)));
    arrow.position.set(goal.x, goal.y + HANGS_AT + large * 0.4 + (still ? 0 : Math.abs(Math.sin(t * 2.6)) * BOBS * large), goal.z);
    arrow.rotation.y = still ? 0 : t * 1.2;
    arrow.scale.setScalar(large);
  };
  return {
    root,
    /** `to` is the next corner on the way, and `goal` where it ends. */
    update: (t: number, still: boolean, heightAt: HeightAt, from: Waypoint | undefined, to: Waypoint | undefined, goal?: Waypoint) => {
      lead(t, passedBy(t), still, heightAt, from, to);
      mark(t, still, from, goal);
      root.visible = chevrons.visible || beams.root.visible;
    },
    close: () => { beams.close(); chevrons.material.dispose(); chevrons.dispose(); discard(root); },
  };
};
