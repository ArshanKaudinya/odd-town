import type { ReactNode } from "react";
import type { LiveTown, LifeNow } from "@/town/live/engine";
import type { Look } from "@/town/src/look";
import { jobsKnownTo } from "@/town/src/odd-jobs";
import { belongingCalled, isOnThem, WARE_IDS, wareCalled, type BelongingId } from "@/town/src/shop";
import { CoinIcon } from "./icons";
import { BelongingPicture } from "./pictures";
import { tryOut } from "./trying";
import type { OwnCharacter } from "./use-own-character";
import type { Helping } from "./use-odd-job";
import { coinsText } from "./wording";

interface Props {
  readonly town: LiveTown; readonly life: LifeNow; readonly look: Look; readonly character: OwnCharacter; readonly onEarn: () => void; readonly onDoor: () => void; /** For what coins do not buy. */ readonly onHelp: Helping["help"];
  /** The panel makes room for the picture. */ readonly onTry: () => void;
}
/** What coins are for, and what they are not for. */
export const ShopPanel = ({ town, life, look, character: { busy, tell }, onTry, onEarn, onDoor, onHelp }: Props) => {
  const { coins, owns = [] } = life;
  const cardOf = (id: BelongingId, /** How to get it. */ get: ReactNode) => {
    const one = belongingCalled(id);
    const [isTheirs, isOn, trying] = [owns.includes(id), isOnThem(one, look.garments), tryOut(town, id, onDoor)];
    return (
      <li key={id} className={isTheirs ? "is-theirs" : ""}>
        <BelongingPicture id={id} look={look} />
        <b>{one.label}</b><p>{one.about}</p>
        <div className="lv-ware__do">
          {!isTheirs && get}
          {isTheirs && trying && isOn && <button type="button" className="lv-btn is-pop" onClick={() => { onTry(); trying(); }}>{one.toy ? "Use it" : "Try it"}</button>}
          {isTheirs && one.wears && <button type="button" className={`lv-btn${isOn ? "" : " is-pop"}`} disabled={busy} onClick={() => void tell({ do: "wear", change: isOn ? { off: (one.wears!.on ?? []).map(({ kind }) => kind) } : { on: [...(one.wears!.on ?? [])] } })}>{isOn ? "Take off" : "Put on"}</button>}
        </div>
      </li>
    );
  };
  const forSale = WARE_IDS.map(wareCalled).map(({ id, called, price }) => {
    const short = price - coins;
    const buy = async () => { if (await tell({ do: "buy", ware: id })) town.sound.play("paid"); };
    return cardOf(id, <button type="button" className="lv-btn is-pop" disabled={busy || short > 0} aria-label={`Buy ${called} for ${coinsText(price)}`} onClick={() => void buy()}>{short > 0 ? `${short} short` : "Buy"}<span className="lv-price"><CoinIcon />{price}</span></button>);
  });
  const forFavours = jobsKnownTo(life).map(({ id, gives, title }) => cardOf(gives, <button type="button" className="lv-btn" aria-label={`Get ${belongingCalled(gives).called}: ${title}`} onClick={() => onHelp(id)}>Earn it</button>));
  return (
    <div className="lv-body">
      <div className="lv-purse-line"><p className="lv-want"><CoinIcon />{coinsText(coins)}</p><button type="button" className="lv-btn" disabled={busy} onClick={onEarn}>Earn more</button></div>
      <p className="lv-soft">Whatever you buy is yours for good. Secrets pay best.</p>
      <ul className="lv-wares">{forSale}</ul>
      <section className="lv-stack"><h3>Not for sale</h3><p className="lv-soft">You get these for odd jobs. Each takes a minute or two.</p><ul className="lv-wares">{forFavours}</ul></section>
    </div>
  );
};
