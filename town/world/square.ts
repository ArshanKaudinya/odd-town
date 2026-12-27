/** The square at the left end of Main Street: the fountain, the clock, the bandstand, and the signs that people choose from. The middle is kept free. */
import * as THREE from "three";
import { shade } from "../drawing/colors.ts";
import { chanceFor } from "../src/chance.ts";
import { hourOf } from "../src/clock.ts";
import { placeCalled, type PlaceId } from "../src/places.ts";
import { SIGNPOSTS, SQUARE } from "../src/street.ts";
import { roundsOf, seconds, whenDrawn } from "./ambience.ts";
import { Carving, type Pair, type Triple } from "./carving.ts";
import { blob, flat } from "./flats.ts";
import { barrel, bench, bunting, FLAG_COLORS, flowerPatch, hedge, lampModel, poolsOfLight } from "./furniture.ts";
import { BRASS, DARK_WOOD, IRON, STONE, WOOD } from "./houses.ts";
import { manyOf, placed } from "./many.ts";
import { asScenery, outdoors } from "./outdoors.ts";
import { lamplight, Solids } from "./solids.ts";
import { touchable, touchablePlace, type Touchable } from "./touch.ts";

const MIDDLE_Z = -0.6;
/** Metres, up to the tip of its flagpole. */
export const CLOCK_TOWER = { x: SQUARE.x, z: -14.4, height: 14.7 } as const;
const SIDES = [-1, 1] as const;
const [PAVING, PALE, WARM, COOL, BORDER] = ["#dcc8a0", "#ece0c6", "#d3a983", "#a9b8a6", "#b79f78"];

const bright = new THREE.MeshBasicMaterial({ vertexColors: true });
/** Makes what is lit in it as bright by day as by night. */
const alwaysLit = (root: THREE.Object3D) => { root.traverse((one) => { if (one instanceof THREE.Mesh && one.material === lamplight) one.material = bright; }); return root; };
const slice = (inner: number, outer: number, from: number, until: number): Pair[] => {
  const steps = Math.max(1, Math.round((until - from) / 0.14));
  const arc = (radius: number, back: boolean) => Array.from({ length: steps + 1 }, (_, i): Pair => { const angle = from + ((back ? steps - i : i) / steps) * (until - from); return [SQUARE.x + Math.sin(angle) * radius, MIDDLE_Z + Math.cos(angle) * radius]; });
  return [...arc(outer, false), ...arc(inner, true)];
};
/** Paving slabs in a ring, with gaps between them. */
const slabs = (inner: number, outer: number, count: number, isHere: (i: number) => boolean) => Array.from({ length: count }, (_, i) => i).filter(isHere).map((i) => slice(inner, outer, ((i + 0.04) / count) * Math.PI * 2, ((i + 0.96) / count) * Math.PI * 2));
const rounded = (rim: number, radius: number): Pair[] => {
  const [left, right, back, front] = [SQUARE.left - rim, SQUARE.right + 1 + rim, SQUARE.back - 0.6 - rim, SQUARE.front + rim];
  return ([[right - radius, front - radius, 0], [left + radius, front - radius, 1], [left + radius, back + radius, 2], [right - radius, back + radius, 3]] as const).flatMap(([x, z, corner]) => Array.from({ length: 8 }, (_, i): Pair => { const angle = ((corner + i / 7) * Math.PI) / 2; return [x + Math.cos(angle) * radius, z + Math.sin(angle) * radius]; }));
};
const paving = () => {
  const solids = new Solids();
  const chance = chanceFor("paving");
  /** The border lies lower than the road, which so runs into the square without a line across it. */
  flat(solids, BORDER, [rounded(0.5, 5)], -0.02); flat(solids, PAVING, [rounded(0.15, 4.7)], 0.004);
  flat(solids, PAVING, [blob(SQUARE.x, CLOCK_TOWER.z, 3.4, 20, 0.02)], 0.003);
  flat(solids, PALE, slabs(6.1, 7.2, 30, (i) => i % 2 === 0), 0.012); flat(solids, WARM, slabs(6.1, 7.2, 30, (i) => i % 2 === 1), 0.012);
  flat(solids, PALE, slabs(3.6, 5.9, 20, (i) => i % 2 === 0), 0.012); flat(solids, "#e4d3ae", slabs(3.6, 5.9, 20, (i) => i % 2 === 1), 0.012);
  flat(solids, COOL, [slice(0, 3.4, 0, Math.PI * 2 - 0.001)], 0.012);
  flat(solids, PALE, Array.from({ length: 8 }, (_, i) => { const at = (angle: number, radius: number): Pair => [SQUARE.x + Math.sin(angle) * radius, MIDDLE_Z + Math.cos(angle) * radius]; const angle = (i / 8) * Math.PI * 2; return [[SQUARE.x, MIDDLE_Z], at(angle - 0.32, 1.3), at(angle, i % 2 ? 2.4 : 3.3), at(angle + 0.32, 1.3)]; }), 0.018);
  flat(solids, WARM, [slice(0, 0.7, 0, Math.PI * 2 - 0.001)], 0.024);
  const stones = Array.from({ length: 330 }, (): Pair => [chance.between(SQUARE.left + 0.8, SQUARE.right + 1), chance.between(SQUARE.back + 0.3, SQUARE.front - 0.4)]).filter(([x, z]) => Math.hypot(x - SQUARE.x, z - MIDDLE_Z) > 7.8);
  for (const [i, color] of ["#cdb68b", "#e8d8b6", "#d3ac86"].entries()) flat(solids, color, stones.filter((_, n) => n % 3 === i).map(([x, z]) => blob(x, z, chance.between(0.16, 0.3), 6, 0.14, 1.4)), 0.011);
  return outdoors(solids.done(false));
};

