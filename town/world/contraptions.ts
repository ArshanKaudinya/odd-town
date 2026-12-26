/** The beam of a pocket lighthouse and the door out of a pocket: what people let off that is no particle. */
import * as THREE from "three";
import { COLORS } from "../drawing/colors.ts";
import { BEAM, beamAt, doorAt, DOORS, type Doorway } from "../src/contraptions.ts";
import type { Effect3 } from "./effects.ts";
import { discard, Solids } from "./solids.ts";
import { darker, GOLD, IRON } from "./tints.ts";

const [MOST_BEAMS, MOST_DOORS] = [6, 4];
/** Radians towards the ground. */
const TIPPED = 0.07;
const [SIDES, ROWS, WHOLE] = [20, 6, Math.PI * 2];
/** A narrow bright cone in a wide pale one, and where they fall on the ground. `shade` is how far out a corner is, and how bright it is there. */
const beamShape = () => {
  const [places, shades, index]: [number[], number[], number[]] = [[], [], []];
  const surface = (columns: number, bright: number, point: (u: number, v: number) => readonly [x: number, y: number, z: number], fades = false) => {
    const first = places.length / 3;
    for (let row = 0; row <= ROWS; row++) for (let column = 0; column <= columns; column++) { places.push(...point(column / columns, row / ROWS)); shades.push(row / ROWS, bright * (row || !fades ? 1 : 0)); }
    for (let row = 0; row < ROWS; row++) for (let column = 0; column < columns; column++) { const a = first + row * (columns + 1) + column; index.push(a, a + 1, a + columns + 1, a + 1, a + columns + 2, a + columns + 1); }
  };
  for (const [share, bright] of [[1, 0.26], [0.45, 0.4]] as const) surface(SIDES, bright, (u, v) => { const [far, r] = [v * BEAM.reaches, (0.05 + v * BEAM.wide) * share]; return [Math.sin(u * WHOLE) * r, Math.cos(u * WHOLE) * r - far * Math.sin(TIPPED), far * Math.cos(TIPPED)]; });
  surface(4, 0.55, (u, v) => { const far = 0.7 + v * (BEAM.reaches - 0.7); return [(u - 0.5) * 2 * (0.12 + (far / BEAM.reaches) * BEAM.wide), 0.07 - BEAM.up, far]; }, true);
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(places, 3)).setAttribute("shade", new THREE.Float32BufferAttribute(shades, 2)).setIndex(index);
};
/** Adds light and takes a little of what is behind it away, so that it is seen by day too. */
const light = () => new THREE.ShaderMaterial({
  uniforms: { tint: { value: new THREE.Color("#ffe27c") } }, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: "attribute vec2 shade; attribute float strength; varying float bright; void main() { bright = shade.y * pow(1. - shade.x, .8) * strength; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }",
  fragmentShader: "uniform vec3 tint; varying float bright; void main() { gl_FragColor = vec4(tint, 1.);\n#include <colorspace_fragment>\ngl_FragColor = vec4(gl_FragColor.rgb * bright, bright * .8); }",
});

