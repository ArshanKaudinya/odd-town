import type { LifeNow, LiveTown } from "@/town/live/engine";
import { keepsakeName } from "@/town/src/keepsakes";
import { CoinIcon } from "./icons";
import { Who } from "./Who";
import { article, bondText, capital, coinsText, whenText } from "./wording";

/** What has become of somebody: what they have, what they keep doing, whom they belong with, and what is known of them. */
export const LifeLines = ({ town, life: { coins, holds, habit, bonds, facts }, isOwn, onPerson }: { town: LiveTown; life: LifeNow; isOwn: boolean; onPerson: (id: string) => void }) => (
  <>
    {(isOwn || holds || habit) && <ul className="lv-has">
      {isOwn && <li><CoinIcon />{coinsText(coins)}</li>}
      {holds && <li>Always holding {article(keepsakeName(holds.id))}</li>}
      {habit && <li>Always: {habit.told.replace(/^is /, "")}</li>}
    </ul>}
    {bonds.length > 0 && <section className="lv-stack"><h3>{isOwn ? "Your people" : "Their people"}</h3>{bonds.map(({ kind, since, ...one }) => <Who key={one.id} town={town} who={one} note={bondText(kind, since)} onPress={onPerson} />)}</section>}
    {facts.length > 0 && <section className="lv-stack"><h3>Facts</h3><ul className="lv-list lv-facts">{facts.toReversed().map(({ text, at }) => <li key={text}><p>{capital(text)}</p><time className="lv-soft">{whenText(at, town.now())}</time></li>)}</ul></section>}
  </>
);
