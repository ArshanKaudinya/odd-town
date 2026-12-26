import type { LiveTown, LifeNow } from "@/town/live/engine";
import { gestureWith } from "@/town/src/footing";
import { changed, type Look } from "@/town/src/look";
import { isOnThem, WARE_IDS, wareCalled, type Ware } from "@/town/src/shop";
import { CoinIcon } from "./icons";
import { LookPicture, ThingPicture } from "./pictures";
import type { OwnCharacter } from "./use-own-character";
import { coinsText } from "./wording";

/** Shows at once what something is good for, where that takes a single press. */
const tryOut = (town: LiveTown, { id, gives }: Ware) => {
  const gesture = gestureWith(id) ?? (gives?.leap ? "jump" : undefined);
  if (gives?.flight) return () => town.rise();
  return gesture && (() => town.gesture(gesture));
};

interface Props { readonly town: LiveTown; readonly life: LifeNow; readonly look: Look; readonly character: OwnCharacter; /** The panel makes room for the picture. */ readonly onTry: () => void; readonly onEarn: () => void }
/** What coins are for. */
export const ShopPanel = ({ town, life: { coins, owns = [] }, look, character: { busy, tell }, onTry, onEarn }: Props) => {
  const buy = async (ware: Ware) => { if (await tell({ do: "buy", ware: ware.id })) town.sound.play("paid"); };
  const cardOf = (ware: Ware) => {
    const { id, label, about, price, wears, toy, pet } = ware;
    const [isTheirs, isOn, short] = [owns.includes(id), isOnThem(ware, look.garments), price - coins];
    const trying = tryOut(town, ware);
    const picture = toy ?? pet;
    const kinds = wears?.on?.map(({ kind }) => kind) ?? [];
    return (
      <li key={id} className={isTheirs ? "is-theirs" : ""}>
        {picture ? <ThingPicture thing={picture} /> : <LookPicture look={wears && !isOn ? changed(look, wears) : look} framing="body" />}
        <b>{label}</b><p>{about}</p>
        <div className="lv-ware__do">
          {!isTheirs && <button type="button" className="lv-btn is-pop" disabled={busy || short > 0} aria-label={`Buy ${ware.called} for ${coinsText(price)}`} onClick={() => void buy(ware)}>{short > 0 ? `${short} short` : "Buy"}<span className="lv-price"><CoinIcon />{price}</span></button>}
          {isTheirs && trying && isOn && <button type="button" className="lv-btn is-pop" onClick={() => { trying(); onTry(); }}>Try it</button>}
          {isTheirs && wears && <button type="button" className={`lv-btn${isOn ? "" : " is-pop"}`} disabled={busy} onClick={() => void tell({ do: "wear", change: isOn ? { off: kinds } : { on: [...(wears.on ?? [])] } })}>{isOn ? "Take off" : "Put on"}</button>}
        </div>
      </li>
    );
  };
  return (
    <div className="lv-body">
      <div className="lv-purse-line"><p className="lv-want"><CoinIcon />{coinsText(coins)}</p><button type="button" className="lv-btn" disabled={busy} onClick={onEarn}>Earn more</button></div>
      <p className="lv-soft">Whatever you buy is yours for good. Signatures and secrets pay best.</p>
      <ul className="lv-wares">{WARE_IDS.map(wareCalled).map(cardOf)}</ul>
    </div>
  );
};
