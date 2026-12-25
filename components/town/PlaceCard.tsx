import { useState } from "react";
import { deedWith } from "@/lib/town-words";
import type { LiveTown, Snapshot } from "@/town/live/engine";
import { DEEDS, type Deed } from "@/town/src/deeds";
import { placeCalled, type PlaceId } from "@/town/src/places";
import { shortName } from "@/town/src/residents";
import { DeedPicture } from "./deed-pictures";
import { CloseIcon, CoinIcon } from "./icons";
import type { Doing } from "./use-deeds";
import { WithWhom } from "./WithWhom";
import { capital, coinsText, roughly } from "./wording";

interface Props {
  readonly town: LiveTown; readonly looks: Snapshot; readonly id: PlaceId; readonly busy: boolean; readonly problem?: string;
  readonly onDeed: Doing; /** For those without a character. */ readonly onMake?: () => void; readonly onClose: () => void;
}
/** Something in town that was pressed, and what there is to do at it. */
export const PlaceCard = ({ town, looks: { ownLife: life, around, time }, id, busy, problem, onDeed, onMake, onClose }: Props) => {
  const [chosen, setChosen] = useState<string>();
  const { name, note } = placeCalled(id)!;
  const deeds = DEEDS.filter(({ place }) => place === id);
  /** The nearest change as people walk about, so whoever was chosen stays. */
  const other = around.find((one) => one.id === chosen) ?? around[0];
  const needsSomebody = deeds.some(({ needs }) => needs === "somebody");
  const labelOf = (deed: Deed) => (deed.needs === "somebody" && other ? deedWith(deed, shortName(other.name)) : deed.label);
  const hintFor = ({ price = 0, paysEvery, id: deed }: Deed) => {
    const last = life?.paid[deed];
    if (paysEvery && last !== undefined && time - last < paysEvery) return `Pays again in ${roughly(paysEvery - (time - last))}.`;
    return life && price > life.coins ? `You have ${coinsText(life.coins)}, which is not enough.` : undefined;
  };
  return (
    <section className="lv-card lv-meet" aria-label={capital(name)}>
      <header><DeedPicture deed={deeds[0]!} /><div><h2>{capital(name)}</h2><p>{note}</p></div><button type="button" className="lv-ico" aria-label="Close" onClick={onClose}><CloseIcon /></button></header>
      {problem && <p className="lv-note is-kind" role="alert">{problem}</p>}
      {life && needsSomebody && <WithWhom town={town} people={around} value={other?.id} onChoose={setChosen} />}
      {life && deeds.map((deed) => (
        <div key={deed.id} className="lv-stack">
          <button type="button" className="lv-btn is-pop is-tall is-wide" disabled={busy || (deed.needs === "somebody" && !other)} onClick={() => void onDeed(deed.id, deed.needs === "somebody" ? { other: other?.id } : {}).then((isTaken) => { if (isTaken) onClose(); })}>{labelOf(deed)}{deed.price !== undefined && <span className="lv-price"><CoinIcon />{deed.price}</span>}</button>
          <p className="lv-soft">{hintFor(deed) ?? deed.about}</p>
        </div>
      ))}
      {onMake && <div className="lv-stack"><button type="button" className="lv-btn is-pop is-tall is-wide" onClick={onMake}>Make your character</button><p className="lv-soft">Then you can: {deeds.map(({ label }) => label.toLowerCase()).join(", ")}.</p></div>}
    </section>
  );
};
