import assert from "node:assert/strict";
import { test } from "node:test";
import { HOUR } from "./clock.ts";
import { CRITTERS } from "./critters.ts";
import { DEEDS, deedCalled } from "./deeds.ts";
import { ideaEvent, type Order } from "./events.ts";
import { MOST, readDraft } from "./happening.ts";
import { keepsake, type Keepsake } from "./keepsakes.ts";
import { lifeOf, type Life } from "./lives.ts";
import { placeCalled, type PlaceId } from "./places.ts";
import { RESIDENTS, type Resident } from "./residents.ts";
import { isSafe } from "./safety.ts";
import type { Weather } from "./script.ts";
import { FINDS, foundBy, SECRETS } from "./secrets.ts";
import { PERFORMANCES } from "./secrets/anywhere.ts";
import { recipeOf, stepsDone } from "./secrets/needs.ts";
import { justDid, openTown, runTown, type TownState } from "./town.ts";

const BEA: Resident = { ...RESIDENTS[1]!, id: "bea", name: "Bea", look: { ...RESIDENTS[1]!.look, id: "bea" }, voice: "optimist", home: "plot-1-3", work: "plot-1-3" };
const ARRIVED = runTown(openTown(), 13.3 * HOUR, [{ id: "in", at: 13.2 * HOUR, kind: "arrival", resident: BEA }]);
const NOON = runTown(ARRIVED, 13.5 * HOUR, []);

/** What has to be so before the deed is done. */
interface Setting { readonly other?: string; readonly before?: readonly string[]; readonly holds?: Keepsake; readonly at?: PlaceId; readonly coins?: number; readonly done?: Life["done"]; readonly weather?: Weather }
const SETTINGS: Readonly<Record<string, Setting>> = {
  "kenneth": { other: "odile", holds: "slice-of-toast" }, "namesake": { other: "odile" },
  "eleven-centimetres": { other: "gus", before: ["be-huge"] }, "the-line": { other: "gus", holds: "giant-pencil" },
  "king-plum": { other: "mayor", holds: "crown" }, "a-likeness": { before: ["be-a-statue"] },
  "front-page": { other: "nell" }, "meets-ground": { other: "nell", before: ["slip"] },
  "one-coin": { other: "dot", holds: "coin" },
  "his-people": { other: "kevin", before: ["robot-dance"] }, "invited": { other: "kevin", holds: "letter" },
  "warm-after-all": { other: "bertrand" }, "second-half": { other: "bertrand" },
  "sandwich-case": { other: "stoop" }, "deputy": { other: "stoop", before: ["detective"] },
  "high-and-dry": { other: "ivo", before: ["paddle"] }, "eyes-shut": { other: "ivo" },
  "nothing-new": { other: "agnes" }, "for-the-landing": { other: "agnes", before: ["tiptoe"] },
  "a-letter-of-his-own": { other: "tobias", holds: "letter" }, "nobody-writes": { before: ["post-to-nobody"] },
  "local-handshake": { other: "lorna" }, "lornas-aunt": { at: "telescope" },
  "brass-goose": { at: "fountain" }, "everything-they-had": { holds: "coin" }, "third-coin": { before: ["wish", "wish"] },
  "back-of-the-moon": { before: ["bounce"] }, "thirteen-o-clock": { before: ["ring-the-bell"] }, "cloudy-with-crust": { before: ["kick-the-machine"] },
  "the-slow-way-down": { holds: "umbrella" }, "the-whole-band": { before: ["sing", "air-guitar", "air-drums"] }, "a-push-from-the-bear": { before: ["outswing-the-bear"] },
  "the-birds-have-heard": { before: ["launch-the-goose"] }, "a-small-favour": { before: ["tiptoe"] }, "a-seat-for-the-bench": { before: ["rest"] },
  "end-of-the-hopscotch": { before: ["hopscotch", "hopscotch"] }, "you-again": { before: ["ring-somebody"] },
  "a-whale-in-the-pond": { before: ["look-for-whales"] }, "a-different-bite": { before: ["chicken-dance"] }, "ducks-join-in": { at: "pond" }, "somebody-in-the-audience": { before: ["ghost-hunt"] },
  "encore": { before: ["twist"] }, "somebody-waves-back": { before: ["wave", "wave"] }, "the-high-note": { before: ["sing"] }, "carried-off": { weather: "rain" }, "good-colours": { weather: "rain" },
  "wrong-side-up": { before: ["lemonade"] }, "the-long-nap": { holds: "pillow" }, "thunder-please": { before: ["evil-laugh"] }, "wrong-end": { holds: "magic-wand" }, "head-first": { before: ["be-tiny"] },
  "the-chicken-knew": { other: "gus", holds: "rubber-chicken" }, "the-loud-one": { other: "gus", before: ["high-five", "high-five"] }, "everybody-had-one": { other: "gus", before: ["pie", "pie"] },
};

