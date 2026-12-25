import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { MOODS, type Mood } from "@/render/src/story-spec";
import { dealingsWith } from "@/lib/town-suggestions";
import type { LiveTown, Snapshot } from "@/town/live/engine";
import { LONGEST_LINE } from "@/town/src/making";
import { shortName } from "@/town/src/residents";
import { DeedPicture } from "./deed-pictures";
import { Face } from "./Face";
import { CloseIcon, DeedsIcon, PersonIcon, TalkIcon } from "./icons";
import { MoodFace } from "./moods";
import type { Deeds, Line } from "./use-deeds";
import { bondText, capital, doingLine, shortCard } from "./wording";

/** Something to say to somebody one has just met, and to somebody who has just answered. */
const OPENERS = ["What is the news?", "Nice hat.", "Do you want to be friends?", "What do you want most?"] as const;
const ANSWERS = ["Why?", "Tell me more.", "I do not believe you.", "Who else knows?", "Goodbye, then."] as const;

interface Props {
  readonly town: LiveTown; readonly looks: Snapshot; readonly id: string; readonly deeds: Deeds; readonly busy: boolean; readonly problem?: string;
  readonly isTalking: boolean; readonly onTalk: () => void; readonly onMore: () => void; readonly onAbout: () => void; readonly onClose: () => void;
}
const Choice = ({ label, picture, isMain, disabled, onPress }: { label: string; picture: ReactNode; isMain?: boolean; disabled?: boolean; onPress: () => void }) => <button type="button" className={`lv-choice${isMain ? " is-main" : ""}`} disabled={disabled} onClick={onPress}>{picture}<span>{label}</span></button>;

const Talk = ({ name, lines, busy, onSay }: { name: string; lines: readonly Line[]; busy: boolean; onSay: (text: string, mood: Mood) => Promise<boolean> }) => {
  const [text, setText] = useState("");
  const [mood, setMood] = useState<Mood>("happy");
  const [isChoosing, setChoosing] = useState(false);
  const last = useRef<HTMLLIElement>(null);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => { last.current?.scrollIntoView({ block: "nearest" }); }, [lines.length]);
  const say = async (words: string) => {
    if (!words.trim() || busy) return;
    setText("");
    if (!(await onSay(words.trim(), mood))) setText(words);
    field.current?.focus({ preventScroll: true });
  };
  const submit = (event: FormEvent) => { event.preventDefault(); void say(text); };
  const isWaiting = lines.at(-1)?.by === "me";
  return (
    <>
      {lines.length > 0 && <ol className="lv-lines" aria-live="polite" tabIndex={0} aria-label={`What you and ${name} said`}>
        {lines.map(({ by, text: words }, i) => <li key={i} ref={i === lines.length - 1 && !isWaiting ? last : undefined} className={`is-${by}`}><span className="lv-hide">{by === "me" ? "You: " : `${name}: `}</span>{words}</li>)}
        {isWaiting && <li ref={last} className="is-them"><span className="lv-hide">{name} is about to answer</span><span className="lv-dots" aria-hidden><i /><i /><i /></span></li>}
      </ol>}
      {isChoosing
        ? <div className="lv-strip" role="group" aria-label="How you say it">{MOODS.map((one) => <button key={one} type="button" className={`lv-mood${one === mood ? " is-on" : ""}`} aria-pressed={one === mood} onClick={() => { setMood(one); setChoosing(false); }}><MoodFace mood={one} /><span>{capital(one)}</span></button>)}</div>
        : <div className="lv-strip" role="group" aria-label="Quick lines">{(lines.length ? ANSWERS : OPENERS).map((one) => <button key={one} type="button" className="lv-chip" disabled={busy} onClick={() => void say(one)}>{one}</button>)}</div>}
      <form className="lv-tell" onSubmit={submit}>
        <button type="button" className="lv-ico lv-moodb" aria-label={`Said ${mood}. Change it`} aria-expanded={isChoosing} onClick={() => setChoosing(!isChoosing)}><MoodFace mood={mood} /></button>
        <input ref={field} className="lv-in" aria-label={`What to say to ${name}`} placeholder={`Say something to ${name}`} maxLength={LONGEST_LINE} autoComplete="off" enterKeyHint="send" value={text} onChange={(event) => setText(event.target.value)} />
        <button type="submit" className="lv-btn is-pop" disabled={busy || !text.trim()}>Say it</button>
      </form>
    </>
  );
};

/** Somebody who was pressed, and what there is to do with them. */
export const Meeting = ({ town, looks: { ownLife, time }, id, deeds, busy, problem, isTalking, onTalk, onMore, onAbout, onClose }: Props) => {
  const who = town.portrait(id);
  const name = shortName(who?.name ?? "Somebody");
  const bond = ownLife?.bonds.find((one) => one.id === id);
  return (
    <section className={`lv-card lv-meet${isTalking ? " is-talk" : ""}`} aria-label={who?.name ?? "Somebody passing through"}>
      <header><Face town={town} id={id} /><div><h2>{who?.name ?? "Somebody passing through"}</h2><p>{bond ? bondText(bond.kind, bond.since) : doingLine(who)}</p></div><button type="button" className="lv-ico" aria-label="Close" onClick={onClose}><CloseIcon /></button></header>
      {problem && <p className="lv-note is-kind" role="alert">{problem}</p>}
      {isTalking && <Talk name={name} lines={deeds.linesWith(id)} busy={busy} onSay={(text, mood) => deeds.say(id, text, mood)} />}
      {!isTalking && <div className="lv-choices">
        <Choice isMain label="Talk" picture={<TalkIcon />} disabled={!who} onPress={onTalk} />
        {who && ownLife && dealingsWith({ life: { ...ownLife, bonds: ownLife.bonds.map(shortCard) }, time, them: { id, name } }).map((one) => one.kind === "deed" && <Choice key={one.id} label={one.deed.label} picture={<DeedPicture deed={one.deed} />} disabled={busy} onPress={() => void deeds.doDeed(one.deed.id, { other: id }).then((isDone) => isDone && onClose())} />)}
        <Choice label="More" picture={<DeedsIcon />} disabled={!who} onPress={onMore} />
        <Choice label="About them" picture={<PersonIcon />} onPress={onAbout} />
      </div>}
    </section>
  );
};
