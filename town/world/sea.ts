/** The water round the town, and what is out there: far islands, boats, gulls and a balloon or two. */
import * as THREE from "three";
import { LENGTH } from "../src/street.ts";
import { roundsOf, seconds, whenDrawn } from "./ambience.ts";
import { Carving, turnedShape, type Steps, type Triple } from "./carving.ts";
import { discard } from "./solids.ts";

export const SEA_LEVEL = -3;
/** How far it is to the shore, as a picture the water can look things up in. The island paints it. */
const [NOTHING_NEAR, MOST_METRES] = [new THREE.DataTexture(new Uint8Array([255]), 1, 1, THREE.RedFormat), 40];
NOTHING_NEAR.needsUpdate = true;
const shore = { map: { value: NOTHING_NEAR as THREE.Texture }, corner: { value: new THREE.Vector2() }, span: { value: new THREE.Vector2(1, 1) } };
interface Bounds { readonly left: number; readonly right: number; readonly back: number; readonly front: number }
const METRES_A_DOT = 1.5;
/** `distanceAt` is negative on land. */
export const chartShore = function* (distanceAt: (x: number, z: number) => number, { left, right, back, front }: Bounds): Steps<void> {
  const [across, down] = [Math.ceil((right - left) / METRES_A_DOT), Math.ceil((front - back) / METRES_A_DOT)];
  const dots = new Uint8Array(across * down);
  for (let j = 0; j < down; j++) {
    if (j % 12 === 0) yield;
    for (let i = 0; i < across; i++) dots[j * across + i] = Math.round((Math.min(MOST_METRES, Math.max(0, distanceAt(left + (i + 0.5) * METRES_A_DOT, back + (j + 0.5) * METRES_A_DOT))) / MOST_METRES) * 255);
  }
  const map = new THREE.DataTexture(dots, across, down, THREE.RedFormat);
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.unpackAlignment = 1;
  map.needsUpdate = true;
  if (shore.map.value !== NOTHING_NEAR) shore.map.value.dispose();
  shore.map.value = map;
  shore.corner.value.set(left, back);
  shore.span.value.set(across * METRES_A_DOT, down * METRES_A_DOT);
};

/** The colours of the moment, shared by everything out there. */
export type Tones = Readonly<Record<"high" | "mid" | "low" | "sun" | "sea" | "shallows" | "cloud" | "cloudShade", { value: THREE.Color }>> & { readonly sunAt: { value: THREE.Vector3 }; readonly choppy: { value: number } };
export const NOISE = `
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }`;

