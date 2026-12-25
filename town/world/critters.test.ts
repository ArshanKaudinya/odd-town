import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { DAY, HOUR, MINUTE } from "../src/clock.ts";
import { CRITTERS, FLAGS_HIGH } from "../src/critters.ts";
import { createCritters } from "./critters.ts";
import { LAMP_HEIGHT } from "./furniture.ts";

/** Just enough of a page for the sheet of posters, on which nobody here writes anything. */
const pen = new Proxy({}, { get: () => () => ({ width: 1 }), set: () => true });
before(() => { Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => pen }), fonts: { check: () => true } } }); });
after(() => { Reflect.deleteProperty(globalThis, "document"); });

test("those who are about can be seen and pressed, and nobody else", () => {
  const critters = createCritters({ isSmall: false });
  const met = new Set<string>();
  for (let time = 0; time < DAY; time += 7) {
    critters.update(0.05, time, false);
    const about = CRITTERS.filter(({ at }) => at(time)).map(({ id }) => id);
    assert.deepEqual(critters.touchables().map(({ id }) => id).sort(), about.sort());
    assert.equal(critters.root.visible, about.length > 0);
    for (const { id, root } of critters.touchables()) { met.add(id); assert.ok([...root.position].every(Number.isFinite), `${id} is nowhere`); }
  }
  assert.equal(met.size, CRITTERS.length);
  critters.close();
});
test("without movement they change place only now and then", () => {
  const critters = createCritters({ isSmall: true });
  const placeAt = (time: number) => { critters.update(0.05, time, true); return critters.touchables().find(({ id }) => id === "meet-snail")!.root.position.x; };
  const noon = 12 * HOUR + 5 * MINUTE + 60;
  assert.equal(placeAt(noon), placeAt(noon + 1));
  critters.close();
});
test("the cat walks where the flags hang", () => { assert.ok(Math.abs(LAMP_HEIGHT - 0.05 - FLAGS_HIGH) < 1e-9); });
