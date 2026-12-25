/** Everything overhead: the dome with sun, moon and stars, the clouds, what a scene's own sky brings with it, and the sea below. */
import * as THREE from "three";
import type { Sky } from "../drawing/vocabulary.ts";
import { chanceFor } from "../src/chance.ts";
import { AN_HOUR, dusk, roundsOf, seconds } from "./ambience.ts";
import { Carving, type Triple } from "./carving.ts";
import type { Light } from "./hours.ts";
import { createSea, NOISE, type Tones } from "./sea.ts";
import { discard } from "./solids.ts";

type Wonder = Exclude<Sky, "day" | "night">;
const WONDERS: readonly Wonder[] = ["sunset", "storm", "space", "underwater"];
/** A new sky takes about this long to come. */
const TURNS_IN = 0.55;

const dome = (tones: Tones, own: Readonly<Record<string, THREE.IUniform>>) => {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { ...tones, ...own, seconds },
    /** Round whoever looks, behind everything else. */
    vertexShader: "varying vec3 vWay; void main() { vWay = position; vec4 at = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = at.xyww; }",
    fragmentShader: `uniform vec3 high, mid, low, sun, sunAt, moonAt, cloud, cloudShade; uniform float seconds, stars, sunset, storm, space, underwater, flash; varying vec3 vWay; ${NOISE}
float cloudy(vec2 p) { return noise(p) * .6 + noise(p * 2.3 + 7.) * .28 + noise(p * 5.1 + 3.) * .12; }
float spark(vec2 at, float size) { at = abs(at) / size; return step(sqrt(at.x) + sqrt(at.y), 1.); }
float starry(vec2 sky, float fine, float share, float size) {
  vec2 p = sky * fine, cell = floor(p); float luck = hash(cell + fine);
  vec2 at = p - cell - .5 - (vec2(hash(cell + 1.7), hash(cell + 9.2)) - .5) * .5;
  return step(luck, share) * spark(at, size * (.6 + luck / share * .7) * (.8 + .3 * sin(seconds * (1. + luck * 9.) + luck * 50.)));
}
void main() {
  vec3 way = normalize(vWay); float up = way.y;
  vec2 sky = vec2(atan(way.x, -way.z), asin(clamp(up, -1., 1.)));
  float rise = pow(clamp(up * 1.25, 0., 1.), .62);
  rise = mix(rise, floor(rise * 10. + .5) / 10., .4);
  vec3 color = mix(mix(low, mid, smoothstep(.0, .42, rise)), high, smoothstep(.34, 1., rise));
  float toSun = acos(clamp(dot(way, sunAt), -1., 1.)), size = mix(.05, .15, sunset), shown = smoothstep(-.12, .02, sunAt.y);
  if (sunset > .01) {
    vec2 off = vec2(sky.x - atan(sunAt.x, -sunAt.z), sky.y - asin(sunAt.y));
    float ray = step(.5, fract(atan(off.y, off.x) * 14. / 6.2832 + seconds * .012));
    color = mix(color, mix(sun, low, .55) + .06, ray * sunset * .5 * smoothstep(1.7, .1, toSun));
  }
  color = mix(color, mix(low, sun, .6) + .05, shown * (.2 * step(toSun, size * 3.4) + .3 * step(toSun, size * 2.1) + .16 * smoothstep(1.1, .1, toSun)));
  color = mix(color, vec3(1., .95, .74), shown * smoothstep(size + .004, size, toSun));
  float dark = max(stars, space);
  if (dark > .01) {
    float clear_ = smoothstep(.02, .3, up) * dark;
    if (space > .01) {
      float dust = cloudy(sky * vec2(1.6, 2.4) + vec2(seconds * .004, 0.)), band = smoothstep(.55, .0, abs(sky.y - .5 - sin(sky.x * 1.3 + .6) * .3));
      vec3 glow = mix(vec3(.35, .16, .62), mix(vec3(.93, .35, .62), vec3(.24, .72, .82), smoothstep(.35, .7, noise(sky * 1.7 + 4.))), step(.5, dust));
      color = mix(color, glow, space * band * (.28 * step(.36, dust) + .3 * step(.5, dust) + .22 * step(.62, dust)));
    }
    float bright = max(starry(sky, 13., .32, .13), max(starry(sky, 30., .34, .17), starry(sky, 6., .16 + space * .16, .13)));
    color = mix(color, vec3(1., .96, .84), bright * clear_);
    float turn = floor(seconds / 11.), life = fract(seconds / 11.) * 9.;
    if (life < 1.) {
      vec2 from = vec2(hash(vec2(turn, 1.)) * 2.4 - 1.2, .5 + hash(vec2(turn, 2.)) * .35), fall = normalize(vec2(hash(vec2(turn, 3.)) - .5, -.35));
      vec2 rel = sky - from - fall * life * .8; float along = dot(rel, -fall), beside = abs(dot(rel, vec2(-fall.y, fall.x)));
      color = mix(color, vec3(1., .97, .86), clear_ * step(0., along) * step(beside, .008 * (1. - along / .34)) * (1. - life * life));
    }
    float toMoon = acos(clamp(dot(way, moonAt), -1., 1.)), up_ = smoothstep(-.1, .05, moonAt.y) * dark;
    color = mix(color, vec3(.8, .76, 1.), up_ * (.1 * step(toMoon, .19) + .14 * step(toMoon, .125)));
    vec2 on = vec2(sky.x - atan(moonAt.x, -moonAt.z), sky.y - asin(moonAt.y)); on.x *= cos(sky.y);
    float crater = max(step(length(on - vec2(.022, .018)), .016), max(step(length(on - vec2(-.018, -.024)), .012), step(length(on - vec2(-.028, .02)), .009)));
    vec3 moon = mix(vec3(1., .97, .85), vec3(.89, .84, .8), max(crater, step(.066, length(on - vec2(-.018, .016)))));
    color = mix(color, moon, up_ * smoothstep(.069, .066, toMoon));
  }
  if (storm > .01) {
    vec2 roll = way.xz / max(up + .16, .08);
    float heavy = cloudy(roll * .8 + vec2(seconds * .05, seconds * .02)) + .14 * sin(roll.x * 1.4 + seconds * .1);
    vec3 cover = mix(cloudShade, cloud, .5 * step(.46, heavy) + .5 * step(.6, heavy)) + flash * vec3(.42, .44, .5) * step(.4, heavy);
    color = mix(color, cover, storm * smoothstep(.0, .14, up));
  }
  if (underwater > .01) {
    float beam = noise(vec2(sky.x * 9. + sky.y * 1.2 + seconds * .1, seconds * .12)) * noise(vec2(sky.x * 21. - seconds * .16, 3.));
    color = mix(color, vec3(.86, 1., .93), underwater * (.42 * step(.2, beam) + .22 * step(.36, beam)) * smoothstep(-.05, .55, up));
    vec2 top = way.xz / max(up, .05) * 1.5; float net = abs(sin(top.x + sin(top.y * 1.3 + seconds * .7) + seconds * .3)) * abs(sin(top.y * 1.1 + sin(top.x * 1.2 - seconds * .5)));
    color = mix(color, vec3(1.), underwater * .5 * step(net, .1) * smoothstep(.45, .8, up));
  }
  gl_FragColor = vec4(color, 1.);
#include <colorspace_fragment>
}`,
  }));
  mesh.frustumCulled = false;
  /** Last of what is not see-through, so that only what stays visible of it gets painted. */
  mesh.renderOrder = 10;
  return mesh;
};

