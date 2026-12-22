/** Two flat tones of light with ink on every edge, worked out while a surface is drawn. The tones are ported from cartoon-3d-short (MIT), see THIRD_PARTY_NOTICES.md. */
import * as THREE from "three";
import type { Vec3 } from "../../geometry.ts";
import { INK } from "./pen.ts";
import { surfaceTexture, TILE_METRES, type Surface } from "./surfaces.ts";

/** Each corner carries its distance in metres to up to four edges of its face, so the ink keeps its width at any size. */
export const EDGES = "edges";
export const NO_EDGE = 1000;

const VERTEX = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>
attribute vec4 ${EDGES};
varying vec4 toEdges;
varying vec2 metres;
varying vec3 viewNormal;
varying float upwards;
varying vec3 spot;
varying vec2 beam;
uniform vec3 beamAcross;
uniform vec3 beamUp;
void main() {
  toEdges = ${EDGES};
  metres = uv;
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  viewNormal = transformedNormal;
  upwards = normalize(mat3(modelMatrix) * normal).y;
  #include <begin_vertex>
  #include <project_vertex>
  #include <worldpos_vertex>
  spot = worldPosition.xyz;
  beam = vec2(dot(spot, beamAcross), dot(spot, beamUp));
  #include <shadowmap_vertex>
  #include <fog_vertex>
}`;
const FRAGMENT = /* glsl */ `
uniform vec3 color;
uniform vec3 ink;
uniform float glow;
uniform float tile;
uniform sampler2D surface;
varying vec4 toEdges;
varying vec2 metres;
varying vec3 viewNormal;
varying float upwards;
varying vec3 spot;
varying vec2 beam;
uniform float panes;
uniform float leaves;
uniform float ceiling;
uniform vec4 pool;
uniform float outside;
uniform vec3 mood;
uniform vec3 bright;
uniform vec3 shade;
uniform float lamplight;
uniform vec2 lampX;
uniform vec2 lampY;
uniform vec2 lampZ;
uniform vec3 leftLamp;
uniform vec3 rightLamp;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
const float INK_METRES = 0.0085;
/** Sun through tall windows with crossbars. */
float throughPanes(vec2 at) {
  vec2 cell = mod(at + vec2(0.9, 0.55), vec2(3.7, 3.3));
  vec2 frame = smoothstep(vec2(0.0), vec2(0.05), cell) * smoothstep(vec2(0.0), vec2(0.05), vec2(1.9, 2.3) - cell);
  vec2 bars = smoothstep(vec2(0.045), vec2(0.075), abs(cell - vec2(0.95, 1.45)));
  return frame.x * frame.y * bars.x * bars.y;
}
/** Sun through leaves and past clouds. */
float throughLeaves(vec2 at) {
  return smoothstep(-0.05, 0.05, sin(at.x * 1.25 + sin(at.y * 1.9) * 0.9) + sin(at.y * 1.05 - at.x * 0.45 + 1.0) + 0.42);
}
void main() {
  vec3 grain = texture2D(surface, metres / tile).rgb * 1.5;
  vec3 paint = color * grain * grain;
  float facing = dot(normalize(viewNormal), directionalLights[0].direction);
  float lit = smoothstep(0.06, 0.14, facing);
  if (lit > 0.0) {
    lit *= getShadowMask();
    if (panes > 0.0) lit *= mix(1.0, throughPanes(beam), panes);
    if (leaves > 0.0) lit *= mix(1.0, throughLeaves(beam), leaves);
  }
  vec3 light = mix(shade * (1.0 + 0.22 * upwards), bright * (0.94 + 0.1 * upwards), lit) * mood;
  light *= mix(1.0, outside, smoothstep(pool.z, pool.w, distance(spot.xz, pool.xy))) * mix(1.0, 0.5, ceiling * smoothstep(2.4, 7.5, spot.y));
  if (lamplight > 0.0) {
    vec2 x = lampX - spot.x;
    vec2 y = lampY - spot.y;
    vec2 z = lampZ - spot.z;
    vec2 near = lamplight / (1.0 + 1.5 * (x * x + y * y + z * z));
    light += leftLamp * near.x + rightLamp * near.y;
  }
  vec3 shown = mix(paint * light, color * 1.1, glow);
  vec4 pixel = max(fwidth(toEdges), 1e-5);
  vec4 inside = toEdges / pixel - clamp(INK_METRES / pixel, 0.35, 5.0);
  float bare = clamp(min(min(inside.x, inside.y), min(inside.z, inside.w)) + 0.5, 0.0, 1.0);
  gl_FragColor = vec4(mix(ink, shown, bare), 1.0);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/** Surfaces that much else stands in front of are drawn after it, so hidden parts of them cost nothing. */
export const BACKGROUND = 1;
/** Points towards the sun. */
export const SUN = new THREE.Vector3(11, 19, 13);
const beamAcross = new THREE.Vector3(0, 1, 0).cross(SUN).normalize();
interface Daylight { readonly bright: Vec3; readonly shade: Vec3 }
export const SUNLIGHT: Daylight = { bright: [1.16, 1.08, 0.94], shade: [0.35, 0.33, 0.46] };
export const MOONLIGHT: Daylight = { bright: [1.12, 1.3, 1.62], shade: [0.4, 0.38, 0.56] };
/** The light every surface shares. One object, so setting it once reaches them all. */
export const LIGHT = {
  beamAcross: { value: beamAcross }, beamUp: { value: SUN.clone().normalize().cross(beamAcross) },
  /** 0 to 1: how much of the sun has to come in through windows, or past leaves and clouds. */
  panes: { value: 0 }, leaves: { value: 0 },
  /** 0 to 1: how dark the upper walls of a room get. */
  ceiling: { value: 0 },
  /** The light gathers around x and z, full within the third number of metres and down to `outside` at the fourth. */
  pool: { value: new THREE.Vector4(0, 0, 5, 20) }, outside: { value: 1 },
  mood: { value: new THREE.Vector3(1, 1, 1) },
  /** The two tones: where the light lands and where it does not. */
  bright: { value: new THREE.Vector3(...SUNLIGHT.bright) }, shade: { value: new THREE.Vector3(...SUNLIGHT.shade) },
  /** Up to two lamps, side by side so both cost one sum. */
  lamplight: { value: 0 }, lampX: { value: new THREE.Vector2() }, lampY: { value: new THREE.Vector2() }, lampZ: { value: new THREE.Vector2() }, leftLamp: { value: new THREE.Color() }, rightLamp: { value: new THREE.Color() },
};

const paintedWith = (texture: THREE.Texture, tile: number, color: string, glow: number) => {
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, lights: true, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog, { color: { value: new THREE.Color(color) }, ink: { value: new THREE.Color(INK) }, glow: { value: glow }, tile: { value: tile }, surface: { value: null } }]),
  });
  material.uniforms.surface!.value = texture;
  Object.assign(material.uniforms, LIGHT);
  return material;
};
/** The grain squares and brightens a texture; this colour brings a picture back to its own. */
const PICTURE_COLOR = "#b0b0b0";
/** For a picture that covers its shape once. */
export const picture = (texture: THREE.Texture) => paintedWith(texture, 1, PICTURE_COLOR, 0);

const materials = new Map<string, THREE.ShaderMaterial>();
export const inked = (surface: Surface, color: string, glow = 0) => {
  const key = `${surface}|${color}|${glow}`;
  let material = materials.get(key);
  if (!material) materials.set(key, (material = paintedWith(surfaceTexture(surface), TILE_METRES[surface], color, glow)));
  return material;
};
/** Seen only around the rim of whatever it surrounds. */
export const outlineMaterial = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
