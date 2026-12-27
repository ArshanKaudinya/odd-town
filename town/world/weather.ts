/** What falls from the sky. Everything goes by the time alone, and only falls round the camera. */
import * as THREE from "three";
import type { ThingDesign } from "../drawing/thing.ts";
import { clamp } from "../drawing/geometry.ts";
import { chanceFor } from "../src/chance.ts";
import type { Falling } from "../src/makeovers.ts";
import { mountainHeight } from "../src/mountain.ts";
import type { Weather } from "../src/script.ts";
import { dusk, seconds } from "./ambience.ts";
import { manyOf, type Many } from "./many.ts";
import { snowCover, wetness } from "./outdoors.ts";
import { discard, fromBlocks } from "./solids.ts";

type Figure = "disc" | "streak" | "leaf" | "paper" | "star" | "bubble" | "puff";
interface Flakes {
  readonly count: number; readonly figure: Figure; readonly colors: readonly string[]; readonly size: readonly [least: number, most: number];
  /** Metres a second downwards, and along with the wind. */ readonly falls: number; readonly drifts: number; readonly sways: number;
  /** Turns over while it falls, instead of always facing the camera. */ readonly tumbles?: boolean; readonly glows?: boolean; readonly high?: number; readonly clear?: number;
}
const FLAKES: Record<Exclude<Weather, "clear" | "things">, Flakes> = {
  rain: { count: 1500, figure: "streak", colors: ["#d9f0fa", "#b4dcee", "#f4fbff"], size: [0.8, 1.5], falls: 23, drifts: 3.4, sways: 0, clear: 0.62 },
  snow: { count: 1500, figure: "disc", colors: ["#ffffff", "#eef6ff"], size: [0.09, 0.22], falls: 1.7, drifts: 0.7, sways: 0.6 },
  leaves: { count: 560, figure: "leaf", colors: ["#e07a2f", "#c9482f", "#f0b03a", "#a8642f", "#d9942f"], size: [0.26, 0.46], falls: 1.5, drifts: 1.6, sways: 1.1, tumbles: true },
  petals: { count: 900, figure: "leaf", colors: ["#f9b8c8", "#fcd6de", "#f297ae", "#fff0f2"], size: [0.18, 0.34], falls: 1, drifts: 1.1, sways: 0.9, tumbles: true },
  confetti: { count: 1000, figure: "paper", colors: ["#e8505b", "#f7c52f", "#4fb3bf", "#fbfaf6", "#9a6fd0", "#7fbf5a", "#f590b4"], size: [0.14, 0.27], falls: 1.9, drifts: 0.4, sways: 0.7, tumbles: true },
  stars: { count: 260, figure: "star", colors: ["#ffd75a", "#fff0ae", "#ffe27a"], size: [0.28, 0.62], falls: 1.3, drifts: 0.5, sways: 0.5, glows: true },
  bubbles: { count: 240, figure: "bubble", colors: ["#c9f0fa", "#f6d3ec", "#d8f7dc"], size: [0.24, 0.85], falls: -0.9, drifts: 0.5, sways: 0.8, glows: true, clear: 0.9 },
  fog: { count: 90, figure: "puff", colors: ["#f2eee8", "#e6e6ea"], size: [7, 15], falls: 0, drifts: 0.6, sways: 1.6, high: 3.4, clear: 0.36 },
};
const HIGH = 17;
/** Metres from the camera: closer than the first nothing covers the view, and from the second on flakes are as large as they are. */
const OUT_OF_SIGHT = [2, 9] as const;
const FIGURES: Record<Figure, string> = {
  disc: "inside = step(length(at), 1.);",
  streak: "inside = step(abs(at.x), .5 + at.y * .4) * step(abs(at.y), 1.); clearness *= smoothstep(1., -.2, at.y);",
  leaf: "inside = step(abs(at.x), .62 * (1. - at.y * at.y)); tone *= mix(1., .8, step(abs(at.x), .07));",
  paper: "inside = step(abs(at.x), .62);",
  star: "float a = abs(fract(atan(at.x, at.y) / 6.2832 * 5. + .5) - .5) * 1.2566; vec2 p = length(at) * vec2(cos(a), sin(a)); inside = step(0., .3 * (1. - p.x) - .61 * p.y); tone = mix(tone, vec3(1.), step(length(at), .3) * .7);",
  bubble: "float far = length(at); inside = step(far, 1.); float shine = step(length(at - vec2(-.38, .42)), .2) + step(length(at - vec2(-.08, .66)), .09); clearness *= clamp(step(.86, far) + shine + .16, 0., 1.); tone = mix(tone, vec3(1.), shine);",
  puff: "float far = length(at * vec2(1., 1.5)); inside = 1.; clearness *= smoothstep(1., .25, far);",
};
/** A cloud of flakes that is as wide as `box` and repeats itself in every direction. */
const flakesOf = ({ count, figure, colors, size, falls, drifts, sways, tumbles = false, glows = false, high = HIGH, clear = 1 }: Flakes, share: number) => {
  const shape = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2) as unknown as THREE.InstancedBufferGeometry);
  const [chance, amount] = [chanceFor("flakes", figure), Math.round(count * share)];
  shape.instanceCount = amount;
  shape.setAttribute("luck", new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: amount * 4 }, () => chance.roll())), 4));
  shape.setAttribute("tint", new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: amount }, () => new THREE.Color(chance.pick(colors)).toArray()).flat()), 3));
  const uniforms = { seconds, dusk, strength: { value: 0 }, around: { value: new THREE.Vector2() }, ground: { value: 0 }, box: { value: 40 } };
  const n = (value: number) => value.toFixed(3);
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: clear < 1 || figure === "bubble", depthWrite: clear >= 1, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 luck; attribute vec3 tint; uniform float seconds, strength, ground, box; uniform vec2 around; varying vec2 vAt; varying vec3 vTint; varying float vNear;
mat3 over(vec3 axis, float angle) { float s = sin(angle), c = cos(angle), o = 1. - c; vec3 a = normalize(axis); return mat3(o*a.x*a.x+c, o*a.x*a.y+a.z*s, o*a.z*a.x-a.y*s, o*a.x*a.y-a.z*s, o*a.y*a.y+c, o*a.y*a.z+a.x*s, o*a.z*a.x+a.y*s, o*a.y*a.z-a.x*s, o*a.z*a.z+c); }
void main() {
  vAt = position.xy; vTint = tint;
  float t = seconds * (.8 + luck.w * .4), size = mix(${n(size[0])}, ${n(size[1])}, luck.w) * .5 * step(fract(luck.x * 7.3 + luck.y * 3.1), strength);
  vec3 at;
  at.y = ground + mod(luck.z * ${n(high)} - t * ${n(falls)} - ground, ${n(high)});
  vec2 blown = luck.xy * box + vec2(t * ${n(drifts)}, 0.) + vec2(sin(t * 1.1 + luck.z * 40.), cos(t * .8 + luck.x * 40.)) * ${n(sways)};
  at.xz = around + mod(blown - around, box) - box * .5;
  ${figure === "puff" ? "at.y = ground + luck.z * 2.6 + .3;" : figure === "streak" ? "" : `size *= smoothstep(${n(OUT_OF_SIGHT[0])}, ${n(OUT_OF_SIGHT[1])}, distance(at, cameraPosition));`}
  ${tumbles ? "vec4 seen = viewMatrix * vec4(at + over(luck.xyz - .5, t * (1.6 + luck.z * 2.6) + luck.x * 9.) * position * size, 1.);"
    : figure === "streak" ? `vec4 seen = viewMatrix * vec4(at, 1.); vec3 down = normalize(mat3(viewMatrix) * vec3(${n(-drifts / falls)}, 1., 0.)); seen.xyz += down * position.y * size + vec3(position.x * .022 * step(.001, size), 0., 0.);`
      : "vec4 seen = viewMatrix * vec4(at, 1.); seen.xy += position.xy * size * vec2(1., " + (figure === "puff" ? ".42" : "1.") + ");"}
  vNear = smoothstep(${figure === "puff" ? "3., 12." : figure === "streak" ? "3., 9." : ".8, 2.4"}, -seen.z);
  gl_Position = projectionMatrix * seen;
}`,
    fragmentShader: `uniform float dusk; varying vec2 vAt; varying vec3 vTint; varying float vNear;
