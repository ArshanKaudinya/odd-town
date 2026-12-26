/** Everything about how somebody looks. Every choice is a picture of that very person with it on. */
import { useState, type CSSProperties } from "react";
import { changed, EYES, FACE_WEAR, GARMENTS, HAIR, HATS, HEIGHTS, MOST_GARMENTS, PATTERNS, SHAPES_OF_BODY, type BodyShape, type GarmentKind, type Look, type LookChange, type Part, type Species } from "@/town/src/look";
import { nameOfHex, type Hex } from "@/town/src/paint";
import { TO_BE_OWNED, type BelongingId } from "@/town/src/shop";
import { CloseIcon } from "./icons";
import { SKINS } from "./making";
import { Group, Options, Paints, Slider, Tabs } from "./Pickers";
import { LookPicture } from "./pictures";
import { plainName } from "./wording";

interface Props { readonly look: Look; readonly onChange: (by: LookChange) => void; /** From the shop. */ readonly owns?: readonly BelongingId[] }

const HEIGHT_WORDS: readonly (readonly [below: number, word: string])[] = [[0.55, "Fits in a hat"], [0.8, "Small"], [0.93, "Short"], [1.08, "About average"], [1.25, "Tall"], [1.45, "Very tall"], [Infinity, "A lamp post"]];
const SHAPES: Readonly<Record<BodyShape, { readonly name: string; readonly words: readonly [string, string, string, string, string] }>> = {
  girth: { name: "Belly", words: ["Thin as a rake", "Slim", "Ordinary", "Sturdy", "Round"] },
  head: { name: "Head", words: ["A pea", "Small", "Ordinary", "Big", "Enormous"] },
  legs: { name: "Legs", words: ["Hardly any", "Short", "Ordinary", "Long", "Stilts"] },
  arms: { name: "Arms", words: ["Tiny", "Short", "Ordinary", "Long", "Can reach the shelf"] },
  ears: { name: "Ears", words: ["Hardly any", "Small", "Ordinary", "Big", "Hears everything"] },
};
export const BodyTab = ({ look: { height, build }, onChange }: Props) => (
  <>
    <Slider name="Height" value={height} range={HEIGHTS} word={HEIGHT_WORDS.find(([below]) => height < below)![1]} onChange={(next) => onChange({ height: next })} />
    {SHAPES_OF_BODY.map((shape) => { const { name, words } = SHAPES[shape]; return <Slider key={shape} name={name} value={build[shape]} range={[-1, 1]} word={words[Math.round((build[shape] + 1) * 2)]!} onChange={(next) => onChange({ build: { [shape]: next } })} />; })}
  </>
);

export const FaceTab = ({ look, onChange }: Props) => (
  <>
    <Group title="Hair" chosen={plainName(look.hair)}><Options options={HAIR} isOn={(one) => one === look.hair} onPress={(hair) => onChange({ hair })} picture={(hair) => <LookPicture look={changed(look, { hair, hat: "none" })} framing="head" />} /></Group>
    <Group title="Eyes" chosen={plainName(look.eyes)}><Options options={EYES} isOn={(one) => one === look.eyes} onPress={(eyes) => onChange({ eyes })} picture={(eyes) => <LookPicture look={changed(look, { eyes, face: "none" })} framing="face" />} /></Group>
    <Group title="On the face" chosen={plainName(look.face)}><Options options={FACE_WEAR} isOn={(one) => one === look.face} onPress={(face) => onChange({ face })} picture={(face) => <LookPicture look={changed(look, { face })} framing="face" />} /></Group>
  </>
);

/** What an animal is covered in. */
const COVERS: Partial<Record<Species, string>> = { person: "Skin", pig: "Skin", frog: "Skin", shark: "Skin", alien: "Skin", dinosaur: "Scales", bird: "Feathers", robot: "Metal", thing: "Paint" };
const partName = (part: Part, { species, face }: Look) => (part === "skin" ? COVERS[species] ?? "Fur" : part === "face" ? plainName(face) : part === "legs" ? "Trousers" : plainName(part));
const isThere = (part: Part, { species, hair, hat, face }: Look) => (part === "hair" ? hair !== "none" : part === "hat" ? hat !== "none" : part === "face" ? face !== "none" : part === "belly" ? species !== "person" : true);
/** One thing about somebody that can be painted. */
interface Paintable { readonly id: string; readonly name: string; readonly color: Hex; readonly paint: (color: Hex) => LookChange }
const PAINT_ORDER: readonly Part[] = ["skin", "belly", "hair", "eyes", "face", "hat", "top", "sleeves", "legs", "shoes"];
const garmentPaint = (kind: GarmentKind, color: Hex): Paintable => ({ id: `on-${kind}`, name: plainName(kind), color, paint: (next) => ({ on: [{ kind, color: next }] }) });
const paintablesOf = (look: Look): readonly Paintable[] => [
  ...PAINT_ORDER.filter((part) => isThere(part, look)).map((part): Paintable => ({ id: part, name: partName(part, look), color: look.paint[part], paint: (color) => ({ paint: { [part]: color } }) })),
  ...look.garments.map(({ kind, color }) => garmentPaint(kind, color)),
  ...(look.pattern.kind === "none" ? [] : [{ id: "pattern", name: plainName(look.pattern.kind), color: look.pattern.color, paint: (color: Hex): LookChange => ({ pattern: { ...look.pattern, color } }) }]),
];
export const ColoursTab = ({ look, onChange }: Props) => {
  const [id, setId] = useState("skin");
  const all = paintablesOf(look);
  const open = all.find((one) => one.id === id) ?? all[0]!;
  return (
    <>
      <div className="lv-pots">{all.map((one) => <button key={one.id} type="button" className={`lv-pot${one === open ? " is-on" : ""}`} aria-pressed={one === open} aria-label={`${one.name}, ${nameOfHex(one.color)}`} style={{ "--c": one.color } as CSSProperties} onClick={() => setId(one.id)}><i /><span>{one.name}</span></button>)}</div>
      <Group title={open.name}><Paints key={open.id} value={open.color} first={open.id === "skin" && look.species === "person" ? SKINS : []} onChoose={(color) => onChange(open.paint(color))} /></Group>
    </>
  );
};

