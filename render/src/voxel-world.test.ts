import assert from "node:assert/strict";
import { test } from "node:test";
import { COLORS } from "./colors.ts";
import { block, moved } from "./design/block.ts";
import { readyMade } from "./design/ready-made.ts";
import { READY_MADE } from "./story-spec.ts";
import { cubesOf, frontOf, MOST_CELLS } from "./styles/voxel-world/carving.ts";
import { contrastOf } from "./styles/voxel-world/contrast.ts";
import { crumbsOf, tumbleOf, type Break, type Ledge } from "./styles/voxel-world/crumble.ts";
import { inksOn } from "./styles/voxel-world/face.ts";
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
      assert.ok(listed(cubesOf([block(shape, "#888888", size, [0, 0, 0], { tilt })], CUBE).volume).length > 0, `${shape} ${size} tilted ${tilt}`);
    }
  }
});

test("a slanted board stays in one piece", () => {
  const cubes = listed(cubesOf([block("box", "#888888", [1.2, 0.02, 0.03], [0, 0, 0], { tilt: 0.5 })], CUBE).volume);
  const left = new Set(cubes.map(String));
  const queue = [cubes[0]!];
  left.delete(String(cubes[0]));
  for (const [x, y, z] of queue) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const next: Cell = [x + i, y + j, z + k];
    if (left.delete(String(next))) queue.push(next);
  }
  assert.equal(left.size, 0);
});

test("however large something is, its lattice stays small", () => {
  for (const size of [[3, 3, 3], [90, 0.06, 34], [16, 16, 16], [0.02, 12, 10]] as const) {
    const { volume, cube } = cubesOf([block("box", "#888888", size, [0, 0, 0])], CUBE / 2);
    assert.ok(volume.cells.length <= MOST_CELLS, `${size}: ${volume.cells.length} cells`);
    assert.ok(cube >= CUBE / 2);
  }
});

test("letters stand on the carved front of what they are written on, with nothing before them", () => {
  const signs = [...READY_MADE.map((name) => ({ name: name as string, blocks: readyMade(name, undefined, "ODDLY") })),
    ...[0.004, 0.02, 0.05, 0.09].map((depth) => ({ name: `a board ${depth} deep`, blocks: [block("box", "#888888", [1, 1, 0.6], [0, 0, 0]), block("box", "#eeeeee", [0.8, 0.5, depth], [0, 0.2, 0.3 + depth / 2], { text: "ODDLY" })] }))].filter(({ blocks }) => blocks.some(({ text }) => text));
  assert.ok(signs.length >= 15, `${signs.length} things take text`);
  for (const { name, blocks } of signs) for (const wanted of [CUBE / 2, CUBE, CUBE * 2]) for (const z of [0, 0.007, 0.013, 0.4, -1.111]) {
    const placed = moved(blocks, 0, 0, z);
    const { volume, cube } = cubesOf(placed, wanted);
    for (const board of placed.filter(({ text }) => text)) {
      const [x, y] = [board.x, board.y + board.height / 2].map((middle) => Math.floor(middle / cube)) as [number, number];
      const front = Math.round(frontOf(board, cube) / cube);
      const about = `${name}, moved ${z}, in cubes of ${cube}`;
      assert.ok(volume.at(x, y, front - 1), `${about}: the letters float`);
      assert.ok(!volume.at(x, y, front), `${about}: the letters are buried`);
    }
  }
});

const TABLE: Ledge = { left: -0.5, right: 0.5, back: -0.3, front: 0.3, top: 0.8 };
const breaks: readonly (readonly [string, number, Ledge | undefined])[] = [["on the floor", 0, undefined], ["on a table", 0.8, TABLE], ["in the air", 1.7, undefined]];
for (const [where, foot, ledge] of breaks) test(`a thing broken ${where} starts where it stood and ends up lying on something`, () => {
  const at: Break = { x: 0.1, y: foot, z: 0, extent: 18 * CUBE, ledge };
  crumbsOf(sculpture(), CUBE).forEach((crumb, i) => {
    const start = { ...crumb, x: crumb.x + at.x, y: crumb.y + foot };
    const first = tumbleOf(start, i, at, 0);
    assert.deepEqual([first.x, first.y, first.z, first.turn, first.tip, first.size].map((value) => value + 0), [start.x, start.y, start.z, 0, 0, 1]);
    let before = first;
    for (let seconds = 0; seconds < 4; seconds += 1 / 30) {
      const now = tumbleOf(start, i, at, seconds);
      assert.ok(now.y >= Math.min(start.y, (crumb.width * now.size) / 2) - 1e-9, `cube ${i} sinks at ${seconds}`);
      assert.ok(Math.abs(now.y - before.y) < 0.4, `cube ${i} jumps at ${seconds}`);
      before = now;
    }
    const rest = tumbleOf(start, i, at, 5);
    assert.deepEqual(rest, tumbleOf(start, i, at, 9));
    const overTable = ledge && rest.x > ledge.left && rest.x < ledge.right && rest.z > ledge.back && rest.z < ledge.front && rest.y > ledge.top;
    const height = rest.y - (overTable ? ledge.top : 0);
    assert.ok(height <= crumb.width * 2.2, `cube ${i} hangs ${height} above what is under it`);
  });
});

test("brows, lids and mouths show on every colour a face can have", () => {
  for (const skin of Object.values(COLORS)) for (const hair of Object.values(COLORS)) {
    const { brow, lid, lash, lips } = inksOn(skin, hair);
    assert.ok(contrastOf(brow, skin) >= 2 && contrastOf(lips, skin) >= 2.4 && contrastOf(lash, skin) >= 2.4 && contrastOf(lid, skin) >= 1.2, `${skin} with ${hair} hair: ${[brow, lid, lash, lips]}`);
  }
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
