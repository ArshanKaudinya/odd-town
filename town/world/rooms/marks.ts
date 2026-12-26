/** Marks on the floor: the grid while somebody furnishes, where a piece would stand, and where somebody is going. */
import * as THREE from "three";
import { CELL, furnitureCalled, ROOM, sizeOf, type Placed } from "../../src/room.ts";
import { HALF_DEEP, HALF_WIDE } from "./craft.ts";
import { standsIn } from "./placing.ts";
import type { Spot } from "./ways.ts";

const [FITS, DOES_NOT] = ["#3fae5a", "#e2452f"];
/** What hangs is about this high up, in metres. */
const HANGS = { at: 1.72, high: 1.1 } as const;
const GOAL_LASTS = 0.55;
const flat = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
const gridLines = () => {
  const points: number[] = [];
  for (let x = 0; x <= ROOM.wide; x++) points.push(x * CELL - HALF_WIDE, 0, -HALF_DEEP, x * CELL - HALF_WIDE, 0, HALF_DEEP);
  for (let z = 0; z <= ROOM.deep; z++) points.push(-HALF_WIDE, 0, z * CELL - HALF_DEEP, HALF_WIDE, 0, z * CELL - HALF_DEEP);
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
};
export const createMarks = () => {
  const grid = new THREE.LineSegments(gridLines(), new THREE.LineBasicMaterial({ color: "#2b1628", transparent: true, opacity: 0.2, depthWrite: false }));
  grid.position.y = 0.012;
  const footprint = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flat(FITS, 0.55));
  const goal = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 24).rotateX(-Math.PI / 2), flat("#fffdf8", 0.9));
  goal.position.y = 0.035;
  const root = new THREE.Group().add(grid, footprint, goal);
  grid.visible = footprint.visible = goal.visible = false;
  let goalAt = -9;
  return {
    root,
    grid: (isShown: boolean) => { grid.visible = isShown; },
    footprint: (one: Placed | undefined, isGood = true) => {
      footprint.visible = one !== undefined;
      if (!one) return;
      const [{ x, z }, { wide, deep }, hangs] = [standsIn(one), sizeOf(one), furnitureCalled(one.kind).hangs];
      footprint.position.set(x, hangs ? HANGS.at : 0.03, hangs ? 0.02 - HALF_DEEP : z);
      footprint.rotation.x = hangs ? 0 : -Math.PI / 2;
      footprint.scale.set(wide * CELL, hangs ? HANGS.high : deep * CELL, 1);
      footprint.material.color.set(isGood ? FITS : DOES_NOT);
      /** Whatever is in the way must not hide it. */
      footprint.material.depthTest = isGood;
    },
    goal: ({ x, z }: Spot, now: number) => { goal.position.x = x; goal.position.z = z; goalAt = now; },
    move: (now: number) => { const k = (now - goalAt) / GOAL_LASTS; goal.visible = k < 1; goal.scale.setScalar(0.6 + k * 0.9); goal.material.opacity = 0.9 * (1 - k); },
    close: () => { for (const one of [grid, footprint, goal]) { one.geometry.dispose(); one.material.dispose(); } },
  };
};
