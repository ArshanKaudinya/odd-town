import { useState } from "react";
import type { Street } from "@/town/live/engine";
import { FoldIcon, HomeIcon, SquareIcon } from "./icons";
import { Plots } from "./PlotPicker";

const HOME_STREET = 0;
const about = ({ stretch, plots }: Street) => {
  if (stretch === HOME_STREET) return "The first twelve";
  const houses = plots.filter(({ house }) => house).length;
  if (!houses) return "Nobody yet";
  return houses === plots.length ? "Full" : `${houses} ${houses === 1 ? "house" : "houses"}, ${plots.length - houses} free`;
};

interface Props {
  readonly streets: readonly Street[]; /** The visitor's own plot, or the one they picked. */ readonly plot?: string;
  readonly onHome?: () => void; readonly onSquare: () => void; readonly onStreet: (stretch: number) => void; /** For those who have not built yet. */ readonly onPlot?: (plot: string) => void;
}
export const MapPanel = ({ streets, plot, onHome, onSquare, onStreet, onPlot }: Props) => {
  const [unfolded, setUnfolded] = useState<number>();
  return (
    <div className="lv-body lv-map">
      <div className="lv-row">
        {onHome && <button type="button" className="lv-btn" onClick={onHome}><HomeIcon />My house</button>}
        <button type="button" className="lv-btn" onClick={onSquare}><SquareIcon />The square</button>
      </div>
      {onPlot && <p className="lv-soft">Unfold a street to pick your plot.</p>}
      <ul>
        {streets.map((street) => {
          const isUnfolded = street.stretch === unfolded;
          return (
            <li key={street.stretch} className="lv-street">
              <button type="button" className="lv-street__go" onClick={() => onStreet(street.stretch)}><b>{street.name}</b><span>{about(street)}</span></button>
              <button type="button" className={`lv-ico${isUnfolded ? " is-unfolded" : ""}`} aria-label={`Plots on ${street.name}`} aria-expanded={isUnfolded} onClick={() => setUnfolded(isUnfolded ? undefined : street.stretch)}><FoldIcon /></button>
              {isUnfolded && <Plots street={street} plot={plot} onPlot={onPlot} />}
            </li>
          );
        })}
      </ul>
    </div>
  );
};
