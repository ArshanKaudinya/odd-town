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
import { stretchAt, stretchName, type Spot } from "../src/street.ts";
import { chanceFor } from "../src/chance.ts";
import { everybodyIn, scenesAt, whereabouts, type Scene, type TownState } from "../src/town.ts";
import { passing, playing, setOf, speakingAt, topOf } from "./acting.ts";
import { filming, lookAt, LOOKS_STILL, roaming, startOfLook, strolling, watching } from "./camera.ts";
import { lightAt } from "./light.ts";
import { roadAround } from "./set.ts";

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
const drawBubble = (pen: CanvasRenderingContext2D, name: string, text: string, [headX, headY]: readonly [number, number], since: number, scale: number) => {
  const size = Math.round(HEIGHT * 0.05 * scale);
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
const drawCaption = (pen: CanvasRenderingContext2D, text: string, byViewer: boolean, reading: number) => {
  const size = HEIGHT * 0.037 * reading;
  pen.save();
  pen.font = `${size}px "${PAPER_FONT}"`;
  const said = byViewer ? `A viewer’s idea: ${text}` : text;
  const width = pen.measureText(said).width + size * 1.5;
  pen.fillStyle = byViewer ? "#e2543f" : INK;
  pen.beginPath(); pen.roundRect(HEIGHT * 0.04, HEIGHT * 0.95 - size * 1.7, width, size * 1.7, size * 0.5); pen.fill();
  pen.fillStyle = CREAM; pen.fillText(said, HEIGHT * 0.04 + size * 0.75, HEIGHT * 0.95 - size * 0.5);
  pen.restore();
};

/** Where to look. Without one, the camera goes wherever something is happening. */
export type View = { readonly x: number; /** How many metres of road fit in the picture. */ readonly wide: number } | { readonly follow: string };
/** Somebody in the picture, in shares of its width and height, so that they can be picked. */
export interface Seen { readonly id: string; readonly left: number; readonly right: number; readonly top: number; readonly bottom: number }
export interface Drawn { readonly scene?: Scene; readonly caption?: string; /** The middle of the picture, in metres along the road. */ readonly x: number; readonly wide: number; readonly seen: readonly Seen[] }

const worthWatching = (scenes: readonly Scene[]) => [...scenes].sort((a, b) => Number(b.byViewer) - Number(a.byViewer) || a.from - b.from)[0];
const CLOSE_BY = 14;

export const createStage = (canvas: Parameters<typeof createPagePainter>[0]) => {
  const paint = createPagePainter(canvas);
  const pen = canvas.getContext("2d") as unknown as CanvasRenderingContext2D;
  /** `reading` makes words larger than usual, for a picture shown small. */
  return (town: TownState, time: number, view?: View, reading = 1): Drawn => {
    /** Movement needs fine time, and the town's clock has grown too large for that. */
    const t = time % 3600;
    const residents = everybodyIn(town);
    const places = residents.map((resident) => ({ resident, ...whereabouts(town, resident, time) }));
    const out = places.filter(({ spot }) => !spot.inside);
    const { turn, since: looked } = lookAt(time);
    const scenes = scenesAt(town, time);
    const followed = view && "follow" in view ? places.find(({ resident }) => resident.id === view.follow) : undefined;
    const main = view ? (followed ? scenes.find(({ script }) => script.cast.includes(followed.resident.id)) : scenes.filter((scene) => "x" in view && Math.abs(scene.x - view.x) < view.wide / 2 + 2).sort((a, b) => Math.abs(a.x - ("x" in view ? view.x : 0)) - Math.abs(b.x - ("x" in view ? view.x : 0)))[0]) : worthWatching(scenes);
    const idle = main || view ? [] : residents.filter((resident) => { const { spot, walking } = whereabouts(town, resident, startOfLook(turn)); return !spot.inside && !walking; });
    const watched = followed ?? (turn % 4 && idle.length ? out.find(({ resident }) => resident === chanceFor("look", turn).pick(idle)) : undefined);
    const near = view && "x" in view ? view.x : main?.x ?? watched?.spot.x ?? strolling(time).target[0];
    const cast = new Map(scenes.filter((scene) => scene === main || Math.abs(scene.x - near) < CLOSE_BY * 2).map((scene) => {
      const locals = new Map<string, Spot>(places.filter(({ resident }) => scene.script.cast.includes(resident.id)).map(({ resident, spot }) => [resident.id, spot]));
      return [scene, playing(scene, residents, locals, time - scene.from, t)] as const;
    }));
    const played = main && cast.get(main)!;
    const into = main ? time - main.from : 0;
    const camera = view && "x" in view ? roaming(view.x, view.wide) : main && played ? filming(main, played.performers, played.things, into) : watched ? watching([watched.spot.x, 0, watched.spot.inside ? -1.4 : watched.spot.z], followed ? LOOKS_STILL : looked, turn) : strolling(time);
    const middle = camera.target[0];
    const reach = Math.abs(camera.eye[2] - camera.target[2]) * 0.55 * (WIDTH / HEIGHT) + 3;
    const inScene = new Set([...cast.keys()].flatMap(({ script }) => script.cast));
    const relics = town.relics.filter(({ scene: from, x }) => !scenes.some(({ id }) => id === from) && Math.abs(x - middle) < reach).map(({ thing, x }): StagedThing => { const design = designOf(thing); return { design, broken: 0, at: translate(x, 0, design.width > 1.5 || design.height > 1.9 ? Math.max(-1.5, -2.9 + design.depth / 2) : -1.7) }; });
    const around = out.filter(({ resident, spot }) => !inScene.has(resident.id) && Math.abs(spot.x - middle) < reach).map(({ resident, spot, pastime, since, walking, says }) => ({
      resident, says, since,
      ...passing(resident, main && Math.abs(spot.x - main.x) < 3.4 && spot.z > -1.4 ? { ...spot, z: -1.9 } : spot, { t, action: pastime.action, mood: pastime.mood, since, going: walking && (Math.sign(walking.to.x - spot.x) || 1), hurried: walking?.hurried, holds: walking ? undefined : pastime.holds }),
    }));
    const cue = main && setOf(main).cues.findLast(({ step, from }) => step.kind === "sky" && from <= into)?.step;
    const { light, palettes, sky } = lightAt(time, cue?.kind === "sky" ? cue.sky : undefined);
    const mood = played?.performers.find(({ role }) => role.character.id === (main && speakingAt(main, into)?.who))?.mood ?? "calm";
    const companies = [...cast.values()];
    const performers = [...around.flatMap((one) => one.performers), ...companies.flatMap((one) => one.performers)];
    paint({
      t, camera, place: roadAround(middle, reach, town.settlers), setting: { indoors: false, sky, ground: "stone", backdrop: "hills" }, light, palettes, wash: { ...washOf(mood, mood, 1), closing: 0 },
      performers, things: [...relics, ...around.flatMap(({ things }) => things), ...companies.flatMap((one) => one.things)],
    });
    const wide = Math.abs(camera.eye[2] - camera.target[2]) * 2 * Math.tan((camera.fovDegrees * Math.PI) / 360) * (WIDTH / HEIGHT);
    const nameOf = (id: string) => residents.find((one) => one.id === id)?.name ?? nameFrom(id);
    const bubble = (id: string, text: string, since: number) => {
      const speaker = performers.find(({ role }) => role.character.id === id);
      const head = speaker && projectPoint(camera, topOf(speaker));
      if (head && head[0] > 0 && head[0] < WIDTH) drawBubble(pen, nameOf(id), text, head, since, Math.max(reading > 1 ? 1 : 0.62, Math.min(1, 13 / wide)) * reading);
    };
    for (const scene of cast.keys()) { const speech = speakingAt(scene, time - scene.from); if (speech) bubble(speech.who, speech.text, speech.since); }
    for (const { resident, says, since } of around) if (says) bubble(resident.id, says, since);
    const caption = main?.title ?? (watched && `${watched.resident.name} ${watched.spot.inside ? "is indoors" : watched.walking ? "is off somewhere" : watched.pastime.told}`) ?? (view ? stretchName(stretchAt(middle)) : undefined);
    if (caption) drawCaption(pen, caption, main?.form === "idea", reading);
    const seen = performers.flatMap((performer): Seen[] => {
      const { pose, role } = performer;
      const [head, foot] = [projectPoint(camera, topOf(performer)), projectPoint(camera, [pose.x, pose.y, pose.z])];
      if (!head || !foot) return [];
      const half = Math.max(30, Math.abs(foot[1] - head[1]) * 0.22);
      return [{ id: role.character.id, left: (head[0] - half) / WIDTH, right: (head[0] + half) / WIDTH, top: head[1] / HEIGHT, bottom: foot[1] / HEIGHT }];
    });
    return { scene: main, caption, x: middle, wide, seen };
  };
};
