import { STYLE_CARDS } from "@/lib/styles";
import { STYLES, type Style } from "../render/src/style-names.ts";
import { ReelFrame } from "./ReelFrame";
import { StyleStill } from "./StyleExample";

export const StylePicker = ({ chosen, onChoose }: { chosen: Style; onChoose: (style: Style) => void }) => (
  <fieldset>
    <legend className="ot-head">Style</legend>
    <div className={STYLES.length > 2 ? "ot-mini" : "ot-mini is-few"}>
      {STYLES.map((style) => (
        <label key={style}>
          <input type="radio" name="style" checked={style === chosen} onChange={() => onChoose(style)} />
          <ReelFrame><StyleStill style={style} /></ReelFrame>
          <span>{STYLE_CARDS[style].name}</span>
        </label>
      ))}
    </div>
  </fieldset>
);
