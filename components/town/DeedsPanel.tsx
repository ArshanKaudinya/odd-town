import { useState } from "react";
import type { Card, LiveTown, Snapshot } from "@/town/live/engine";
import { surpriseFor } from "@/lib/town-offers";
import { DEEDS, GROUPS, type Deed, type Group } from "@/town/src/deeds";
import { ACTS } from "@/town/src/deeds/acts";
import { movesByKind, peopleByKind, type Kind } from "@/town/src/deeds/kinds";
import { keepsakeName } from "@/town/src/keepsakes";
import { placeCalled } from "@/town/src/places";
import { DeedPicture } from "./deed-pictures";
import { CoinIcon, DiceIcon } from "./icons";
import { Tabs } from "./Pickers";
import type { Doing } from "./use-deeds";
import { WithWhom } from "./WithWhom";
import { capital, coinsText } from "./wording";

/** These have a button of their own up here. */
const APART: ReadonlySet<string> = new Set(["stop", "put-down"]);
const LISTED = DEEDS.filter(({ id }) => !APART.has(id));
const IN_GROUPS = Map.groupBy(LISTED, ({ group }) => group);
const [MOVES, PEOPLE, HANDS] = [movesByKind(IN_GROUPS.get("moves")!, ACTS.map(({ id }) => id)), peopleByKind(IN_GROUPS.get("people")!), [{ title: "Pick something", deeds: IN_GROUPS.get("hands")! }]];
const AT_PLACES = [...Map.groupBy(IN_GROUPS.get("places")!, ({ place }) => place!)].map(([place, deeds]) => ({ ...placeCalled(place)!, deeds }));
const NEAREST = 8;

/** Every word that was typed begins a word of the deed, of what people call it, or of where it is. */
const TEXTS = new Map(LISTED.map(({ id, label, words, place }) => [id, ` ${[label, ...words, place ? placeCalled(place)!.name : ""].join(" ").toLowerCase()}`]));
const matching = (typed: string) => { const words = typed.toLowerCase().split(/\s+/).filter(Boolean); return LISTED.filter(({ id }) => words.every((word) => TEXTS.get(id)!.includes(` ${word}`))); };

const Tile = ({ deed, times, isHeld, busy, onPress }: { deed: Deed; times: number; isHeld: boolean; busy: boolean; onPress: () => void }) => (
  <button type="button" className={`lv-tile${isHeld ? " is-on" : ""}`} aria-pressed={deed.group === "hands" ? isHeld : undefined} disabled={busy} title={deed.about} onClick={onPress}>
    <DeedPicture deed={deed} /><span>{deed.label}</span>
    {deed.price !== undefined && <i className="lv-price"><CoinIcon />{deed.price}</i>}
    {times > 0 && deed.group !== "hands" && <i className="lv-done" aria-label={`done ${times} times`}>{times}</i>}
  </button>
);

/** Everything there is to do, to be pressed. `other` is somebody who was picked before. */
export const DeedsPanel = ({ town, looks: { ownLife: life, around, spot, time }, other, busy, onDeed, onBook }: { town: LiveTown; looks: Snapshot; other?: string; busy: boolean; onDeed: Doing; onBook: () => void }) => {
  const [group, setGroup] = useState<Group>(other ? "people" : "moves");
  const [chosen, setChosen] = useState(other);
  const [isAlways, setAlways] = useState(false);
  const [typed, setTyped] = useState("");
  if (!life) return null;
  const known = chosen ? town.portrait(chosen) : undefined;
  const near = around.filter(({ id }) => id !== known?.id).slice(0, NEAREST);
  const people: readonly Card[] = known ? [{ id: known.id, name: known.name }, ...near] : near;
  const partner = known?.id ?? people[0]?.id;
  const kinds = (): readonly Kind[] => {
    switch (group) {
      case "moves": return MOVES;
      case "people": return PEOPLE;
      case "hands": return HANDS;
      /** What is near comes first. */
      case "places": return AT_PLACES.toSorted((a, b) => awayFrom(a.spot) - awayFrom(b.spot)).map(({ name, deeds }) => ({ title: capital(name), deeds }));
    }
  };
  const awayFrom = ({ x, z }: Snapshot["spot"]) => Math.hypot(x - spot.x, z - spot.z);
  const found = typed.trim() ? matching(typed) : undefined;
  const surprise = () => { const one = surpriseFor({ life: { ...life, bonds: life.bonds }, around, time }, Math.random()); if (one?.kind === "deed") void onDeed(one.deed.id, { other: one.other }); };
  const press = (deed: Deed) => void onDeed(deed.id, deed.needs === "somebody" ? { other: partner } : { always: isAlways && Boolean(deed.habit) });
  const tiles = (deeds: readonly Deed[]) => <div className="lv-tiles">{deeds.map((deed) => <Tile key={deed.id} deed={deed} times={life.done[deed.id] ?? 0} isHeld={deed.id === `hold-${life.holds?.id}`} busy={busy} onPress={() => press(deed)} />)}</div>;
  return (
    <>
      <div className="lv-look">
        <input className="lv-in" type="search" value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="Dance, swing, pie…" aria-label="Look for something to do" autoComplete="off" autoCapitalize="none" spellCheck={false} />
        <button type="button" className="lv-btn is-pop" disabled={busy} onClick={surprise}><DiceIcon />Surprise me</button>
      </div>
      {!found && <div className="lv-railed"><Tabs tabs={GROUPS} value={group} onChoose={setGroup} /></div>}
      {found ? <div className="lv-body lv-deedsb">{found.length ? tiles(found) : <p className="lv-soft">Nobody here has thought of that yet. Try another word, or let the town surprise you.</p>}</div> : <div className="lv-body lv-deedsb">
        {group === "moves" && <label className="lv-always"><span><b>Keep doing it</b><span className="lv-soft">{life.habit ? `Right now, always: ${life.habit.told.replace(/^is /, "")}` : "Whenever there is a moment, until you say stop"}</span></span>{life.habit ? <button type="button" className="lv-btn" disabled={busy} onClick={() => void onDeed("stop")}>Stop that</button> : <input type="checkbox" role="switch" checked={isAlways} onChange={(event) => setAlways(event.target.checked)} />}</label>}
        {group === "people" && <WithWhom town={town} people={people} value={partner} onChoose={setChosen} />}
        {group === "places" && <p className="lv-always"><span><b>You have {coinsText(life.coins)}</b><span className="lv-soft">All pretend. The bank has more.</span></span><CoinIcon /></p>}
        {group === "hands" && <div className="lv-always"><span><b>{life.holds ? `Holding: ${keepsakeName(life.holds.id)}` : "Empty hands"}</b><span className="lv-soft">Whatever you pick stays in hand for good, until you put it down</span></span>{life.holds && <button type="button" className="lv-btn" disabled={busy} onClick={() => void onDeed("put-down")}>Put it down</button>}</div>}
        {kinds().map(({ title, deeds }) => <section key={title} className="lv-stack"><h3>{title}</h3>{tiles(deeds)}</section>)}
        <button type="button" className="lv-link" onClick={onBook}>What each of them does</button>
      </div>}
    </>
  );
};
