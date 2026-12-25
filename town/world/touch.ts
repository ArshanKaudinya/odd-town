/** Whatever can be pressed in the town. An invisible box round each thing makes it easy to hit. */
import * as THREE from "three";
import type { Place } from "../src/places.ts";
import { discard } from "./solids.ts";

export type TouchKind = "person" | "house" | "plot" | "tree" | "prop" | "sign" | "place" | "critter" | "race";
export interface Touchable {
  readonly kind: TouchKind; /** Who, which plot, whose house, which of the signs, or which place. */ readonly id: string; /** The lot or plot a house stands on. */ readonly place?: string; readonly name: string; readonly note: string; readonly root: THREE.Object3D; readonly box: THREE.Mesh;
  /** Its height above the ground. What flies takes it along. */ restsAt: number; readonly size: number; /** From 0 to 1: raised while pointed at, and out of the way of the camera. */ lift: number; duck: number; /** Seconds since it was pressed or landed. */ since: number; /** Pointed at, or chosen. */ isPicked: boolean;
}
const LONG_AGO = 99;
export const FALLS_FOR = 0.9;
const unseen = new THREE.MeshBasicMaterial({ visible: false });

export const touchable = (kind: TouchKind, id: string, root: THREE.Object3D, [width, height, depth]: readonly [number, number, number], { name = "", note = "", place, size = 1, falls = false }: { readonly name?: string; readonly note?: string; readonly place?: string; readonly size?: number; readonly falls?: boolean } = {}): Touchable => {
  const box = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), unseen);
  box.position.y = height / 2;
  root.add(box);
  const one: Touchable = { kind, id, place, name, note, root, box, restsAt: root.position.y, size, lift: 0, duck: 0, since: falls ? -FALLS_FOR : LONG_AGO, isPicked: false };
  box.userData.touchable = one;
  return one;
};
export const touchablePlace = ({ id, name, note }: Place, root: THREE.Object3D, size: readonly [number, number, number]) => touchable("place", id, root, size, { name: `${name[0]!.toUpperCase()}${name.slice(1)}`, note });
const isLittle = ({ kind }: Touchable) => kind === "person" || kind === "critter";
export const touchedBy = (ray: THREE.Raycaster, all: readonly Touchable[]): Touchable | undefined => {
  const hits = ray.intersectObjects(all.filter(({ root }) => root.visible).map(({ box }) => box), false);
  /** People are small, and those who only pass by are smaller, so they win from whatever stands just in front of them. */
  const hit = hits.find(({ object, distance }) => isLittle(object.userData.touchable as Touchable) && distance < hits[0]!.distance + 2) ?? hits[0];
  return hit?.object.userData.touchable as Touchable | undefined;
};
/** Sways, squashes when pressed, drops in when new, and sinks out of the way of the camera. */
export const settle = (one: Touchable, { seconds, time, isPointedAt, isInTheWay, still }: { readonly seconds: number; readonly time: number; readonly isPointedAt: boolean; readonly isInTheWay: boolean; readonly still: boolean }) => {
  const [quickly, softly] = [Math.min(1, seconds * 14), Math.min(1, seconds * 5)];
  one.lift += (Number(isPointedAt && !still) - one.lift) * quickly;
  one.duck += (Number(isInTheWay) - one.duck) * (isInTheWay ? quickly : softly);
  one.since += seconds;
  one.isPicked = isPointedAt;
  const { kind, root, since, duck, lift } = one;
  const squash = since >= 0 && since < 1.4 && !still ? Math.exp(-since * 4) * Math.cos(since * 19) : 0;
  root.visible = duck < 0.97;
  root.position.y = one.restsAt - duck * 8 + lift * (kind === "house" || kind === "plot" ? 0.3 : 0.16) + (since < 0 && !still ? since * since * 26 : 0);
  root.scale.set(1 + squash * 0.1, 1 - squash * 0.16, 1 + squash * 0.1).multiplyScalar(one.size);
  if (kind === "tree") root.rotation.z = squash * 0.14 + (still ? 0 : Math.sin(time * 0.9 + root.position.x) * 0.012);
};
export const remove = ({ root }: Touchable) => discard(root);
