/** Draws the town at any moment onto a canvas. */
import { projectPoint } from "../../render/src/camera.ts";
import type { StagedThing } from "../../render/src/director.ts";
import { createThings, type ThingDesign } from "../../render/src/design/thing.ts";
import { clamp, translate } from "../../render/src/geometry.ts";
import { PAPER_FONT } from "../../render/src/overlay.ts";
import type { Thing } from "../../render/src/story-spec.ts";
import { washOf } from "../../render/src/styles/flat-storybook/dusk.ts";
import { createPagePainter } from "../../render/src/styles/flat-storybook/renderer.ts";
import { HEIGHT, WIDTH } from "../../render/src/timing.ts";
import { nameFrom } from "../src/residents.ts";
import type { Spot } from "../src/street.ts";
import { chanceFor } from "../src/chance.ts";
import { everybodyIn, sceneAt, whereabouts, type TownState } from "../src/town.ts";
import { passing, playing, setOf, speakingAt, topOf } from "./acting.ts";
import { filming, lookAt, startOfLook, strolling, watching } from "./camera.ts";
import { lightAt } from "./light.ts";
import { STREET } from "./set.ts";

const INK = "#2b1628";
const CREAM = "#fff6e2";
const relicDesigns = new WeakMap<Thing, ThingDesign>();
const designOf = (thing: Thing) => { let made = relicDesigns.get(thing); if (!made) relicDesigns.set(thing, (made = createThings({ things: [thing] })(thing.id))); return made; };

const linesOf = (pen: CanvasRenderingContext2D, text: string, widest: number) => {
  const lines: string[] = [];
  for (const word of text.split(" ")) { const longer = lines.length ? `${lines.at(-1)} ${word}` : word; if (lines.length && pen.measureText(longer).width <= widest) lines[lines.length - 1] = longer; else lines.push(word); }
  return lines;
};
/** Words above a head, with the tail pointing at it. */
const drawBubble = (pen: CanvasRenderingContext2D, name: string, text: string, [headX, headY]: readonly [number, number], since: number) => {
  const size = Math.round(HEIGHT * 0.05);
  pen.save();
  pen.font = `${size}px "${PAPER_FONT}"`;
  const lines = linesOf(pen, text, Math.min(WIDTH * 0.8, size * 15));
  const width = Math.max(...lines.map((line) => pen.measureText(line).width)) + size * 1.5;
  const height = lines.length * size * 1.14 + size * 0.95;
  const x = clamp(headX, width / 2 + 24, WIDTH - width / 2 - 24);
  const bottom = Math.max(height + size * 1.1, headY - size * 0.75);
  const pop = 1 - Math.exp(-20 * since) * Math.cos(24 * since);
  const tip = [clamp(headX, x - width / 2 + size, x + width / 2 - size), bottom + size * 0.62] as const;
  pen.translate(...tip); pen.scale(pop, pop); pen.translate(-tip[0], -tip[1]);
  pen.beginPath();
  pen.roundRect(x - width / 2, bottom - height, width, height, size * 0.7);
  pen.moveTo(tip[0] - size * 0.42, bottom - 2); pen.lineTo(tip[0], tip[1]); pen.lineTo(tip[0] + size * 0.42, bottom - 2);
  pen.lineJoin = "round"; pen.lineWidth = size * 0.17; pen.strokeStyle = INK; pen.stroke();
  pen.fillStyle = CREAM; pen.fill();
  pen.fillStyle = INK; pen.textAlign = "center"; pen.textBaseline = "alphabetic";
  lines.forEach((line, i) => pen.fillText(line, x, bottom - height + size * (1.27 + i * 1.14)));
  pen.font = `${size * 0.56}px "${PAPER_FONT}"`;
  const tag = pen.measureText(name).width + size * 0.7;
  pen.fillStyle = INK; pen.beginPath(); pen.roundRect(x - width / 2 + size * 0.35, bottom - height - size * 0.5, tag, size * 0.86, size * 0.3); pen.fill();
  pen.fillStyle = "#ffc873"; pen.textAlign = "left"; pen.fillText(name, x - width / 2 + size * 0.7, bottom - height + size * 0.12);
  pen.restore();
};

