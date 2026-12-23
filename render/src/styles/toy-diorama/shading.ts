/** Light on handmade things: one lamp with soft shadows, whatever the room gives back, and up to two small bulbs in the set. */
import * as THREE from "three";
import { surfaceTexture, SURFACES, type Surface } from "./surfaces.ts";

/** Colours are kept as square roots of half their brightness until the lens develops them, so lamps can shine brighter than white in 8 bits. */
export const EXPOSE = "vec3 exposed(vec3 c) { return sqrt(clamp(c * 0.5, 0.0, 1.0)); }";
export const UNEXPOSE = "vec3 unexposed(vec3 c) { return c * c * 2.0; }";

/** Whatever fills the picture is drawn after what stands in front of it, so that nothing hidden costs any light. */
export const BACKGROUND = 9;
/** Pixels along each side of the map of what the lamp cannot reach. */
export const SHADOW_SIZE = 1536;
/** Points towards the desk lamp. */
export const LAMP = new THREE.Vector3(11, 17, 12);
/** The light everything shares. One object, so setting it once reaches every material. */
export const LIGHT = {
  key: { value: new THREE.Color() }, above: { value: new THREE.Color() }, below: { value: new THREE.Color() },
  /** The lamp's pool around x and z: full within the third number of metres, down to `outside` at the fourth. */
  pool: { value: new THREE.Vector4(0, 0, 4, 16) }, outside: { value: 0.6 },
  /** Up to two bulbs in the set, side by side so that both cost one sum. */
  bulbs: { value: 0 }, bulbX: { value: new THREE.Vector2() }, bulbY: { value: new THREE.Vector2() }, bulbZ: { value: new THREE.Vector2() }, leftBulb: { value: new THREE.Color() }, rightBulb: { value: new THREE.Color() },
  /** What people keep of their own colours when the hour tints the whole picture. */
  complexion: { value: new THREE.Color() },
  /** 0 to 1: light wandering through a sheet of cellophane, at a second of the reel. */
  cellophane: { value: 0 }, second: { value: 0 },
  hazeColor: { value: new THREE.Color() }, haze: { value: 0.3 },
};

const SHARED = /* glsl */ `
uniform vec3 key, above, below, leftBulb, rightBulb, hazeColor;
uniform vec4 pool;
uniform float outside, bulbs, cellophane, second, haze;
uniform vec2 bulbX, bulbY, bulbZ;
varying vec3 spot;
${EXPOSE}
float falloff() { return mix(1.0, outside, smoothstep(pool.z, pool.w, distance(spot.xz, pool.xy))); }
vec3 bulbLight() {
  if (bulbs <= 0.0) return vec3(0.0);
  vec2 x = bulbX - spot.x, y = bulbY - spot.y, z = bulbZ - spot.z;
  vec2 near = bulbs / (0.55 + 1.1 * (x * x + y * y + z * z));
  return leftBulb * near.x + rightBulb * near.y;
}
float wandering() {
  if (cellophane <= 0.0) return 1.0;
  vec2 at = spot.xz * 1.5 + spot.y * vec2(0.9, 0.6);
  float bands = abs(sin(at.x + sin(at.y * 0.8 + second * 0.9) * 1.3) + sin(at.y * 1.3 - second * 0.7 + sin(at.x * 0.7)));
  return mix(1.0, 0.78 + 0.75 * pow(1.0 - 0.5 * bands, 3.0), cellophane);
}
vec3 hazed(vec3 c, float away) { return mix(c, hazeColor, haze * smoothstep(9.0, 46.0, away)); }
`;

