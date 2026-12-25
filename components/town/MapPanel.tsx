import type { Street } from "@/town/live/engine";
import { Plots } from "./PlotPicker";

const HOME_STREET = 0;
const about = ({ stretch, plots }: Street) => {
  if (stretch === HOME_STREET) return "The twelve who were here first. Always full.";
  const houses = plots.filter(({ house }) => house).length;
  if (!houses) return "Nobody lives here yet. Be the first.";
  const free = plots.length - houses;
  return `${houses} ${houses === 1 ? "house" : "houses"}, ${free ? `${free} free ${free === 1 ? "plot" : "plots"}` : "full"}`;
};

export const MapPanel = ({ streets, at, plot, onStreet, onPlot }: { streets: readonly Street[]; at?: number; plot?: string; onStreet: (stretch: number) => void; onPlot?: (plot: string) => void }) => (
  <div className="lv-body">
    <p className="lv-soft">{onPlot ? "Press a dashed plot to build your house on it." : "Your house is the one with the flag."}</p>
    <ul className="lv-list">
      {streets.map((street) => (
        <li key={street.stretch} className="lv-street">
          <header><div><h3>{street.name}</h3><p className="lv-soft">{about(street)}</p></div><button type="button" className="lv-btn" onClick={() => onStreet(street.stretch)}>Go there</button></header>
          <Plots street={street} plot={plot} onPlot={onPlot} />
          {street.stretch === at && <p><span className="lv-tag">You are here</span></p>}
        </li>
      ))}
    </ul>
  </div>
);
