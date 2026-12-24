"use client";
import { CARES, LENGTHS, REVIEWS, TONES, type Options } from "@/convex/options";
import type { Style } from "../render/src/style-names.ts";
import { minutesToMake, minutesToWrite } from "@/lib/waits";

interface Choice<Id extends string> { readonly id: Id; readonly name: string; readonly does: string }

const Choices = <Id extends string>({ label, choices, chosen, onChoose }: { label: string; choices: readonly Choice<Id>[]; chosen: Id; onChoose: (id: Id) => void }) => (
  <fieldset className="ot-choices">
    <legend>{label}</legend>
    <div>
      {choices.map(({ id, name }) => (
        <label key={id}><input type="radio" name={label} checked={id === chosen} onChange={() => onChoose(id)} /><span>{name}</span></label>
      ))}
    </div>
    <p className="ot-small ot-soft" aria-live="polite">{choices.find(({ id }) => id === chosen)!.does}</p>
  </fieldset>
);

export const MoreOptions = ({ style, options, onChange }: { style: Style; options: Options; onChange: (options: Options) => void }) => {
  const choose = <Key extends keyof Options>(key: Key) => (id: Options[Key]) => onChange({ ...options, [key]: id });
  return (
    <details className="ot-more">
      <summary className="ot-link">More options</summary>
      <div className="ot-more__all">
        <Choices label="Time on the script" choices={CARES} chosen={options.care} onChoose={choose("care")} />
        <Choices label="Time on the shots" choices={REVIEWS} chosen={options.review} onChoose={choose("review")} />
        <Choices label="Length" choices={LENGTHS} chosen={options.length} onChoose={choose("length")} />
        <Choices label="Tone" choices={TONES} chosen={options.tone} onChoose={choose("tone")} />
        <p className="ot-small">Your script is ready in {minutesToWrite(options)}. After that, making the reel takes {minutesToMake(options, style)}.</p>
        <p className="ot-small ot-soft">If you paste a finished script, your words stay as they are, whatever the length and tone.</p>
      </div>
    </details>
  );
};
