/** Lets snow lie on whatever stands outside, and rain darken it, and keeps what is far away quieter than what is near. */
import * as THREE from "three";

/** How much of it lies there, from 0 to 1. */
export const [snowCover, wetness] = [{ value: 0 }, { value: 0 }];
/** Metres from the lens where lines begin to get thinner and colours paler, and where they are as thin and pale as they get. */
export const receding = { value: new THREE.Vector2(1e4, 2e4) };
/** What is about as far away as what is looked at stays as it is, and so do the houses right behind it. */
export const recedeBeyond = (lookedAt: number) => { const from = lookedAt * 1.05 + 6; receding.value.set(from, from + 22 + lookedAt * 0.5); };

/** Paths up a mountain are walked clear of snow, just as roads are. */
type Ground = "open" | "trodden";
const made: Readonly<Record<Ground, WeakMap<THREE.Material, THREE.Material>>> = { open: new WeakMap(), trodden: new WeakMap() };
const weathered = (material: THREE.MeshToonMaterial, ground: Ground) => {
  let one = made[ground].get(material);
  if (one) return one;
  one = material.clone();
  if (ground === "trodden") one.defines = { ...one.defines, TRODDEN: "" };
  one.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { snowCover, wetness, receding });
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec4 vOutdoors;").replace("#include <begin_vertex>", `#include <begin_vertex>
mat4 standing = modelMatrix;
#ifdef USE_INSTANCING
standing = modelMatrix * instanceMatrix;
#endif
vOutdoors = vec4((standing * vec4(position, 1.)).xyz, normalize(mat3(standing) * objectNormal).y);`);
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>
varying vec4 vOutdoors; uniform float snowCover, wetness; uniform vec2 receding;
float drift(vec2 at) { return (sin(at.x * 1.3 + sin(at.y * .9) * 1.7) + sin(at.y * 1.7 + sin(at.x * 1.1) * 1.4) + sin((at.x + at.y) * 3.1) * .5) * .2 + .5; }`).replace("#include <color_fragment>", `#include <color_fragment>
float drifts = drift(vOutdoors.xz);
float lies = snowCover * 1.2 - drifts * .5 - (1. - smoothstep(.3, .72, vOutdoors.w)) * 1.4;
float isRoad = step(.96, vOutdoors.w) * step(-.022, vOutdoors.y) * step(vOutdoors.y, .3);
#ifdef TRODDEN
lies -= .8;
#else
lies -= isRoad * .8;
#endif
float isFlat = step(.96, vOutdoors.w) * step(vOutdoors.y, .3);
float puddle = step(.86 - wetness * .1, drift(vOutdoors.xz * .55 + 4.)) * isRoad * step(.35, wetness);
diffuseColor.rgb *= mix(vec3(1.), vec3(.72, .78, .88), wetness * (.45 + isFlat * .35));
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .62, .74), puddle * .75);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.6, .7, .88), step(.0, lies + .09) * step(.001, snowCover));
diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.84, .9, .98), vec3(.74, .82, .95), step(.62, drift(vOutdoors.xz * .3))), step(.0, lies) * step(.001, snowCover));
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .64, .5), smoothstep(receding.x, receding.y, vViewPosition.z) * .09);`);
  };
  made[ground].set(material, one);
  return one;
};
/** For what does not bend and has no picture on it. */
export const outdoors = <Root extends THREE.Object3D>(root: Root, ground: Ground = "open"): Root => {
  root.traverse((one) => { if (one instanceof THREE.Mesh && one.material instanceof THREE.MeshToonMaterial && !one.material.map) one.material = weathered(one.material, ground); });
  return root;
};

/** For the shaders of lines that recede: how much of its width one keeps so far from the lens, and what takes the edge off its colour. */
export const THINS = `uniform vec2 receding; varying float vRecedes;
float thins(float away) { vRecedes = smoothstep(receding.x, receding.y, away); return 1. - vRecedes * .5; }`;
export const PALES = `#ifdef USE_FOG
gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, vRecedes * .3);
#endif`;
/** The lines round solids, which fade into the fog as the solids do. */
export const inkInFog = ({ uniforms: { ink, width, scale } }: THREE.ShaderMaterial, isMany: boolean) => new THREE.ShaderMaterial({
  side: THREE.BackSide, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), receding, ink: ink!, width: width!, scale: scale! },
  vertexShader: `uniform float width, scale;
${THINS}
#include <fog_pars_vertex>
void main() { mat4 at = modelViewMatrix${isMany ? " * instanceMatrix" : ""}; vec4 mvPosition = at * vec4(position, 1.); mvPosition.xyz += normalize(mat3(at) * normal) * width * thins(-mvPosition.z) * scale * clamp(-mvPosition.z, 2., 70.); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
  fragmentShader: `uniform vec3 ink; varying float vRecedes;
#include <fog_pars_fragment>
void main() { gl_FragColor = vec4(ink, 1.);
#include <colorspace_fragment>
#include <fog_fragment>
${PALES}
}`,
});
export const isInk = (material: unknown): material is THREE.ShaderMaterial => material instanceof THREE.ShaderMaterial && material.side === THREE.BackSide && material.uniforms.ink !== undefined;
let line: THREE.ShaderMaterial | undefined;
/** For what is never picked, because only the plain line can be highlighted. */
export const asScenery = <Root extends THREE.Object3D>(root: Root): Root => {
  root.traverse((one) => { if (one instanceof THREE.Mesh && !(one instanceof THREE.InstancedMesh) && isInk(one.material)) one.material = line ??= inkInFog(one.material, false); });
  return root;
};
