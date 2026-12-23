/** Sun, sky and lens for a miniature world of cubes. */
import * as THREE from "three";
import type { PlaceDesign } from "../../design/place.ts";
import type { ThingDesign } from "../../design/thing.ts";
import type { Performer, Staged, StagedThing } from "../../director.ts";
import { clamp } from "../../geometry.ts";
import type { Role } from "../../pose.ts";
import { HEIGHT, WIDTH } from "../../timing.ts";
import type { Drawing } from "../browser-style.ts";
import { createStore } from "../store.ts";
import { atmosphereOf, isIndoors } from "./atmosphere.ts";
import type { Ledge } from "./crumble.ts";
import { Figure } from "./figure.ts";
import { LIGHT } from "./material.ts";
import { Model } from "./model.ts";
import { createVoxelPlace, type VoxelPlace } from "./place.ts";

const skyMaterial = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() } },
  vertexShader: "varying vec3 direction; void main() { direction = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: "uniform vec3 top; uniform vec3 low; varying vec3 direction; void main() { gl_FragColor = vec4(mix(low, top, pow(clamp(normalize(direction).y * 1.7, 0.0, 1.0), 0.75)), 1.0);\n#include <colorspace_fragment>\n}",
});
const cornerMaterial = new THREE.ShaderMaterial({
  uniforms: { strength: { value: 0.2 } }, transparent: true, depthTest: false, depthWrite: false,
  vertexShader: "varying vec2 at; void main() { at = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }",
  fragmentShader: "uniform float strength; varying vec2 at; void main() { gl_FragColor = vec4(0.07, 0.05, 0.16, strength * smoothstep(0.55, 1.3, length(at * vec2(0.8, 0.76)))); }",
});

const SHADOW_PIXELS = 2048;
const SUN_DISTANCE = 40;
/** A sun whose shadows cover just what the camera sees, so that close shots get crisp ones. */
const createSun = () => {
  const light = new THREE.DirectionalLight();
  light.castShadow = true;
  light.shadow.mapSize.set(SHADOW_PIXELS, SHADOW_PIXELS);
  light.shadow.bias = -0.0004;
  const [right, up] = [new THREE.Vector3(), new THREE.Vector3()];
  return {
    light,
    shineOn: (middle: THREE.Vector3, distance: number, from: THREE.Vector3) => {
      /** Sizes and places come in steps, or the edges of shadows would crawl as the camera glides. */
      const half = 1.3 ** Math.ceil(Math.log(clamp(distance * 1.1, 3.4, 26)) / Math.log(1.3));
      const pixel = (2 * half) / SHADOW_PIXELS;
      right.set(0, 1, 0).cross(from).normalize();
      up.crossVectors(from, right);
      const stepped = (axis: THREE.Vector3) => axis.multiplyScalar(Math.round(middle.dot(axis) / (pixel * 64)) * pixel * 64);
      light.target.position.copy(from).multiplyScalar(middle.dot(from)).add(stepped(right)).add(stepped(up));
      light.position.copy(light.target.position).addScaledVector(from, SUN_DISTANCE);
      Object.assign(light.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: SUN_DISTANCE * 2 });
      light.shadow.camera.updateProjectionMatrix();
      light.shadow.normalBias = pixel * 2;
    },
  };
};

const softSpot = () => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d")!;
  const fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, "rgba(34,24,52,0.62)");
  fade.addColorStop(0.5, "rgba(34,24,52,0.42)");
  fade.addColorStop(1, "rgba(34,24,52,0)");
  g.fillStyle = fade;
  g.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
};
const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
/** Off the floor by more than this, nothing darkens it any more. */
const LIFTED = 0.5;
interface Footprint { readonly x: number; readonly z: number; readonly above: number; readonly width: number; readonly depth: number }
const footprintOf = ({ pose: { x, y, z, size } }: Performer): Footprint => ({ x, z: z + 0.03 * size, above: y, width: 0.86 * size, depth: 0.66 * size });
const thingFootprint = ({ design, at, broken }: StagedThing): Footprint => { const size = Math.hypot(at[0]!, at[4]!, at[8]!); return { x: at[3]!, z: at[11]!, above: broken ? LIFTED : Math.max(at[7]!, Math.abs(at[4]!) / size), width: design.width * size * 1.3 + 0.1, depth: design.depth * size * 1.3 + 0.1 }; };

