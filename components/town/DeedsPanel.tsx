import { useState } from "react";
import type { Card, LiveTown, Snapshot } from "@/town/live/engine";
import { DEEDS, GROUPS, type Deed, type Group } from "@/town/src/deeds";
import { keepsakeName } from "@/town/src/keepsakes";
import { DeedPicture } from "./deed-pictures";
import { CoinIcon } from "./icons";
import { Tabs } from "./Pickers";
import type { Doing } from "./use-deeds";
import { WithWhom } from "./WithWhom";
import { coinsText } from "./wording";

/** These have a button of their own up here. */
const APART: ReadonlySet<string> = new Set(["stop", "put-down"]);
const IN_GROUPS = Map.groupBy(DEEDS.filter(({ id }) => !APART.has(id)), ({ group }) => group);
const NEAREST = 8;

const Tile = ({ deed, times, isHeld, busy, onPress }: { deed: Deed; times: number; isHeld: boolean; busy: boolean; onPress: () => void }) => (
  <button type="button" className={`lv-tile${isHeld ? " is-on" : ""}`} aria-pressed={deed.group === "hands" ? isHeld : undefined} disabled={busy} title={deed.about} onClick={onPress}>
    <DeedPicture deed={deed} /><span>{deed.label}</span>
    {deed.price !== undefined && <i className="lv-price"><CoinIcon />{deed.price}</i>}
    {times > 0 && deed.group !== "hands" && <i className="lv-done" aria-label={`done ${times} times`}>{times}</i>}
  </button>
);

/** Everything there is to do, to be pressed. `other` is somebody who was picked before. */
export const DeedsPanel = ({ town, looks: { ownLife: life, around }, other, busy, onDeed, onBook }: { town: LiveTown; looks: Snapshot; other?: string; busy: boolean; onDeed: Doing; onBook: () => void }) => {
  const [group, setGroup] = useState<Group>(other ? "people" : "moves");
  const [chosen, setChosen] = useState(other);
  const [isAlways, setAlways] = useState(false);
  if (!life) return null;
  const known = chosen ? town.portrait(chosen) : undefined;
  const near = around.filter(({ id }) => id !== known?.id).slice(0, NEAREST);
  const people: readonly Card[] = known ? [{ id: known.id, name: known.name }, ...near] : near;
  const partner = known?.id ?? people[0]?.id;
  const press = (deed: Deed) => void onDeed(deed.id, deed.needs === "somebody" ? { other: partner } : { always: isAlways && Boolean(deed.habit) });
  return (
    <>
      <div className="lv-railed"><Tabs tabs={GROUPS} value={group} onChoose={setGroup} /></div>
      <div className="lv-body lv-deedsb">
        {group === "moves" && <label className="lv-always"><span><b>Keep doing it</b><span className="lv-soft">{life.habit ? `Right now, always: ${life.habit.told.replace(/^is /, "")}` : "Whenever there is a moment, until you say stop"}</span></span>{life.habit ? <button type="button" className="lv-btn" disabled={busy} onClick={() => void onDeed("stop")}>Stop that</button> : <input type="checkbox" role="switch" checked={isAlways} onChange={(event) => setAlways(event.target.checked)} />}</label>}
        {group === "people" && <WithWhom town={town} people={people} value={partner} onChoose={setChosen} />}
        {group === "places" && <p className="lv-always"><span><b>You have {coinsText(life.coins)}</b><span className="lv-soft">All pretend. The bank has more.</span></span><CoinIcon /></p>}
        {group === "hands" && <div className="lv-always"><span><b>{life.holds ? `Holding: ${keepsakeName(life.holds.id)}` : "Empty hands"}</b><span className="lv-soft">Whatever you pick stays in hand for good, until you put it down</span></span>{life.holds && <button type="button" className="lv-btn" disabled={busy} onClick={() => void onDeed("put-down")}>Put it down</button>}</div>}
        <div className="lv-tiles">{IN_GROUPS.get(group)!.map((deed) => <Tile key={deed.id} deed={deed} times={life.done[deed.id] ?? 0} isHeld={deed.id === `hold-${life.holds?.id}`} busy={busy} onPress={() => press(deed)} />)}</div>
        <button type="button" className="lv-link" onClick={onBook}>What each of them does</button>
      </div>
    </>
  );
};