const water = (tones: Tones) => new THREE.ShaderMaterial({
  uniforms: { ...tones, seconds, shoreMap: shore.map, corner: shore.corner, span: shore.span },
  vertexShader: "varying vec3 vAt; void main() { vec4 at = modelMatrix * vec4(position, 1.); vAt = at.xyz; gl_Position = projectionMatrix * viewMatrix * at; }",
  fragmentShader: `uniform vec3 mid, low, sun, sea, shallows, sunAt; uniform float seconds, choppy; uniform sampler2D shoreMap; uniform vec2 corner, span; varying vec3 vAt; ${NOISE}
float ripple(vec2 p, float every) {
  vec2 cell = floor(p / vec2(9., 4.6)); vec2 at = p - (cell + .5) * vec2(9., 4.6);
  float luck = hash(cell + every), life = fract(seconds * .11 + luck * 7.);
  if (luck > .5 + choppy * .4) return 0.;
  at -= vec2((hash(cell + 3.1) - .5) * 4. + life * 1.2, (hash(cell + 7.7) - .5) * 2.);
  float grown = sin(life * 3.1416), half_ = (.7 + luck * 3.) * grown;
  float curve = at.y + .16 * cos(at.x * 2.2) + .05 * at.x;
  return step(abs(at.x), half_) * step(abs(curve), .13 * grown * (1. - abs(at.x) / max(half_, .01)));
}
void main() {
  vec2 p = vAt.xz; vec2 to = p - cameraPosition.xz; float far = length(to);
  vec2 spot = (p - corner) / span;
  float off = spot.x > 0. && spot.y > 0. && spot.x < 1. && spot.y < 1. ? texture2D(shoreMap, spot).r * ${MOST_METRES.toFixed(1)} : ${MOST_METRES.toFixed(1)};
  float swell = noise(p * .16 + seconds * .12), wide = noise(p * .028 - seconds * .015);
  float reach = off + (swell - .5) * 2.4;
  vec3 color = mix(sea, sea * .88 + mid * .05, step(.52, wide)); 
  color = mix(color, mix(sea, shallows, .32), step(reach, 15.));
  color = mix(color, mix(sea, shallows, .66), step(reach, 9.));
  color = mix(color, shallows, step(reach, 4.6));
  vec3 foam = mix(vec3(1.), low, .25);
  float near = 1. - smoothstep(70., 190., far);
  color = mix(color, foam, .5 * near * max(ripple(p, 1.), ripple(p.yx * vec2(1., .9) * .8 + 40., 2.) * choppy));
  float coming = fract(seconds * .07 + noise(p * .03) * .5), line = mix(11., 2., coming);
  color = mix(color, foam, .75 * step(abs(reach - line), .34 * sin(coming * 3.1416)) * step(.32, swell));
  color = mix(color, foam, step(off, 1.25 + sin(seconds * .9 + p.x * .2 + p.y * .23) * .55 + swell * 1.1));
  float path = dot(to / far, normalize(sunAt.xz)) * step(0., sunAt.y);
  float glitter = step(.6 - smoothstep(.93, 1., path) * .34, noise(vec2(p.x * .5, p.y * .5 + seconds * .5))) * smoothstep(.95, .995, path) * smoothstep(.75, .1, sunAt.y);
  color = mix(color, mix(sun, vec3(1.), .35), glitter * .85 * smoothstep(18., 80., far));
  color = mix(color, mix(sea, mid, .6), smoothstep(110., 420., far) * .75);
  gl_FragColor = vec4(mix(color, low, smoothstep(320., 1300., far) * .9), 1.);
#include <colorspace_fragment>
}`,
});

/** Land that is too far away for details, seen through the air in between. */
const faraway = (tones: Tones) => new THREE.ShaderMaterial({
  uniforms: { ...tones }, vertexColors: true,
  vertexShader: "varying vec3 vColor, vFacing; void main() { vColor = color; vFacing = normalize(mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }",
  fragmentShader: `uniform vec3 mid, low, sun; varying vec3 vColor, vFacing;
void main() { float lit = .62 + .22 * step(-.1, dot(vFacing, normalize(vec3(-.5, .4, .6)))) + .16 * step(.6, dot(vFacing, normalize(vec3(-.5, .6, .6)))); gl_FragColor = vec4(mix(vColor * lit * mix(vec3(1.), sun, .5) * (.35 + .65 * dot(low, vec3(.4))), mix(mid, low, .3), .46), 1.);
#include <colorspace_fragment>
}`,
});
const FAR_ISLANDS: readonly (readonly [x: number, z: number, size: number, turn: number])[] = [
  [-190, -150, 1.25, 0.4], [-330, -60, 1.9, 2], [230, -170, 1.5, 3.6], [370, -30, 1.7, 1], [-60, -330, 1.8, 5], [120, -420, 2.2, 0.9], [-250, 160, 1.4, 2.7], [60, 330, 1.9, 4.1], [270, 220, 1.6, 5.5],
  [-280, -420, 1.8, 1.4], [310, -480, 1.7, 2.2], [-240, -640, 1.6, 3.1], [280, -760, 1.9, 0.2],
];
const farIslands = (tones: Tones) => {
  const parts: THREE.BufferGeometry[] = [];
  const hill = (color: string, radius: number, height: number, [x, y, z]: Triple, sides = 11, peak = 0.12) => {
    const shape = turnedShape([[radius, 0], [radius * 0.86, height * 0.22], [radius * 0.55, height * 0.62], [radius * peak, height * 0.97], [0, height]], sides).toNonIndexed().translate(x, y, z);
    const { r, g, b } = new THREE.Color(color);
    const count = shape.getAttribute("position").count;
    parts.push(shape.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3)));
  };
  hill("#e6cf9a", 30, 2.4, [0, -0.6, 0], 16, 0.8); hill("#7fae62", 25, 9, [-3, 0, 0]); hill("#6b9c5c", 13, 21, [5, 0, -4], 9); hill("#8dbb6a", 12, 13, [-12, 0, 3]); hill("#f6f1e4", 4.4, 5.6, [5, 16.4, -4], 9);
  const merged = new THREE.BufferGeometry();
  for (const [name, size] of [["position", 3], ["normal", 3], ["color", 3]] as const) merged.setAttribute(name, new THREE.Float32BufferAttribute(parts.flatMap((part) => [...part.getAttribute(name).array]), size));
  const islands = new THREE.InstancedMesh(merged, faraway(tones), FAR_ISLANDS.length);
  FAR_ISLANDS.forEach(([x, z, size, turn], i) => islands.setMatrixAt(i, new THREE.Matrix4().makeRotationY(turn).scale(new THREE.Vector3(size, size * (0.8 + (i % 3) * 0.25), size)).setPosition(x, SEA_LEVEL, z)));
  islands.frustumCulled = false;
  return islands;
};

