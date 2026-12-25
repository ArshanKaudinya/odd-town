/** One list to choose from, with its label. */
export const Choice = <T extends string>({ id, label, value, options, nameOf = (one) => one.replaceAll("-", " "), onChoose }: { id: string; label: string; value: T; options: readonly T[]; nameOf?: (one: T) => string; onChoose: (value: T) => void }) => (
  <p className="tl-choice">
    <label htmlFor={id}>{label}</label>
    <select id={id} className="ot-field" value={value} onChange={(event) => onChoose(event.target.value as T)}>{options.map((one) => <option key={one} value={one}>{nameOf(one)}</option>)}</select>
  </p>
);