/** Metres: the opening. */
const [WIDE, HIGH] = [0.94, 1.96];
const [WOOD, LIT] = [COLORS.teal, "#ffe9a3"];
interface Door { readonly root: THREE.Object3D; readonly leaf: THREE.Object3D; readonly light: THREE.Object3D }
/** Its front is towards -z. */
const buildDoor = () => {
  const frame = new Solids();
  for (const side of [-1, 1]) frame.box(darker(WOOD, 0.3), [0.12, HIGH + 0.12, 0.2], [side * (WIDE / 2 + 0.06), (HIGH + 0.12) / 2, 0]);
  frame.box(darker(WOOD, 0.3), [WIDE + 0.38, 0.15, 0.26], [0, HIGH + 0.13, 0]).box(COLORS.tan, [WIDE * 0.86, 0.035, 0.42], [0, 0.02, -0.42], { radius: 0.012 });
  const leaf = new Solids().box(WOOD, [WIDE, HIGH, 0.07], [WIDE / 2, HIGH / 2, 0], { radius: 0.02 });
  for (const face of [-1, 1]) {
    leaf.box(COLORS.cream, [WIDE * 0.66, 0.62, 0.03], [WIDE / 2, HIGH * 0.71, face * 0.035], { radius: 0.012, bare: true }).box(darker(WOOD, 0.16), [WIDE * 0.66, 0.62, 0.03], [WIDE / 2, HIGH * 0.27, face * 0.035], { radius: 0.012, bare: true });
    leaf.ball(GOLD, [0.1, 0.1, 0.1], [WIDE * 0.89, HIGH * 0.49, face * 0.085]).box(IRON, [0.24, 0.045, 0.025], [WIDE / 2, HIGH * 0.52, face * 0.04], { radius: 0.008, bare: true });
  }
  const light = new Solids().box(LIT, [WIDE, HIGH, 0.02], [0, HIGH / 2, 0], { lit: true, bare: true, radius: 0.004 }).box("#fffbe6", [WIDE * 0.6, HIGH * 0.86, 0.03], [0, HIGH * 0.43, 0], { lit: true, bare: true, radius: 0.004 });
  return { frame: frame.done(), leaf: leaf.done(), light: light.done(false) };
};
const SWINGS = 1.95;

const isDoorway = (one: Effect3): one is Effect3 & { readonly burst: Doorway } => one.burst === "door" || one.burst === "door-out";
export const createContraptions = (scene: THREE.Scene, { still }: { readonly still: boolean }) => {
  const [shape, strength] = [beamShape(), new THREE.InstancedBufferAttribute(new Float32Array(MOST_BEAMS), 1)];
  const beams = new THREE.InstancedMesh(shape.setAttribute("strength", strength), light(), MOST_BEAMS);
  beams.frustumCulled = beams.visible = false;
  scene.add(beams);
  const [matrix, place, turn, size, UP] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)];
  /** Built when somebody first uses one. */
  let solids: ReturnType<typeof buildDoor> | undefined;
  const doors: Door[] = [];
  const doorNumber = (i: number): Door => {
    solids ??= buildDoor();
    if (!doors[i]) {
      const [leaf, lit] = [solids.leaf.clone(), solids.light.clone()];
      leaf.position.set(-WIDE / 2, 0, -0.05);
      const root = new THREE.Group().add(solids.frame.clone(), leaf, lit);
      scene.add(root);
      doors[i] = { root, leaf, light: lit };
    }
    return doors[i];
  };
  return {
    show: (effects: readonly Effect3[]) => {
      let [lit, standing] = [0, 0];
      for (const one of effects) {
        const { burst, at: [x, y, z], since, size: scale = 1, heading = 0 } = one;
        if (since < 0) continue;
        if (burst === "beam" && since < BEAM.lasts && lit < MOST_BEAMS) {
          const now = beamAt(heading, since);
          beams.setMatrixAt(lit, matrix.compose(place.set(x, y, z), turn.setFromAxisAngle(UP, still ? heading : now.heading), size.setScalar(scale)));
          strength.setX(lit++, now.strength);
        }
        if (isDoorway(one) && since < DOORS[one.burst].lasts && standing < MOST_DOORS) {
          const { root, leaf, light: glow } = doorNumber(standing++);
          const { size: grown, open, ahead } = doorAt(one.burst, since);
          root.visible = true;
          root.position.set(x + Math.sin(heading) * ahead * scale, y, z + Math.cos(heading) * ahead * scale);
          root.rotation.y = heading + (one.burst === "door" ? 0 : Math.PI);
          root.scale.setScalar(Math.max(1e-3, grown * scale));
          leaf.rotation.y = open * SWINGS;
          glow.visible = open > 0.01;
        }
      }
      beams.visible = lit > 0;
      beams.count = lit;
      if (lit) beams.instanceMatrix.needsUpdate = strength.needsUpdate = true;
      for (let i = standing; i < doors.length; i++) doors[i]!.root.visible = false;
    },
    close: () => { beams.removeFromParent(); shape.dispose(); beams.material.dispose(); beams.dispose(); doors.forEach(({ root }) => discard(root)); if (solids) [solids.frame, solids.leaf, solids.light].forEach(discard); },
  };
};
