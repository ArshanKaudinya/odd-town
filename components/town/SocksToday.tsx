import type { LifeNow } from "@/town/live/engine";
import { dayOf } from "@/town/src/clock";
import { PAYS_A_SOCK, PAYS_ALL_SOCKS, socksLeft, SOCKS_A_DAY, socksOf } from "@/town/src/socks";
import { coinsText } from "./wording";

/** The golden socks of today, with where to look for those that are left. */
export const SocksToday = ({ life, time }: { readonly life: Pick<LifeNow, "socks">; readonly time: number }) => {
  const [left, found] = [socksLeft(life, time), socksOf(life, time).length];
  return (
    <section className="lv-stack">
      <h3>Golden socks today: {found} of {SOCKS_A_DAY}</h3>
      <p className="lv-soft">{left.length ? `Walk over one to pick it up. Each is ${coinsText(PAYS_A_SOCK)}, and all five are ${PAYS_ALL_SOCKS} more.` : "You have all of them. There are five new ones at midnight."}</p>
      {left.length > 0 && <ul className="lv-finds">{left.map(({ nth, hint }) => <li key={`${dayOf(time)} ${nth}`}><p>{hint}</p></li>)}</ul>}
    </section>
  );
};