const SOLID_VERTEX = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
attribute float tone;
varying vec2 metres;
varying vec3 viewNormal, seenAt, spot;
varying float upwards, toned;
void main() {
  metres = uv;
  toned = 1.0 + tone;
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  viewNormal = transformedNormal;
  #include <begin_vertex>
  #include <project_vertex>
  #include <worldpos_vertex>
  seenAt = mvPosition.xyz;
  spot = worldPosition.xyz;
  upwards = (vec4(transformedNormal, 0.0) * viewMatrix).y;
  #include <shadowmap_vertex>
}`;
/** Two looks tell whether a spot is on the soft rim of a shadow; only there are more worth their cost. */
const SHADOW_FRAGMENT = /* glsl */ `
#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
const float RIM = 2.1 / ${SHADOW_SIZE}.0;
float lampReaches() {
  vec3 p = vDirectionalShadowCoord[0].xyz / vDirectionalShadowCoord[0].w;
  if (!receiveShadow || p.z > 1.0 || p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) return 1.0;
  p.z += directionalLightShadows[0].shadowBias;
  float lit = 0.5 * (texture(directionalShadowMap[0], p + vec3(RIM, RIM * 0.5, 0.0)) + texture(directionalShadowMap[0], p - vec3(RIM, RIM * 0.5, 0.0)));
  if (lit < 0.01 || lit > 0.99) return lit;
  return 0.4 * lit + 0.3 * (texture(directionalShadowMap[0], p + vec3(-RIM * 0.5, RIM, 0.0)) + texture(directionalShadowMap[0], p + vec3(RIM * 0.5, -RIM, 0.0)));
}`;
const SOLID_FRAGMENT = /* glsl */ `
uniform vec3 color;
uniform float glow, tile, gloss;
uniform sampler2D surface;
varying vec2 metres;
varying vec3 viewNormal, seenAt;
varying float upwards, toned;
${SHADOW_FRAGMENT}
${SHARED}
void main() {
  float grain = texture2D(surface, metres / tile).r * 2.0;
  vec3 paint = color * grain * toned;
  vec3 n = normalize(viewNormal);
  vec3 towards = directionalLights[0].direction;
  float facing = dot(n, towards);
  float lit = clamp((facing + 0.12) / 1.12, 0.0, 1.0);
  if (lit > 0.0) lit *= lampReaches();
  float grounded = mix(mix(0.5, 1.0, smoothstep(-0.05, 0.5, spot.y)), 1.0, smoothstep(0.3, 0.8, upwards));
  vec3 light = key * lit * falloff() * wandering() + mix(below, above, upwards * 0.5 + 0.5) * grounded * mix(1.0, falloff(), 0.6) + bulbLight();
  float shine = 0.0;
  if (gloss > 0.0) {
    shine = max(0.0, dot(n, normalize(towards - normalize(seenAt))));
    shine *= shine; shine *= shine; shine *= shine; shine *= shine;
    shine *= gloss * lit * shine;
  }
  vec3 shown = mix(paint * light + key * shine, color * 1.25, glow);
  gl_FragColor = vec4(exposed(hazed(shown, -seenAt.z)), 1.0);
}`;

const lit = (vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, extras: Partial<THREE.ShaderMaterialParameters> = {}) => {
  const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, lights: true, uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...extras });
  Object.assign(material.uniforms, uniforms, LIGHT);
  return material;
};

const solids = new Map<string, THREE.ShaderMaterial>();
export const madeWith = (surface: Surface, color: string, glow = 0) => {
  const key = `${surface}|${color}|${glow}`;
  let material = solids.get(key);
  if (!material) {
    const { tile, gloss } = SURFACES[surface];
    solids.set(key, (material = lit(SOLID_VERTEX, SOLID_FRAGMENT, { color: { value: new THREE.Color(color) }, glow: { value: glow }, tile: { value: tile }, gloss: { value: gloss }, surface: { value: surfaceTexture(surface) } })));
  }
  return material;
};

/** Grey 128 leaves a surface's colour as it is, so a picture that brings its own colours needs a shader without it. */
const PICTURE_FRAGMENT = SOLID_FRAGMENT.replace("float grain = texture2D(surface, metres / tile).r * 2.0;", "vec4 sheet = texture2D(surface, metres); float grain = 1.0;").replace("vec3 paint = color * grain * toned;", "vec3 paint = sheet.rgb * toned;").replace("color * 1.25, glow", "paint * 1.25, glow");
/** Paint or print that covers its shape once. */
export const picture = (map: THREE.Texture, { glow = 0, gloss = 0.03 } = {}) =>
  lit(SOLID_VERTEX, PICTURE_FRAGMENT, { color: { value: new THREE.Color("#ffffff") }, glow: { value: glow }, tile: { value: 1 }, gloss: { value: gloss }, surface: { value: map } });

const PRINT_VERTEX = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
varying vec2 at;
varying vec3 spot;
varying float facing;
void main() {
  at = uv;
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  #include <worldpos_vertex>
  spot = worldPosition.xyz;
  facing = abs(normalize(transformedNormal).z);
  #include <shadowmap_vertex>
}`;
/** Paper that faces the viewer: always readable, but a shadow falling on it still shows. */
const PRINT_FRAGMENT = /* glsl */ `
uniform sampler2D map;
uniform vec3 complexion;
varying vec2 at;
varying float facing;
${SHADOW_FRAGMENT}
${SHARED}
void main() {
  vec4 print = texture2D(map, at);
  if (print.a < 0.04) discard;
  vec3 ink = print.rgb / print.a;
  ink *= ink * (ink * 0.3053 + 0.6822) + 0.0125;
  vec3 light = key * mix(0.4, 0.62, lampReaches()) * mix(0.72, 1.0, facing) * mix(1.0, falloff(), 0.5) * mix(1.0, wandering(), 0.5) + (above * 0.66 + below * 0.42) + bulbLight() * 0.6;
  gl_FragColor = vec4(exposed(ink * light * complexion), print.a);
}`;
/** Where the picture has no opacity, the lens keeps it sharp. What lies thinly over a scene leaves that alone, and printed sheets, which are too close together to have a depth, wipe it out. */
export const LAID_OVER = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;
const PRINTED_OVER = { ...LAID_OVER, blendDstAlpha: THREE.OneMinusSrcAlphaFactor } as const;
/** Printed sheets are drawn after the solids, back to front, with soft cut edges. */
export const printed = (map: THREE.Texture) => lit(PRINT_VERTEX, PRINT_FRAGMENT, { map: { value: map } }, { ...PRINTED_OVER, side: THREE.DoubleSide });
/** Casts the shadow of a printed sheet. */
export const shadowOf = (map: THREE.Texture) => plain({ map: { value: map } }, "uniform sampler2D map; void main() { if (texture2D(map, at).a < 0.5) discard; gl_FragColor = vec4(0.0); }", { side: THREE.DoubleSide });

/** For whatever shines, or is only a shadow or a colour in front of the lens: no light falls on it. */
export const plain = (uniforms: Record<string, THREE.IUniform>, fragment: string, extras: Partial<THREE.ShaderMaterialParameters> = {}) => new THREE.ShaderMaterial({
  uniforms, vertexShader: "varying vec2 at; varying vec3 direction; void main() { at = uv; direction = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `varying vec2 at; varying vec3 direction; ${EXPOSE} ${fragment}`, ...extras,
});