const [CLOUDS, SMALL_CLOUDS] = [22, 12];
const PUFFS: readonly (readonly (readonly [x: number, y: number, z: number, size: number])[])[] = [
  [[0, 0, 0, 7], [6, -0.8, 1, 5], [-6.4, -0.6, 0, 5.4], [2.4, 3.2, -0.6, 5], [-2.8, 2.6, 0.5, 4.6], [10.4, -1.4, 0, 3.2], [-10.8, -1.4, 0.4, 3.2]],
  [[0, 0, 0, 5.4], [5, -0.7, 0, 4], [-4.6, -0.5, 0.6, 4.4], [1, 2.4, 0, 3.6]],
];
const clouds = (tones: Tones, amount: number) => PUFFS.map((puffs, kind) => {
  const count = Math.ceil(amount / PUFFS.length);
  const chance = chanceFor("clouds", kind);
  /** Without the bottom, which is cut off flat. */
  const ball = new THREE.SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, Math.PI * 0.66);
  const [position, index]: [number[], number[]] = [[], []];
  for (const [x, y, z, size] of puffs) {
    const first = position.length / 3;
    const points = ball.getAttribute("position");
    for (let i = 0; i < points.count; i++) position.push(x + points.getX(i) * size, y + Math.max(-0.34, points.getY(i)) * size * 0.82, z + points.getZ(i) * size * 0.8);
    index.push(...[...ball.index!.array].map((corner) => corner + first));
  }
  const shape = new THREE.InstancedBufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(position, 3)).setIndex(index) as THREE.InstancedBufferGeometry;
  shape.computeVertexNormals();
  shape.instanceCount = count;
  const flights = Array.from({ length: count }, (_, i) => [((i + chance.between(0, 0.7)) / count) * Math.PI * 2, chance.between(150, 380), chance.between(48, 100), chance.between(0.9, 1.9)]);
  shape.setAttribute("flight", new THREE.InstancedBufferAttribute(new Float32Array(flights.flat()), 4));
  const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({
    uniforms: { ...tones, seconds, heavy: tones.choppy },
    vertexShader: `attribute vec4 flight; uniform float seconds, heavy; varying vec3 vFacing; varying float vUp;
void main() { float round = flight.x + seconds * ${roundsOf(AN_HOUR).toFixed(6)}; vFacing = normal; vUp = position.y;
  vec3 at = position * flight.w * (1. + heavy * .5) * (1. + .025 * sin(seconds * .5 + flight.x * 9. + position.x)); float c = cos(round), s = sin(round);
  at = vec3(c * at.x + s * at.z, at.y, -s * at.x + c * at.z); vFacing = vec3(c * normal.x + s * normal.z, normal.y, -s * normal.x + c * normal.z);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(at + vec3(s * flight.y, flight.z * (1. - heavy * .25), c * flight.y), 1.); }`,
    fragmentShader: `uniform vec3 cloud, cloudShade, low, sun; varying vec3 vFacing; varying float vUp;
void main() { float light = dot(normalize(vFacing), normalize(vec3(-.45, .8, .4))); vec3 color = mix(cloudShade, cloud, .5 * step(-.12, light) + .5 * step(.28, light)); gl_FragColor = vec4(mix(color, low, .16 + .2 * smoothstep(2., -3., vUp)), 1.);
#include <colorspace_fragment>
}`,
  }));
  mesh.frustumCulled = false;
  return mesh;
});