const DROPS = 480;
const water = new THREE.ShaderMaterial({
  uniforms: { seconds },
  vertexShader: `attribute vec4 way; uniform float seconds; varying float vUp;
void main() { float life = fract(seconds * way.w + way.z), angle = way.x; float far = way.y * life, up = way.y > 1.5 ? 3.55 + life * 3.1 - life * life * 6.0 : 4.5 + life * 5.2 - life * life * 7.4;
  vec3 at = vec3(sin(angle) * far, up, cos(angle) * far) + position * (.05 + life * .05); vUp = normal.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.); }`,
  fragmentShader: "varying float vUp; void main() { gl_FragColor = vec4(mix(vec3(.45, .74, .86), vec3(.9, .98, 1.), step(-.1, vUp)), 1.);\n#include <colorspace_fragment>\n}",
});
const pond = new THREE.ShaderMaterial({
  uniforms: { seconds },
  vertexShader: "varying vec2 vAt; void main() { vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
  fragmentShader: `uniform float seconds; varying vec2 vAt;
void main() { float far = length(vAt), wobble = sin(atan(vAt.y, vAt.x) * 5. + seconds) * .05; float rings = step(.8, fract(far * 1.5 - seconds * .5 + wobble)) * step(.9, far);
  gl_FragColor = vec4(mix(mix(vec3(.1, .38, .5), vec3(.18, .5, .6), step(1.7, far + wobble)), vec3(.62, .86, .9), rings), 1.);
#include <colorspace_fragment>
}`,
});
/** A goose in a hat stands on top of it and spouts. */
const fountain = () => {
  const to = Carving.start();
  to.turned(STONE, [[3.15, 0], [3.2, 0.12], [2.95, 0.2], [2.95, 0.62], [3.15, 0.7], [3.15, 0.86], [2.7, 0.86], [2.62, 0.3], [0, 0.3]], [0, 0, 0], { sides: 26 })
    .turned(shade(STONE, 1.05), [[0.7, 0.3], [0.5, 0.6], [0.3, 1.2], [0.36, 1.75], [1.5, 2.2], [1.6, 2.36], [1.4, 2.36], [0.4, 2.1], [0, 2.1]], [0, 0, 0], { sides: 20 });
  for (let i = 0; i < 8; i++) to.within([0, 0, 0], [0, (i / 8) * Math.PI * 2, 0]).ball(shade(STONE, 0.9), [0.34, 0.34, 0.16], [0, 0.42, 2.98], { sides: 8, fine: true });
  const goose = to.within([0, 2.25, 0]);
  goose.turned(STONE, [[0.42, 0], [0.32, 0.3], [0, 0.3]], [0, 0, 0], { sides: 10 }).ball(BRASS, [0.85, 0.72, 1.25], [0, 0.76, -0.1], { sides: 12 }).cone(BRASS, [0.24, 0.5, 7], [0, 0.96, -0.78], { turn: [-1.1, 0, 0] })
    .bent(BRASS, [[0, 0.85, 0.35], [0, 1.25, 0.55], [0, 1.6, 0.42]], 0.13, { segments: 6, sides: 8 }).ball(BRASS, [0.38, 0.36, 0.42], [0, 1.72, 0.44], { sides: 10 }).cone("#f0883a", [0.1, 0.4, 7], [0, 1.78, 0.74], { turn: [1.15, 0, 0] })
    .tube("#4b377a", [0.3, 0.3, 0.05], [0, 1.9, 0.42], { sides: 12 }).tube("#4b377a", [0.19, 0.2, 0.32], [0, 2.07, 0.42], { sides: 12 });
  for (const side of SIDES) goose.ball("#f0c45a", [0.16, 0.46, 0.8], [side * 0.42, 0.8, -0.16], { sides: 8, turn: [0.2, 0, side * 0.2] });
  const root = new THREE.Group().add(to.done());
  for (const [radius, y] of [[2.72, 0.7], [1.44, 2.3]] as const) { const surface = new THREE.Mesh(new THREE.CircleGeometry(radius, 26).rotateX(-Math.PI / 2), pond); surface.position.y = y; root.add(surface); }
  const drops = new THREE.InstancedBufferGeometry().copy(new THREE.OctahedronGeometry(1, 0) as unknown as THREE.InstancedBufferGeometry);
  drops.instanceCount = DROPS;
  const chance = chanceFor("drops");
  /** The way of a drop: its direction, how far it gets, when it starts and how fast it goes. */
  drops.setAttribute("way", new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: DROPS }, (_, i) => (i % 4 ? [(Math.floor(i / 4) % 8) * (Math.PI / 4) + chance.between(-0.05, 0.05), chance.between(2.15, 2.4), chance.roll(), 0.9] : [chance.between(0, 6.28), 0.55, chance.roll(), 0.85])).flat()), 4));
  const spray = new THREE.Mesh(drops, water);
  spray.frustumCulled = false;
  return root.add(spray);
};

