import { useEffect, useRef, useState, type FormEvent } from "react";
import { suggestionsFor, type Suggestion } from "@/lib/town-suggestions";
import type { LiveTown, Snapshot } from "@/town/live/engine";
import { LONGEST_WISH } from "@/town/src/making";
import { shortName } from "@/town/src/residents";
import { DeedPicture } from "./deed-pictures";
import { Face } from "./Face";
import { CoinIcon, DeedsIcon, OthersIcon, QuoteIcon, TalkIcon } from "./icons";
import type { Asked, Doing } from "./use-deeds";
import type { Wish } from "./use-wish";
import { WishNote } from "./WishNote";
import { doingLine, shortCard } from "./wording";

/** Letters of a name that a phone has room for. */
const LONGEST_IN_FIELD = 6;
/** Milliseconds until there is something else to choose from. */
const OTHERS_EVERY = 25_000;
/** Seconds. Whatever has not begun by then was dropped for something else. */
const LONGEST_WAY = 45;

const SuggestionPicture = ({ one }: { one: Suggestion }) => (one.kind === "deed" ? <DeedPicture deed={one.deed} /> : <span className={`deed-picture is-${one.kind}`}>{one.kind === "talk" ? <TalkIcon /> : <QuoteIcon />}</span>);

/** A few things that fit the moment. They keep still while somebody is about to press one. */
const Suggestions = ({ looks, asked, busy, onChoose }: { looks: Snapshot; /** What they are on their way to do. */ asked?: Asked; busy: boolean; onChoose: (one: Suggestion) => void }) => {
  const [turn, setTurn] = useState(0);
  const [isHeld, setHeld] = useState(false);
  useEffect(() => { if (isHeld) return; const timer = setInterval(() => setTurn((now) => now + 1), OTHERS_EVERY); return () => clearInterval(timer); }, [isHeld]);
  const { ownLife: life, around, story, time } = looks;
  const key = life && [turn, around.length > 0, life.coins, life.holds?.id, life.habit?.told, story?.task?.isDone, ...life.bonds.map(({ id, kind }) => id + kind)].join();
  const [shown, setShown] = useState<{ readonly key: string; readonly all: readonly Suggestion[] }>();
  if (life && key && key !== shown?.key) setShown({ key, all: suggestionsFor({ life: { ...life, bonds: life.bonds.map(shortCard) }, around: around.map(shortCard), wanted: story?.task && !story.task.isDone ? story.task.deeds : [], time, turn }) });
  return (
    <div className="lv-offers" role="group" aria-label="Suggestions" onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      {asked && <p key={asked.at} className="lv-offer is-asked" role="status"><DeedPicture deed={asked.deed} /><span>{asked.label}</span><span className="lv-dots" aria-hidden><i /><i /><i /></span></p>}
      {shown?.all.filter((one) => one.kind !== "deed" || one.deed !== asked?.deed).map((one) => <button key={one.id} type="button" className="lv-offer" disabled={busy} onClick={() => onChoose(one)}><SuggestionPicture one={one} /><span>{one.label}</span></button>)}
      <button type="button" className="lv-offer is-others" aria-label="Other suggestions" onClick={() => setTurn(turn + 1)}><OthersIcon /></button>
    </div>
  );
};

interface Props {
  readonly town: LiveTown; readonly looks: Snapshot; readonly own: { readonly id: string; readonly name: string }; readonly wish: Wish; readonly asked?: Asked; readonly busy: boolean; readonly problem?: string;
  readonly onDeed: Doing; /** Answers whether the words were taken. */ readonly onTyped: (text: string) => Promise<boolean>;
  readonly onTalk: (other: string) => void; readonly onDeeds: () => void; readonly onYou: () => void;
}
/** Somebody's own character, a line to tell them anything, and the way to everything they can do. */
export const Dock = ({ town, looks, own: { id, name }, wish, asked, busy, problem, onDeed, onTyped, onTalk, onDeeds, onYou }: Props) => {
  const [text, setText] = useState("");
  /** When the last deed that has begun was asked for. */
  const [begun, setBegun] = useState<number>();
  const field = useRef<HTMLInputElement>(null);
  const short = shortName(name);
  const who = town.portrait(id);
  const coins = looks.ownLife?.coins ?? 0;
  const isOver = asked && (looks.time - asked.at > LONGEST_WAY || (who?.activity === "busy" && who.told !== asked.during));
  if (isOver && begun !== asked.at) setBegun(asked.at);
  const isUnderWay = asked && begun !== asked.at;
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return onDeeds();
    if (await onTyped(text.trim())) setText("");
  };
  const choose = (one: Suggestion) => {
    if (one.kind === "deed") return void onDeed(one.deed.id, { other: one.other });
    if (one.kind === "talk") return onTalk(one.other);
    setText(one.label);
    field.current?.focus();
  };
  const isTyping = Boolean(text.trim());
  return (
    <>
      {(problem ?? wish.problem) && <p className={`lv-card lv-refusal${wish.isKind || problem ? " is-kind" : ""}`} role="alert">{problem ?? wish.problem}</p>}
      {wish.now ? <WishNote town={town} wish={wish} /> : who && <Suggestions looks={looks} asked={isUnderWay ? asked : undefined} busy={busy} onChoose={choose} />}
      <section className="lv-card lv-dock" aria-label={name}>
        <button type="button" className="lv-me" aria-label={`${name}, ${coins} coins. ${doingLine(who)}`} onClick={onYou}>
          <Face town={town} id={id} />
          <span className="lv-me__name"><b>{short}</b><span>{doingLine(who)}</span></span>
          <span className="lv-purse"><CoinIcon />{coins}</span>
        </button>
        <form className="lv-tell" onSubmit={(event) => void submit(event)}>
          <input ref={field} className="lv-in" aria-label={`Tell ${short} what to do`} placeholder={short.length > LONGEST_IN_FIELD ? "Tell them what to do" : `Tell ${short} what to do`} maxLength={LONGEST_WISH} autoComplete="off" enterKeyHint="go" value={text} onChange={(event) => setText(event.target.value)} />
          <button type="submit" className={`lv-btn is-pop${isTyping ? "" : " is-deeds"}`} aria-label={isTyping ? undefined : "Things to do"} disabled={!who || (isTyping && busy)}>{isTyping ? "Do it" : <><DeedsIcon /><span>Things to do</span></>}</button>
        </form>
      </section>
    </>
  );
};
