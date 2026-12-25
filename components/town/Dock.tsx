import { useEffect, useEffectEvent, useState } from "react";
import { hereCalled, offersHere, type Offer } from "@/lib/town-offers";
import type { LiveTown, Snapshot } from "@/town/live/engine";
import { shortName } from "@/town/src/residents";
import { DeedPicture } from "./deed-pictures";
import { Face } from "./Face";
import { CoinIcon, DeedsIcon, FindsIcon, OthersIcon, TalkIcon } from "./icons";
import type { Asked, Doing } from "./use-deeds";
import { doingLine, shortCard } from "./wording";

/** Seconds. Whatever has not begun by then was dropped for something else. */
const LONGEST_WAY = 45;
const TYPING = "input, textarea, select, dialog, [inert]";

const OfferPicture = ({ one }: { one: Offer }) => (one.kind === "deed" ? <DeedPicture deed={one.deed} /> : <TalkIcon />);

/** What the character is on its way to do, until it has begun. */
const useUnderWay = (asked: Asked | undefined, time: number, now: { readonly isBusy: boolean; readonly told?: string }) => {
  const [begun, setBegun] = useState<number>();
  if (asked && begun !== asked.at && (time - asked.at > LONGEST_WAY || (now.isBusy && now.told !== asked.during))) setBegun(asked.at);
  return asked && begun !== asked.at ? asked : undefined;
};

interface Props {
  readonly town: LiveTown; readonly looks: Snapshot; readonly own: { readonly id: string; readonly name: string }; readonly asked?: Asked; readonly busy: boolean; readonly problem?: string; /** How many finds are in the book. */ readonly found: number;
  readonly onDeed: Doing; readonly onTalk: (other: string) => void; readonly onDeeds: () => void; readonly onFinds: () => void; readonly onYou: () => void;
}
/** Somebody's own character, what can be done right where they stand, and the way to everything else. The number keys press what is on offer. */
export const Dock = ({ town, looks, own: { id, name }, asked, busy, problem, found, onDeed, onTalk, onDeeds, onFinds, onYou }: Props) => {
  const [turn, setTurn] = useState(0);
  const [isHeld, setHeld] = useState(false);
  const { ownLife: life, around, at, story, time } = looks;
  const who = town.portrait(id);
  const underWay = useUnderWay(asked, time, { isBusy: who?.activity === "busy", told: who?.told });
  const near = around.map(shortCard);
  const here = hereCalled({ at, around: near });
  /** What is offered stays where it is until something has changed, and as long as somebody is about to press it. */
  const key = life && [turn, here, near.length > 0, life.coins < 3, life.holds?.id, life.habit?.told, story?.task?.isDone, ...life.bonds.map(({ id: other, kind }) => other + kind)].join();
  const [shown, setShown] = useState<{ readonly key: string; readonly here?: string; readonly all: readonly Offer[] }>();
  if (life && key && key !== shown?.key && (!isHeld || !shown || !shown.key.startsWith(`${turn},`))) setShown({ key, here, all: offersHere({ life: { ...life, bonds: life.bonds.map(shortCard) }, around: near, at, wanted: story?.task && !story.task.isDone ? story.task.deeds : [], time, turn }) });
  const choose = (one: Offer | undefined) => {
    if (!one || busy || !who) return;
    if (one.kind === "talk") return onTalk(one.other);
    void onDeed(one.deed.id, { other: one.other }).then((isTaken) => { if (isTaken) setTurn(turn + 1); });
  };
  const pressed = useEffectEvent((event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat || (event.target instanceof Element && event.target.closest(TYPING)) || !/^[1-5]$/.test(event.key)) return;
    choose(shown?.all[Number(event.key) - 1]);
  });
  useEffect(() => { document.addEventListener("keydown", pressed); return () => document.removeEventListener("keydown", pressed); }, []);
  const coins = life?.coins ?? 0;
  return (
    <>
      {problem && <p className="lv-card lv-refusal is-kind" role="alert">{problem}</p>}
      {(underWay || (shown ? shown.here : here)) && <p className={`lv-here${underWay ? " is-asked" : ""}`} role="status">{underWay ? <>{underWay.label}<span className="lv-dots" aria-hidden><i /><i /><i /></span></> : shown ? shown.here : here}</p>}
      <section className="lv-card lv-dock" aria-label={name}>
        <button type="button" className="lv-me" aria-label={`${name}, ${coins} coins. ${doingLine(who)}`} onClick={onYou}><Face town={town} id={id} /><span className="lv-me__name"><b>{shortName(name)}</b><span className="lv-purse"><CoinIcon />{coins}</span></span></button>
        <div className="lv-offers" role="group" aria-label="What to do here" onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)}>
          {shown?.all.map((one, i) => <button key={one.id} type="button" className="lv-tile" disabled={busy || !who} onClick={() => choose(one)}><OfferPicture one={one} /><span>{one.label}</span><kbd>{i + 1}</kbd>{one.kind === "deed" && one.deed.price !== undefined && <i className="lv-price"><CoinIcon />{one.deed.price}</i>}</button>)}
          <button type="button" className="lv-ico lv-others" aria-label="Something else" data-tip="Something else" onClick={() => setTurn(turn + 1)}><OthersIcon /></button>
        </div>
        <button type="button" className="lv-door is-pop" onClick={onDeeds}><DeedsIcon />Everything</button>
        <button type="button" className="lv-door" aria-label={`Your finds: ${found}`} onClick={onFinds}><FindsIcon />Finds{found > 0 && <i className="lv-count">{found}</i>}</button>
      </section>
    </>
  );
};