void main() { vec2 at = vAt; vec3 tone = vTint; float inside = 0., clearness = ${n(clear)} * vNear;
  ${FIGURES[figure]}
  if (inside < .5 || clearness < .01) discard;
  gl_FragColor = vec4(tone * ${glows ? "1." : "mix(vec3(1.), vec3(.55, .55, .75), dusk)"}, clearness);
#include <colorspace_fragment>
}`,
  });
  const root = new THREE.Mesh(shape, material);
  root.frustumCulled = false; root.renderOrder = 3;
  return { root, uniforms, close: () => { root.removeFromParent(); shape.dispose(); material.dispose(); } };
};
/** Where drops hit the ground, as long as that is level. */
const splashes = (share: number): Flying => {
  const shape = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2) as unknown as THREE.InstancedBufferGeometry);
  const [chance, amount] = [chanceFor("splashes"), Math.round(420 * share)];
  shape.instanceCount = amount;
  shape.setAttribute("luck", new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: amount * 3 }, () => chance.roll())), 3));
  const uniforms = { seconds, dusk, strength: { value: 0 }, around: { value: new THREE.Vector2() }, ground: { value: 0 }, box: { value: 40 } };
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `attribute vec3 luck; uniform float seconds, strength, ground, box; uniform vec2 around; varying vec2 vAt; varying float vLife;
void main() { float t = seconds * 1.7 + luck.z, round = floor(t); vLife = fract(t); vAt = position.xz;
  vec2 spot = fract(luck.xy + fract(round * vec2(.754, .569))) * box; vec2 at = around + mod(spot - around, box) - box * .5;
  gl_Position = projectionMatrix * viewMatrix * vec4(at.x + position.x * .3, .07, at.y + position.z * .3, 1.); gl_Position *= step(luck.z, strength - ground); }`,
    fragmentShader: `uniform float dusk; varying vec2 vAt; varying float vLife;