/** Fireflies over the grass at night. */
const fireflies = (count: number) => {
  const chance = chanceFor("fireflies");
  const shape = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1) as unknown as THREE.InstancedBufferGeometry);
  shape.instanceCount = count;
  shape.setAttribute("home", new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: count }, () => [chance.between(0, 60), chance.between(0.5, 2.6), chance.between(0, 60), chance.roll()]).flat()), 4));
  const around = { value: new THREE.Vector2() };
  const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { seconds, dusk, around },
    vertexShader: `attribute vec4 home; uniform float seconds, dusk; uniform vec2 around; varying vec2 vAt; varying float vGlow;
void main() { vAt = position.xy * 2.; float t = seconds * (.25 + home.w * .2) + home.w * 40.; vGlow = smoothstep(.1, .8, sin(t * 4.)) * smoothstep(.5, .9, dusk);
  vec2 spot = around + mod(home.xz + vec2(sin(t) * 2., cos(t * .8) * 2.) - around, 60.) - 30.; vec4 at = viewMatrix * vec4(spot.x, home.y + sin(t * 1.7) * .4, spot.y, 1.); at.xy += position.xy * min(.5, .018 * -at.z) * vGlow; gl_Position = projectionMatrix * at; }`,
    fragmentShader: "varying vec2 vAt; varying float vGlow; void main() { float far = length(vAt); gl_FragColor = vec4(vec3(1., .9, .42) * (smoothstep(1., 0., far) * .55 + step(far, .26)) * vGlow, 1.);\n#include <colorspace_fragment>\n}",
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return { mesh, around: around.value };
};

