/** The hour and the mood, as light: a warm sun, a cool sky in the shade, and how much of the picture they reach. */
import * as THREE from "three";
import type { PlaceDesign } from "../../design/place.ts";
import { clamp, lerp, noise } from "../../geometry.ts";
import type { Mood } from "../../story-spec.ts";

interface Cue { /** Colours all light. */ readonly tone: string; /** How bright it stays away from the cast. */ readonly outside: number; /** How far the corners of the picture darken. */ readonly corners: number }
const CUES: Record<Mood, Cue> = {
  happy: { tone: "#fffaf0", outside: 0.94, corners: 0.1 }, calm: { tone: "#ffffff", outside: 0.9, corners: 0.14 }, delighted: { tone: "#fff8e6", outside: 1, corners: 0.06 },
  proud: { tone: "#fff8e8", outside: 0.86, corners: 0.28 }, sly: { tone: "#fffaff", outside: 0.82, corners: 0.36 }, shocked: { tone: "#ffffff", outside: 0.8, corners: 0.28 },
  worried: { tone: "#f4f7fb", outside: 0.82, corners: 0.26 }, scared: { tone: "#e8eeff", outside: 0.68, corners: 0.38 }, sad: { tone: "#e9f0ff", outside: 0.74, corners: 0.32 },
  angry: { tone: "#ffeade", outside: 0.72, corners: 0.36 }, tired: { tone: "#faf4ec", outside: 0.78, corners: 0.34 },
};

export interface Atmosphere { readonly sunFrom: THREE.Vector3; readonly sun: THREE.Color; readonly sky: THREE.Color; readonly bounce: THREE.Color; readonly haze: THREE.Color; readonly outside: number; readonly corners: number; readonly lamplight: number }
const sideOf = (id: string) => (noise([...id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0)) > 0.5 ? 1 : -1);
const lightnessOf = ({ r, g, b }: THREE.Color) => 0.3 * r + 0.59 * g + 0.11 * b;
export const isIndoors = ({ blocks }: PlaceDesign) => blocks.some(({ matter }) => matter === "wallpaper");
export const atmosphereOf = (place: PlaceDesign, mood: Mood): Atmosphere => {
  const { id, sky: { top, low, tint }, ground } = place;
  const { tone, outside, corners } = CUES[mood];
  const [horizon, zenith, filter] = [new THREE.Color(low), new THREE.Color(top), new THREE.Color(tone)];
  const indoors = isIndoors(place);
  const golden = indoors ? 0 : clamp((horizon.r - horizon.b) * 1.4);
  /** Under a grey or a black sky the sun is weak and the shade is deep. */
  const clear = indoors ? 0.86 : clamp(lightnessOf(horizon) * 1.7, 0.5, 1);
  /** Whoever acts at night must still be seen: the picture is tinted dark afterwards. */
  const dusk = 1 - lightnessOf(new THREE.Color(tint || "#ffffff"));
  const exposure = 1 + 0.55 * dusk;
  const air = new THREE.Color("#dfe9ff").lerp(horizon, indoors ? 0.12 : 0.35).lerp(zenith, 0.12);
  return {
    sunFrom: new THREE.Vector3(sideOf(id) * lerp(0.5, 0.72, golden), lerp(0.86, 0.5, golden), 0.68).normalize(),
    sun: new THREE.Color("#fff0d2").lerp(horizon, golden * 0.45).multiply(filter).multiplyScalar(lerp(0.75, 1.24, clear) * exposure),
    sky: air.multiply(filter).multiplyScalar(lerp(0.52, 0.64, clear) * exposure),
    bounce: new THREE.Color(ground.color).lerp(new THREE.Color("#ffffff"), 0.35).multiply(filter).multiplyScalar(0.42),
    haze: horizon.clone().lerp(new THREE.Color("#ffffff"), indoors ? 0 : 0.12), outside, corners, lamplight: dusk > 0.25 ? 1.5 : 0.35,
  };
};
