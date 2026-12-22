/** Light, sky, haze and lens for painted sets with drawn characters. */
import * as THREE from "three";
import type { PlaceDesign } from "../../design/place.ts";
import type { ThingDesign } from "../../design/thing.ts";
import type { Staged } from "../../director.ts";
import type { Role } from "../../pose.ts";
import { HEIGHT, WIDTH } from "../../timing.ts";
import type { Drawing } from "../browser-style.ts";
import { createStore } from "../store.ts";
import { Figure } from "./figure.ts";
import { Model } from "./model.ts";
import { moodLight } from "./mood-light.ts";
import { isNuanced } from "./nuance.ts";
import { createCartoonPlace, type CartoonPlace } from "./places.ts";
import { BACKGROUND, LIGHT, SUN } from "./shading.ts";

const skyMaterial = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() } },
  vertexShader: "varying vec3 direction; void main() { direction = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: "uniform vec3 top; uniform vec3 low; varying vec3 direction; void main() { gl_FragColor = vec4(mix(low, top, pow(clamp(normalize(direction).y * 1.7, 0.0, 1.0), 0.75)), 1.0);\n#include <colorspace_fragment>\n}",
});
/** Darkens the corners towards plum and leaves the middle alone. */
const vignetteMaterial = new THREE.ShaderMaterial({
  uniforms: { strength: { value: 0.5 } },
  transparent: true, depthTest: false, depthWrite: false, fog: false,
  vertexShader: "varying vec2 at; void main() { at = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }",
  fragmentShader: "uniform float strength; varying vec2 at; void main() { float edge = length(at * vec2(0.82, 0.74)); gl_FragColor = vec4(0.09, 0.035, 0.13, strength * smoothstep(0.5, 1.25, edge)); }",
});

export const createCartoonWorld = (renderer: THREE.WebGLRenderer) => {
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), skyMaterial);
  sky.renderOrder = BACKGROUND + 2;
  const vignette = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), vignetteMaterial);
  vignette.frustumCulled = false;
  vignette.renderOrder = 10;
  const sun = new THREE.DirectionalLight("#ffffff", 1);
  sun.position.copy(SUN);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 20, bottom: -14, near: 1, far: 70 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  scene.add(sky, vignette, sun);
  const haze = new THREE.Fog("#ffffff", 14, 75);
  scene.fog = haze;
  const lens = new THREE.PerspectiveCamera(50, WIDTH / HEIGHT, 0.1, 500);
  const aim = new THREE.Vector3();

  const places = new Map<PlaceDesign, CartoonPlace>();
  const placeFor = (design: PlaceDesign) => {
    let place = places.get(design);
    if (!place) places.set(design, (place = createCartoonPlace(design)));
    return place;
  };
  const models = createStore((design: ThingDesign) => new Model(design));
  const figures = createStore((role: Role) => new Figure(role));

  return ({ camera, performers, things, place: design, t }: Staged): Drawing => {
    const place = placeFor(design);
    place.animate(t);
    skyMaterial.uniforms.top!.value.set(design.sky.top);
    skyMaterial.uniforms.low!.value.set(design.sky.low);
    haze.color.set(design.sky.low);
    lens.fov = camera.fovDegrees;
    lens.position.set(...camera.eye);
    lens.lookAt(...camera.target);
    lens.rotateZ(camera.roll);
    lens.updateProjectionMatrix();
    lens.updateMatrixWorld();
    const { tone, outside, corners } = moodLight(performers.flatMap(({ pose }) => (isNuanced(pose) ? [pose.nuance.change] : [])));
    const distance = lens.position.distanceTo(aim.set(...camera.target));
    LIGHT.mood.value.set(...tone);
    LIGHT.outside.value = outside;
    LIGHT.pool.value.set(aim.x, aim.z, distance * 0.24, distance * 0.95);
    vignetteMaterial.uniforms.strength!.value = corners;
    const onStage = [place.root, ...performers.flatMap((performer) => figures.borrow(performer.role).perform(performer, lens)), ...things.map((thing) => models.borrow(thing.design).show(thing))];
    scene.add(...onStage);
    renderer.render(scene, lens);
    scene.remove(...onStage);
    figures.returnAll();
    models.returnAll();
    return { tint: design.sky.tint };
  };
};