const [FACE_Y, FACE] = [8.7, 1.05];
const clockTower = () => {
  const to = Carving.start();
  const [brick, trim] = ["#d98a6a", "#fbf3e0"];
  to.crate(STONE, [4, 0.7, 4], [0, 0.35, 0]).crate(brick, [3.1, 6.6, 3.1], [0, 3.9, 0]).crate(trim, [3.6, 0.36, 3.6], [0, 7.2, 0]).crate(shade(brick, 1.06), [3.2, 2.9, 3.2], [0, 8.7, 0]).crate(trim, [3.7, 0.32, 3.7], [0, 10.25, 0]);
  for (const x of SIDES) for (const z of SIDES) to.crate(trim, [0.42, 6.4, 0.42], [x * 1.45, 3.9, z * 1.45]).turned(BRASS, [[0.16, 0], [0.2, 0.2], [0, 0.6]], [x * 1.62, 10.4, z * 1.62], { sides: 7 });
  to.cone("#4b6a8c", [2.55, 3.3, 4], [0, 12.05, 0], { turn: [0, Math.PI / 4, 0] }).tube(IRON, [0.05, 0.05, 1.2], [0, 14.1, 0], { sides: 5 }).ball(BRASS, [0.36, 0.36, 0.36], [0, 13.75, 0], { sides: 8 }).sawn("#e8604f", [[0, 0], [1, -0.3], [0, -0.6]], 0.04, [0.05, 14.65, 0]);
  to.within([0, 0.7, 1.55]).sawn(trim, [[-0.85, 0], [0.85, 0], [0.85, 1.9], [0, 2.7], [-0.85, 1.9]], 0.16).sawn("#3f7a8a", [[-0.6, 0], [0.6, 0], [0.6, 1.75], [0, 2.35], [-0.6, 1.75]], 0.1, [0, 0, 0.1]).ball(BRASS, [0.14, 0.14, 0.14], [0.36, 0.95, 0.2], { sides: 6 });
  to.within([0, 5.1, 1.56]).window([0.8, 1.3], [0, 0, 0], { shape: "arched", frame: trim });
  const hands: THREE.Object3D[][] = [];
  const root = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const turned: Triple = [0, (i * Math.PI) / 2, 0];
    const face = to.within([0, 0, 0], turned).within([0, FACE_Y, 1.62]);
    face.tube(BRASS, [FACE + 0.2, FACE + 0.2, 0.16], [0, 0, 0], { turn: [Math.PI / 2, 0, 0], sides: 24 }).put(new THREE.CircleGeometry(FACE, 24), "#fffaf0", [0, 0, 0.085], { lit: true, bare: true });
    for (let hour = 0; hour < 12; hour++) { const angle = (hour / 12) * Math.PI * 2; face.slab(IRON, [hour % 3 ? 0.06 : 0.12, hour % 3 ? 0.14 : 0.24, 0.02], [Math.sin(angle) * FACE * 0.82, Math.cos(angle) * FACE * 0.82, 0.095], { turn: [0, 0, -angle], bare: true }); }
    const side = new THREE.Group();
    side.rotation.y = turned[1];
    const pair = ([[0.15, 0.56, 0.12], [0.1, 0.86, 0.15]] as const).map(([wide, long, out]) => { const hand = Carving.start().slab(IRON, [wide, long, 0.03], [0, long * 0.42, 0], { bare: true }).tube("#e8604f", [0.09, 0.09, 0.05], [0, 0, 0.01], { turn: [Math.PI / 2, 0, 0], sides: 10, bare: true }).done(false); hand.position.set(0, FACE_Y, 1.62 + out); side.add(hand); return hand; });
    hands.push(pair);
    root.add(side);
  }
  root.add(alwaysLit(to.done()));
  return { root, show: (time: number) => { const hour = hourOf(time); for (const [small, big] of hands) { small!.rotation.z = -(hour / 12) * Math.PI * 2; big!.rotation.z = -hour * Math.PI * 2; } } };
};