/** What is going on, for whoever has just started watching. A viewer's idea says so. */
const drawCaption = (pen: CanvasRenderingContext2D, text: string, byViewer: boolean) => {
  const size = HEIGHT * 0.037;
  pen.save();
  pen.font = `${size}px "${PAPER_FONT}"`;
  const said = byViewer ? `A viewer’s idea: ${text}` : text;
  const width = pen.measureText(said).width + size * 1.5;
  pen.fillStyle = byViewer ? "#e2543f" : INK;
  pen.beginPath(); pen.roundRect(HEIGHT * 0.04, HEIGHT * 0.9, width, size * 1.7, size * 0.5); pen.fill();
  pen.fillStyle = CREAM; pen.fillText(said, HEIGHT * 0.04 + size * 0.75, HEIGHT * 0.9 + size * 1.2);
  pen.restore();
};

export const createStage = (canvas: Parameters<typeof createPagePainter>[0]) => {
  const paint = createPagePainter(canvas);
  const pen = canvas.getContext("2d") as unknown as CanvasRenderingContext2D;
  return (town: TownState, time: number) => {
    /** Movement needs fine time, and the town's clock has grown too large for that. */
    const t = time % 3600;
    const residents = everybodyIn(town);
    const scene = sceneAt(town, time);
    const places = residents.map((resident) => ({ resident, ...whereabouts(town, resident, time) }));
    const out = places.filter(({ spot }) => !spot.inside);
    const inScene = new Set(scene?.script.cast);
    const locals = new Map<string, Spot>(places.filter(({ resident }) => inScene.has(resident.id)).map(({ resident, spot }) => [resident.id, spot]));
    const into = scene ? time - scene.from : 0;
    const played = scene ? playing(scene, residents, locals, into, t) : { performers: [], things: [] };
    const relics = town.relics.filter(({ scene: from }) => from !== scene?.id).map(({ thing, x }): StagedThing => { const design = designOf(thing); return { design, broken: 0, at: translate(x, 0, design.width > 1.5 || design.height > 1.9 ? Math.max(-1.5, -2.9 + design.depth / 2) : -1.7) }; });
    const { turn, since: looked } = lookAt(time);
    const idle = scene ? [] : residents.filter((resident) => { const { spot, walking } = whereabouts(town, resident, startOfLook(turn)); return !spot.inside && !walking; });
    const watched = turn % 4 && idle.length ? out.find(({ resident }) => resident === chanceFor("look", turn).pick(idle)) : undefined;
    const camera = watched ? watching([watched.spot.x, 0, watched.spot.z], looked, turn) : scene ? filming(scene, played.performers, played.things, into) : strolling(time);
    const middle = camera.target[0];
    const reach = Math.abs(camera.eye[2] - camera.target[2]) * 0.55 * (WIDTH / HEIGHT) + 3;
    const around = out.filter(({ resident, spot }) => !inScene.has(resident.id) && Math.abs(spot.x - middle) < reach)
      .map(({ resident, spot, pastime, since, walking }) => passing(resident, scene && Math.abs(spot.x - scene.x) < 3.4 && spot.z > -1.4 ? { ...spot, z: -1.9 } : spot, { t, action: pastime.action, mood: pastime.mood, since, going: walking && (Math.sign(walking.to.x - spot.x) || 1), hurried: walking?.hurried, holds: walking ? undefined : pastime.holds }));
    const cue = scene && setOf(scene).cues.findLast(({ step, from }) => step.kind === "sky" && from <= into)?.step;
    const { light, palettes, sky } = lightAt(time, cue?.kind === "sky" ? cue.sky : undefined);
    const mood = played.performers.find(({ role }) => role.character.id === (scene && speakingAt(scene, into)?.who))?.mood ?? "calm";
    paint({
      t, camera, place: STREET, setting: { indoors: false, sky, ground: "stone", backdrop: "hills" }, light, palettes, wash: { ...washOf(mood, mood, 1), closing: 0 },
      performers: [...around.flatMap(({ performers }) => performers), ...played.performers], things: [...relics, ...around.flatMap(({ things }) => things), ...played.things],
    });
    const speech = scene && speakingAt(scene, into);
    const speaker = speech && played.performers.find(({ role }) => role.character.id === speech.who);
    if (speech && speaker) {
      const head = projectPoint(camera, topOf(speaker));
      const known = residents.find(({ id }) => id === speech.who)?.name ?? nameFrom(speech.who);
      if (head) drawBubble(pen, known, speech.text, head, speech.since);
    }
    const caption = scene?.title ?? (watched && `${watched.resident.name} ${watched.walking ? "is off somewhere" : watched.pastime.told}`);
    if (caption) drawCaption(pen, caption, scene?.byViewer ?? false);
    return { scene, caption };
  };
};
