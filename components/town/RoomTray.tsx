import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { jobCalled } from "@/town/src/odd-jobs";
import { nameOfHex, type Hex } from "@/town/src/paint";
import { FLOORS, FURNITURE_IDS, furnitureCalled, PAPERS, type FurnitureId } from "@/town/src/room";
import { sampleOf, type Floor, type Paper } from "@/town/world/rooms/coverings";
import type { OpenRoom } from "@/town/world/rooms/open-room";
import { CoinIcon } from "./icons";
import { Tabs } from "./Pickers";
import type { Furnishing } from "./use-furnishing";
import { capital, coinsText } from "./wording";

const TABS = { yours: "Yours", sale: "For sale", paper: "Walls", floor: "Floor" } as const;
type Tab = keyof typeof TABS;
const HINTS: Readonly<Record<Tab, string>> = { yours: "Press a thing to put it down. Drag it where it belongs.", sale: "Press a thing to hear more about it.", paper: "It dries at once.", floor: "It dries at once." };
/** Calm enough for a whole wall, and a few that are not. */
const PAINTS: readonly Hex[] = ["#fbfaf6", "#f2e3c2", "#f6bf94", "#f3a0b6", "#ea6f92", "#cf3f34", "#e88132", "#f4c62f", "#a5cc48", "#4f9d4a", "#9fe0bd", "#2f8f8a", "#9fd0ea", "#3b7fc9", "#b7a2dc", "#6f4a9e", "#d3a56e", "#8a5a36", "#8b909b", "#26242e"];
/** Metres and dots of a sample. */
const SAMPLE = [1.5, 132] as const;

const Thumb = ({ room, kind }: { room: OpenRoom; kind: FurnitureId }) => {
  const [picture, setPicture] = useState<string>();
  useEffect(() => { let isGone = false; void room.pictureOf(kind).then((one) => { if (!isGone) setPicture(one); }); return () => { isGone = true; }; }, [room, kind]);
  return <i className={`rv-thumb lv-shot${picture ? "" : " is-coming"}`} style={picture ? { backgroundImage: `url(${picture})` } : undefined} aria-hidden />;
};

const Coverings = <Kind extends string>({ kinds, value, onChoose }: { kinds: readonly Kind[]; value: { readonly kind: Kind; readonly color: Hex }; onChoose: (next: { kind: Kind; color: Hex }) => void }) => {
  const { color } = value;
  const samples = useMemo(() => kinds.map((kind) => sampleOf({ kind, color } as unknown as Paper | Floor, ...SAMPLE)), [kinds, color]);
  return (
    <div className="rv-coverings">
      <div className="lv-strip" role="group" aria-label="Colour">{PAINTS.map((one) => <button key={one} type="button" className={`lv-inkb${one === color ? " is-on" : ""}`} aria-label={capital(nameOfHex(one))} aria-pressed={one === color} style={{ "--c": one } as CSSProperties} onClick={() => onChoose({ ...value, color: one })}><i /></button>)}</div>
      <ul className="rv-tiles" aria-label="Pattern">{kinds.map((kind, i) => <li key={kind}><button type="button" className={`rv-tile${kind === value.kind ? " is-on" : ""}`} aria-pressed={kind === value.kind} onClick={() => onChoose({ ...value, kind })}><i className="rv-thumb" style={{ backgroundImage: `url(${samples[i]})` }} aria-hidden /><span>{capital(kind)}</span></button></li>)}</ul>
    </div>
  );
};

/** What there is to put into a room, and what to put on its walls and floor. */
export const RoomTray = ({ room, furnishing }: { room: OpenRoom; furnishing: Furnishing }) => {
  const { draft, coins, has, note, piece } = furnishing;
  const [tab, setTab] = useState<Tab>("yours");
  /** Something that is not theirs yet, which they had a closer look at. */
  const [wanted, setWanted] = useState<FurnitureId>();
  const known = wanted ? furnitureCalled(wanted) : piece && tab !== "sale" ? furnitureCalled(piece.kind) : undefined;
  const [theirs, forSale, forFavours] = [FURNITURE_IDS.filter(has), FURNITURE_IDS.filter((id) => !has(id) && furnitureCalled(id).price !== undefined), FURNITURE_IDS.filter((id) => !has(id) && furnitureCalled(id).thanks)];
  const tileOf = (id: FurnitureId) => {
    const { label, price, thanks } = furnitureCalled(id);
    const isTheirs = has(id);
    const [short, job] = [isTheirs || price === undefined ? 0 : price - coins, isTheirs || !thanks ? undefined : jobCalled(thanks)?.title];
    return (
      <li key={id}>
        <button type="button" className={`rv-tile${wanted === id ? " is-on" : ""}`} aria-pressed={isTheirs ? undefined : wanted === id}
          aria-label={isTheirs ? `Put down: ${label}` : job ? `${label}. Thanks for the odd job “${job}”` : `${label}, ${coinsText(price!)}${short > 0 ? `. You are ${short} short` : ""}`}
          onClick={() => { if (isTheirs) { setWanted(undefined); furnishing.put(id); } else setWanted(id); }}>
          <Thumb room={room} kind={id} /><span>{label}</span>
          {!isTheirs && price !== undefined && <span className="lv-price"><CoinIcon />{price}</span>}
          {job && <small>{job}</small>}
        </button>
      </li>
    );
  };
  const buying = wanted && furnitureCalled(wanted);
  const short = buying?.price === undefined ? 0 : buying.price - coins;
  return (
    <>
      <div className="rv-tray__head">
        <Tabs tabs={TABS} value={tab} onChoose={(next) => { setTab(next); setWanted(undefined); }} />
        <div className="rv-tray__line">
          <p role="status">{note && !wanted && tab !== "sale" ? note : known ? <><b>{known.label}.</b> {known.about}{buying?.thanks && ` Not for sale: you get it for “${jobCalled(buying.thanks)?.title}”.`}</> : HINTS[tab]}</p>
          {buying?.price !== undefined && <button type="button" className="lv-btn is-pop" disabled={short > 0} onClick={() => { setWanted(undefined); setTab("yours"); furnishing.buy(wanted!); }}>{short > 0 ? `${coinsText(short)} short` : `Buy for ${buying.price}`}</button>}
        </div>
      </div>
      <div className="rv-tray__body">
        {tab === "yours" && <ul className="rv-tiles">{theirs.map(tileOf)}</ul>}
        {tab === "sale" && <><ul className="rv-tiles">{forSale.map(tileOf)}</ul>{forFavours.length > 0 && <section><h3>Thanks for odd jobs</h3><ul className="rv-tiles">{forFavours.map(tileOf)}</ul></section>}</>}
        {tab === "paper" && <Coverings kinds={PAPERS} value={draft.paper} onChoose={(paper) => furnishing.cover({ paper })} />}
        {tab === "floor" && <Coverings kinds={FLOORS} value={draft.floor} onChoose={(floor) => furnishing.cover({ floor })} />}
      </div>
    </>
  );
};
