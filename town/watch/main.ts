/** The watch page: the street as it is now, a place to send an idea, and everything that has happened so far. */
import { clockFace, dayOf, townTime } from "../src/clock.ts";
import { ideaEvent } from "../src/events.ts";
import { readDraft } from "../src/happening.ts";
import { createHistory } from "../src/history.ts";
import { ideasFrom, type StoredIdea } from "../src/ideas.ts";
import { nameFrom } from "../src/residents.ts";
import { isSafe } from "../src/safety.ts";
import { LENGTH } from "../src/street.ts";
import { isVisit, scoreOf, type Visit } from "../src/score.ts";
import { everybodyIn, type Scene } from "../src/town.ts";
import { isRefused, LONGEST_WISH, plainReading, questionFor } from "../src/wish.ts";
import { speakingAt } from "../stage/acting.ts";
import { createStage } from "../stage/stage.ts";
import { createSound } from "./sound.ts";

const FRAME = 1000 / 30;
/** Long enough for every open page to hear of an idea, and for its people to run over. */
const NOTICE = 7;
const LISTED = 8;
const SAVE_EVERY = 60;

const part = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const made = (tag: string, text: string) => Object.assign(document.createElement(tag), { textContent: text });
const now = () => townTime(Date.now());

const history = createHistory();
const canvas = part<HTMLCanvasElement>("street");
const draw = createStage(canvas as unknown as Parameters<typeof createStage>[0]);
const sound = createSound();

/** Watching an earlier moment, or holding still. Nothing here means live. */
let elsewhere: { readonly from: number; readonly since: number; readonly until: number; readonly title: string } | undefined;
let pausedAt: number | undefined;
const shownTime = () => pausedAt ?? (elsewhere ? elsewhere.from + (performance.now() - elsewhere.since) / 1000 : now());

let stored: readonly StoredIdea[] = [];
let ideasByOthers = 0;
const mine = new Set<string>();
const learn = (all: readonly StoredIdea[]) => { stored = all; history.know(ideasFrom(all).map(ideaEvent)); };

const goLive = () => { elsewhere = pausedAt = undefined; sound.forget(); part("past").hidden = true; part("pause").textContent = "Pause"; };
const watchAgain = ({ from, until, title }: Scene) => {
  goLive();
  elsewhere = { from: from - 1, since: performance.now(), until, title };
  part("when").textContent = `Earlier, ${clockFace(from)}: ${title}`;
  part("past").hidden = false;
  canvas.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
};

const entry = (scene: Scene, detail: string) => {
  const button = Object.assign(document.createElement("button"), { type: "button", onclick: () => watchAgain(scene) });
  button.append(made("strong", scene.title), made("small", detail));
  const item = document.createElement("li");
  item.append(button);
  return item;
};
const sentence = (clause: string) => `${clause[0]!.toUpperCase()}${clause.slice(1)}.`;
const listed = { log: "", fates: "" };
/** Only touches a list when it reads differently, so that nothing moves under a finger. */
const fill = (name: keyof typeof listed, rows: readonly { scene: Scene; detail: string }[]) => {
  const key = rows.map(({ scene, detail }) => scene.id + detail).join("|");
  if (key === listed[name]) return;
  listed[name] = key;
  part(name).replaceChildren(...rows.map(({ scene, detail }) => entry(scene, detail)));
};
const showPast = () => {
  const time = now();
  const town = history.at(time);
  const over = town.log.filter(({ until }) => until <= time);
  part("clock").textContent = `Day ${dayOf(time) + 1}, ${clockFace(time)}`;
  fill("log", over.slice(-LISTED).reverse().map((scene) => ({ scene, detail: `${clockFace(scene.from)}. ${sentence(scene.told)}` })));
  const ideas = over.filter(({ byViewer }) => byViewer).slice(-LISTED).reverse();
  fill("fates", ideas.map((scene) => {
    const times = over.filter(({ because }) => because.includes(scene.id)).length;
    const left = town.relics.filter((relic) => relic.scene === scene.id).map(({ thing }) => `The ${nameFrom(thing.id).toLowerCase()} is still on the street.`);
    const stayed = scene.settles.filter(({ id }) => town.newcomers.some((one) => one.id === id)).map(({ id }) => `${nameFrom(id)} lives here now.`);
    return { scene, detail: [`${clockFace(scene.from)}.`, ...stayed, ...left, times ? `Brought up ${times === 1 ? "once" : `${times} times`} since.` : "Nobody has brought it up yet."].join(" ") };
  }));
  part("noIdeas").hidden = ideas.length > 0;
  const next = town.log.find(({ id, until }) => mine.has(id) && until > time);
  const how = makingDo ? " Claude could not be asked, so the street is making do with the words it knows." : "";
  if (next) say((next.from > time ? `Ready. It starts in ${Math.ceil(next.from - time)} seconds.` : "It is happening now.") + how);
  else if (mine.size && !writing) { mine.clear(); say("That was yours. It is in the list below, and the street will remember it."); }
};

