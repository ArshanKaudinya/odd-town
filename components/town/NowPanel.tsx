import type { Moment, Snapshot } from "@/town/live/engine";
import { countdown } from "./wording";

const MOST_NAMED = 2;
const whereabouts = ({ cast, place }: Moment) => [cast.slice(0, MOST_NAMED).join(" and "), place].filter(Boolean).join(", ");

export const NowPanel = ({ looks: { now, next, awake }, onAttend }: { looks: Snapshot; onAttend: (moment: Moment) => void }) => (
  <div className="lv-body">
    {now.length === 0 && <div className="lv-stack"><p className="lv-want">Nothing is going on this second.</p><p className="lv-soft">{awake === 0 ? "Everybody is asleep." : `${awake} ${awake === 1 ? "person is" : "people are"} up and about.`}</p></div>}
    {now.length > 0 && <ul className="lv-list">{now.map((one) => (
      <li key={one.id} className="lv-stack">
        <p className="lv-want">{one.title}</p><p>{one.told}</p>
        <div className="lv-row is-apart"><span className="lv-soft">{one.place}</span><button type="button" className="lv-btn is-pop" onClick={() => onAttend(one)}>Go there</button></div>
      </li>
    ))}</ul>}
    {next.length > 0 && <div className="lv-stack"><h3>Up next</h3><ul className="lv-list">{next.map((one) => (
      <li key={one.id} className="lv-row is-apart"><div><b>{one.title}</b><p className="lv-soft">{whereabouts(one)}</p></div><span className="lv-when">{countdown(one.in)}</span></li>
    ))}</ul></div>}
  </div>
);
