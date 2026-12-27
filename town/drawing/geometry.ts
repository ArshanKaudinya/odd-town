export type Vec3 = readonly [number, number, number];
export type Vec2 = readonly [number, number];
/** Row-major 3x4 affine transform. */
export type Transform = readonly number[];

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const lerpVec = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const smooth = (x: number) => {
  const k = clamp(x);
  return k * k * k * (k * (k * 6 - 15) + 10);
};

export const translate = (x: number, y: number, z: number): Transform => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
export const scale = (x: number, y = x, z = x): Transform => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0];
export const rotateX = (a: number): Transform => [1, 0, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, 0, Math.sin(a), Math.cos(a), 0];
export const rotateY = (a: number): Transform => [Math.cos(a), 0, Math.sin(a), 0, 0, 1, 0, 0, -Math.sin(a), 0, Math.cos(a), 0];
export const rotateZ = (a: number): Transform => [Math.cos(a), -Math.sin(a), 0, 0, Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0];

const multiply = (a: Transform, b: Transform): Transform => {
  const out: number[] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      out.push(a[r * 4]! * b[c]! + a[r * 4 + 1]! * b[4 + c]! + a[r * 4 + 2]! * b[8 + c]! + (c === 3 ? a[r * 4 + 3]! : 0));
    }
  }
  return out;
};
export const compose = (...ts: Transform[]): Transform => ts.reduce(multiply);
export const apply = (t: Transform, v: Vec3): Vec3 => [
  t[0]! * v[0] + t[1]! * v[1] + t[2]! * v[2] + t[3]!,
  t[4]! * v[0] + t[5]! * v[1] + t[6]! * v[2] + t[7]!,
  t[8]! * v[0] + t[9]! * v[1] + t[10]! * v[2] + t[11]!,
];

/** Where a point of the scene is, as seen from inside `t`. */
export const applyInverse = (t: Transform, v: Vec3): Vec3 => {
  const [x, y, z]: Vec3[] = [[t[0]!, t[4]!, t[8]!], [t[1]!, t[5]!, t[9]!], [t[2]!, t[6]!, t[10]!]];
  const away: Vec3 = [v[0] - t[3]!, v[1] - t[7]!, v[2] - t[11]!];
  const volume = dot(x!, cross(y!, z!));
  return [dot(away, cross(y!, z!)) / volume, dot(away, cross(z!, x!)) / volume, dot(away, cross(x!, y!)) / volume];
};

/** Deterministic hash noise in [0, 1). */
export const noise = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const lattice = (x: number, z: number) => { const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return n - Math.floor(n); };
/** Repeatable hills and dales between 0 and 1, about one to a metre. */
export const bumps = (x: number, z: number) => {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [smooth(x - i), smooth(z - j)];
  return lerp(lerp(lattice(i, j), lattice(i + 1, j), u), lerp(lattice(i, j + 1), lattice(i + 1, j + 1), u), v);
};