/** What is out in space has no air in front of it. */
const withoutAir = (root: THREE.Object3D) => { root.traverse((one) => { if (one instanceof THREE.Mesh && one.material instanceof THREE.MeshToonMaterial) { one.material = one.material.clone(); one.material.fog = false; } }); return root; };
/** Each comes with a scene's sky, and grows out of nothing with it. */
interface Visitor { readonly root: THREE.Object3D; readonly move: (time: number, here: number, /** Nothing flashes. */ still: boolean) => void }
const planet = (build: (to: Carving) => void, [x, y, z]: Triple, size: number, takes: number, tilt: number): Visitor => {
  const to = Carving.start();
  build(to);
  const root = new THREE.Group().add(withoutAir(to.done(false)));
  root.position.set(x, y, z);
  root.rotation.z = tilt;
  return { root, move: (time, here) => { root.scale.setScalar(size * here); root.children[0]!.rotation.y = time * roundsOf(takes); root.position.y = y + Math.sin(time * roundsOf(16) + x) * 3; } };
};
const spaceVisitors = (): Visitor[] => [
  planet((to) => { to.ball("#f0a05a", [2, 2, 2], [0, 0, 0], { sides: 26 }); for (const [y, wide, color] of [[0.3, 0.955, "#fbd08c"], [-0.12, 0.995, "#d9705a"], [-0.5, 0.87, "#fbd08c"]] as const) to.ring(color, [wide, 0.05], [0, y, 0], { turn: [Math.PI / 2, 0, 0], bare: true, sides: 28 }); to.turned("#f6dfb0", [[1.35, 0], [1.72, 0.02], [1.35, 0.04], [1.35, 0]], [0, 0, 0], { sides: 34 }).turned("#c98aa8", [[1.8, 0], [2.05, 0.02], [1.8, 0.04], [1.8, 0]], [0, 0, 0], { sides: 34 }); }, [-70, 74, -190], 30, 120, 0.42),
  planet((to) => { to.ball("#5fb8c4", [2, 2, 2], [0, 0, 0], { sides: 20 }); for (const [yaw, up, size] of [[0, 0.3, 0.9], [2, -0.2, 0.7], [4.1, 0.4, 0.8], [5.2, -0.5, 0.6]] as const) to.within([0, 0, 0], [-up, yaw, 0]).ball("#8dbb55", [size, size * 0.8, 0.2], [0, 0, 0.93], { bare: true, sides: 9 }); }, [95, 58, -210], 13, 70, -0.3),
  planet((to) => { to.ball("#e889a8", [2, 2, 2], [0, 0, 0], { sides: 16 }); for (const [yaw, up, size] of [[0.4, 0.4, 0.5], [1.9, -0.1, 0.62], [3.4, 0.5, 0.42], [5, -0.3, 0.55]] as const) to.within([0, 0, 0], [-up, yaw, 0]).ball("#b85f86", [size, size, 0.12], [0, 0, 0.97], { bare: true, sides: 8 }); }, [34, 104, -230], 8, 50, 0.2),
];
const [WHALE, WHALE_BELLY] = ["#4f7fae", "#d4ecec"];
const whale = (): Visitor => {
  const to = Carving.start();
  to.put(new THREE.SphereGeometry(1, 20, 12), WHALE, [0, 0, 0], { size: [6.4, 2.5, 2.7] }).ball(WHALE_BELLY, [10.4, 3.2, 4.9], [-0.7, -0.95, 0], { bare: true, sides: 18 }).cone(WHALE, [1.35, 5.4, 10], [7, 0.55, 0], { turn: [0, 0, -1.35] });
  for (const side of [-1, 1]) to.ball(WHALE, [2.5, 0.35, 3.1], [9.6, 1.3, side * 1.4], { turn: [0, side * 0.5, 0.2], sides: 9 }).ball(WHALE, [2.2, 0.32, 3.2], [-1.4, -1.5, side * 3], { turn: [side * 0.4, side * 0.5, 0], sides: 9 }).ball("#241a30", [0.42, 0.5, 0.2], [-4.4, 0.1, side * 1.86], { sides: 8 }).ball("#ffffff", [0.14, 0.16, 0.1], [-4.5, 0.22, side * 1.97], { sides: 6, bare: true });
  const root = new THREE.Group().add(to.done(false));
  const pace = roundsOf(96);
  return { root, move: (time, here) => { const round = time * pace + 1; root.scale.setScalar(1.5 * here); root.position.set(Math.cos(round) * 62, 25 + Math.sin(time * roundsOf(9)) * 2.4, -46 + Math.sin(round) * 26); root.rotation.set(0, Math.PI / 2 - round + Math.PI, Math.sin(time * roundsOf(9) + 1) * 0.1); } };
};
const [SCHOOLS, FISH_A_SCHOOL] = [6, 13];
const fishes = (): Visitor => {
  const body = new THREE.SphereGeometry(1, 9, 6).scale(0.62, 0.36, 0.2);
  const tail = new THREE.ConeGeometry(0.34, 0.5, 4).scale(1, 1, 0.3).rotateZ(-Math.PI / 2).translate(0.76, 0, 0);
  const shape = new THREE.InstancedBufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute([body, tail].flatMap((part) => [...part.toNonIndexed().getAttribute("position").array]), 3));
  const chance = chanceFor("fish");
  const swims = Array.from({ length: SCHOOLS * FISH_A_SCHOOL }, (_, i) => { const school = i % SCHOOLS; return { swim: [11 + school * 4.5 + chance.between(-1.6, 1.6), 5.4 + (school % 3) * 3.1 + chance.between(-1.2, 1.2), school * 2.4 + chance.between(-0.2, 0.2), roundsOf(34 + school * 7) * (school % 2 ? 1 : -1)], coat: new THREE.Color(["#ff8a3c", "#ffd04a", "#f2688c", "#7be0d0", "#fff4dc", "#a48be8"][school]!).toArray() }; });
  shape.instanceCount = swims.length;
  shape.setAttribute("swim", new THREE.InstancedBufferAttribute(new Float32Array(swims.flatMap(({ swim }) => swim)), 4));
  shape.setAttribute("coat", new THREE.InstancedBufferAttribute(new Float32Array(swims.flatMap(({ coat }) => coat)), 3));
  const here = { value: 0 };
  const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { seconds, here },
    vertexShader: `attribute vec4 swim; attribute vec3 coat; uniform float seconds, here; varying vec3 vCoat; varying vec3 vPart;
void main() { vCoat = coat; vPart = position; float round = seconds * swim.w + swim.z, ahead = -sign(swim.w); vec3 at = position * here * 1.25; at.z += sin(seconds * 9. + swim.x * 5. + position.x * 3.) * .16 * smoothstep(-.2, 1., position.x); at.x *= ahead;
  float c = cos(round), s = sin(round); vec3 way = vec3(-s * at.x + c * at.z, at.y, -c * at.x - s * at.z); 
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vec3(c * swim.x * 1.5, swim.y + sin(seconds * .8 + swim.z * 3.) * .7, -s * swim.x) + way, 1.); }`,
    fragmentShader: `varying vec3 vCoat; varying vec3 vPart; void main() { float eye = step(length((vPart.xy - vec2(-.38, .07)) * vec2(1., 1.)), .07); vec3 color = mix(vCoat * (.76 + .24 * step(-.05, vPart.y)), vec3(1.), .75 * step(abs(vPart.x + .08), .06)); gl_FragColor = vec4(mix(color, vec3(.15, .1, .2), eye), 1.);
#include <colorspace_fragment>
}`,
  }));
  mesh.frustumCulled = false;
  return { root: mesh, move: (_, now) => { here.value = now; } };
};
const [BOLT_EVERY, BOLT_LASTS] = [5, 0.42];
const lightning = (): Visitor => {
  const bolts = [3, 8, 14].map((seed) => {
    const chance = chanceFor("bolt", seed);
    const spots = Array.from({ length: 8 }, (_, i): readonly [number, number] => [i ? chance.between(-5, 5) + i * 1.4 : 0, 78 - i * 11.5]);
    const wide = (i: number) => 2.6 * (1 - i / 8) + 0.35;
    const to = Carving.start();
    to.sawn("#fff6c9", [...spots.map(([x, y], i) => [x - wide(i) / 2, y] as const), ...[...spots].reverse().map(([x, y], i) => [x + wide(7 - i) / 2, y - 0.8] as const)], 0.6, [0, 0, 0], { lit: true });
    const fork = spots[3]!;
    to.sawn("#fff6c9", [[fork[0], fork[1]], [fork[0] - 9, fork[1] - 10], [fork[0] - 7, fork[1] - 11], [fork[0] - 15, fork[1] - 24], [fork[0] - 4, fork[1] - 9], [fork[0] - 6, fork[1] - 8]], 0.6, [0, 0, 0], { lit: true });
    return to.done(false);
  });
  const root = new THREE.Group().add(...bolts);
  return { root, move: (time, here, still) => {
    const [turn, into] = [Math.floor(time / BOLT_EVERY), time % BOLT_EVERY];
    const where = chanceFor("strike", turn);
    bolts.forEach((bolt, i) => { bolt.visible = !still && here > 0.6 && turn % bolts.length === i && into < BOLT_LASTS && Math.sin(into * 46) > -0.6; });
    root.position.set(where.between(-90, 90), 0, where.between(-170, -95));
  } };
};