const RAILS = { hat: "Hat", clothes: "Outfit", pattern: "Pattern" } as const;
const NEW_GARMENT: Hex = "#cf3f34";
/** Something new goes with what they have on: it takes the colour of what was put on last. */
const colorFor = ({ garments, pattern }: Look): Hex => garments.at(-1)?.color ?? (pattern.kind === "none" ? NEW_GARMENT : pattern.color);
export const ClothesTab = ({ look, onChange, owns = [] }: Props) => {
  const [rail, setRail] = useState<keyof typeof RAILS>("hat");
  const [picked, setPicked] = useState<GarmentKind>();
  const { garments, pattern, trinkets } = look;
  const open = garments.find(({ kind }) => kind === picked) ?? garments.at(-1);
  const isFull = garments.length >= MOST_GARMENTS;
  const isWorn = (kind: GarmentKind) => garments.some((one) => one.kind === kind);
  const press = (kind: GarmentKind) => {
    if (isWorn(kind)) return onChange({ off: [kind] });
    if (isFull) return;
    setPicked(kind);
    onChange({ on: [{ kind, color: colorFor(look) }] });
  };
  return (
    <>
      <Tabs tabs={RAILS} value={rail} onChoose={setRail} />
      {rail === "hat" && <>
        <div className="lv-worn"><div className="lv-row"><b>{plainName(look.hat)}</b></div>{look.hat === "none" ? <p className="lv-soft">Nothing on the head yet.</p> : <Paints isStrip value={look.paint.hat} onChoose={(hat) => onChange({ paint: { hat } })} />}</div>
        <Options options={HATS} isOn={(one) => one === look.hat} onPress={(hat) => onChange({ hat })} picture={(hat) => <LookPicture look={changed(look, { hat })} framing="head" />} />
      </>}
      {rail === "clothes" && <>
        <div className="lv-worn">
          <div className="lv-row">{garments.length === 0 && <b>Just a shirt and trousers</b>}{garments.map(({ kind, color }) => <span key={kind} className={`lv-worn__one${kind === open?.kind ? " is-on" : ""}`} style={{ "--c": color } as CSSProperties}><button type="button" aria-pressed={kind === open?.kind} aria-label={`Colour of the ${plainName(kind).toLowerCase()}`} onClick={() => setPicked(kind)}><i />{plainName(kind)}</button><button type="button" aria-label={`Take off the ${plainName(kind).toLowerCase()}`} onClick={() => onChange({ off: [kind] })}><CloseIcon /></button></span>)}</div>
          {open ? <Paints isStrip value={open.color} onChoose={(color) => onChange({ on: [{ kind: open.kind, color }] })} /> : <p className="lv-soft">Press something to put it on. Up to {MOST_GARMENTS} at once.</p>}
        </div>
        {isFull && <p className="lv-note is-kind" role="status">{MOST_GARMENTS} things is all anybody can carry. Take something off first.</p>}
        <Options options={GARMENTS.filter((kind) => { const ware = TO_BE_OWNED.get(kind); return !ware || owns.includes(ware) || isWorn(kind); })} isOn={isWorn} onPress={press} picture={(kind) => <LookPicture look={isWorn(kind) ? look : changed(look, { on: [{ kind, color: colorFor(look) }] })} framing="body" />} />
      </>}
      {rail === "pattern" && <>
        <div className="lv-worn"><div className="lv-row"><b>{pattern.kind === "none" ? "Plain" : plainName(pattern.kind)}</b></div>{pattern.kind === "none" ? <p className="lv-soft">Nothing on the shirt yet.</p> : <Paints isStrip value={pattern.color} onChoose={(color) => onChange({ pattern: { ...pattern, color } })} />}</div>
        <Options options={PATTERNS} isOn={(one) => one === pattern.kind} onPress={(kind) => onChange({ pattern: { ...pattern, kind } })} picture={(kind) => <LookPicture look={changed(look, { pattern: { ...pattern, kind } })} framing="body" />} />
      </>}
      {trinkets.length > 0 && <div className="lv-row is-apart"><p className="lv-soft">Somebody’s idea also pinned something on.</p><button type="button" className="lv-btn" onClick={() => onChange({ unpin: true })}>Take it off</button></div>}
    </>
  );
};