/** There and back again along a line, slowly turning at both ends. */
const cruise = (root: THREE.Object3D, [x, z]: readonly [number, number], reach: number, takes: number, heading: number) => {
  const pace = roundsOf(takes);
  const home = root.children[0]!;
  whenDrawn(root, (time) => {
    const round = time * pace + x;
    root.position.set(x + Math.cos(heading) * Math.sin(round) * reach, SEA_LEVEL - 0.1 + Math.sin(time * roundsOf(3.1) + x) * 0.14, z - Math.sin(heading) * Math.sin(round) * reach + Math.cos(round) * 9);
    home.rotation.set(Math.sin(time * roundsOf(3.7) + z) * 0.05, heading + Math.atan2(Math.sin(round) * 9, Math.cos(round) * reach), Math.sin(time * roundsOf(4.3) + x) * 0.06);
  });
  return root;
};
const sailingBoat = (hull: string, sail: string, stripe: string) => {
  const to = Carving.start();
  to.sawn(hull, [[-2.2, 0.1], [-1.7, -0.5], [1.5, -0.5], [2.5, 0.35], [-2.2, 0.25]], 1.3, [0, 0.45, 0]).crate("#fbf3e0", [4.4, 0.14, 1.42], [0.05, 0.78, 0]).crate("#fbf3e0", [1.1, 0.5, 0.9], [-0.9, 1.05, 0]).tube("#6b4430", [0.06, 0.08, 5.2], [0.2, 3.3, 0], { sides: 6 });
  const cloth = (points: readonly (readonly [number, number])[], color: string, z: number) => to.sawn(color, points, 0.08, [0, 0, z]);
  cloth([[0.05, 1.5], [0.05, 5.7], [-1.95, 1.6]], sail, 0); cloth([[-0.68, 1.53], [0.05, 3.1], [0.05, 2.3], [-0.28, 1.52]], stripe, 0.03); cloth([[0.4, 1.4], [0.35, 5], [2.2, 1.2]], stripe, 0);
  const root = new THREE.Group().add(to.done(false));
  root.children[0]!.scale.setScalar(1.35);
  return root;
};
const balloon = (first: string, second: string) => {
  const to = Carving.start();
  const gores = 10;
  for (let i = 0; i < gores; i++) to.put(new THREE.SphereGeometry(3.2, 3, 10, (i / gores) * Math.PI * 2, (Math.PI * 2) / gores, 0, 2.45).scale(1, 1.12, 1), i % 2 ? first : second, [0, 6.6, 0]);
  to.tube("#6b4430", [2.02, 1.5, 0.3], [0, 3.8, 0], { sides: 14 }).crate("#c08a4e", [1.4, 1, 1.4], [0, 0.6, 0]).crate("#8a5a36", [1.56, 0.18, 1.56], [0, 1.1, 0]);
  for (const x of [-0.6, 0.6]) for (const z of [-0.6, 0.6]) to.bent("#6b4430", [[x, 1.1, z], [x * 1.9, 3.8, z * 1.9]], 0.03, { segments: 1, sides: 4, bare: true });
  return new THREE.Group().add(to.done(false));
};
const drift = (root: THREE.Object3D, [x, y, z]: Triple, reach: number, takes: number) => { const pace = roundsOf(takes); whenDrawn(root, (time) => { root.position.set(x + Math.sin(time * pace + y) * reach, y + Math.sin(time * roundsOf(11) + x) * 0.8, z + Math.cos(time * pace + y) * reach * 0.6); }); return root; };

