import { PLACES, type PlaceId } from "@/town/src/places";
import { LANDS, OUTSKIRTS, placeNear } from "@/town/src/street";
import { HomeIcon } from "./icons";
import { capital } from "./wording";

const MAIN_STREET = "Main Street";
/** Whatever is furthest off comes first, because the door helps the most there. */
const AREAS: readonly string[] = [...LANDS.map((land) => OUTSKIRTS[land].name), "the square", MAIN_STREET];
const areaOf = ({ spot }: (typeof PLACES)[number]) => { const near = placeNear({ ...spot, beside: 0 }); return AREAS.includes(near) ? near : MAIN_STREET; };
const PLACES_IN = Map.groupBy(PLACES, areaOf);
/** Everywhere the small door leads. */
export const DoorPanel = ({ onHome, onPlace }: { readonly onHome: () => void; readonly onPlace: (place: PlaceId) => void }) => (
  <div className="lv-body">
    <p className="lv-soft">Pick a place, and step through.</p>
    <button type="button" className="lv-btn is-pop is-wide" onClick={onHome}><HomeIcon />Home</button>
    {AREAS.map((area) => <section key={area} className="lv-stack"><h3>{capital(area)}</h3><div className="lv-ways">{PLACES_IN.get(area)?.map(({ id, name }) => <button key={id} type="button" className="lv-btn" onClick={() => onPlace(id)}>{capital(name)}</button>)}</div></section>)}
  </div>
);
