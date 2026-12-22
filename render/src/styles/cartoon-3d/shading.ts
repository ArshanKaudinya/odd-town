/** Two flat tones of light with ink on every edge, worked out while a surface is drawn. The tones are ported from cartoon-3d-short (MIT), see THIRD_PARTY_NOTICES.md. */
import * as THREE from "three";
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
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
const vec3 LIT = vec3(1.16, 1.08, 0.94);
const vec3 SHADE = vec3(0.35, 0.33, 0.46);
const float INK_METRES = 0.0085;
void main() {
  vec3 grain = texture2D(surface, metres / tile).rgb * 1.5;
  vec3 paint = color * grain * grain;
  float facing = dot(normalize(viewNormal), directionalLights[0].direction);
  float lit = smoothstep(0.06, 0.14, facing) * getShadowMask();
  vec3 light = mix(SHADE * (1.0 + 0.22 * upwards), LIT * (0.94 + 0.1 * upwards), lit);
  vec3 shown = mix(paint * light, color * 1.1, glow);
  vec4 pixel = max(fwidth(toEdges), 1e-5);
  vec4 inside = toEdges / pixel - clamp(INK_METRES / pixel, 0.35, 5.0);
  float bare = clamp(min(min(inside.x, inside.y), min(inside.z, inside.w)) + 0.5, 0.0, 1.0);
  gl_FragColor = vec4(mix(ink, shown, bare), 1.0);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

const materials = new Map<string, THREE.ShaderMaterial>();
export const inked = (surface: Surface, color: string, glow = 0) => {
  const key = `${surface}|${color}|${glow}`;
  let material = materials.get(key);
  if (!material) {
    material = new THREE.ShaderMaterial({
      vertexShader: VERTEX, fragmentShader: FRAGMENT, lights: true, fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog, { color: { value: new THREE.Color(color) }, ink: { value: new THREE.Color(INK) }, glow: { value: glow }, tile: { value: TILE_METRES[surface] }, surface: { value: null } }]),
    });
    material.uniforms.surface!.value = surfaceTexture(surface);
    materials.set(key, material);
  }
  return material;
};
/** Seen only around the rim of whatever it surrounds. */
export const outlineMaterial = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