export interface SkyMoment {
  readonly light: Light; /** The one a scene brought. */ readonly sky?: Sky | undefined; readonly time: number; /** Where on the map people are looking. */ readonly around: { readonly x: number; readonly z: number };
  /** Since the last picture. */ readonly seconds: number; /** Nothing flashes. */ readonly still?: boolean;
}
export const createSky = (scene: THREE.Scene, { isSmall = false }: { readonly isSmall?: boolean } = {}) => {
  const tone = () => ({ value: new THREE.Color() });
  const tones: Tones = { high: tone(), mid: tone(), low: tone(), sun: tone(), sea: tone(), shallows: tone(), cloud: tone(), cloudShade: tone(), sunAt: { value: new THREE.Vector3(0, 1, 0) }, choppy: { value: 0 } };
  const own = { moonAt: { value: new THREE.Vector3(0, -1, 0) }, stars: { value: 0 }, flash: { value: 0 }, sunset: { value: 0 }, storm: { value: 0 }, space: { value: 0 }, underwater: { value: 0 } };
  const sea = createSea(scene, tones);
  const above = new THREE.Group().add(...clouds(tones, isSmall ? SMALL_CLOUDS : CLOUDS));
  const lights = fireflies(isSmall ? 24 : 60);
  const backdrop = dome(tones, own);
  scene.add(backdrop, above, lights.mesh);
  const visitors = new Map<Wonder, readonly Visitor[]>();
  const comeFor = (wonder: Wonder): readonly Visitor[] => {
    const known = visitors.get(wonder);
    if (known) return known;
    const made = wonder === "space" ? spaceVisitors() : wonder === "underwater" ? [whale(), fishes()] : wonder === "storm" ? [lightning()] : [];
    visitors.set(wonder, made);
    if (made.length) above.add(...made.map(({ root }) => root));
    return made;
  };
  let isFirst = true;
  return {
    update: ({ light, sky, time, around, seconds: passed, still = false }: SkyMoment) => {
      seconds.value = time % AN_HOUR;
      dusk.value = light.lamps;
      const k = isFirst ? 1 : 1 - Math.exp(-passed / TURNS_IN);
      isFirst = false;
      for (const tone of ["high", "mid", "low", "sun", "sea", "shallows", "cloud", "cloudShade"] as const) tones[tone].value.lerp(light[tone], k);
      tones.sunAt.value.lerp(light.sunAt, k).normalize();
      own.moonAt.value.lerp(light.moonAt, k).normalize();
      own.stars.value += (light.stars - own.stars.value) * k;
      for (const wonder of WONDERS) {
        const here = own[wonder];
        here.value += (Number(sky === wonder) - here.value) * k;
        if (here.value < 0.004) here.value = 0;
        if (here.value || visitors.has(wonder)) for (const { root, move } of comeFor(wonder)) { root.visible = here.value > 0; if (root.visible) move(seconds.value, here.value, still); }
      }
      tones.choppy.value = own.storm.value;
      sea.travellers.visible = own.storm.value + own.space.value + own.underwater.value < 0.5;
      const into = seconds.value % BOLT_EVERY;
      own.flash.value = still || into > BOLT_LASTS ? 0 : own.storm.value * (1 - into / BOLT_LASTS);
      above.position.set(around.x, 0, around.z);
      lights.around.set(around.x, around.z);
      lights.mesh.visible = light.lamps > 0.5;
      sea.follow(around.x, around.z);
    },
    close: () => { sea.close(); for (const one of [backdrop, above, lights.mesh]) discard(one); },
  };
};