const did = (town: TownState, id: string, order: Order): TownState => {
  const under = runTown(town, town.time + 1.5, [{ id, at: town.time + 1, kind: "order", who: "bea", order }]);
  const until = under.log.find((scene) => scene.id === id)?.until ?? under.visits.findLast(({ who }) => who === "bea")!.arrives;
  return runTown(under, until + 0.2, []);
};
const staged = (id: string, { other, before = [], holds, at, coins = 50, done = {}, weather }: Setting): TownState => {
  const life: Life = { ...lifeOf(NOON, "bea"), coins, done, ...(holds && { holds: keepsake(holds) }) };
  const spot = placeCalled(at)?.spot;
  const there = spot ? did(NOON, `${id}-go`, { do: "go", ...spot }) : NOON;
  const ready = before.reduce<TownState>((now, deed, i) => did(now, `${id}-${i}`, { do: "deed", deed, ...(deedCalled(deed)?.needs === "somebody" && other && { other }) }), { ...there, lives: { ...there.lives, bea: life } });
  return weather ? { ...ready, weather: { weather, since: ready.time - 5, until: ready.time + 100, scene: "x" } } : ready;
};
const sceneCalled = (town: TownState, id: string) => { const scene = town.log.find((one) => one.id === id); assert.ok(scene, `${id} never happened`); return scene; };

test("everything there is to do or to find has a name of its own, and every deed a secret needs exists", () => {
  const ids = [...DEEDS, ...SECRETS, ...CRITTERS].map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(FINDS.map(({ title }) => title)).size, FINDS.length);
  assert.equal(new Set(FINDS.map(({ hint }) => hint)).size, FINDS.length);
  for (const { id, deeds } of SECRETS) for (const deed of deeds) assert.ok(deedCalled(deed), `${id} needs ${deed}`);
  for (const deed of PERFORMANCES) assert.ok(deedCalled(deed), deed);
  assert.deepEqual(Object.keys(SETTINGS).sort(), SECRETS.map(({ id }) => id).sort());
});

test("every secret is found by whoever does what its hint says, with each of its deeds", () => {
  for (const { id, title, hint, deeds } of SECRETS) {
    const setting = SETTINGS[id]!;
    const ready = staged(id, setting);
    assert.ok(hint.length <= 95 && isSafe(hint) && isSafe(title), hint);
    for (const deed of deeds) {
      const town = did(ready, `${id}!${deed}`, { do: "deed", deed, ...(setting.other && { other: setting.other }) });
      const { found, title: heading, told, whispers, script, from, until, leaves = [] } = sceneCalled(town, `${id}!${deed}`);
      assert.equal(found, id, `${deed} came to ${found}`);
      assert.equal(lifeOf(town, "bea").done[id], 1);
      assert.equal(lifeOf(town, "bea").done[deed], (lifeOf(ready, "bea").done[deed] ?? 0) + 1, "it counts as the deed as well");
      assert.ok(until - from < 45, `${id} takes ${until - from} s`);
      assert.ok(heading.length <= MOST.title && told.length <= MOST.told, `${heading}: ${told}`);
      assert.ok(leaves.some(({ kind }) => kind === "fact"), `${id} leaves nothing to remember`);
      const lines = script.steps.flatMap((step) => (step.kind === "say" ? [step.text] : []));
      for (const line of lines) assert.ok(line.split(" ").length <= MOST.words && line.length <= 90, line);
      for (const text of [heading, told, ...whispers, ...lines, ...leaves.flatMap((one) => (one.kind === "fact" ? [one.text] : []))]) assert.ok(isSafe(text), text);
      const things = new Set(script.things.map((thing) => thing.id));
      const isThere = (one: string) => things.has(one) || script.cast.includes(one);
      for (const step of script.steps) {
        if ("thing" in step && step.thing) assert.ok(things.has(step.thing), `${id} has no ${step.thing}`);
        if (step.kind === "weather" && step.weather === "things") assert.ok(things.has(step.of), `${id}: ${step.of} cannot fall`);
        if (step.kind === "change" && step.pileOf) assert.ok(things.has(step.pileOf), `${id} cannot pile up ${step.pileOf}`);
        if (step.kind === "burst") assert.ok(isThere(step.at), `${id} has no ${step.at}`);
        if ("who" in step) assert.ok(script.cast.includes(step.who), `${id} has nobody called ${step.who}`);
      }
      assert.ok(script.steps.some(({ kind }) => ["change", "weather", "sky", "thing", "burst"].includes(kind)), `${id} shows nothing`);
    }
  }
});