let writing = false;
/** Whether the last idea was read without Claude. */
let makingDo = false;
const say = (text: string) => { const status = part("status"); if (status.textContent !== text) status.textContent = text; };

let drawnAt = 0;
let watched = 0;
const frame = (at: number) => {
  requestAnimationFrame(frame);
  if (at - drawnAt < FRAME - 2) return;
  if (at - drawnAt < 1000 && pausedAt === undefined) watched += (at - drawnAt) / 1000;
  drawnAt = at;
  if (elsewhere && pausedAt === undefined && shownTime() > elsewhere.until) goLive();
  const time = shownTime();
  const { scene, caption } = draw(history.at(time), time);
  if (pausedAt === undefined) sound.follow(scene, time);
  const speech = scene && speakingAt(scene, time - scene.from);
  const said = speech ? `${everybodyIn(history.at(time)).find(({ id }) => id === speech.who)?.name ?? nameFrom(speech.who)}: ${speech.text}` : (caption ?? "");
  const words = part("said");
  if (words.textContent !== said) words.textContent = said;
};

/** Asked for as the page opens. Either may be missing, and the street runs without them. */
const database = window.claude?.use("db") ?? Promise.resolve(null);
const writer = window.claude?.use("sample") ?? Promise.resolve(null);

const keep = async (answer: unknown) => {
  const from = Math.round((now() + NOTICE) * 10) / 10;
  const db = await database;
  const place = db?.collection("ideas").doc();
  const idea: StoredIdea = { id: place?.id ?? `here-${Math.round(from)}`, from, answer };
  mine.add(idea.id);
  learn([...stored.filter(({ id }) => id !== idea.id), idea]);
  await place?.set({ from, answer, who: visitor });
};
const isPlayable = (answer: unknown, residents: readonly string[]) => { try { readDraft(answer, residents); return true; } catch { return false; } };

const REFUSED = "That one is not for the street. Try another.";
const send = async (wish: string) => {
  if (!isSafe(wish)) return say(`${REFUSED} It has to suit any age, leave out real people and links, and use English letters.`);
  const time = now();
  const town = history.at(time);
  const residents = everybodyIn(town).map(({ id }) => id);
  const sample = await writer;
  let answer: unknown;
  try { answer = await sample?.json(questionFor(wish, town, time, LENGTH / 2), { cache: false }); } catch (problem) {
    if ((problem as { code?: string }).code === "refused") return say(REFUSED);
  }
  if (isRefused(answer)) return say(REFUSED);
  const written = isPlayable(answer, residents);
  const playable = written ? answer : plainReading(wish, town, now(), LENGTH / 2);
  if (!playable || !isPlayable(playable, residents)) return say("Claude could not write that one just now, and the street did not know the words. Try again, or put it another way.");
  part<HTMLTextAreaElement>("idea").value = "";
  goLive();
  canvas.scrollIntoView({ block: "center" });
  makingDo = !written;
  try { await keep(playable); } catch { return say("It will happen here, but it could not be saved, so it is gone when you close this page."); }
};
part<HTMLFormElement>("send").addEventListener("submit", (event) => {
  event.preventDefault();
  const wish = part<HTMLTextAreaElement>("idea").value.trim().slice(0, LONGEST_WISH);
  if (!wish || writing) return;
  writing = true;
  part<HTMLButtonElement>("go").disabled = true;
  say("Writing it for the street. This takes up to a minute.");
  void send(wish).finally(() => { writing = false; part<HTMLButtonElement>("go").disabled = false; });
});
part("idea").addEventListener("keydown", (event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); part<HTMLFormElement>("send").requestSubmit(); } });