/** The flat top a broken thing's foot stands on, if it stood on something. */
const ledgeUnder = ({ at }: StagedThing, things: readonly StagedThing[]): Ledge | undefined => {
  const [x, foot, z] = [at[3]!, at[7]!, at[11]!];
  const tops = things.filter(({ broken }) => !broken).map(({ design, at: under }): Ledge => {
    const size = Math.hypot(under[0]!, under[4]!, under[8]!);
    const [halfWidth, halfDepth] = [(design.width * size) / 2, (design.depth * size) / 2];
    return { left: under[3]! - halfWidth, right: under[3]! + halfWidth, back: under[11]! - halfDepth, front: under[11]! + halfDepth, top: under[7]! + design.height * size };
  });
  /** Seats have backs that rise above whatever stands on them. */
  const under = tops.find(({ left, right, back, front, top }) => foot > 0.05 && top > foot - 0.05 && x > left && x < right && z > back && z < front);
  return under && { ...under, top: foot };
};

/** Places are the heaviest thing in memory, and a machine that draws a long stretch of a reel visits many. */
const KEPT_PLACES = 2;

export const createVoxelWorld = (renderer: THREE.WebGLRenderer) => {
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), skyMaterial);
  sky.renderOrder = 2.5;
  const corners = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), cornerMaterial);
  corners.frustumCulled = false;
  corners.renderOrder = 10;
  const sun = createSun();
  scene.add(sky, corners, sun.light, sun.light.target);
  const lens = new THREE.PerspectiveCamera(50, WIDTH / HEIGHT, 0.1, 500);
  const aim = new THREE.Vector3();
  const spotMaterial = softSpot();

  /** The place used last comes last. */
  const places = new Map<PlaceDesign, VoxelPlace>();
  const placeFor = (design: PlaceDesign) => {
    const place = places.get(design) ?? createVoxelPlace(design);
    places.delete(design);
    places.set(design, place);
    for (const [old, left] of [...places].slice(0, -KEPT_PLACES)) { left.dispose(); places.delete(old); }
    return place;
  };
  const models = createStore((design: ThingDesign) => new Model(design));
  const figures = createStore((role: Role) => new Figure(role));
  const spots = createStore<"spot", THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>>(() => { const spot = new THREE.Mesh(flat, spotMaterial.clone()); spot.renderOrder = 4; return spot; });
  const darkened = ({ x, z, above, width, depth }: Footprint) => {
    const left = 1 - clamp(above / LIFTED);
    const spot = spots.borrow("spot");
    spot.visible = left > 0.02;
    spot.position.set(x, 0.009, z);
    spot.scale.set(width, 1, depth);
    spot.material.opacity = left;
    return spot;
  };

  return ({ camera, performers, things, place: design, t }: Staged): Drawing => {
    const place = placeFor(design);
    place.animate(t);
    skyMaterial.uniforms.top!.value.set(design.sky.top);
    skyMaterial.uniforms.low!.value.set(design.sky.low);
    lens.fov = camera.fovDegrees;
    lens.position.set(...camera.eye);
    lens.lookAt(...camera.target);
    lens.rotateZ(camera.roll);
    lens.updateProjectionMatrix();
    lens.updateMatrixWorld();
    aim.set(...camera.target);
    const distance = lens.position.distanceTo(aim);

    const air = atmosphereOf(design, performers[0]?.mood ?? "calm");
    sun.shineOn(aim, distance, air.sunFrom);
    LIGHT.sunFrom.value.copy(air.sunFrom);
    LIGHT.sun.value.copy(air.sun);
    LIGHT.sky.value.copy(air.sky);
    LIGHT.bounce.value.copy(air.bounce);
    LIGHT.haze.value.copy(air.haze);
    LIGHT.hazeSpan.value.set(distance + (isIndoors(design) ? 10 : 5), distance + 46);
    LIGHT.outside.value = air.outside;
    LIGHT.pool.value.set(aim.x, aim.z, distance * 0.24, distance * 1.1);
    LIGHT.lamps.value.forEach((lamp, i) => {
      const source = place.lamps[i];
      lamp.set(...(source?.at ?? [0, 0, 0]), source ? air.lamplight : 0);
      if (source) LIGHT.lampColors.value[i]!.set(source.color);
    });
    cornerMaterial.uniforms.strength!.value = air.corners;

    const onStage: THREE.Object3D[] = [
      place.root, ...performers.map((performer) => figures.borrow(performer.role).perform(performer)), ...things.map((thing) => models.borrow(thing.design).show(thing, thing.broken > 0 ? ledgeUnder(thing, things) : undefined)),
      ...performers.map(footprintOf).map(darkened), ...things.map(thingFootprint).map(darkened),
    ];
    scene.add(...onStage);
    renderer.render(scene, lens);
    scene.remove(...onStage);
    figures.returnAll();
    models.returnAll();
    spots.returnAll();
    return { tint: design.sky.tint };
  };
};