const bandstand = () => {
  const to = Carving.start();
  const corner = (i: number, radius: number): Pair => { const angle = ((i + 0.5) / 8) * Math.PI * 2; return [Math.sin(angle) * radius, Math.cos(angle) * radius]; };
  const turn: Triple = [0, Math.PI / 8, 0];
  to.tube(STONE, [2.9, 3, 0.4], [0, 0.2, 0], { sides: 8, turn }).tube("#d99a5a", [2.7, 2.7, 0.08], [0, 0.44, 0], { sides: 8, turn }).crate(STONE, [1.7, 0.2, 0.6], [0, 0.1, 3.05]);
  for (let i = 0; i < 8; i++) {
    const [x, z] = corner(i, 2.5);
    to.tube("#fbf6ea", [0.09, 0.11, 2.9], [x, 1.9, z], { sides: 7 });
    if (i === 7) continue;
    const [nx, nz] = corner(i + 1, 2.5);
    const rail = to.within([(x + nx) / 2, 0, (z + nz) / 2], [0, Math.atan2((x + nx) / 2, (z + nz) / 2), 0]);
    rail.slab("#fbf6ea", [1.86, 0.08, 0.08], [0, 1.22, 0]).slab("#fbf6ea", [1.86, 0.08, 0.06], [0, 0.66, 0], { bare: true });
    for (let k = -2; k <= 2; k++) rail.slab("#fbf6ea", [0.06, 0.56, 0.05], [k * 0.34, 0.93, 0], { bare: true });
  }
  for (let i = 0; i < 8; i++) to.put(new THREE.ConeGeometry(3.25, 1.5, 1, 1, true, (i / 8) * Math.PI * 2 + Math.PI / 8, Math.PI / 4), i % 2 ? "#fbf3e0" : "#e8604f", [0, 4.05, 0]);
  to.tube("#fbf3e0", [3.1, 3.1, 0.24], [0, 3.36, 0], { sides: 8, turn }).ball(BRASS, [0.4, 0.4, 0.4], [0, 4.9, 0], { sides: 8 });
  to.tube(IRON, [0.03, 0.03, 1.1], [0.2, 1, 0.9], { sides: 5 }).slab("#fffaf0", [0.6, 0.42, 0.04], [0.2, 1.6, 0.9], { turn: [-0.4, 0, 0] }).tube("#e8604f", [0.5, 0.5, 0.42], [-0.9, 0.72, -0.4], { sides: 12 }).tube("#fffaf0", [0.51, 0.51, 0.06], [-0.9, 0.92, -0.4], { sides: 12 });
  return to.done();
};
interface Cart { readonly id: PlaceId; readonly yaw: number; readonly color: string; readonly sign: string; readonly wares: (to: Carving) => void }
const cart = ({ color, sign, wares }: Omit<Cart, "id" | "yaw">) => {
  const to = Carving.start();
  to.crate(color, [2.3, 0.75, 1.1], [0, 0.95, 0]).crate("#fff6e2", [2.5, 0.09, 1.25], [0, 1.36, 0]);
  for (const x of SIDES) { to.tube("#fbf6ea", [0.05, 0.05, 1.5], [x * 1.1, 2.1, 0.45], { sides: 6 }).tube("#fbf6ea", [0.05, 0.05, 1.5], [x * 1.1, 2.1, -0.45], { sides: 6 }).ring(DARK_WOOD, [0.42, 0.06], [x * 0.7, 0.44, 0.6], { sides: 14 }).ball(BRASS, [0.16, 0.16, 0.16], [x * 0.7, 0.44, 0.62], { sides: 6 }); for (let i = 0; i < 3; i++) to.slab(DARK_WOOD, [0.8, 0.05, 0.05], [x * 0.7, 0.44, 0.6], { turn: [0, 0, (i * Math.PI) / 3], bare: true }); }
  for (let i = 0; i < 8; i++) for (const side of SIDES) to.crate(i % 2 ? "#fff6e2" : color, [0.34, 0.07, 0.95], [(i - 3.5) * 0.34, 2.98, side * 0.4], { turn: [side * 0.42, 0, 0] });
  to.board(sign, "#fff6e2", [1.6, 0.44, 0.08], [0, 1, 0.62]);
  wares(to.within([0, 1.41, 0]));
  return to.done();
};
const CARTS: readonly Cart[] = [
  { id: "ices", yaw: -0.35, color: "#e889a8", sign: "ICES", wares: (to) => { for (const [i, one] of ["#fbd3dc", "#c9e6c4", "#8a5a43"].entries()) to.cone("#d99a5a", [0.13, 0.4, 7], [(i - 1) * 0.55, 0.24, 0.2], { turn: [Math.PI, 0, 0] }).ball(one, [0.32, 0.3, 0.32], [(i - 1) * 0.55, 0.52, 0.2], { sides: 8 }); } },
  { id: "pies", yaw: 1.2, color: "#5aa9a8", sign: "PIES", wares: (to) => { for (const x of [-0.7, 0, 0.7]) to.turned("#d99a4e", [[0.24, 0], [0.32, 0.16], [0.2, 0.28], [0, 0.32]], [x, 0, 0.12], { sides: 9 }); } },
];
const poles: readonly Pair[] = [[-42, -11.6], [-33.4, -13], [-16.6, -13], [-8.2, -11.6]];
const furnishings = () => {
  /** What is small throws no shadow. */
  const [to, small] = [Carving.start(), Carving.start()];
  const chance = chanceFor("square");
  for (const [x, z] of [...poles, [-42.6, 7] as const]) to.turned(STONE, [[0.3, 0], [0.24, 0.3], [0, 0.3]], [x, 0, z], { sides: 8 }).tube("#fbf6ea", [0.06, 0.08, 5.6], [x, 2.9, z], { sides: 7 }).ball(BRASS, [0.26, 0.26, 0.26], [x, 5.75, z], { sides: 8 });
  const tops = poles.map(([x, z]): Triple => [x, 5.6, z]);
  const eaves: Triple = [SQUARE.x, 10.2, CLOCK_TOWER.z + 1.9];
  for (const top of tops) bunting(small, [eaves[0] + Math.sign(top[0] - SQUARE.x) * 1.8, eaves[1], eaves[2]], top, 1.1);
  bunting(small, tops[0]!, [-42.6, 5.6, 7], 1);
  for (const [x, z, yaw] of [[-31, -11.7, 0], [-19, -11.7, 0], [-41.6, 1.2, Math.PI / 2], [-41.6, 4.4, Math.PI / 2]] as const) bench(to, [x, 0, z], yaw);
  for (const [x, z] of [[-29.2, -11.8], [-20.8, -11.8], [-11, -11.6], [-42, -0.6], [-42, 6]] as const) barrel(to, x, z, chance.pick(["#e8505b", "#f4c62f", "#f3a0b6"]));
  for (const [left, right] of [[-39, -27], [-23.5, -10.5]] as const) {
    to.crate(STONE, [right - left, 0.24, 1.1], [(left + right) / 2, 0.06, 8.3]).slab("#7a5038", [right - left - 0.2, 0.05, 0.9], [(left + right) / 2, 0.19, 8.3], { bare: true });
    for (let x = left + 0.6; x < right - 0.3; x += 0.75) flowerPatch(small.within([0, 0.16, 0]), x, 8.3 + chance.between(-0.16, 0.16), chance, 0.8);
  }
  for (const [from, until] of [[-40.6, -34], [-16, -10]] as const) hedge(to, from, until, -13.7, 0.9);
  return new THREE.Group().add(to.done(), small.done(false));
};

