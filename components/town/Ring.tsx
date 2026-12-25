import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { LiveTown, Ring as Held } from "@/town/live/engine";
import { CoinIcon } from "./icons";

export interface Choice { readonly key: string; readonly label: string; readonly picture: ReactNode; readonly price?: number; readonly isMain?: boolean; readonly onPress: () => void }
/** Pixels from the middle to the buttons, how much of them is beyond that, and how much room the name takes under them. */
const [RADIUS, BESIDE, UNDER] = [142, 42, 92];
/** Degrees from the top to the middle of each side, and between two buttons. Above and below stay free, for a face and a name. */
const [SIDE, APART] = [84, 37];

/** What there is to do with somebody or something, on both sides of it in the picture. The first choice is at the top left, as people read. */
export const Ring = ({ town, around: { kind, id }, name, note, problem, busy, choices }: { town: LiveTown; around: Held["around"]; name: string; note: string; problem?: string; busy: boolean; choices: readonly Choice[] }) => {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!box.current) return;
    const hasName = getComputedStyle(box.current.lastElementChild!).display !== "none";
    town.hold({ element: box.current, around: { kind, id }, half: { across: RADIUS + BESIDE, up: RADIUS + (hasName ? UNDER : BESIDE) } });
    return () => town.hold(undefined);
  }, [town, kind, id]);
  const onTheLeft = Math.ceil(choices.length / 2);
  const placeOf = (i: number): CSSProperties => {
    const [side, nth, all] = i < onTheLeft ? [-1, i, onTheLeft] : [1, i - onTheLeft, choices.length - onTheLeft];
    const turn = (side * (SIDE + (nth - (all - 1) / 2) * APART) * Math.PI) / 180;
    return { left: Math.sin(turn) * RADIUS, top: -Math.cos(turn) * RADIUS, animationDelay: `${i * 22}ms` };
  };
  return (
    <section ref={box} className="lv-ring" aria-label={`What to do: ${name}`}>
      {choices.map(({ key, label, picture, price, isMain, onPress }, i) => (
        <button key={key} type="button" className={`lv-round${isMain ? " is-main" : ""}`} style={placeOf(i)} disabled={busy} onClick={onPress}>
          {picture}<span>{label}</span>{price !== undefined && <i className="lv-price"><CoinIcon />{price}</i>}
        </button>
      ))}
      <div className="lv-ring__name" style={{ top: RADIUS + 6 }}><b>{name}</b><span role={problem ? "alert" : undefined}>{problem ?? note}</span></div>
    </section>
  );
};
