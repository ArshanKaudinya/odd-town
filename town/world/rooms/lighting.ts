/** Day in the room, and evening as soon as something is switched on. Whatever shines then lights what is around it. */
import * as THREE from "three";
import { clamp, lerp } from "../../drawing/geometry.ts";
import { HALF_DEEP, HALF_WIDE, type Light } from "./craft.ts";

/** Every one of them costs something for each picture, so only the last few that were switched on light the room. */
const AT_ONCE = 3;
const [DAY, EVENING] = [
  { around: new THREE.Color("#c9e0d8"), sun: 2.5, sunTint: new THREE.Color("#fff1d6"), fill: 1.75, sky: new THREE.Color("#efe6d8"), ground: new THREE.Color("#c9a58d") },
  { around: new THREE.Color("#2c2f55"), sun: 0.34, sunTint: new THREE.Color("#8fa0ff"), fill: 0.62, sky: new THREE.Color("#8088d8"), ground: new THREE.Color("#4a3a66") },
];
/** Seconds until it is evening, or day again. */
const FALLS = 0.45;
/** Nobody notices one that is weaker. By day, only a trace of it is left. */
const [LEAST, BY_DAY] = [0.02, 0.09];
/** Metres from a wall, or it only lights a spot of it. */
const AWAY = 0.75;

export interface Shining { readonly light: Light; readonly root: THREE.Object3D; /** From 0 to 1. */ readonly glow: number }
export const createLighting = (scene: THREE.Scene) => {
  const sun = new THREE.DirectionalLight(DAY.sunTint, DAY.sun);
  sun.position.set(-4.5, 11, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -5.5, right: 5.5, top: 5.5, bottom: -5, near: 2, far: 26 });
  const fill = new THREE.HemisphereLight(DAY.sky, DAY.ground, DAY.fill);
  const pool = Array.from({ length: AT_ONCE }, () => new THREE.PointLight("#fff", 0, 0, 1.6));
  const around = DAY.around.clone();
  scene.background = around;
  scene.add(sun, fill, ...pool);
  let evening = 0;
  const set = () => {
    around.lerpColors(DAY.around, EVENING.around, evening);
    sun.color.lerpColors(DAY.sunTint, EVENING.sunTint, evening);
    fill.color.lerpColors(DAY.sky, EVENING.sky, evening);
    fill.groundColor.lerpColors(DAY.ground, EVENING.ground, evening);
    [sun.intensity, fill.intensity] = [lerp(DAY.sun, EVENING.sun, evening), lerp(DAY.fill, EVENING.fill, evening)];
  };
  return {
    /** Answers whether it still gets darker or lighter. */
    move: (seconds: number, wanted: number, shining: readonly Shining[]): boolean => {
      const before = evening;
      evening = clamp(evening + clamp(wanted - evening, -seconds / FALLS, seconds / FALLS));
      set();
      pool.forEach((one, i) => {
        const by = shining[i];
        one.intensity = by && by.glow > LEAST ? by.light.strength * by.glow * lerp(BY_DAY, 1, evening) : 0;
        if (!by) return;
        one.color.set(by.light.color);
        one.position.set(...by.light.at).applyMatrix4(by.root.matrixWorld);
        one.position.z = Math.max(one.position.z, AWAY - HALF_DEEP);
        one.position.x = clamp(one.position.x, AWAY - HALF_WIDE, HALF_WIDE - AWAY);
      });
      return evening !== before;
    },
    evening: () => evening,
    /** Draws one picture by day. */
    byDay: (draw: () => void, on: string) => {
      const [was, strong] = [evening, pool.map(({ intensity }) => intensity)];
      evening = 0; set(); around.set(on);
      for (const one of pool) one.intensity = 0;
      draw();
      evening = was; set();
      pool.forEach((one, i) => { one.intensity = strong[i]!; });
    },
    close: () => { sun.dispose(); for (const one of pool) one.dispose(); },
  };
};
