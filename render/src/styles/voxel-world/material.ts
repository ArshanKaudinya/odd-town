/** One material for every cube: warm sun, sky light in the shade, and a hint of each cube's own edges and tone. */
import * as THREE from "three";
import type { Shell } from "./mesher.ts";

const VERTEX = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
attribute vec4 ink;
attribute float openness;
varying vec3 at;
flat varying vec3 paint;
flat varying float glow;
flat varying float open;
flat varying vec3 side;
flat varying vec3 facing;
flat varying float sunny;
varying vec3 spot;
varying float away;
uniform vec3 sunFrom;
void main() {
  at = position;
  side = normal;
  paint = pow(ink.rgb, vec3(2.2));
  glow = ink.a;
  open = openness;
  mat4 placed = modelMatrix;
  #ifdef USE_INSTANCING
    placed *= instanceMatrix;
  #endif
  vec4 worldPosition = placed * vec4(position, 1.0);
  spot = worldPosition.xyz;
  facing = normalize(mat3(placed) * normal);
  sunny = max(0.0, dot(facing, sunFrom));
  vec3 transformedNormal = normalize(mat3(viewMatrix) * facing);
  #ifdef CALM
    /** Looks for shadows a step away from itself, so that the stairs of a cheek do not shade each other. */
    worldPosition.xyz += facing * length(placed[0].xyz) * 1.6;
    /** The two sides of each stair catch nearly the same sun, as a round cheek would. */
    sunny = max(0.0, mix(dot(facing, sunFrom), 0.55, 0.5));
  #endif
  #include <shadowmap_vertex>
  vec4 seen = viewMatrix * vec4(spot, 1.0);
  away = -seen.z;
  gl_Position = projectionMatrix * seen;
}`;
const FRAGMENT = /* glsl */ `
varying vec3 at;
flat varying vec3 paint;
flat varying float glow;
flat varying float open;
flat varying vec3 side;
flat varying vec3 facing;
flat varying float sunny;
varying vec3 spot;
varying float away;
uniform vec3 sun;
uniform vec3 sky;
uniform vec3 bounce;
uniform vec3 haze;
uniform vec2 hazeSpan;
uniform vec4 pool;
uniform float outside;
uniform vec4 lamps[2];
uniform vec3 lampColors[2];
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
/** One filtered sample: crisp enough for cubes, and a fifth of the usual cost. */
float sunlit() {
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    vec3 inMap = vDirectionalShadowCoord[0].xyz + vec3(0.0, 0.0, directionalLightShadows[0].shadowBias);
    if (receiveShadow && all(greaterThan(inMap, vec3(0.0))) && all(lessThan(inMap, vec3(1.0)))) return texture(directionalShadowMap[0], inMap);
  #endif
  return 1.0;
}
float toneOf(vec3 cube) {
  vec3 p = fract(cube * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
void main() {
  vec3 pixel = fwidth(at);
  float coarse = max(pixel.x, max(pixel.y, pixel.z));
  vec3 color = paint;
  float detail = clamp(1.35 - coarse * 3.2, 0.0, 1.0);
  if (detail > 0.0) {
    vec3 within = fract(at);
    color *= 1.0 + (toneOf(floor(at - side * 0.5)) - 0.5) * TONES * detail;
    vec3 toEdge = min(within, 1.0 - within) + abs(side);
    float edge = min(toEdge.x, min(toEdge.y, toEdge.z));
    float worn = 1.0 - smoothstep(0.03, 0.1 + coarse, edge);
    bool lightCatching = abs(side.y) < 0.5 && 1.0 - within.y <= edge;
    color *= 1.0 + worn * (lightCatching ? 0.1 : -0.12) * EDGES * detail;
  }
  float lit = sunny;
  if (lit > 0.0) lit *= sunlit();
  float air = mix(0.34, 1.12, open);
  vec3 light = mix(bounce, sky, facing.y * 0.5 + 0.5) * air + sun * lit * mix(0.62, 1.05, open);
  light *= mix(1.0, outside, smoothstep(pool.z, pool.w, distance(spot.xz, pool.xy)));
  for (int i = 0; i < 2; i++) if (lamps[i].w > 0.0) {
    vec3 towards = lamps[i].xyz - spot;
    float square = dot(towards, towards);
    if (square < 40.0) light += lampColors[i] * lamps[i].w * (0.45 + 0.55 * max(0.0, dot(facing, towards) / sqrt(square + 0.01))) * (1.0 - square / 40.0) / (1.0 + square) * air;
  }
  vec3 shown = mix(color * light, paint * 1.12, glow);
  gl_FragColor = vec4(mix(shown, haze, smoothstep(hazeSpan.x, hazeSpan.y, away) * 0.85 * (1.0 - glow)), 1.0);
  #include <colorspace_fragment>
}`;

/** Light and air, shared by everything in the picture. */
export const LIGHT = {
  sunFrom: { value: new THREE.Vector3(0, 1, 0) }, sun: { value: new THREE.Color() }, sky: { value: new THREE.Color() }, bounce: { value: new THREE.Color() },
  haze: { value: new THREE.Color() }, hazeSpan: { value: new THREE.Vector2(12, 70) },
  /** Light gathers around x and z: full within the third number of metres, down to `outside` at the fourth. */
  pool: { value: new THREE.Vector4(0, 0, 5, 20) }, outside: { value: 1 },
  /** Where a lamp hangs, and how strongly it shines. */
  lamps: { value: [new THREE.Vector4(), new THREE.Vector4()] }, lampColors: { value: [new THREE.Color(), new THREE.Color()] },
};
const uniforms = THREE.UniformsUtils.clone(THREE.UniformsLib.lights);
Object.assign(uniforms, LIGHT);
const cubes = (defines: Record<string, string>) => new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, lights: true, uniforms, defines });
export const CUBES = cubes({ TONES: "0.17", EDGES: "1.0" });
/** For people: every cube nearly the same, so that a face is read before its cubes are. */
export const CALM_CUBES = cubes({ CALM: "", TONES: "0.04", EDGES: "0.55" });

export const geometryOf = ({ positions, normals, colors, openness, indices }: Shell) => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute("ink", new THREE.BufferAttribute(colors, 4, true));
  geometry.setAttribute("openness", new THREE.BufferAttribute(openness, 1, true));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.computeBoundingSphere();
  /** Once the graphics side has its copy, ours would only fill memory. */
  for (const attribute of [...Object.values(geometry.attributes) as THREE.BufferAttribute[], geometry.index!]) attribute.onUpload(() => { attribute.array = new Uint8Array(0); });
  return geometry;
};
