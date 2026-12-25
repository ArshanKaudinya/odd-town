import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { hereCalled } from "@/lib/town-offers";
import type { Quick } from "@/lib/town-quick";
import { wouldFind } from "@/lib/town-secrets";
import type { LiveTown, Snapshot } from "@/town/live/engine";
import { shortName } from "@/town/src/residents";
import { DeedPicture } from "./deed-pictures";
import { Face } from "./Face";
import { CoinIcon, DeedsIcon, FindsIcon, OthersIcon, SecretIcon, ShopIcon, TalkIcon } from "./icons";
import { isTyping } from "./typing";
import type { Asked, Doing } from "./use-deeds";
import type { Hunting } from "./use-hunt";
import type { QuickRow } from "./use-quick";
import { doingLine, shortCard } from "./wording";

/** Seconds. Whatever has not begun by then was dropped for something else. */
const LONGEST_WAY = 45;
/** Milliseconds. Whoever presses a button sooner than this after it has changed meant the one before. */
const SETTLES_IN = 500;

const QuickPicture = ({ one }: { one: Quick }) => { switch (one.kind) { case "deed": return <DeedPicture deed={one.deed} />; case "talk": return <TalkIcon />; case "secret": return <SecretIcon />; } };

/** What the character is on its way to do, until it has begun. */
const useUnderWay = (asked: Asked | undefined, time: number, now: { readonly isBusy: boolean; readonly told?: string }) => {
  const [begun, setBegun] = useState<number>();
  if (asked?.isTold && begun !== asked.at && (time - asked.at > LONGEST_WAY || (now.isBusy && now.told !== asked.during))) setBegun(asked.at);
  return asked && begun !== asked.at ? asked : undefined;
};

interface Props {
  readonly town: LiveTown; readonly looks: Snapshot; readonly own: { readonly id: string; readonly name: string }; readonly asked?: Asked; readonly hunt: Hunting; readonly quick: QuickRow; readonly busy: boolean; readonly problem?: string; /** How many finds are in the book. */ readonly found: number;
  readonly onDeed: Doing; readonly onTalk: (other: string) => void; readonly onDeeds: () => void; readonly onShop: () => void; readonly onFinds: () => void; readonly onYou: () => void;
}
/** Somebody's own character, what can be done right where they stand, and the way to everything else. The number keys press what is on offer. */
export const Dock = ({ town, looks, own: { id, name }, asked, hunt: { hunting, seek, stop }, quick: { row, secret, use, shuffle }, busy, problem, found, onDeed, onTalk, onDeeds, onShop, onFinds, onYou }: Props) => {
  const { ownLife: life, seeking, around, at, time } = looks;
  const who = town.portrait(id);
  const underWay = useUnderWay(asked, time, { isBusy: who?.activity === "busy", told: who?.told });
  const here = hereCalled({ at, around: around.map(shortCard) });
  const buttons = useRef<HTMLDivElement>(null);
  const seen = useRef<readonly { readonly one: Quick; readonly from: number }[]>([]);
  useLayoutEffect(() => { seen.current = row.map((one, i) => { const before = seen.current[i]; return before?.one === one ? before : { one, from: performance.now() }; }); }, [row]);
  const isOff = (one: Quick) => busy || !who || (one.kind === "secret" && Boolean(hunting));
  /** `pressedAt` is when it was pressed, which can be before the page got round to it. */
  const press = (nth: number, pressedAt: number) => {
    const one = row[nth];
    if (!one || isOff(one) || pressedAt - seen.current[nth]!.from < SETTLES_IN) return;
    switch (one.kind) {
      case "secret": return secret && seek(secret);
      case "talk": return onTalk(one.other);
      case "deed": return void onDeed(one.deed.id, { other: one.other }).then((isTaken) => { if (isTaken) use(one); });
    }
  };
  const pressed = useEffectEvent((event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat || isTyping(event) || !/^[1-5]$/.test(event.key)) return;
    const nth = Number(event.key) - 1;
    /** On a narrow page, some are not there to be seen. */
    if ((buttons.current?.children[nth] as HTMLElement | undefined)?.offsetWidth) press(nth, event.timeStamp);
  });
  useEffect(() => { document.addEventListener("keydown", pressed); return () => document.removeEventListener("keydown", pressed); }, []);
  const coins = life?.coins ?? 0;
  return (
    <>
      {problem && <p className="lv-card lv-refusal is-kind" role="alert">{problem}</p>}
      {(hunting || underWay || here) && <p className={`lv-here${hunting || underWay ? " is-asked" : ""}`} role="status">{hunting ? <>{hunting.steps.length > 1 && `Secret, step ${Math.min(hunting.stepsDone + 1, hunting.steps.length)} of ${hunting.steps.length}: `}{hunting.steps[Math.min(hunting.stepsDone, hunting.steps.length - 1)]!.label}<button type="button" className="lv-stop" onClick={stop}>Stop</button></> : underWay ? <>{underWay.label}<span className="lv-dots" aria-hidden><i /><i /><i /></span></> : here}</p>}
      <section className="lv-card lv-dock" aria-label={name}>
        <button type="button" className="lv-me" aria-label={`${name}, ${coins} coins. ${doingLine(who)}`} onClick={onYou}><Face town={town} id={id} /><span className="lv-me__name"><b>{shortName(name)}</b><span className="lv-purse"><CoinIcon />{coins}</span></span></button>
        <div ref={buttons} className="lv-offers" role="group" aria-label="What to do here">
          {row.map((one, i) => <button key={`${i} ${one.id}`} type="button" className={`lv-tile${one.kind === "secret" || (one.kind === "deed" && seeking && wouldFind(seeking, one.deed.id, one.other)) ? " is-secret" : ""}`} disabled={isOff(one)} onClick={({ timeStamp }) => press(i, timeStamp)}><QuickPicture one={one} /><span>{one.label}</span><kbd>{i + 1}</kbd>{one.kind === "deed" && one.deed.price !== undefined && <i className="lv-price"><CoinIcon />{one.deed.price}</i>}</button>)}
          <button type="button" className="lv-ico lv-others" aria-label="Something else" data-tip="Something else" onClick={shuffle}><OthersIcon /></button>
        </div>
        <button type="button" className="lv-door is-pop" onClick={onDeeds}><DeedsIcon />Everything</button>
        <button type="button" className="lv-door is-shop" onClick={onShop}><ShopIcon />Shop</button>
        <button type="button" className="lv-door" aria-label={`Your finds: ${found}`} onClick={onFinds}><FindsIcon />Finds{found > 0 && <i className="lv-count">{found}</i>}</button>
      </section>
    </>
  );
};