test("whoever does one thing after another as the book suggests finds every secret, starting from nothing", () => {
  for (const secret of SECRETS) {
    const steps = recipeOf(secret);
    let [town, place] = [staged(secret.id, {}), undefined as PlaceId | undefined];
    for (const [i, step] of steps.entries()) {
      assert.equal(stepsDone(secret, { life: lifeOf(town, "bea"), before: justDid(town, "bea", town.time), place }), i, `${secret.id} is not at step ${i + 1}`);
      const id = `${secret.id}-${i}`;
      if (step.kind === "go") { place = step.place; town = did(town, id, { do: "go", ...placeCalled(place)!.spot }); continue; }
      const other = deedCalled(step.deed)!.needs === "somebody" ? (step.other ?? "gus") : undefined;
      town = did(town, id, { do: "deed", deed: step.deed, ...(other && { other }) });
    }
    assert.equal(lifeOf(town, "bea").done[secret.id], 1, `${secret.id} was not found by ${JSON.stringify(steps)}`);
  }
});

test("on an ordinary afternoon, everything is still only itself", () => {
  for (const { id, needs } of DEEDS) {
    const { found } = sceneCalled(did(staged(id, {}), id, { do: "deed", deed: id, ...(needs === "somebody" && { other: "gus" }) }), id);
    assert.equal(found, undefined, `${id} is always ${found}`);
  }
});

test("a secret can be seen again, but pays only once, and always costs what the deed costs", () => {
  const ready = staged("again", { at: "fountain" });
  const first = did(ready, "one", { do: "deed", deed: "bow" });
  const second = did(first, "two", { do: "deed", deed: "bow" });
  assert.equal(sceneCalled(second, "two").found, "brass-goose");
  const paidBy = (town: TownState, id: string) => (sceneCalled(town, id).leaves ?? []).reduce((sum, one) => (one.kind === "coins" ? sum + one.by : sum), 0);
  assert.deepEqual([paidBy(first, "one"), paidBy(second, "two")], [15, 0]);
  assert.equal(foundBy(lifeOf(second, "bea")).length, 1);
  assert.equal(paidBy(did(staged("coin", SETTINGS["third-coin"]!), "third", { do: "deed", deed: "wish" }), "third"), 3);
});

test("whoever knows what a neighbour keeps can still do the ordinary thing with them", () => {
  const hugs = Array.from({ length: 5 }).reduce<{ readonly town: TownState; readonly found: readonly (string | undefined)[] }>(({ town, found }, _, i) => {
    const next = did(town, `hug-${i}`, { do: "deed", deed: "hug", other: "bertrand" });
    return { town: runTown(next, next.time + 400, []), found: [...found, sceneCalled(next, `hug-${i}`).found] };
  }, { town: staged("hugs", {}), found: [] });
  assert.deepEqual(hugs.found, ["warm-after-all", undefined, "warm-after-all", undefined, undefined]);
});

test("rain that a song brought is rain enough for what needs some", () => {
  const sung = ["a", "b"].reduce((town, id) => did(town, id, { do: "deed", deed: "sing" }), staged("rain", {}));
  assert.equal(sceneCalled(sung, "b").found, "the-high-note");
  assert.equal(sceneCalled(did(sung, "c", { do: "deed", deed: "twist" }), "c").found, "good-colours");
});

test("no scene of a stranger's can pass for a secret", () => {
  const draft = readDraft({ title: "Mine", told: "Bea found it all", cast: ["bea"], steps: [{ kind: "act", who: "bea", action: "wave" }], found: "sandwich-case" }, ["bea"]);
  const town = runTown(NOON, NOON.time + 60, [ideaEvent({ ...draft, id: "i", from: NOON.time + 8, by: "bea" })]);
  assert.equal(lifeOf(town, "bea").done["sandwich-case"], undefined);
});
