import assert from "node:assert/strict";
import { test } from "node:test";
import { createThings } from "./design/thing.ts";
import { castRole, handAt, STANDING, type Build } from "./pose.ts";
import { approaching, handFor, reaching } from "./reach.ts";
import type { Vec3 } from "./geometry.ts";
import { SAMPLES } from "./samples.ts";
import { BLOCKY_PHYSIQUE } from "./styles/blocky-toon/proportions.ts";
import { CARTOON_PHYSIQUE } from "./styles/cartoon-3d/body.ts";
import { STORYBOOK_PHYSIQUE } from "./styles/flat-storybook/body.ts";
import { PAPER_PHYSIQUE } from "./styles/paper-blocks/figure.ts";
import { VOXEL_PHYSIQUE } from "./styles/voxel-world/figure.ts";

const story = SAMPLES["cats-and-tables"];
/** The same person in every style, and the way that style builds bodies. */
const BUILDS = [CARTOON_PHYSIQUE, PAPER_PHYSIQUE, BLOCKY_PHYSIQUE, STORYBOOK_PHYSIQUE, VOXEL_PHYSIQUE].map((physique) => castRole(physique, story.characters[1]!, 1, createThings(story)).build);
const [BUILD] = BUILDS as [Build];
const missBy = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

test("a hand lands on whatever is within a step and an arm's length", () => {
  for (const [i, build] of BUILDS.entries()) for (const target of [[0.5, 0.7, 0.3], [-0.6, 0.9, 0.4], [0.1, 0.5, 0.7]] as const) {
    const near = approaching(STANDING, build, target, 1.1, 1);
    const side = handFor(near, target);
    const missed = missBy(handAt(build, reaching(near, build, side, target, 1), side), target);
    assert.ok(missed < 0.08, `build ${i} misses ${target} by ${missed.toFixed(2)}`);
  }
});

test("nothing moves before the reach begins", () => {
  assert.equal(reaching(STANDING, BUILD, 1, [1, 1, 1], 0), STANDING);
  assert.equal(approaching(STANDING, BUILD, [1, 1, 1], 1, 0), STANDING);
});
