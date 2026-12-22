/** Lights a place the way its sky and its lead would want it. Nothing here moves, so a change of mood lands like a light cue. */
import * as THREE from "three";
import type { SkyDesign } from "../../design/place.ts";
import { clamp, lerp, noise } from "../../geometry.ts";
import type { Mood } from "../../story-spec.ts";

interface Cue {
  /** Strength of the sun and of the light that fills the shadows. */
  readonly key: number; readonly fill: number;
  /** Coloured gel in front of both. */
  readonly gel: string;
  /** How dark the picture gets away from the lead, and in what colour. */
  readonly edge: number; readonly edgeColor: string;
  /** Ink lines that all point at the lead. */
  readonly burst: number;
}
const CUES: Record<Mood, Cue> = {
  happy: { key: 1.04, fill: 1, gel: "#fffaf0", edge: 0.08, edgeColor: "#6b3a12", burst: 0 },
  calm: { key: 1, fill: 1, gel: "#ffffff", edge: 0.12, edgeColor: "#2c3a4a", burst: 0 },
  delighted: { key: 1.12, fill: 1.12, gel: "#fff6de", edge: 0, edgeColor: "#ffffff", burst: 0 },
  proud: { key: 1.12, fill: 0.86, gel: "#fff2d6", edge: 0.26, edgeColor: "#5a2f10", burst: 0 },
  sly: { key: 0.98, fill: 0.74, gel: "#fdf0e0", edge: 0.36, edgeColor: "#1d1030", burst: 0 },
  shocked: { key: 1.12, fill: 0.92, gel: "#ffffff", edge: 0.18, edgeColor: "#101018", burst: 1 },
  worried: { key: 0.94, fill: 0.88, gel: "#f3f6f2", edge: 0.2, edgeColor: "#22303a", burst: 0 },
  scared: { key: 0.98, fill: 0.74, gel: "#e4ebff", edge: 0.5, edgeColor: "#0a1024", burst: 0 },
  sad: { key: 0.93, fill: 0.95, gel: "#e2eafb", edge: 0.32, edgeColor: "#1a2742", burst: 0 },
  angry: { key: 1.04, fill: 0.68, gel: "#ffe3d6", edge: 0.4, edgeColor: "#5c0d08", burst: 0 },
  tired: { key: 0.86, fill: 0.86, gel: "#f6ead8", edge: 0.22, edgeColor: "#2b2230", burst: 0 },
};

export interface Atmosphere { readonly sunFrom: THREE.Vector3; readonly sun: THREE.Color; readonly sky: THREE.Color; readonly floor: THREE.Color; readonly edge: number; readonly edgeColor: string; readonly burst: number }
const SUNLIGHT = new THREE.Color("#fff1d8");
const SUN_STRENGTH = 2.4;
const FILL_STRENGTH = 1.3;

const sideOf = (id: string) => (noise([...id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0)) > 0.5 ? 1 : -1);
export const atmosphereOf = ({ id, sky, ground }: { readonly id: string; readonly sky: SkyDesign; readonly ground: { readonly color: string } }, mood: Mood): Atmosphere => {
  const { key, fill, gel, edge, edgeColor, burst } = CUES[mood];
  const [horizon, filter] = [new THREE.Color(sky.low), new THREE.Color(gel)];
  const golden = clamp((horizon.r - horizon.b) * 1.3);
  return {
    // A golden sky means a low sun and long shadows.
    sunFrom: new THREE.Vector3(sideOf(id) * lerp(0.3, 0.5, golden), lerp(0.55, 0.36, golden), 0.78).normalize(),
    sun: SUNLIGHT.clone().lerp(horizon, golden * 0.4).multiply(filter).multiplyScalar(SUN_STRENGTH * key),
    sky: new THREE.Color("#e6efff").lerp(horizon, 0.3).multiply(filter).multiplyScalar(FILL_STRENGTH * fill),
    floor: new THREE.Color(ground.color).lerp(new THREE.Color("#ffffff"), 0.2).multiply(filter).multiplyScalar(FILL_STRENGTH * fill),
    edge, edgeColor, burst,
  };
};
