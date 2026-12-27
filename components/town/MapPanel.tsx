import { useState } from "react";
import type { Street } from "@/town/live/engine";
import { LANDS, OUTSKIRTS, type Land } from "@/town/src/street";
import { FoldIcon, HomeIcon, SquareIcon, WalkIcon } from "./icons";
import { Plots } from "./PlotPicker";
import { capital } from "./wording";

const HOME_STREET = 0;
const WHERE = { riser: "Behind the square", woods: "The left end", point: "The right end" } as const satisfies Readonly<Record<Land, string>>;
const about = ({ stretch, plots }: Street) => {
  if (stretch === HOME_STREET) return "The first twelve";
  const houses = plots.filter(({ house }) => house).length;
  if (!houses) return "Nobody yet";
  return houses === plots.length ? "Full" : `${houses} ${houses === 1 ? "house" : "houses"}, ${plots.length - houses} free`;
};

interface Props {
  readonly streets: readonly Street[]; /** The visitor's own plot, or the one they picked. */ readonly plot?: string;
  readonly onHome?: () => void; readonly onSquare: () => void; readonly onStreet: (stretch: number) => void; readonly onLand: (land: Land) => void; /** For those who have somebody to send there. */ readonly onWalk?: (land: Land) => void; /** For those who have not built yet. */ readonly onPlot?: (plot: string) => void;
}
export const MapPanel = ({ streets, plot, onHome, onSquare, onStreet, onLand, onWalk, onPlot }: Props) => {
  const [unfolded, setUnfolded] = useState<number>();
  return (
    <div className="lv-body lv-map">
      <div className="lv-row">
        {onHome && <button type="button" className="lv-btn" onClick={onHome}><HomeIcon />My house</button>}
        <button type="button" className="lv-btn" onClick={onSquare}><SquareIcon />The square</button>
      </div>
      {onPlot && <p className="lv-soft">Unfold a street to pick your plot.</p>}
      <ul>
        {LANDS.map((land) => <li key={land} className="lv-street"><button type="button" className="lv-street__go" onClick={() => onLand(land)}><b>{capital(OUTSKIRTS[land].name)}</b><span>{WHERE[land]}</span></button>{onWalk && <button type="button" className="lv-ico" aria-label={`Walk to ${OUTSKIRTS[land].name}`} title="Walk there" onClick={() => onWalk(land)}><WalkIcon /></button>}</li>)}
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
