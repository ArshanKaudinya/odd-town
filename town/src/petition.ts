/** What the game is about: the pedestal on the square is empty, and whoever gets all twelve neighbours to sign for it is the statue. Each of them wants a favour first. */
import type { Life, Lives } from "./lives.ts";
import { lifeOf, MOST_COINS } from "./lives.ts";
import { CHAPTERS, FAVOURS, type Favour, type Task } from "./petition/favours.ts";
import { RESIDENTS, shortName } from "./residents.ts";

export { BUY, CHAPTERS, CHAT, FAVOURS, FIND, WEAR, type Favour, type Task } from "./petition/favours.ts";
/** The deeds of asking for a signature and getting it, and of getting the statue. */
export const [FAVOUR, UNVEILING] = ["favour", "unveiling"] as const;
/** Who makes the speech when there is a statue at last. */
export const UNVEILS = "mayor";
export const [PAYS_A_TASK, PAYS_A_SIGNATURE] = [4, 15];

type Done = Pick<Life, "done">;
/** Among what somebody did, this counts how far along they are with a favour: 1 once they have been asked, then one more for every task and for the signature. */
const progressKey = (who: string) => `favour:${who}`;
const progressOf = ({ done }: Done, { who }: Favour) => done[progressKey(who)] ?? 0;
const hasSigned = (life: Done, favour: Favour) => progressOf(life, favour) >= favour.tasks.length + 2;
export const signedBy = (life: Done): readonly string[] => FAVOURS.filter((favour) => hasSigned(life, favour)).map(({ who }) => who);
/** Somebody has been asked. */
export const isBegun = (life: Done) => FAVOURS.some((favour) => progressOf(life, favour) > 0);
export const hasStatue = ({ done }: Done) => Boolean(done[UNVEILING]);
/** Counted from 0. Once everybody has signed, there are no more. */
export const chapterOf = (life: Done) => { const at = CHAPTERS.findIndex(({ favours }) => !favours.every((favour) => hasSigned(life, favour))); return at < 0 ? CHAPTERS.length : at; };

export type Stage =
  | { readonly kind: "later" } | { readonly kind: "unasked" } | { readonly kind: "owed" } | { readonly kind: "signed" }
  | { readonly kind: "doing"; readonly task: Task };
export const stageOf = (life: Done, favour: Favour): Stage => {
  const so = progressOf(life, favour);
  if (hasSigned(life, favour)) return { kind: "signed" };
  if (!CHAPTERS[chapterOf(life)]!.favours.includes(favour)) return { kind: "later" };
  if (!so) return { kind: "unasked" };
  const task = favour.tasks[so - 1];
  return task ? { kind: "doing", task } : { kind: "owed" };
};
export const favourOf = (who: string) => FAVOURS.find((favour) => favour.who === who);

/** The one thing to do next. */
export interface Goal {
  readonly key: string; readonly label: string; readonly how: string; readonly pays: number; /** Whose favour it is part of. */ readonly for: string;
  /** Does it with one press. */ readonly deed?: string; readonly with?: string; readonly place?: Task["place"]; readonly opens?: Task["opens"];
  /** Steps done of all there are for this signature. */ readonly so: number; readonly of: number;
}
const nameOf = (id: string) => shortName(RESIDENTS.find((one) => one.id === id)!.name);
const goalOf = (life: Done, favour: Favour): Goal | undefined => {
  const stage = stageOf(life, favour);
  const { who, tasks } = favour;
  const name = nameOf(who);
  const all = { key: `${who} ${progressOf(life, favour)}`, for: who, so: progressOf(life, favour), of: tasks.length + 2 };
  switch (stage.kind) {
    case "unasked": return { ...all, label: `Ask ${name} to sign`, how: `${name} will want something for it.`, pays: 0, deed: FAVOUR, with: who };
    case "owed": return { ...all, label: `Go back to ${name}`, how: `${name} owes you a signature.`, pays: PAYS_A_SIGNATURE, deed: FAVOUR, with: who };
    case "doing": { const { label, how, feats, opens, place, with: other } = stage.task; return { ...all, label, how, pays: PAYS_A_TASK, ...(opens ? { opens } : { deed: feats[0] }), place, with: other }; }
    default: return undefined;
  }
};
/** Whoever was chosen comes first, then what was begun. Whoever has all twelve goes to the square, and after that there is nothing they have to do. */
export const goalFor = (life: Done, chosen?: string): Goal | undefined => {
  const chapter = CHAPTERS[chapterOf(life)];
  if (!chapter) return hasStatue(life) ? undefined : { key: UNVEILING, for: UNVEILS, label: "Unveil your statue", how: "All twelve have signed. Everybody comes to the square.", pays: 0, deed: UNVEILING, with: UNVEILS, place: "pedestal", so: 0, of: 1 };
  const [favour] = chapter.favours.filter((one) => !hasSigned(life, one)).toSorted((a, b) => Number(b.who === chosen) - Number(a.who === chosen) || progressOf(life, b) - progressOf(life, a));
  return goalOf(life, favour!);
};

/** Something somebody did, under every name it goes by, and which of the others it was done with. */
export interface Feat { readonly names: readonly string[]; readonly with?: string }
export interface Gain { readonly favour: Favour; /** Without one, it is the signature, or they were only asked. */ readonly task?: Task; readonly isSigned: boolean; readonly pays: number }
/** Whatever they did counts for every favour it helps with. Whoever has not asked yet has not begun. */
export const furthered = <Town extends Lives>(town: Town, who: string, { names, with: other }: Feat): { readonly town: Town; readonly gains: readonly Gain[] } => {
  const life = lifeOf(town, who);
  const gains = FAVOURS.flatMap((favour): Gain[] => {
    const stage = stageOf(life, favour);
    const isAsked = names.includes(FAVOUR) && other === favour.who;
    switch (stage.kind) {
      case "unasked": return isAsked ? [{ favour, isSigned: false, pays: 0 }] : [];
      case "owed": return isAsked ? [{ favour, isSigned: true, pays: PAYS_A_SIGNATURE }] : [];
      case "doing": { const { task } = stage; return task.feats.some((feat) => names.includes(feat)) && (!task.with || task.with === other) ? [{ favour, task, isSigned: false, pays: PAYS_A_TASK }] : []; }
      default: return [];
    }
  });
  if (!gains.length) return { town, gains };
  const coins = Math.min(MOST_COINS, life.coins + gains.reduce((sum, { pays }) => sum + pays, 0));
  const done = { ...life.done, ...Object.fromEntries(gains.map(({ favour }) => [progressKey(favour.who), progressOf(life, favour) + 1])) };
  return { gains, town: { ...town, lives: { ...town.lives, [who]: { ...life, coins, done } } } };
};
/** What has come of the petition between two moments of the same life. */
export const gainsBetween = (before: Done, now: Done): readonly Gain[] => FAVOURS.flatMap((favour) => {
  const [had, has] = [progressOf(before, favour), progressOf(now, favour)];
  if (has <= had) return [];
  const isSigned = hasSigned(now, favour);
  const task = isSigned ? undefined : favour.tasks[has - 2];
  return [{ favour, ...(task && { task }), isSigned, pays: isSigned ? PAYS_A_SIGNATURE : task ? PAYS_A_TASK : 0 }];
});
