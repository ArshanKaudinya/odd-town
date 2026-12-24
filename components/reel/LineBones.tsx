const WIDTHS = [46, 38, 50, 47, 36, 54, 49];

/** The lines of a script that does not exist yet, or has not arrived. */
export const LineBones = () => (
  <ol className="ot-wait" aria-hidden>{WIDTHS.map((width, i) => <li key={i}><span>{i + 1}</span><i style={{ width: `${width}%` }} /></li>)}</ol>
);
