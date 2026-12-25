import type { CSSProperties } from "react";
import type { Street } from "@/town/live/engine";

/** The houses along one street, and the places where one can still be built. */
export const Plots = ({ street: { name, plots }, plot, onPlot }: { street: Street; plot?: string; /** For those who have not built yet. */ onPlot?: (plot: string) => void }) => (
  <div className="lv-plots">
    {plots.map(({ id, house }, i) => (house
      ? <span key={id} className={`lv-plot${id === plot ? " is-own" : ""}`} style={{ "--wall": house.wall, "--roof": house.roof } as CSSProperties}><i /></span>
      : onPlot
        ? <button key={id} type="button" className={`lv-plot is-free${id === plot ? " is-on" : ""}`} aria-label={`Free plot ${i + 1}, ${name}`} aria-pressed={id === plot} onClick={() => onPlot(id)}><i /></button>
        : <span key={id} className="lv-plot is-free"><i /></span>))}
  </div>
);

const everyPlot = (streets: readonly Street[]) => streets.flatMap(({ name, plots }) => plots.map(({ id, house }, i) => ({ id, isFree: !house, place: `${i + 1} ${name}` })));
export const placeOf = (streets: readonly Street[], home: string) => everyPlot(streets).find(({ id }) => id === home)?.place;
/** Where somebody will live: the plot they picked if it is still free, or else the next one after it. Without one, the first there is. */
export const addressOf = (streets: readonly Street[], plot: string | undefined) => {
  const all = everyPlot(streets);
  const from = Math.max(0, all.findIndex(({ id }) => id === plot));
  return all.slice(from).find(({ isFree }) => isFree);
};
export const PlotPicker = ({ streets, plot, onPlot }: { streets: readonly Street[]; plot?: string; onPlot: (plot: string) => void }) => (
  <section className="lv-stack"><h3>Address <span className="lv-soft">{addressOf(streets, plot)?.place}</span></h3>{streets.filter(({ plots }) => plots.some(({ house }) => !house)).map((street) => <div key={street.stretch} className="lv-stack"><p className="lv-soft">{street.name}</p><Plots street={street} plot={plot} onPlot={onPlot} /></div>)}</section>
);