const FLOCKS: readonly (readonly [x: number, y: number, z: number, round: number])[] = [[-38, 13, -24, 15], [82, 15, 4, 14], [30, 17, 34, 20], [-10, 19, -36, 18], [90, 20, -40, 22]];
const GULLS_A_FLOCK = 4;
const gulls = () => {
  const wing = (side: number) => [0, 0, 0.16, side * 0.55, 0.12, 0.05, 0, 0, -0.16, side * 0.55, 0.12, 0.05, side * 1.25, 0, -0.18, 0, 0, -0.16];
  const flat = [...wing(1), ...wing(-1), -0.09, 0.02, 0.2, 0.09, 0.02, 0.2, 0, 0.02, -0.42, 0, 0.03, 0.48, 0.1, 0.02, 0.16, -0.1, 0.02, 0.16];
  const shape = new THREE.InstancedBufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(flat, 3)) as THREE.InstancedBufferGeometry;
  const flights = FLOCKS.flatMap(([x, y, z, round], flock) => Array.from({ length: GULLS_A_FLOCK }, (_, i) => ({ centre: [x, y + i * 0.9, z], flight: [round * (0.7 + i * 0.16), flock * 2 + i * 0.42, roundsOf(24 + flock * 3 + i)] })));
  shape.instanceCount = flights.length;
  shape.setAttribute("centre", new THREE.InstancedBufferAttribute(new Float32Array(flights.flatMap(({ centre }) => centre)), 3));
  shape.setAttribute("flight", new THREE.InstancedBufferAttribute(new Float32Array(flights.flatMap(({ flight }) => flight)), 3));
  const flock = new THREE.Mesh(shape, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { seconds },
    vertexShader: `attribute vec3 centre, flight; uniform float seconds; varying float vTip;
void main() { float round = seconds * flight.z + flight.y, flap = sin(seconds * 6. + flight.y * 9.) * smoothstep(-.2, .5, sin(seconds * .7 + flight.y * 5.)); vec3 at = position * 1.15; vTip = step(.9, abs(position.x)); at.y += abs(position.x) * flap * .5;
  float c = cos(round), s = sin(round); at = vec3(c * at.x + s * at.z, at.y + at.x * .3, -s * at.x + c * at.z);
  gl_Position = projectionMatrix * viewMatrix * vec4(centre + vec3(-c, 0., s) * flight.x + at, 1.); }`,
    fragmentShader: "varying float vTip; void main() { gl_FragColor = vec4(mix(vec3(1., .99, .95), vec3(.2, .13, .22), vTip), 1.);\n#include <colorspace_fragment>\n}",
  }));
  flock.frustumCulled = false;
  return flock;
};

export const createSea = (scene: THREE.Scene, tones: Tones) => {
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200).rotateX(-Math.PI / 2), water(tones));
  surface.position.y = SEA_LEVEL;
  const travellers = new THREE.Group().add(
    gulls(),
    cruise(sailingBoat("#d9584a", "#fffaf0", "#f4b33a"), [-95, -52], 34, 150, 0.2), cruise(sailingBoat("#3f7f9c", "#fdeccb", "#e8705a"), [LENGTH + 78, -34], 30, 170, 1.9), cruise(sailingBoat("#f0b03a", "#fffaf0", "#5a9c8a"), [LENGTH / 2, 62], 44, 190, 0),
    cruise(sailingBoat("#5a4a8c", "#fffaf0", "#d9705a"), [-150, -190], 40, 210, 0.5),
    drift(balloon("#e8604f", "#fbeed8"), [-24, 25, -62], 9, 200), drift(balloon("#5a9cc4", "#f8d060"), [LENGTH + 42, 34, -70], 12, 240),
  );
  const root = new THREE.Group().add(surface, farIslands(tones), travellers);
  scene.add(root);
  return { /** Boats, balloons and gulls. */ travellers, follow: (x: number, z: number) => { surface.position.x = x; surface.position.z = z; }, close: () => { discard(root); shore.map.value.dispose(); shore.map.value = NOTHING_NEAR; } };
};
