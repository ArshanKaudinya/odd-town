import assert from "node:assert/strict";
import { test } from "node:test";
import { block } from "./design/block.ts";
import { cubesOf } from "./styles/voxel-world/carving.ts";
import { crumbsOf, tumbleOf } from "./styles/voxel-world/crumble.ts";
import { footingOf } from "./styles/voxel-world/legs.ts";
import { shellOf } from "./styles/voxel-world/mesher.ts";
import { CUBE, HIP } from "./styles/voxel-world/proportions.ts";
import { ball, slab, Volume, type Cell } from "./styles/voxel-world/volume.ts";

const NEIGHBOURS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;
const listed = (volume: Volume) => {
  const { from, to } = volume;
  const found: Cell[] = [];
  for (let x = from[0]; x < to[0]; x++) for (let y = from[1]; y < to[1]; y++) for (let z = from[2]; z < to[2]; z++) if (volume.at(x, y, z)) found.push([x, y, z]);
  return found;
};
const bareSides = (volume: Volume) => listed(volume).flatMap(([x, y, z]) => NEIGHBOURS.filter(([i, j, k]) => !volume.at(x + i, y + j, z + k))).length;
/** Rectangles overlap by a hair, so their corners are rounded back to the lattice. */
const areaOf = ({ positions }: ReturnType<typeof shellOf>) => {
  let area = 0;
  for (let i = 0; i < positions.length; i += 12) {
    const spans = [0, 1, 2].map((axis) => Math.abs(Math.round(positions[i + 6 + axis]!) - Math.round(positions[i + axis]!))).filter((span) => span > 0);
    area += spans.reduce((product, span) => product * span, 1);
  }
  return area;
};
const sculpture = () => new Volume([-9, 0, -9], [9, 18, 9]).add(ball([0, 8, 0], [7, 8, 6]), "#cc3333").add(slab([-2, 5, -9], [3, 9, 9]), "#3333cc").carve(ball([4, 12, 3], [3, 3, 3]));

test("the shell of a sculpture covers every bare side of every cube once and nothing hidden", () => {
  const volume = sculpture();
  assert.equal(areaOf(shellOf(volume)), bareSides(volume));
});

test("a head and the face cut out of it cover the whole head between them", () => {
  const volume = sculpture();
  const face = { from: [-3, 4, 0], to: [4, 11, 9] } as const;
  assert.equal(areaOf(shellOf(volume, { except: face })) + areaOf(shellOf(volume, { region: face })), bareSides(volume));
});

test("nothing is too thin to be built", () => {
  for (const [size, tilt] of [[[0.001, 1, 1], 0], [[1, 0.001, 1], 0], [[1, 1, 0.001], 0], [[0.01, 1, 0.01], 0], [[1, 0.01, 1], 0.6], [[0.01, 1, 1], 0.6]] as const) {
    for (const shape of ["box", "cylinder", "ball", "cone", "roof"] as const) {
      assert.ok(listed(cubesOf([block(shape, "#888888", size, [0, 0, 0], { tilt })], CUBE)).length > 0, `${shape} ${size} tilted ${tilt}`);
    }
  }
});

test("a slanted board stays in one piece", () => {
  const cubes = listed(cubesOf([block("box", "#888888", [1.2, 0.02, 0.03], [0, 0, 0], { tilt: 0.5 })], CUBE));
  const left = new Set(cubes.map(String));
  const queue = [cubes[0]!];
  left.delete(String(cubes[0]));
  for (const [x, y, z] of queue) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const next: Cell = [x + i, y + j, z + k];
    if (left.delete(String(next))) queue.push(next);
  }
  assert.equal(left.size, 0);
});

test("a broken thing starts where it stood, never sinks into the floor, and comes to rest", () => {
  const crumbs = crumbsOf(sculpture(), CUBE);
  const extent = 18 * CUBE;
  crumbs.forEach((crumb, i) => {
    const start = tumbleOf(crumb, i, extent, 0);
    assert.deepEqual([start.x, start.y, start.z, start.turn, start.tip, start.size].map((value) => value + 0), [crumb.x, crumb.y, crumb.z, 0, 0, 1]);
    for (let seconds = 0; seconds < 4; seconds += 1 / 30) {
      const { y, size } = tumbleOf(crumb, i, extent, seconds);
      assert.ok(y >= Math.min(crumb.y, (crumb.width * size) / 2) - 1e-9, `cube ${i} at ${seconds}`);
    }
    assert.deepEqual(tumbleOf(crumb, i, extent, 5), tumbleOf(crumb, i, extent, 9));
  });
});

test("legs reach the floor from any crouch and lean, and knees bend forwards", () => {
  const length = HIP * CUBE;
  for (const crouch of [0, 0.3, 0.7, 1]) for (const lean of [-0.2, 0, 0.4]) {
    const { hip, thigh, shin } = footingOf({ lean, crouch, legs: [0, 0] }, 0);
    const foot = hip[1] - (length / 2) * (Math.cos(thigh) + Math.cos(shin));
    assert.ok(Math.abs(foot) < 0.01, `crouch ${crouch} lean ${lean}: foot at ${foot}`);
    assert.ok(thigh <= shin + 1e-9);
  }
});
