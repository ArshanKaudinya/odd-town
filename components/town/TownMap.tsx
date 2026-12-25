import type { Street } from "@/town/live/engine";

export const TownMap = ({ streets, at, plot, canBuild, onVisit, onPlot }: { streets: readonly Street[]; at: number; plot?: string; canBuild: boolean; onVisit: (x: number) => void; onPlot: (plot: string) => void }) => (
  <section>
    <h2>Map</h2>
    <ol>
      {streets.map(({ stretch, name, x, homes, free, busy }) => (
        <li key={stretch}>
          <button type="button" className="ot-link" aria-current={stretch === at} onClick={() => onVisit(x)}>{name}</button> <span className="ot-small ot-soft">{homes} {homes === 1 ? "house" : "houses"}{busy && ", something is going on"}{stretch === at && ", you are here"}</span>
          {canBuild && free.length > 0 && <span className="tl-plots">{free.map((one, i) => <button key={one} type="button" aria-pressed={one === plot} aria-label={`Free plot ${i + 1} on ${name}`} onClick={() => onPlot(one)} />)}</span>}
        </li>
      ))}
    </ol>
  </section>
);