export interface Choice { /** At most 18 characters. */ readonly label: string; readonly votes: number }
const SIGN_COLORS = [FLAG_COLORS[0], "#f0ab2e", "#3f9c9a"] as const;
const [BOARD_WIDTH, BOARD_HEIGHT, BOARD_Y] = [6, 2.5, 3.95];
const [PIXELS_WIDE, PIXELS_HIGH] = [960, 400];
/** Breaks a label into the lines that leave the letters largest. */
const linesOf = (label: string) => {
  const words = label.split(" ");
  const pairs = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]);
  const longest = (lines: readonly string[]) => Math.max(...lines.map((line) => line.length));
  return label.length <= 9 || !pairs.length ? [label] : pairs.reduce((best, one) => (longest(one) < longest(best) ? one : best));
};
const letter = (pen: CanvasRenderingContext2D, { label, votes }: Choice, color: string) => {
  pen.fillStyle = "#fff6e2"; pen.fillRect(0, 0, PIXELS_WIDE, PIXELS_HIGH);
  pen.fillStyle = color; pen.fillRect(0, PIXELS_HIGH * 0.72, PIXELS_WIDE, PIXELS_HIGH * 0.28);
  pen.textAlign = "center"; pen.textBaseline = "middle"; pen.fillStyle = "#26242e";
  const lines = linesOf(label);
  const room = PIXELS_HIGH * 0.66;
  const fits = (tall: number) => { pen.font = `${tall}px "Lilita One", sans-serif`; return Math.max(...lines.map((line) => pen.measureText(line).width)); };
  const tall = Math.min((room / lines.length) * 0.92, (100 * PIXELS_WIDE * 0.92) / fits(100));
  fits(tall);
  lines.forEach((line, i) => pen.fillText(line, PIXELS_WIDE / 2, PIXELS_HIGH * 0.375 + (i - (lines.length - 1) / 2) * tall * 0.98));
  pen.font = `${PIXELS_HIGH * 0.21}px "Lilita One", sans-serif`; pen.fillStyle = "#fffaf0";
  pen.fillText(votes === 1 ? "1 vote" : `${votes} votes`, PIXELS_WIDE / 2, PIXELS_HIGH * 0.872);
};
interface Signpost { readonly touch: Touchable; readonly risen: THREE.Object3D; readonly star: THREE.Object3D; readonly pen: CanvasRenderingContext2D; readonly picture: THREE.CanvasTexture; written: string; up: number; leads: number }
const signpost = (number: number): Signpost => {
  const color = SIGN_COLORS[number]!;
  const to = Carving.start();
  for (const x of SIDES) to.crate(WOOD, [0.26, 5.4, 0.26], [x * 2.35, 2.6, -0.16]).ball(BRASS, [0.36, 0.36, 0.36], [x * 2.35, 5.42, -0.16], { sides: 8 });
  to.crate(DARK_WOOD, [BOARD_WIDTH + 0.4, BOARD_HEIGHT + 0.4, 0.2], [0, BOARD_Y, 0.04], { bevel: 0.1 });
  for (const x of SIDES) for (const y of SIDES) to.ball(BRASS, [0.16, 0.16, 0.1], [x * (BOARD_WIDTH / 2 + 0.06), BOARD_Y + y * (BOARD_HEIGHT / 2 + 0.06), 0.15], { sides: 6, bare: true });
  const canvas = Object.assign(document.createElement("canvas"), { width: PIXELS_WIDE, height: PIXELS_HIGH });
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace; picture.anisotropy = 8;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(BOARD_WIDTH, BOARD_HEIGHT), new THREE.MeshBasicMaterial({ map: picture }));
  board.position.set(0, BOARD_Y, 0.16);
  const points = Array.from({ length: 10 }, (_, i): Pair => { const [angle, out] = [(i / 10) * Math.PI * 2, i % 2 ? 0.34 : 0.76]; return [Math.sin(angle) * out, Math.cos(angle) * out]; });
  const star = alwaysLit(Carving.start().sawn("#ffcf3f", points, 0.24, [0, 0, 0], { lit: true }).done(false));
  star.position.set(0, BOARD_Y + BOARD_HEIGHT / 2 + 0.55, 0.2);
  const risen = new THREE.Group().add(to.done(), board, star);
  const root = new THREE.Group().add(risen);
  root.position.set(SIGNPOSTS[number]!.x, 0, SIGNPOSTS[number]!.z);
  root.rotation.y = -Math.sign(root.position.x - SQUARE.x) * 0.16;
  risen.visible = false;
  return { touch: touchable("sign", String(number), root, [BOARD_WIDTH, 5.4, 0.8], { note: color }), risen, star, pen: canvas.getContext("2d")!, picture, written: "", up: 0, leads: 0 };
};
const UNDER_GROUND = -6.4;
/** Overshoots a little before it settles. */
const springy = (k: number) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;