void main() { float far = length(vAt), edge = .2 + vLife * .75; if (far > edge || far < edge - .16 * (1. - vLife) - .04) discard; gl_FragColor = vec4(mix(vec3(.93, .98, 1.), vec3(.6, .66, .85), dusk), .85 * (1. - vLife));
#include <colorspace_fragment>
}`,
  });
  const root = new THREE.Mesh(shape, material);
  root.frustumCulled = false; root.renderOrder = 3;
  return { root, uniforms, close: () => { root.removeFromParent(); shape.dispose(); material.dispose(); } };
};
type Flying = ReturnType<typeof flakesOf>;

const [THINGS, DROPS_FROM, FALLS_IN, LIES_FOR, GONE_IN, THING_SIZE] = [72, 15, 1.1, 3.4, 0.4, 0.95];
const BOUNCES = [{ lasts: 0.62, high: 1.5 }, { lasts: 0.4, high: 0.5 }] as const;
const ROUND = FALLS_IN + BOUNCES.reduce((sum, { lasts }) => sum + lasts, 0) + LIES_FOR + GONE_IN;
/** Drops one of something on every spot again and again. It bounces, lies there for a bit and shrinks away. */
const shower = (design: ThingDesign, share: number) => {
  const amount = Math.round(THINGS * share);
  const [chance, model] = [chanceFor("shower"), fromBlocks(design.blocks)];
  const size = THING_SIZE / Math.max(design.width, design.height, design.depth);
  const lucks = Array.from({ length: amount }, () => ({ x: chance.roll(), z: chance.roll(), when: chance.roll(), yaw: chance.between(0, 6), spin: chance.between(-1, 1), size: chance.between(0.75, 1.25) }));
  const many: Many = manyOf(model, lucks.map(() => new THREE.Matrix4().makeScale(0, 0, 0)));
  for (const one of many.root.children) one.frustumCulled = false;
  const [at, turn, scale, matrix] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Matrix4()];
  const show = (time: number, strength: number, around: { readonly x: number; readonly z: number }, box: number) => lucks.forEach((luck, i) => {
    const [whole, into] = [Math.floor(time / ROUND + luck.when), ((time / ROUND + luck.when) % 1) * ROUND];
    const spot = (roll: number, by: number, middle: number) => { const free = ((roll + whole * by) % 1) * box - middle; return middle + (((free % box) + box) % box) - box / 2; };
    let since = into - FALLS_IN;
    let y = since < 0 ? DROPS_FROM * (1 - (into / FALLS_IN) ** 2) : 0;
    let flat = since < 0 ? 1.12 : 1;
    for (const { lasts, high } of BOUNCES) { if (since >= 0 && since < lasts) { const k = since / lasts; y = 4 * high * k * (1 - k); flat = 1 - 0.35 * Math.exp(-since * 16); } since -= lasts; }
    const leaves = clamp((ROUND - into) / GONE_IN);
    const airborne = Math.max(0, 1 - into / (FALLS_IN + 1));
    const grown = i / amount < strength ? size * luck.size * leaves : 0;
    at.set(spot(luck.x, 0.618, around.x), 0, spot(luck.z, 0.414, around.z));
    at.y = y + mountainHeight(at);
    many.place(i, matrix.compose(at, turn.setFromEuler(new THREE.Euler(luck.spin * airborne * 5, luck.yaw + luck.spin * airborne * 4, luck.spin * airborne * 6)), scale.set(grown / Math.sqrt(flat), grown * flat, grown / Math.sqrt(flat))));
  });
  return { design, root: many.root, show, close: () => discard(many.root) };
};

const [COMES_IN, GOES_IN] = [3, 5];
/** Snow and wet stay a little longer than what brought them. */
const [SETTLES_IN, MELTS_IN] = [14, 9];
export interface Outlook {
  readonly falling: Falling | undefined; /** For "things": what falls. */ readonly design: ThingDesign | undefined;
  /** What the camera looks at, how high the ground is there, and from how far. */ readonly around: { readonly x: number; readonly z: number; readonly ground: number; readonly distance?: number };
  /** The town's. */ readonly time: number; readonly still?: boolean;
}
/** Thickens the scene's own fog, too, so set that first. */
export const createWeather = (scene: THREE.Scene, { isSmall = false }: { readonly isSmall?: boolean } = {}) => {
  const share = isSmall ? 0.5 : 1;
  let now: { readonly weather: Weather; readonly flying: readonly Flying[] } | undefined;
  let raining: ReturnType<typeof shower> | undefined;
  let before: number | undefined;
  const clear = () => { now?.flying.forEach((one) => one.close()); now = undefined; raining?.close(); raining = undefined; };
  return {
    show: ({ falling, design, around, time, still = false }: Outlook) => {
      const passed = before !== undefined ? Math.abs(time - before) : falling ? time - falling.since : Infinity;
      before = time;
      const settled = (cover: { value: number }, isFalling: boolean) => { cover.value = clamp(cover.value + (isFalling ? passed / SETTLES_IN : -passed / MELTS_IN)); };
      settled(snowCover, falling?.weather === "snow"); settled(wetness, falling?.weather === "rain");
      if (falling?.weather !== now?.weather) {
        clear();
        if (falling && falling.weather !== "clear") now = { weather: falling.weather, flying: falling.weather === "things" ? [] : [flakesOf(FLAKES[falling.weather], share), ...(falling.weather === "rain" ? [splashes(share)] : [])] };
        if (now?.flying.length) scene.add(...now.flying.map(({ root }) => root));
      }
      if (!falling || !now) return;
      const strength = Math.min(clamp((time - falling.since) / COMES_IN), clamp((falling.until - time) / GOES_IN));
      const { distance = 24 } = around;
      const box = clamp(distance * 1.7, 34, 110);
      for (const { root, uniforms } of now.flying) { root.visible = !still || now.weather === "fog"; uniforms.strength.value = strength; uniforms.around.value.set(around.x, around.z); uniforms.ground.value = around.ground; uniforms.box.value = now.weather === "fog" ? box * 1.5 : box; }
      if (now.weather === "fog" && scene.fog instanceof THREE.Fog) { const k = strength * 0.9; scene.fog.near += (distance * 0.75 - scene.fog.near) * k; scene.fog.far += (distance + 34 - scene.fog.far) * k; }
      if (now.weather === "things" && design) {
        if (raining?.design !== design) { raining?.close(); raining = shower(design, share); scene.add(raining.root); }
        /** Without movement they just lie about. */
        raining.show(still ? ROUND * 0.6 : time % 3600, strength, around, Math.min(box, 48));
      }
    },
    close: () => { clear(); snowCover.value = wetness.value = 0; },
  };
};
