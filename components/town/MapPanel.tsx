import type { CSSProperties } from "react";
import type { Street } from "@/town/live/engine";

const HOME_STREET = 0;
const about = ({ stretch, plots }: Street) => {
  if (stretch === HOME_STREET) return "The twelve who were here first. Always full.";
  const houses = plots.filter(({ house }) => house).length;
  if (!houses) return "Nobody lives here yet. Be the first.";
  const free = plots.length - houses;
  return `${houses} ${houses === 1 ? "house" : "houses"}, ${free ? `${free} free ${free === 1 ? "plot" : "plots"}` : "full"}`;
};

export const MapPanel = ({ streets, at, plot, onStreet, onPlot }: { streets: readonly Street[]; at?: number; plot?: string; onStreet: (stretch: number) => void; onPlot: (plot: string) => void }) => (
  <div className="lv-body">
    <p className="lv-soft">Press a street to go there, or a dashed plot to build on it.</p>
    <ul className="lv-list">
      {streets.map((street) => (
        <li key={street.stretch} className="lv-street">
          <header><div><h3>{street.name}</h3><p className="lv-soft">{about(street)}</p></div><button type="button" className="lv-btn" onClick={() => onStreet(street.stretch)}>Go there</button></header>
          <div className="lv-plots">
            {street.plots.map(({ id, house }, i) => (house
              ? <span key={id} className="lv-plot" style={{ "--wall": house.wall, "--roof": house.roof } as CSSProperties}><i /></span>
              : <button key={id} type="button" className={`lv-plot is-free${id === plot ? " is-on" : ""}`} aria-label={`Free plot ${i + 1}, ${street.name}`} onClick={() => onPlot(id)}><i /></button>))}
          </div>
          {street.stretch === at && <p><span className="lv-tag">You are here</span></p>}
        </li>
      ))}
    </ul>
  </div>
);