export const buildSquare = () => {
  const root = new THREE.Group();
  const [spouting, tower, stage] = [fountain(), clockTower(), bandstand()];
  tower.root.position.set(SQUARE.x, 0, CLOCK_TOWER.z);
  /** What can be used there. */
  const usable = (id: PlaceId, model: THREE.Object3D, size: Triple, yaw = 0) => { const place = placeCalled(id)!; model.position.set(place.at.x, 0, place.at.z); model.rotation.y = yaw; return touchablePlace(place, model, size); };
  const places = [usable("fountain", spouting, [6.4, 4.6, 6.4]), usable("bandstand", stage, [5.8, 5, 5.8], 0.5), ...CARTS.map(({ id, yaw, ...one }) => usable(id, cart(one), [2.6, 3.3, 1.7], yaw))];
  const balloons = Carving.start();
  for (const [i, color] of FLAG_COLORS.entries()) { const angle = i * 1.05; const [x, y, z] = [Math.sin(angle) * 0.42, 1.5 + (i % 3) * 0.34, Math.cos(angle) * 0.42]; balloons.ball(color, [0.52, 0.62, 0.52], [x, y, z], { sides: 9 }).bent("#fbf3e0", [[0, 0, 0], [x * 0.6, y * 0.55, z * 0.6], [x, y - 0.3, z]], 0.012, { segments: 4, sides: 3, bare: true }); }
  const bunch = balloons.done();
  bunch.position.set(-11.9, 2.9, -10.4);
  whenDrawn(bunch, (time) => { bunch.rotation.set(Math.sin(time * roundsOf(5)) * 0.1, 0, Math.sin(time * roundsOf(3.7)) * 0.12); });
  const lamps: readonly Pair[] = [[-41.9, -8.2], [-28.9, -12.4], [-21.1, -12.4], [-8.4, -9.4], [-41.4, 8], [-7.6, 8]];
  const signs = SIGNPOSTS.map((_, i) => signpost(i));
  root.add(asScenery(new THREE.Group().add(paving(), tower.root, bunch, furnishings())), ...places.map(({ root: place }) => place), manyOf(lampModel(), lamps.map(([x, z]) => placed(x, 0, z, 1, z > 0 ? Math.PI : 0))).root, poolsOfLight(lamps.map(([x, z]): Pair => [x, z + (z > 0 ? -0.6 : 0.6)])), ...signs.map(({ touch }) => touch.root));
  let choices: readonly Choice[] | undefined;
  return {
    root,
    /** What can be used, and the signs while they are up. */
    get touchables(): readonly Touchable[] { return [...places, ...signs.filter((_, i) => choices?.[i]).map(({ touch }) => touch)]; },
    /** They come out of the ground, and go back when there is nothing to choose. */
    showSigns: (next: readonly Choice[] | undefined) => {
      choices = next;
      const most = Math.max(1, ...(next ?? []).map(({ votes }) => votes));
      signs.forEach((sign, i) => {
        const choice = next?.[i];
        if (!choice) return;
        const written = `${choice.label}|${choice.votes}`;
        if (sign.written !== written) { sign.written = written; letter(sign.pen, choice, SIGN_COLORS[i]!); sign.picture.needsUpdate = true; }
        sign.leads = Number(choice.votes === most);
      });
    },
    /** `time` is the town's. */
    update: (passed: number, time: number, still = false) => {
      tower.show(time);
      const t = time % 3600;
      signs.forEach((sign, i) => {
        sign.up = still ? Number(Boolean(choices?.[i])) : Math.min(1, Math.max(0, sign.up + (choices?.[i] ? passed / 0.9 : -passed / 0.6)));
        const { risen, star, up, leads } = sign;
        risen.visible = up > 0;
        risen.position.y = UNDER_GROUND * (1 - springy(up));
        const wobble = still ? 0 : leads * Math.sin(t * 5.2);
        risen.rotation.z = wobble * 0.022;
        risen.scale.setScalar(1 + leads * 0.05 + wobble * 0.012);
        star.visible = leads > 0;
        star.rotation.y = still ? 0 : Math.sin(t * 2.4) * 0.7;
      });
    },
  };
};