part("sound").addEventListener("click", async ({ currentTarget }) => {
  const button = currentTarget as HTMLButtonElement;
  if (sound.isOn()) await sound.turnOff(); else await sound.turnOn().catch(() => {});
  button.textContent = sound.isOn() ? "Turn sound off" : "Turn sound on";
  button.setAttribute("aria-pressed", String(sound.isOn()));
});
part("pause").addEventListener("click", () => {
  if (pausedAt === undefined) { pausedAt = shownTime(); part("pause").textContent = "Play"; part("when").textContent = "Paused"; part("past").hidden = false; return; }
  const from = pausedAt;
  const until = elsewhere?.until ?? Infinity;
  const title = elsewhere?.title ?? "";
  goLive();
  if (until < Infinity) { elsewhere = { from, since: performance.now(), until, title }; part("when").textContent = `Earlier: ${title}`; part("past").hidden = false; }
});
part("live").addEventListener("click", goLive);
part("full").addEventListener("click", () => { void canvas.requestFullscreen?.().catch(() => {}); });

const visitor = (() => { try { const kept = localStorage.getItem("oddtown-viewer") ?? crypto.randomUUID(); localStorage.setItem("oddtown-viewer", kept); return kept; } catch { return crypto.randomUUID(); } })();
const keepScore = (db: Database) => {
  let visits: readonly Visit[] = [];
  const day = dayOf(now());
  const id = `${visitor}-${day}`;
  let before: number | undefined;
  let saved = 0;
  let saving = false;
  const save = async () => {
    if (before === undefined || saving || watched - saved < 5) return;
    saving = true;
    const until = watched;
    try { await db.collection("visits").doc(id).set({ who: visitor, day, seconds: Math.round(before + until) }); saved = until; } catch { /* The next save has the whole count. */ }
    saving = false;
  };
  db.collection("visits").onSnapshot(({ docs }) => {
    visits = docs.map((one): unknown => one.data()).filter(isVisit);
    before ??= visits.find((one) => one.who === visitor && one.day === day)?.seconds ?? 0;
    const score = scoreOf(visits.filter(({ who }) => who !== visitor), ideasByOthers, dayOf(now()));
    part("noScore").hidden = Boolean(score);
    part("score").hidden = !score;
    if (score) part("score").replaceChildren(...[["Viewers besides you", String(score.viewers)], ["Minutes a visit", score.minutesAVisit.toFixed(1)], ["Back the next day", score.backNextDay === undefined ? "Too early" : `${Math.round(score.backNextDay * 100)}%`], ["Ideas per 100 viewers", String(Math.round(score.ideasPer100))]].map(([name, value]) => { const pair = document.createElement("div"); pair.append(made("dt", name!), made("dd", value!)); return pair; }));
  }, () => {});
  setInterval(() => void save(), SAVE_EVERY * 1000);
  document.addEventListener("visibilitychange", () => { if (document.hidden) void save(); });
};
void database.then((db) => {
  if (!db) return;
  db.collection("ideas").onSnapshot(({ docs }) => {
    ideasByOthers = docs.filter((one) => one.data()?.["who"] !== visitor).length;
    learn(docs.map((one) => ({ id: one.id, from: one.data()?.["from"], answer: one.data()?.["answer"] })));
  }, () => say("Ideas sent from elsewhere cannot be reached right now."));
  keepScore(db);
});

showPast();
setInterval(showPast, 500);
/** Text in the picture needs the page's own font. */
void Promise.race([document.fonts.load('40px "Lilita One"'), new Promise((done) => setTimeout(done, 3000))]).finally(() => requestAnimationFrame(frame));
