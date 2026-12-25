import Link from "next/link";
import type { LifeNow } from "@/town/live/engine";
import { ACHIEVEMENTS, DEEDS, GROUPS, type Deed, type Group } from "@/town/src/deeds";
import { DeedPicture } from "./deed-pictures";
import { CoinIcon } from "./icons";
import type { Doing } from "./use-deeds";

const COUNTED: ReadonlySet<string> = new Set(ACHIEVEMENTS.map(({ id }) => id));

/** What somebody has done and has yet to do, like stamps in a book. */
export const BookOfDeeds = ({ life: { done }, busy, onDeed }: { life: LifeNow; busy: boolean; onDeed: Doing }) => {
  const count = ACHIEVEMENTS.filter(({ id }) => done[id]).length;
  const row = (deed: Deed) => {
    const times = done[deed.id] ?? 0;
    return (
      <li key={deed.id}><button type="button" className="lv-entry" disabled={busy} onClick={() => void onDeed(deed.id)}>
        <DeedPicture deed={deed} /><span><b>{deed.label}</b><span>{deed.about}</span></span>
        {deed.price !== undefined && <i className="lv-price"><CoinIcon />{deed.price}</i>}
        {COUNTED.has(deed.id) && <i className={`lv-stamped${times ? " is-done" : ""}`} aria-label={times ? `Done ${times} times` : "Not done yet"}>{times ? (times > 1 ? `×${times}` : "Done") : ""}</i>}
      </button></li>
    );
  };
  return (
    <div className="lv-body">
      <div className="lv-stack"><p className="lv-want">{count} of {ACHIEVEMENTS.length} done</p><div className="lv-meter" aria-hidden><i style={{ width: `${(100 * count) / ACHIEVEMENTS.length}%` }} /></div><p className="lv-soft">Press one, and off they go. Anything else, just type. <Link href="/live/things-to-do" target="_blank">Read it as a page</Link></p></div>
      {(Object.keys(GROUPS) as Group[]).map((group) => <section key={group} className="lv-stack"><h3>{GROUPS[group]}</h3><ul className="lv-entries">{DEEDS.filter((deed) => deed.group === group).map(row)}</ul></section>)}
    </div>
  );
};
