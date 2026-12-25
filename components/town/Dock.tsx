import { useState, type FormEvent, type ReactNode } from "react";
import { MOODS, type Mood } from "@/render/src/story-spec";
import type { LiveTown, Snapshot } from "@/town/live/engine";
import { HOLDS, LONGEST_LINE, SAYINGS } from "@/town/src/making";
import { DEED_NAMES, deedName, DeedSketch, MoodFace, type Deed } from "./emotes";
import { Face } from "./Face";
import { IdeaBox } from "./IdeaBox";
import { FeelIcon, HomeIcon, PersonIcon, SayIcon, ShirtIcon, WalkIcon } from "./icons";
import type { OwnCharacter } from "./use-own-character";
import { capital, doingLine, plainName, shortName } from "./wording";

const EMPTY_HANDED = "nothing";
type Held = (typeof HOLDS)[number] | typeof EMPTY_HANDED;
/** In front of the houses, in metres. */
const ON_THE_ROAD = 1;
/** What people say in a mood. A mood nobody wrote lines for makes do with the happy ones. */
const linesFor = (mood: Mood) => { const theirs = SAYINGS.filter((one) => one.mood === mood); return theirs.length ? theirs : SAYINGS.filter((one) => one.mood === "happy"); };

const Moods = ({ value, onChoose }: { value: Mood; onChoose: (mood: Mood) => void }) => (
  <div className="lv-strip" role="group" aria-label="Mood">{MOODS.map((one) => <button key={one} type="button" className={`lv-mood${one === value ? " is-on" : ""}`} aria-pressed={one === value} onClick={() => onChoose(one)}><MoodFace mood={one} /><span>{capital(one)}</span></button>)}</div>
);

const SayTray = ({ name, mood, character, onMood, onSaid }: { name: string; mood: Mood; character: OwnCharacter; onMood: (mood: Mood) => void; onSaid: () => void }) => {
  const [text, setText] = useState("");
  const say = async (line: string) => { if (line.trim() && (await character.say(line.trim(), mood))) { setText(""); onSaid(); } };
  const submit = (event: FormEvent) => { event.preventDefault(); void say(text); };
  return (
    <>
      <Moods value={mood} onChoose={onMood} />
      <div className="lv-strip" role="group" aria-label="Ready-made lines">{linesFor(mood).map((one) => <button key={one.text} type="button" className="lv-chip" disabled={character.busy} onClick={() => void say(one.text)}>{one.text}</button>)}</div>
      <form className="lv-line" onSubmit={submit}><input className="lv-in" aria-label={`What ${name} says`} placeholder="Or in your own words" maxLength={LONGEST_LINE} autoComplete="off" value={text} onChange={(event) => setText(event.target.value)} /><button type="submit" className="lv-btn is-pop" disabled={character.busy || !text.trim()}>{character.busy ? "Reading it" : "Say it"}</button></form>
    </>
  );
};
const FeelTray = ({ mood, character, onMood, onDone }: { mood: Mood; character: OwnCharacter; onMood: (mood: Mood) => void; onDone: () => void }) => {
  const [holds, setHolds] = useState<Held>(EMPTY_HANDED);
  const act = async (action: Deed) => { if (await character.tell({ do: "act", action, mood, ...(holds !== EMPTY_HANDED && { holds }) })) onDone(); };
  return (
    <>
      <Moods value={mood} onChoose={onMood} />
      <div className="lv-deeds">{DEED_NAMES.map((one) => <button key={one} type="button" className="lv-deed" disabled={character.busy} onClick={() => void act(one)}><DeedSketch deed={one} /><span>{deedName(one)}</span></button>)}</div>
      <label className="lv-holds"><span>Holding</span><select className="lv-in" value={holds} onChange={(event) => setHolds(event.target.value as Held)}>{[EMPTY_HANDED, ...HOLDS].map((one) => <option key={one} value={one}>{plainName(one)}</option>)}</select></label>
    </>
  );
};
const WalkTray = ({ name, town, character, onDone }: { name: string; town: LiveTown; character: OwnCharacter; onDone: () => void }) => (
  <div className="lv-row is-apart is-wrapping">
    <p><b>Press the ground, and {name} walks there.</b><br /><span className="lv-soft">Press somebody to meet them.</span></p>
    <div className="lv-row"><button type="button" className="lv-btn" disabled={character.busy} onClick={() => void character.tell({ do: "go", x: town.lookingAt(), z: ON_THE_ROAD }).then((went) => went && onDone())}>Come here</button><button type="button" className="lv-btn" disabled={character.busy} onClick={() => void character.tell({ do: "rest" }).then((rests) => rests && onDone())}>Do as they like</button></div>
  </div>
);
type Tray = "walk" | "feel" | "say";
interface Props {
  readonly town: LiveTown; readonly looks: Snapshot; readonly visitor: string | null; readonly own: { readonly id: string; readonly name: string }; readonly character: OwnCharacter; readonly isFollowed: boolean;
  readonly open?: "clothes" | "house"; readonly onCard: () => void; readonly onFollow: () => void; readonly onClothes: () => void; readonly onHouse: () => void;
}
/** Somebody's own character: who they are, what they are up to, and everything they can be made to do. */
export const Dock = ({ town, looks, visitor, own: { id, name }, character, isFollowed, open, onCard, onFollow, onClothes, onHouse }: Props) => {
  const [tray, setTray] = useState<Tray>();
  const [mood, setMood] = useState<Mood>("happy");
  const who = town.portrait(id);
  const short = shortName(name);
  const close = () => setTray(undefined);
  const watchThem = () => { close(); onFollow(); };
  const act = (label: string, icon: ReactNode, isOn: boolean, onPress: () => void) => <button type="button" className={`lv-act${isOn ? " is-on" : ""}`} aria-pressed={isOn} disabled={!who} onClick={onPress}>{icon}<span>{label}</span></button>;
  const drawer = (one: Tray, label: string, icon: ReactNode) => act(label, icon, tray === one, () => setTray(tray === one ? undefined : one));
  return (
    <section className="lv-card lv-dock" aria-label={name} onKeyDown={(event) => { if (event.key === "Escape" && tray) { event.stopPropagation(); close(); } }}>
      {tray && <div className="lv-tray">
        {tray === "say" && <SayTray name={short} mood={mood} character={character} onMood={setMood} onSaid={watchThem} />}
        {tray === "feel" && <FeelTray mood={mood} character={character} onMood={setMood} onDone={watchThem} />}
        {tray === "walk" && <WalkTray name={short} town={town} character={character} onDone={close} />}
      </div>}
      {character.problem && <p className="lv-note is-kind" role="alert">{character.problem}</p>}
      <div className="lv-self">
        <button type="button" className="lv-who" onClick={onCard}><Face town={town} id={id} /><span><b>{name}</b><span>{doingLine(who)}</span></span></button>
        <div className="lv-acts" role="group" aria-label={`What ${short} can do`}>
          {drawer("walk", "Walk", <WalkIcon />)}
          {drawer("feel", "Feel", <FeelIcon />)}
          {drawer("say", "Say", <SayIcon />)}
          {act("Clothes", <ShirtIcon />, open === "clothes", onClothes)}
          {act("House", <HomeIcon />, open === "house", onHouse)}
          {act("Follow", <PersonIcon />, isFollowed, onFollow)}
        </div>
      </div>
      <IdeaBox town={town} looks={looks} visitor={visitor} name={name} />
    </section>
  );
};
